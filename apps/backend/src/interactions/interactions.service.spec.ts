import { InteractionsService } from './interactions.service';

/**
 * Prisma and the notifications are replaced by simple mocks. `existing` is the row the first read of a toggle finds
 * (null: there is none yet).
 */
function setup(existing: { id: number } | null = null) {
  const table = () => ({
    findFirst: jest.fn().mockResolvedValue(existing),
    create: jest.fn().mockResolvedValue({}),
    createMany: jest.fn().mockResolvedValue({ count: 1 }),
    delete: jest.fn().mockResolvedValue({}),
    deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    count: jest.fn().mockResolvedValue(1),
  });
  const post = {
    ...table(),
    // A toggle reads the post itself first. A repost then looks for the user's repost row (`rePostId` in the filter).
    findFirst: jest.fn(async ({ where }: { where: { rePostId?: number } }) =>
      where.rePostId === undefined ? { userId: 'author', communityId: null, isApproved: true } : existing,
    ),
    update: jest.fn().mockResolvedValue({}),
  };
  const prisma = { post, like: table(), savedPosts: table() };
  const notifications = { emit: jest.fn() };
  const service = new InteractionsService(prisma as any, notifications as any);
  return { service, prisma, notifications };
}

describe('InteractionsService: a toggle with no row (TC1)', () => {
  it('like: one insert that skips duplicates, then one notification', async () => {
    const { service, prisma, notifications } = setup();
    await expect(service.toggleLike('u1', 7)).resolves.toEqual({ liked: true, count: 1 });
    expect(prisma.like.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u1', postId: 7 }], skipDuplicates: true });
    expect(prisma.like.create).not.toHaveBeenCalled();
    expect(notifications.emit).toHaveBeenCalledTimes(1);
    expect(notifications.emit).toHaveBeenCalledWith('LIKE', 'u1', 'author', 7);
  });

  it('save: one insert that skips duplicates', async () => {
    const { service, prisma, notifications } = setup();
    await expect(service.toggleSave('u1', 7)).resolves.toEqual({ saved: true });
    expect(prisma.savedPosts.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u1', postId: 7 }], skipDuplicates: true });
    expect(prisma.savedPosts.create).not.toHaveBeenCalled();
    expect(notifications.emit).not.toHaveBeenCalled();
  });

  it('plain repost: one insert that skips duplicates, then one notification', async () => {
    const { service, prisma, notifications } = setup();
    await expect(service.toggleRepost('u1', 7)).resolves.toEqual({ reposted: true, count: 1 });
    expect(prisma.post.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u1', rePostId: 7 }], skipDuplicates: true });
    expect(prisma.post.create).not.toHaveBeenCalled();
    expect(notifications.emit).toHaveBeenCalledTimes(1);
    expect(notifications.emit).toHaveBeenCalledWith('REPOST', 'u1', 'author', 7);
  });
});

describe('InteractionsService: another request made the row first (TC2)', () => {
  it('like: the answer is still true, and there is no notification', async () => {
    const { service, prisma, notifications } = setup();
    prisma.like.createMany.mockResolvedValue({ count: 0 });
    await expect(service.toggleLike('u1', 7)).resolves.toEqual({ liked: true, count: 1 });
    expect(notifications.emit).not.toHaveBeenCalled();
  });

  it('save: the answer is still true', async () => {
    const { service, prisma } = setup();
    prisma.savedPosts.createMany.mockResolvedValue({ count: 0 });
    await expect(service.toggleSave('u1', 7)).resolves.toEqual({ saved: true });
  });

  it('plain repost: the answer is still true, and there is no notification', async () => {
    const { service, prisma, notifications } = setup();
    prisma.post.createMany.mockResolvedValue({ count: 0 });
    await expect(service.toggleRepost('u1', 7)).resolves.toEqual({ reposted: true, count: 1 });
    expect(notifications.emit).not.toHaveBeenCalled();
  });
});

describe('InteractionsService: removing (TC3)', () => {
  it('unlike removes by the pair, and a row that is already gone is not an error', async () => {
    const { service, prisma, notifications } = setup({ id: 3 });
    // Another request was first: there is nothing left to delete. A delete by id would throw here.
    prisma.like.delete.mockRejectedValue(new Error('P2025: record to delete does not exist'));
    prisma.like.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.toggleLike('u1', 7)).resolves.toEqual({ liked: false, count: 1 });
    expect(prisma.like.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', postId: 7 } });
    expect(notifications.emit).not.toHaveBeenCalled();
  });

  it('unsave removes by the pair, and a row that is already gone is not an error', async () => {
    const { service, prisma } = setup({ id: 3 });
    prisma.savedPosts.delete.mockRejectedValue(new Error('P2025: record to delete does not exist'));
    prisma.savedPosts.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.toggleSave('u1', 7)).resolves.toEqual({ saved: false });
    expect(prisma.savedPosts.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', postId: 7 } });
  });
});

describe('InteractionsService: a quote repost (TC4)', () => {
  it('makes a row and a notification each time', async () => {
    const { service, prisma, notifications } = setup({ id: 3 });
    await service.toggleRepost('u1', 7, 'first');
    await service.toggleRepost('u1', 7, 'second');
    expect(prisma.post.create.mock.calls).toEqual([
      [{ data: { userId: 'u1', rePostId: 7, desc: 'first' } }],
      [{ data: { userId: 'u1', rePostId: 7, desc: 'second' } }],
    ]);
    expect(prisma.post.createMany).not.toHaveBeenCalled();
    expect(prisma.post.update).not.toHaveBeenCalled();
    expect(notifications.emit).toHaveBeenCalledTimes(2);
  });
});
