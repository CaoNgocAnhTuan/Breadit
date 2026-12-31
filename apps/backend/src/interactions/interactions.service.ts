import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { POST_DESC_MAX, isTooLong } from '../common/limits';
import { canSeePost } from '../posts/visibility';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * The post must exist, not be soft-deleted, and be visible to the viewer: a post that waits for
   * approval (R2) is open only to its author, the community owner and the mods. Returns its author id.
   */
  private async assertPostLive(postId: number, viewerId: string): Promise<{ userId: string }> {
    const post = await this.prisma.post.findFirst({
      where: { id: postId, deletedAt: null },
      select: { userId: true, communityId: true, isApproved: true },
    });
    if (!post || !(await canSeePost(this.prisma, post, viewerId))) {
      throw new NotFoundException('Post not found');
    }
    return post;
  }

  // T6: in each toggle the first read only chooses between add and remove. Another request can write between the two,
  // so no write may fail on that: an insert skips a row that is there, and a delete takes the pair, not one id.
  async toggleLike(userId: string, postId: number) {
    const post = await this.assertPostLive(postId, userId);
    const existing = await this.prisma.like.findFirst({ where: { userId, postId } });

    if (existing) {
      await this.prisma.like.deleteMany({ where: { userId, postId } });
    } else {
      const added = await this.prisma.like.createMany({ data: [{ userId, postId }], skipDuplicates: true });
      // 0 rows: another request was first, and it sends the notification.
      if (added.count > 0) void this.notificationsService.emit('LIKE', userId, post.userId, postId);
    }

    const count = await this.prisma.like.count({ where: { postId } });
    return { liked: !existing, count };
  }

  async toggleSave(userId: string, postId: number) {
    await this.assertPostLive(postId, userId);
    const existing = await this.prisma.savedPosts.findFirst({
      where: { userId, postId },
    });

    if (existing) {
      await this.prisma.savedPosts.deleteMany({ where: { userId, postId } });
    } else {
      await this.prisma.savedPosts.createMany({ data: [{ userId, postId }], skipDuplicates: true });
    }

    return { saved: !existing };
  }

  async toggleRepost(userId: string, postId: number, desc?: string) {
    // Text that is only spaces is a plain repost, not a quote.
    const quote = desc && desc.trim() ? desc : undefined;
    if (isTooLong(quote, POST_DESC_MAX)) {
      throw new BadRequestException(`Text is too long (max ${POST_DESC_MAX} characters)`);
    }
    const originalPost = await this.assertPostLive(postId, userId);

    if (quote) {
      await this.prisma.post.create({
        data: { userId, rePostId: postId, desc: quote },
      });
      void this.notificationsService.emit('REPOST', userId, originalPost.userId, postId);
      const count = await this.prisma.post.count({
        where: { rePostId: postId, deletedAt: null },
      });
      return { reposted: true, count };
    }

    const existing = await this.prisma.post.findFirst({
      where: { userId, rePostId: postId, desc: null, parentPostId: null, deletedAt: null },
    });

    if (existing) {
      await this.prisma.post.update({
        where: { id: existing.id },
        data: { deletedAt: new Date() },
      });
    } else {
      // The unique index on plain reposts is what makes this skip a second one.
      const added = await this.prisma.post.createMany({ data: [{ userId, rePostId: postId }], skipDuplicates: true });
      if (added.count > 0) void this.notificationsService.emit('REPOST', userId, originalPost.userId, postId);
    }

    const count = await this.prisma.post.count({
      where: { rePostId: postId, deletedAt: null },
    });
    return { reposted: !existing, count };
  }
}
