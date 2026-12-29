import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { client, createTestApp } from './helpers/app';
import { closePrisma, createUserWithCookie, prisma, uniq } from './helpers/factory';

type U = Awaited<ReturnType<typeof createUserWithCookie>>;

/** Task p10-frontend-fixes (FE-F5, FE-S3): the Bookmarks list and the page size of the profile tabs. */
describe('saved posts and page sizes', () => {
  let app: NestFastifyApplication;
  const as = (u: U) => client(app, u.cookie);
  const BASE = Date.parse('2026-01-01T00:00:00Z');

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closePrisma();
  });

  /** `count` posts of one author, each one second newer than the one before. */
  async function makePosts(author: U, count: number): Promise<number[]> {
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const post = await prisma().post.create({
        data: { userId: author.user.id, desc: `post ${i}`, createdAt: new Date(BASE + i * 1000) },
      });
      ids.push(post.id);
    }
    return ids;
  }

  /** Saves the posts in the given order, one second apart, so the last one is the newest save. */
  async function save(reader: U, postIds: number[]) {
    for (const [i, postId] of postIds.entries()) {
      await prisma().savedPosts.create({
        data: { userId: reader.user.id, postId, createdAt: new Date(BASE + 3_600_000 + i * 1000) },
      });
    }
  }

  const savedPage = async (reader: U, cursor: number) => {
    const res = await as(reader).get(`/api/users/me/saved?cursor=${cursor}`);
    expect(res.status).toBe(200);
    return res.body as { posts: Array<{ id: number }>; hasMore: boolean; nextCursor: number | null };
  };

  const idsOf = (page: { posts: Array<{ id: number }> }) => page.posts.map((p) => p.id);

  it('TC1: the pages give every live saved post once, newest save first', async () => {
    const reader = await createUserWithCookie({ username: uniq('tc1reader') });
    const author = await createUserWithCookie({ username: uniq('tc1author') });
    const posts = await makePosts(author, 12);
    // Not the order in which the posts were written, so the list cannot be right by accident.
    const order = [3, 0, 11, 7, 1, 9, 5, 2, 10, 4, 8, 6].map((i) => posts[i]);
    await save(reader, order);
    const gone = posts[5];
    expect((await as(author).delete(`/api/posts/${gone}`)).status).toBe(200);

    const seen: number[] = [];
    let cursor = 1;
    for (let n = 0; n < 12; n++) {
      const page = await savedPage(reader, cursor);
      seen.push(...idsOf(page));
      if (page.nextCursor === null) break;
      expect(typeof page.nextCursor).toBe('number');
      cursor = page.nextCursor;
    }

    expect(seen).toEqual([...order].reverse().filter((id) => id !== gone));
  });

  it('TC2: 10 posts per page, and the counts leave a deleted post out', async () => {
    const reader = await createUserWithCookie({ username: uniq('tc2reader') });
    const author = await createUserWithCookie({ username: uniq('tc2author') });
    const posts = await makePosts(author, 12);
    await save(reader, posts.slice(0, 11));
    expect((await as(author).delete(`/api/posts/${posts[0]}`)).status).toBe(200);

    // 10 live posts are exactly one page: the deleted one must not promise a second.
    const only = await savedPage(reader, 1);
    expect(only.posts).toHaveLength(10);
    expect(only.hasMore).toBe(false);
    expect(only.nextCursor).toBeNull();

    await save(reader, [posts[11]]);
    const first = await savedPage(reader, 1);
    expect(first.posts).toHaveLength(10);
    expect(first.hasMore).toBe(true);
    expect(first.nextCursor).toBe(2);
    const last = await savedPage(reader, 2);
    expect(last.posts).toHaveLength(1);
    expect(last.hasMore).toBe(false);
    expect(last.nextCursor).toBeNull();
  });

  it.each([
    ['the reader blocked the author', true],
    ['the author blocked the reader', false],
  ])('TC3: a saved post is hidden while %s', async (_label, readerBlocks) => {
    const reader = await createUserWithCookie({ username: uniq('tc3reader') });
    const author = await createUserWithCookie({ username: uniq('tc3author') });
    const other = await createUserWithCookie({ username: uniq('tc3other') });
    const [hidden] = await makePosts(author, 1);
    const [kept] = await makePosts(other, 1);
    await save(reader, [hidden, kept]);
    const toggle = () =>
      readerBlocks
        ? as(reader).post(`/api/users/${author.user.id}/block`)
        : as(author).post(`/api/users/${reader.user.id}/block`);

    expect(idsOf(await savedPage(reader, 1))).toEqual([kept, hidden]);
    expect((await toggle()).body).toEqual({ blocked: true });
    expect(idsOf(await savedPage(reader, 1))).toEqual([kept]);
    expect((await toggle()).body).toEqual({ blocked: false });
    expect(idsOf(await savedPage(reader, 1))).toEqual([kept, hidden]);
  });

  it('TC4: a profile tab has 10 posts per page', async () => {
    const author = await createUserWithCookie({ username: uniq('tc4author') });
    const posts = await makePosts(author, 12);
    const url = `/api/users/${author.user.username}/posts?tab=posts`;

    const first = (await as(author).get(`${url}&cursor=1`)).body;
    expect(idsOf(first)).toEqual([...posts].reverse().slice(0, 10));
    expect(first.hasMore).toBe(true);
    expect(first.nextCursor).toBe(2);

    const second = (await as(author).get(`${url}&cursor=2`)).body;
    expect(idsOf(second)).toEqual([posts[1], posts[0]]);
    expect(second.hasMore).toBe(false);
    expect(second.nextCursor).toBeNull();
  });
});
