import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BlockService } from '../block/block.service';
import { CacheService } from '../cache/cache.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { engagementSelect } from '../posts/engagement';

const POST_LIMIT = 10;
const USER_LIMIT = 10;

/**
 * Other people must not get a user's email, whether it is verified, or the banned flag
 * (finding S2). The owner sees their own profile in full.
 */
function toPublicProfile<T extends { email: string; emailVerified: Date | null; banned: boolean }>(
  user: T,
  isSelf: boolean,
): T | Omit<T, 'email' | 'emailVerified' | 'banned'> {
  if (isSelf) return user;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { email, emailVerified, banned, ...rest } = user;
  return rest;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly blockService: BlockService,
    private readonly cache: CacheService,
  ) {}

  private postInclude(userId?: string) {
    return {
      user: { select: { displayName: true, username: true, img: true } },
      media: true,
      mentions: {
        select: {
          username: true,
          user: { select: { id: true, username: true, displayName: true, img: true } },
        },
      },
      ...engagementSelect(userId),
    };
  }

  async findByUsername(username: string, currentUserId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include: {
        _count: { select: { followers: true, followings: true } },
        followings: currentUserId
          ? { where: { followerId: currentUserId } }
          : false,
      },
    });
    if (!user) return null;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...safe } = user;
    const isSelf = currentUserId === user.id;

    if (currentUserId && user.id !== currentUserId) {
      const flags = await this.blockService.getBlockFlags(currentUserId, user.id);
      if (flags) {
        return {
          id: user.id,
          username: user.username,
          displayName: null,
          email: null,
          bio: null,
          location: null,
          job: null,
          website: null,
          img: null,
          cover: null,
          emailVerified: null,
          role: safe.role,
          createdAt: safe.createdAt,
          updatedAt: safe.updatedAt,
          profileRestricted: true,
          blockedByYou: flags.blockedByViewer,
          blockedYou: flags.blockedYou,
          isBlocked: true,
          followings: [],
          _count: { followers: 0, followings: 0 },
        };
      }
    }

    const isBlocked = false;
    return { ...toPublicProfile(safe, isSelf), isBlocked, profileRestricted: false };
  }

  async listBlockedAccounts(blockerId: string) {
    const rows = await this.prisma.block.findMany({
      where: { blockerId },
      select: {
        blocked: {
          select: { id: true, username: true, displayName: true, img: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return { users: rows.map((r) => r.blocked) };
  }

  async getPostsByTab(
    username: string,
    tab: string,
    cursor: number,
    currentUserId?: string,
    q?: string,
  ) {
    const profileUser = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (
      profileUser &&
      currentUserId &&
      profileUser.id !== currentUserId &&
      (await this.blockService.isBlockedPair(currentUserId, profileUser.id))
    ) {
      throw new ForbiddenException('Profile content unavailable');
    }

    if (tab === 'replies') {
      return this.getUserComments(username, cursor, currentUserId);
    }

    const term = (q ?? '').trim();

    let whereCondition: object;
    if (tab === 'media') {
      whereCondition = {
        user: { username },
        parentPostId: null,
        deletedAt: null,
        communityId: null,
        media: { some: {} },
      };
    } else if (tab === 'likes') {
      whereCondition = { likes: { some: { user: { username } } }, deletedAt: null, isApproved: true };
    } else {
      whereCondition = {
        user: { username },
        parentPostId: null,
        deletedAt: null,
        communityId: null,
        ...(term
          ? {
              OR: [
                { desc: { contains: term, mode: 'insensitive' as const } },
                { rePost: { desc: { contains: term, mode: 'insensitive' as const } } },
              ],
            }
          : {}),
      };
    }

    const include = this.postInclude(currentUserId);
    const posts = await this.prisma.post.findMany({
      where: whereCondition,
      include: {
        rePost: { include },
        ...include,
      },
      take: POST_LIMIT,
      skip: (cursor - 1) * POST_LIMIT,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.post.count({ where: whereCondition });
    const hasMore = cursor * POST_LIMIT < total;
    const nextCursor = hasMore ? cursor + 1 : null;
    return { posts, hasMore, nextCursor };
  }

  private async getUserComments(
    username: string,
    cursor: number,
    currentUserId?: string,
  ) {
    const where = { user: { username }, deletedAt: null };
    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (cursor - 1) * POST_LIMIT,
        take: POST_LIMIT,
        include: {
          user: { select: { displayName: true, username: true, img: true } },
          _count: { select: { replies: true, likes: true } },
          likes: currentUserId
            ? { where: { userId: currentUserId }, select: { id: true } }
            : (false as const),
          post: {
            select: {
              id: true,
              desc: true,
              createdAt: true,
              userId: true,
              user: { select: { username: true, displayName: true, img: true } },
            },
          },
        },
      }),
      this.prisma.comment.count({ where }),
    ]);
    const hasMore = cursor * POST_LIMIT < total;
    const nextCursor = hasMore ? cursor + 1 : null;
    return { posts: comments, hasMore, nextCursor };
  }

  async searchFollowing(userId: string, q: string) {
    const where: any = { followerId: userId };
    if (q.trim()) {
      where.following = {
        OR: [
          { username: { contains: q.trim(), mode: 'insensitive' } },
          { displayName: { contains: q.trim(), mode: 'insensitive' } },
        ],
      };
    }

    const rows = await this.prisma.follow.findMany({
      where,
      select: {
        following: {
          select: { id: true, username: true, displayName: true, img: true },
        },
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => r.following);
  }

  async getFollowers(username: string, cursor: number, viewerId?: string) {
    const profileUser = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (
      profileUser &&
      viewerId &&
      profileUser.id !== viewerId &&
      (await this.blockService.isBlockedPair(viewerId, profileUser.id))
    ) {
      return { users: [], hasMore: false };
    }

    const rows = await this.prisma.follow.findMany({
      where: { following: { username } },
      select: {
        follower: {
          select: { id: true, username: true, displayName: true, img: true, bio: true },
        },
      },
      skip: (cursor - 1) * USER_LIMIT,
      take: USER_LIMIT,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.follow.count({ where: { following: { username } } });
    return { users: rows.map((r) => r.follower), hasMore: cursor * USER_LIMIT < total };
  }

  async getFollowing(username: string, cursor: number, viewerId?: string) {
    const profileUser = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (
      profileUser &&
      viewerId &&
      profileUser.id !== viewerId &&
      (await this.blockService.isBlockedPair(viewerId, profileUser.id))
    ) {
      return { users: [], hasMore: false };
    }

    const rows = await this.prisma.follow.findMany({
      where: { follower: { username } },
      select: {
        following: {
          select: { id: true, username: true, displayName: true, img: true, bio: true },
        },
      },
      skip: (cursor - 1) * USER_LIMIT,
      take: USER_LIMIT,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.follow.count({ where: { follower: { username } } });
    return { users: rows.map((r) => r.following), hasMore: cursor * USER_LIMIT < total };
  }

  /** Throws 404 if the user does not exist. */
  private async assertUserExists(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');
  }

  async toggleFollow(followerId: string, followingId: string, notify?: boolean) {
    if (followerId === followingId) throw new BadRequestException('You cannot follow yourself');
    await this.assertUserExists(followingId);

    const existing = await this.prisma.follow.findFirst({
      where: { followerId, followingId },
    });

    if (existing) {
      // T6: by the pair, so a row that another request already removed is not an error.
      await this.prisma.follow.deleteMany({ where: { followerId, followingId } });
      // Following graph for this follower changed -> invalidate cached followees ids.
      await this.cache.del('graph:follows', [followerId]);
      // User view changed for both follower (feed/search) and followee (notifications).
      await this.cache.incrNumber('v:user', [followerId]);
      await this.cache.incrNumber('v:user', [followingId]);
      return { following: false };
    }

    // T6: skips the insert when another request followed first. That request sends the notification.
    const added = await this.prisma.follow.createMany({
      data: [{ followerId, followingId, notify: notify ?? false }],
      skipDuplicates: true,
    });
    // Following graph for this follower changed -> invalidate cached followees ids.
    await this.cache.del('graph:follows', [followerId]);
    // User view changed for both follower (feed/search) and followee (notifications).
    await this.cache.incrNumber('v:user', [followerId]);
    await this.cache.incrNumber('v:user', [followingId]);
    if (added.count > 0) void this.notificationsService.emit('FOLLOW', followerId, followingId);
    return { following: true };
  }

  async toggleBlock(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) throw new BadRequestException('You cannot block yourself');
    await this.assertUserExists(blockedId);

    const existing = await this.prisma.block.findFirst({
      where: { blockerId, blockedId },
    });

    if (existing) {
      await this.prisma.block.delete({ where: { id: existing.id } });
      // Blocked peer lists changed for both directions.
      await this.blockService.invalidateBlockedPeers(blockerId);
      await this.blockService.invalidateBlockedPeers(blockedId);
      await this.cache.incrNumber('v:user', [blockerId]);
      await this.cache.incrNumber('v:user', [blockedId]);
      return { blocked: false };
    }

    await this.prisma.$transaction([
      this.prisma.block.create({ data: { blockerId, blockedId } }),
      this.prisma.follow.deleteMany({
        where: {
          OR: [
            { followerId: blockerId, followingId: blockedId },
            { followerId: blockedId, followingId: blockerId },
          ],
        },
      }),
    ]);

    // Blocked peer lists changed for both directions.
    await this.blockService.invalidateBlockedPeers(blockerId);
    await this.blockService.invalidateBlockedPeers(blockedId);
    // Blocking severs mutual follows, so cached followees ids for both users must be invalidated.
    await this.cache.del('graph:follows', [blockerId]);
    await this.cache.del('graph:follows', [blockedId]);
    await this.cache.incrNumber('v:user', [blockerId]);
    await this.cache.incrNumber('v:user', [blockedId]);
    return { blocked: true };
  }

  async updateProfile(userId: string, dto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.displayName !== undefined && { displayName: dto.displayName }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.location !== undefined && { location: dto.location }),
        ...(dto.job !== undefined && { job: dto.job }),
        ...(dto.website !== undefined && { website: dto.website }),
        ...(dto.img !== undefined && { img: dto.img }),
        ...(dto.cover !== undefined && { cover: dto.cover }),
      },
      select: {
        id: true,
        username: true,
        email: true,
        emailVerified: true,
        displayName: true,
        bio: true,
        location: true,
        job: true,
        website: true,
        img: true,
        cover: true,
      },
    });
  }

  async getSavedPosts(userId: string, cursor: number) {
    const include = this.postInclude(userId);
    const blockedIds = [...(await this.blockService.getAllBlockedPeerIds(userId))];
    // The saved row stays when the post is deleted or a block is made later. The list leaves it
    // out, and the count uses the same filter, so `hasMore` never promises an empty page.
    const where = {
      userId,
      post: { deletedAt: null, ...(blockedIds.length ? { userId: { notIn: blockedIds } } : {}) },
    };
    const [rows, total] = await Promise.all([
      this.prisma.savedPosts.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (cursor - 1) * POST_LIMIT,
        take: POST_LIMIT,
        include: { post: { include: { rePost: { include }, ...include } } },
      }),
      this.prisma.savedPosts.count({ where }),
    ]);
    const hasMore = cursor * POST_LIMIT < total;
    return { posts: rows.map((r) => r.post), hasMore, nextCursor: hasMore ? cursor + 1 : null };
  }

  /**
   * Who may be suggested to `userId`: not themselves, nobody they already follow, no blocked
   * peers (either direction), and no banned accounts (finding T9).
   */
  private async suggestionExclusions(userId: string) {
    const [followed, blocked] = await Promise.all([
      this.prisma.follow.findMany({ where: { followerId: userId }, select: { followingId: true } }),
      this.blockService.getAllBlockedPeerIds(userId),
    ]);
    const followedIds = followed.map((f) => f.followingId);
    return { followedIds, excludeIds: [userId, ...followedIds, ...blocked] };
  }

  // Schema naming: on `User`, `followings` are the Follow rows where this user is the one being
  // followed, so `_count.followings` is the number of FOLLOWERS. `followers` is the opposite
  // (accounts this user follows). Ranking by `followers` was the bug (finding T8).
  private static readonly MOST_FOLLOWED = [{ followings: { _count: 'desc' as const } }, { id: 'asc' as const }];

  async getRecommendations(userId: string) {
    const { followedIds, excludeIds } = await this.suggestionExclusions(userId);

    // Friends-of-friends first; fall back to popular users if < 3
    const fof = await this.prisma.user.findMany({
      where: {
        id: { notIn: excludeIds },
        banned: false,
        followings: { some: { followerId: { in: followedIds } } },
      },
      take: 3,
      select: { id: true, displayName: true, username: true, img: true },
      orderBy: UsersService.MOST_FOLLOWED,
    });

    if (fof.length >= 3) return fof;

    const existing = fof.map((u) => u.id);
    const others = await this.prisma.user.findMany({
      where: { id: { notIn: [...excludeIds, ...existing] }, banned: false },
      take: 3 - fof.length,
      select: { id: true, displayName: true, username: true, img: true },
      orderBy: UsersService.MOST_FOLLOWED,
    });

    return [...fof, ...others];
  }

  async getConnectUsers(userId: string, cursor: number) {
    const PAGE = 12;
    const { followedIds, excludeIds } = await this.suggestionExclusions(userId);

    const where = { id: { notIn: excludeIds }, banned: false };

    // Friends-of-friends come first (users that someone I follow is following)
    const fofIds = new Set(
      (
        await this.prisma.user.findMany({
          where: { ...where, followings: { some: { followerId: { in: followedIds } } } },
          select: { id: true },
        })
      ).map((u) => u.id),
    );

    // Build ordered list: fof first, then the rest, each by follower count
    const ordered = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        displayName: true,
        username: true,
        img: true,
        bio: true,
        _count: { select: { followings: true } },
      },
      orderBy: UsersService.MOST_FOLLOWED,
    });

    // Re-sort: fof IDs bubble to top
    const sorted = [
      ...ordered.filter((u) => fofIds.has(u.id)),
      ...ordered.filter((u) => !fofIds.has(u.id)),
    ];

    const total = sorted.length;
    const page = sorted.slice((cursor - 1) * PAGE, cursor * PAGE).map((u) => ({
      id: u.id,
      displayName: u.displayName,
      username: u.username,
      img: u.img,
      bio: u.bio,
      // The UI shows `_count.followers` as "N followers", so keep that name for the real count.
      _count: { followers: u._count.followings },
    }));

    return { users: page, hasMore: cursor * PAGE < total };
  }
}
