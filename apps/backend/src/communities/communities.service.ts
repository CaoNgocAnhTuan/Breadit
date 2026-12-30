import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UploadsService, type BufferedFile } from '../uploads/uploads.service';
import { CacheService } from '../cache/cache.service';
import { CreateCommunityDto, UpdateCommunityDto } from './dto/community.dto';
import { CommunityRole } from '@prisma/client';

// At most this many communities in the list of suggested ones.
const SUGGESTED_MAX = 20;

// What a row of the list of communities needs.
const LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  img: true,
  description: true,
  _count: { select: { members: true } },
} as const;

@Injectable()
export class CommunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly uploadsService: UploadsService,
    private readonly cache: CacheService,
  ) {}

  async create(userId: string, dto: CreateCommunityDto) {
    const existing = await this.prisma.community.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) throw new ConflictException('Community slug already exists');

    return this.prisma.community.create({
      data: {
        ...dto,
        members: {
          create: {
            userId,
            role: CommunityRole.OWNER,
          },
        },
      },
    });
  }

  async findAll(q?: string, userId?: string) {
    let bannedCommunityIds: number[] = [];
    if (userId) {
      const bans = await this.prisma.communityBannedUser.findMany({
        where: { userId },
        select: { communityId: true },
      });
      bannedCommunityIds = bans.map((b) => b.communityId);
    }

    return this.prisma.community.findMany({
      where: {
        ...(bannedCommunityIds.length ? { id: { notIn: bannedCommunityIds } } : {}),
        ...(q ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { slug: { contains: q, mode: 'insensitive' } },
          ],
        } : {}),
      },
      include: {
        _count: { select: { members: true } },
      },
      take: 20,
    });
  }

  /**
   * The communities of a user in two groups (task p10-compose-format). `suggested` is a plain sort for a list: not
   * joined and not banned, first the ones with most people that the user follows, then the ones with most members, then
   * the smaller id. It is not part of the ranking of the thesis.
   */
  async findMine(userId: string) {
    const [memberships, bans, follows] = await Promise.all([
      this.prisma.communityMember.findMany({ where: { userId }, select: { communityId: true, role: true } }),
      this.prisma.communityBannedUser.findMany({ where: { userId }, select: { communityId: true } }),
      // A block removes the follows between the two, so a blocked user is not counted.
      this.prisma.follow.findMany({ where: { followerId: userId }, select: { followingId: true } }),
    ]);
    const roles = new Map(memberships.map((m) => [m.communityId, m.role]));
    const excluded = [...roles.keys(), ...bans.map((b) => b.communityId)];

    // How many of the people that the user follows are in each community. A member is stored once, so a follow that is
    // stored twice does not count twice.
    const followeeCounts = await this.prisma.communityMember.groupBy({
      by: ['communityId'],
      where: { userId: { in: follows.map((f) => f.followingId) } },
      _count: { _all: true },
    });
    const followees = new Map(followeeCounts.map((r) => [r.communityId, r._count._all]));

    // The best ones are among those with a followee and the largest ones, so the rest are never loaded.
    const [joined, withFollowees, largest] = await Promise.all([
      this.prisma.community.findMany({
        where: { id: { in: [...roles.keys()] } },
        select: LIST_SELECT,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.community.findMany({
        where: { id: { in: [...followees.keys()], notIn: excluded } },
        select: LIST_SELECT,
      }),
      this.prisma.community.findMany({
        where: { id: { notIn: excluded } },
        select: LIST_SELECT,
        orderBy: [{ members: { _count: 'desc' } }, { id: 'asc' }],
        take: SUGGESTED_MAX,
      }),
    ]);

    const row = ({ _count, ...c }: (typeof joined)[number]) => ({
      ...c,
      role: roles.get(c.id) ?? null,
      membersCount: _count.members,
      followees: followees.get(c.id) ?? 0,
    });
    const suggested = [...new Map([...withFollowees, ...largest].map((c) => [c.id, row(c)])).values()]
      .sort((a, b) => b.followees - a.followees || b.membersCount - a.membersCount || a.id - b.id)
      .slice(0, SUGGESTED_MAX);

    return { joined: joined.map(row), suggested };
  }

  async findBySlug(slug: string, userId?: string) {
    const community = await this.prisma.community.findUnique({
      where: { slug },
      include: {
        rules: true,
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, img: true } },
          },
          orderBy: { role: 'asc' },
        },
        _count: {
          select: {
            members: true,
            posts: { where: { isApproved: true, deletedAt: null } },
          },
        },
      },
    });

    if (!community) throw new NotFoundException('Community not found');

    let membership: any = null;
    let isBanned = false;
    if (userId) {
      [membership] = await Promise.all([
        this.prisma.communityMember.findUnique({
          where: { userId_communityId: { userId, communityId: community.id } },
        }),
      ]);
      const ban = await this.prisma.communityBannedUser.findUnique({
        where: { userId_communityId: { userId, communityId: community.id } },
      });
      isBanned = !!ban;
    }

    return { ...community, membership, isBanned };
  }

  async deleteCommunity(userId: string, communityId: number) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    if (!member || member.role !== CommunityRole.OWNER) {
      throw new ForbiddenException('Only the community owner can delete it');
    }

    // B6: the former members are read inside the transaction, so the list is the one that was deleted.
    const memberIds = await this.prisma.$transaction(async (tx) => {
      const members = await tx.communityMember.findMany({ where: { communityId }, select: { userId: true } });
      await tx.post.updateMany({
        where: { communityId },
        data: { communityId: null, deletedAt: new Date() },
      });
      await tx.communityBannedUser.deleteMany({ where: { communityId } });
      await tx.communityRule.deleteMany({ where: { communityId } });
      await tx.communityMember.deleteMany({ where: { communityId } });
      await tx.community.delete({ where: { id: communityId } });
      return members.map((m) => m.userId);
    });
    for (const id of memberIds) {
      // Community membership graph changed.
      await this.cache.del('graph:communities', [id]);
      await this.cache.incrNumber('v:user', [id]);
    }

    return { success: true };
  }

  async join(userId: string, communityId: number) {
    const community = await this.prisma.community.findUnique({ where: { id: communityId } });
    if (!community) throw new NotFoundException('Community not found');

    const ban = await this.prisma.communityBannedUser.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    if (ban) throw new ForbiddenException('You are banned from this community');

    const existing = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (existing) {
      if (existing.role === CommunityRole.OWNER) {
        throw new ForbiddenException('Owners cannot leave their community');
      }
      await this.prisma.communityMember.delete({
        where: { userId_communityId: { userId, communityId } },
      });
      // Community membership graph changed.
      await this.cache.del('graph:communities', [userId]);
      await this.cache.incrNumber('v:user', [userId]);
      return { joined: false };
    }

    await this.prisma.communityMember.create({
      data: { userId, communityId, role: CommunityRole.MEMBER },
    });
    // Community membership graph changed.
    await this.cache.del('graph:communities', [userId]);
    await this.cache.incrNumber('v:user', [userId]);
    return { joined: true };
  }

  async update(userId: string, communityId: number, dto: UpdateCommunityDto) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can update community settings');
    }

    return this.prisma.community.update({
      where: { id: communityId },
      data: dto,
    });
  }

  async updateImages(
    userId: string,
    communityId: number,
    files: { avatar?: BufferedFile; cover?: BufferedFile },
  ) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can update community images');
    }

    const community = await this.prisma.community.findUnique({
      where: { id: communityId },
    });
    if (!community) throw new NotFoundException('Community not found');

    const updateData: { img?: string; cover?: string } = {};

    if (files.avatar) {
      // Delete old avatar if exists
      if (community.img) {
        await this.uploadsService.deleteFile(community.img);
      }
      updateData.img = await this.uploadsService.saveFile(files.avatar, 'square');
    }

    if (files.cover) {
      // Delete old cover if exists
      if (community.cover) {
        await this.uploadsService.deleteFile(community.cover);
      }
      updateData.cover = await this.uploadsService.saveFile(files.cover, 'wide');
    }

    if (Object.keys(updateData).length === 0) {
      return community;
    }

    return this.prisma.community.update({
      where: { id: communityId },
      data: updateData,
    });
  }

  async addRule(userId: string, communityId: number, title: string, description?: string) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can manage rules');
    }

    return this.prisma.communityRule.create({
      data: { communityId, title, description },
    });
  }

  async removeRule(userId: string, communityId: number, ruleId: number) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can manage rules');
    }

    const rule = await this.prisma.communityRule.findUnique({ where: { id: ruleId } });
    if (!rule || rule.communityId !== communityId) throw new NotFoundException('Rule not found');

    await this.prisma.communityRule.delete({ where: { id: ruleId } });
    return { success: true };
  }

  async banUser(userId: string, communityId: number, targetUserId: string, reason?: string) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can ban users');
    }

    // Check if target is owner
    const targetMember = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId: targetUserId, communityId } },
    });
    if (targetMember?.role === CommunityRole.OWNER) {
      throw new ForbiddenException('Cannot ban the community owner');
    }

    await this.prisma.$transaction([
      this.prisma.communityBannedUser.upsert({
        where: { userId_communityId: { userId: targetUserId, communityId } },
        create: { userId: targetUserId, communityId, reason },
        update: { reason },
      }),
      this.prisma.communityMember.deleteMany({
        where: { userId: targetUserId, communityId },
      }),
    ]);
    // B6: the target left the community, so their community graph and feed version change (as in `join`).
    await this.cache.del('graph:communities', [targetUserId]);
    await this.cache.incrNumber('v:user', [targetUserId]);

    return { success: true };
  }

  async getBannedUsers(userId: string, communityId: number) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can view banned users');
    }

    return this.prisma.communityBannedUser.findMany({
      where: { communityId },
      include: {
        user: { select: { id: true, username: true, displayName: true, img: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async unbanUser(userId: string, communityId: number, targetUserId: string) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can unban users');
    }

    await this.prisma.communityBannedUser.delete({
      where: { userId_communityId: { userId: targetUserId, communityId } },
    });
    return { success: true };
  }

  async promoteMember(userId: string, communityId: number, targetUserId: string, role: CommunityRole) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || member.role !== CommunityRole.OWNER) {
      throw new ForbiddenException('Only owners can promote members');
    }

    if (role === CommunityRole.OWNER) {
      throw new ForbiddenException('Use transferOwnership to change owner');
    }

    const targetMember = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId: targetUserId, communityId } },
    });
    if (!targetMember) throw new NotFoundException('User is not a member of this community');

    await this.prisma.communityMember.update({
      where: { userId_communityId: { userId: targetUserId, communityId } },
      data: { role },
    });

    return { success: true };
  }

  async transferOwnership(userId: string, communityId: number, newOwnerId: string) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || member.role !== CommunityRole.OWNER) {
      throw new ForbiddenException('Only owners can transfer ownership');
    }

    const newOwnerMember = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId: newOwnerId, communityId } },
    });
    if (!newOwnerMember) throw new NotFoundException('New owner is not a member of this community');

    await this.prisma.$transaction([
      this.prisma.communityMember.update({
        where: { userId_communityId: { userId, communityId } },
        data: { role: CommunityRole.MOD },
      }),
      this.prisma.communityMember.update({
        where: { userId_communityId: { userId: newOwnerId, communityId } },
        data: { role: CommunityRole.OWNER },
      }),
    ]);

    return { success: true };
  }

  async moderatePost(userId: string, communityId: number, postId: number, action: 'APPROVE' | 'REMOVE') {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });

    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can moderate posts');
    }

    const post = await this.prisma.post.findFirst({ where: { id: postId, communityId } });
    if (!post) throw new NotFoundException('Post not found in this community');

    if (action === 'APPROVE') {
      // V3: a given `updatedAt` is kept, so an approved post does not look edited ("(edited)" in Post.tsx).
      await this.prisma.post.update({ where: { id: postId }, data: { isApproved: true, updatedAt: post.updatedAt } });

      // V4: the community feed is cached under the viewer's `v:user`. Bump the two who act (a Set: one bump if the
      // approver is the author). Other members see the post when their cached page ends (10 s, the T3 rule).
      await Promise.all([...new Set([userId, post.userId])].map((id) => this.cache.incrNumber('v:user', [id])));

      // Notify all community members (except the post author) about the new post
      const communityMembers = await this.prisma.communityMember.findMany({
        where: { communityId },
        select: { userId: true },
      });
      void Promise.all(
        communityMembers
          .filter((m) => m.userId !== post.userId)
          .map((m) => this.notificationsService.emit('COMMUNITY_NEW_POST', post.userId, m.userId, postId)),
      );
    } else if (action === 'REMOVE') {
      await this.prisma.post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
    } else {
      // B1: the DTO already refuses this. A direct call must never delete a post by mistake.
      throw new BadRequestException('Action must be APPROVE or REMOVE');
    }

    return { success: true };
  }

  async getPendingPosts(userId: string, communityId: number) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    if (!member || (member.role !== CommunityRole.OWNER && member.role !== CommunityRole.MOD)) {
      throw new ForbiddenException('Only owners and mods can view pending posts');
    }

    return this.prisma.post.findMany({
      where: { communityId, isApproved: false, deletedAt: null },
      include: {
        user: { select: { username: true, displayName: true, img: true } },
        media: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
