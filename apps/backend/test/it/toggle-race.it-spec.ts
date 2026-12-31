import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { client, createTestApp } from './helpers/app';
import { closePrisma, createUser, createUserWithCookie, prisma, uniq } from './helpers/factory';

// T6 (task t6-unique-likes-follows): requests that arrive at the same moment must not store a like, save, plain repost
// or follow twice, and must not fail. TC6 and TC7 send them in many rounds, because one round can pass by luck.

type U = Awaited<ReturnType<typeof createUserWithCookie>>;

const ROUNDS = 20;
const PARALLEL = 6;
// Its own address, so the many requests of this file do not count against the rate limit of the other files.
const IP = '10.44.0.6';

/** One toggle of `me` on a post or a user: its route and its rows. */
interface Toggle {
  name: string;
  url: string;
  rows: () => Promise<number>;
  add: () => Promise<unknown>;
  clear: () => Promise<unknown>;
}

describe('T6: parallel requests on the toggles', () => {
  let app: NestFastifyApplication;
  let me: U;
  let authorId: string;
  const as = (u: U) => client(app, u.cookie, IP);

  const newPost = () => prisma().post.create({ data: { userId: authorId, desc: 'race target' } });

  function likeOf(postId: number): Toggle {
    const pair = { userId: me.user.id, postId };
    return {
      name: 'like',
      url: `/api/posts/${postId}/like`,
      rows: () => prisma().like.count({ where: pair }),
      add: () => prisma().like.create({ data: pair }),
      clear: () => prisma().like.deleteMany({ where: pair }),
    };
  }

  function saveOf(postId: number): Toggle {
    const pair = { userId: me.user.id, postId };
    return {
      name: 'save',
      url: `/api/posts/${postId}/save`,
      rows: () => prisma().savedPosts.count({ where: pair }),
      add: () => prisma().savedPosts.create({ data: pair }),
      clear: () => prisma().savedPosts.deleteMany({ where: pair }),
    };
  }

  /** A plain repost is a live `Post` row with no text. An undo only marks it deleted. */
  function repostOf(postId: number): Toggle {
    const pair = { userId: me.user.id, rePostId: postId };
    return {
      name: 'plain repost',
      url: `/api/posts/${postId}/repost`,
      rows: () => prisma().post.count({ where: { ...pair, desc: null, parentPostId: null, deletedAt: null } }),
      add: () => prisma().post.create({ data: pair }),
      clear: () => prisma().post.deleteMany({ where: pair }),
    };
  }

  function followOf(followingId: string): Toggle {
    const pair = { followerId: me.user.id, followingId };
    return {
      name: 'follow',
      url: `/api/users/${followingId}/follow`,
      rows: () => prisma().follow.count({ where: pair }),
      add: () => prisma().follow.create({ data: pair }),
      clear: () => prisma().follow.deleteMany({ where: pair }),
    };
  }

  const TOGGLES = ['like', 'save', 'plain repost', 'follow'] as const;

  async function toggle(name: (typeof TOGGLES)[number]): Promise<Toggle> {
    if (name === 'follow') return followOf((await createUser({ username: uniq('target') })).id);
    const post = await newPost();
    return { like: likeOf, save: saveOf, 'plain repost': repostOf }[name](post.id);
  }

  /** `PARALLEL` requests at the same moment. Returns their status codes. */
  async function atOnce(t: Toggle): Promise<number[]> {
    const all = await Promise.all(Array.from({ length: PARALLEL }, () => as(me).post(t.url)));
    return all.map((r) => r.status);
  }

  const distinct = (list: number[]) => [...new Set(list)].sort((a, b) => a - b);

  beforeAll(async () => {
    app = await createTestApp();
    me = await createUserWithCookie({ username: uniq('racer') });
    authorId = (await createUser({ username: uniq('raced') })).id;
  });

  afterAll(async () => {
    await app.close();
    await closePrisma();
  });

  it.each(TOGGLES)('TC6, %s: parallel clicks leave at most one row, and one more click removes it', async (name) => {
    const t = await toggle(name);
    const statuses: number[] = [];
    const rowsAfterOneClick: number[] = [];
    let extraRows = 0; // rows beyond the first one, added up over the rounds
    for (let round = 0; round < ROUNDS; round++) {
      await t.clear();
      statuses.push(...(await atOnce(t)));
      const rows = await t.rows();
      extraRows += Math.max(0, rows - 1);
      if (rows === 0) await t.add();
      statuses.push((await as(me).post(t.url)).status);
      rowsAfterOneClick.push(await t.rows());
    }
    expect({ statuses: distinct(statuses), extraRows, rowsAfterOneClick: distinct(rowsAfterOneClick) }).toEqual({
      statuses: [200],
      extraRows: 0,
      rowsAfterOneClick: [0],
    });
  });

  it.each(['like', 'follow'] as const)('TC7, %s: parallel clicks with one row stored all answer 200', async (name) => {
    const t = await toggle(name);
    const statuses: number[] = [];
    let extraRows = 0;
    for (let round = 0; round < ROUNDS; round++) {
      await t.clear();
      await t.add();
      statuses.push(...(await atOnce(t)));
      extraRows += Math.max(0, (await t.rows()) - 1);
    }
    expect({ statuses: distinct(statuses), extraRows }).toEqual({ statuses: [200], extraRows: 0 });
  });

  describe('TC8: the rules of the database', () => {
    it.each(['like', 'save', 'plain repost', 'follow'] as const)('refuses a second %s', async (name) => {
      const t = await toggle(name);
      await t.add();
      await expect(t.add()).rejects.toMatchObject({ code: 'P2002' });
      expect(await t.rows()).toBe(1);
    });

    it('refuses to follow yourself', async () => {
      const self = followOf(me.user.id);
      await expect(self.add()).rejects.toThrow(/Follow_no_self_follow/);
      expect(await self.rows()).toBe(0);
    });

    it('allows two quotes of one post, and a new plain repost after an undo', async () => {
      const { id } = await newPost();
      const data = { userId: me.user.id, rePostId: id };
      await prisma().post.create({ data: { ...data, desc: 'quote' } });
      await prisma().post.create({ data: { ...data, desc: 'quote' } });
      await prisma().post.create({ data: { ...data, deletedAt: new Date() } }); // an undone plain repost
      await prisma().post.create({ data });
      expect(await prisma().post.count({ where: data })).toBe(4);
    });
  });

  it('TC9: a plain repost sent as a new post is 409 when there is one already', async () => {
    const { id } = await newPost();
    const t = repostOf(id);
    const send = () => as(me).form('POST', '/api/posts', { rePostId: String(id) });

    expect((await send()).status).toBe(201);
    const second = await send();
    expect({ status: second.status, message: second.body.message, rows: await t.rows() }).toEqual({
      status: 409,
      message: 'Already exists',
      rows: 1,
    });
  });
});
