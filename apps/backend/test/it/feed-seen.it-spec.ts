import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Prisma } from '@prisma/client';
import { RedisService } from '../../src/redis/redis.service';
import { client, createTestApp, type Res } from './helpers/app';
import { closePrisma, createUser, createUserWithCookie, prisma, uniq } from './helpers/factory';

// TC1 to TC5 (task p10-compose-format): the option `seen` leaves posts out of a feed, after the ranking.
// TC6 is at the end: the joined and the suggested communities of a user.
// The page cache is on for this file (the other IT files turn it off), so TC4 and TC5 see what a user sees.
process.env.REDIS_HTTP_CACHE_ENABLED = 'true';

type U = Awaited<ReturnType<typeof createUserWithCookie>>;

const HOUR = 3600;
const DAY = 86400;
const ALGOS = ['chrono', 'engagement', 'social'] as const;
const TIME_FEEDS = [
  ['For you', ''],
  ['Following', 'feed=following'],
  ['Communities', 'feed=communities'],
] as const;
// Its own address, so the requests of this file do not count against the rate limit of the other files.
const IP = '10.44.0.1';

const sec = (s: number) => new Date(s * 1000);
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 1000;
const nowSec = () => Math.floor(Date.now() / 1000);
const ids = (res: Res): number[] => res.body.posts.map((p: { id: number }) => p.id);

function mkPost(userId: string, createdSec: number, extra: Partial<Prisma.PostUncheckedCreateInput> = {}) {
  return prisma().post.create({ data: { userId, desc: 'it post', createdAt: sec(createdSec), ...extra } });
}

function follow(followerId: string, followingId: string, createdSec: number) {
  return prisma().follow.create({ data: { followerId, followingId, createdAt: sec(createdSec) } });
}

describe('TC1 to TC6: the option seen and the communities of a user', () => {
  let app: NestFastifyApplication;
  const as = (u: U) => client(app, u.cookie, IP);
  const guest = () => client(app, undefined, IP);

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closePrisma();
  });

  /** Every page of the feed `query`, with the same `seen` on every page, as the browser asks for them. */
  async function walk(u: U, query: string, seen?: number[]): Promise<number[]> {
    const out: number[] = [];
    let cursor = '1';
    for (let page = 1; page <= 20; page++) {
      const s = seen ? `&seen=${seen.join(',')}` : '';
      const res = await as(u).get(`/api/posts?${query}&cursor=${encodeURIComponent(cursor)}${s}`);
      expect(res.status).toBe(200);
      out.push(...ids(res));
      if (!res.body.hasMore) {
        expect(res.body.nextCursor).toBeNull();
        return out;
      }
      cursor = String(res.body.nextCursor);
    }
    throw new Error('the paging did not end after 20 pages');
  }

  describe('TC1: an algo feed leaves the seen posts out after the ranking', () => {
    const ASOF = utc(2018, 5, 1);
    let v: U;

    beforeAll(async () => {
      v = await createUserWithCookie({ username: uniq('seen1') });
      const authors = await Promise.all(Array.from({ length: 24 }, (_, i) => createUser({ username: uniq(`s1a${i}`) })));
      for (const a of authors.slice(0, 5)) await follow(v.user.id, a.id, ASOF - 20 * DAY);
      const likers = await Promise.all(Array.from({ length: 4 }, (_, i) => createUser({ username: uniq(`s1l${i}`) })));
      for (let i = 0; i < authors.length; i++) {
        const post = await mkPost(authors[i].id, ASOF - (i + 1) * 3 * HOUR);
        for (let j = 0; j < i % 5; j++) {
          await prisma().like.create({ data: { userId: likers[j].id, postId: post.id, createdAt: sec(ASOF - 30 * 60) } });
        }
      }
    });

    it.each(ALGOS)('%s: page 1 with the ids of page 1 as seen is page 2 without seen, and the rest follows', async (algo) => {
      const q = `algo=${algo}&asOf=${ASOF}`;
      const full = await walk(v, q);
      expect(full).toHaveLength(24);
      const page1 = full.slice(0, 10);

      const res = await as(v).get(`/api/posts?${q}&cursor=1&seen=${page1.join(',')}`);
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual(full.slice(10, 20));
      expect(await walk(v, q, page1)).toEqual(full.slice(10));
    });

    it('leaves out ids from the middle of the list too, and an id that is not in the feed changes nothing', async () => {
      const q = `algo=social&asOf=${ASOF}`;
      const full = await walk(v, q);
      const seen = [...full.filter((_, i) => i % 3 === 0), 999999];
      expect(await walk(v, q, seen)).toEqual(full.filter((id) => !seen.includes(id)));
    });

    it('with every post seen the page is empty', async () => {
      const q = `algo=chrono&asOf=${ASOF}`;
      const full = await walk(v, q);
      const res = await as(v).get(`/api/posts?${q}&cursor=1&seen=${full.join(',')}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ posts: [], hasMore: false, nextCursor: null });
    });
  });

  describe('TC2: a feed in time order leaves the seen posts out', () => {
    let w: U;
    let repostId: number;
    let originalId: number;

    beforeAll(async () => {
      w = await createUserWithCookie({ username: uniq('seen2') });
      const f = await createUser({ username: uniq('s2f') });
      const k = await prisma().community.create({ data: { name: uniq('club'), slug: uniq('club') } });
      await prisma().communityMember.createMany({
        data: [
          { userId: w.user.id, communityId: k.id },
          { userId: f.id, communityId: k.id },
        ],
      });
      await follow(w.user.id, f.id, nowSec() - DAY);

      const now = nowSec();
      for (let i = 0; i < 24; i++) await mkPost(f.id, now - (i + 2) * 60);
      for (let i = 0; i < 3; i++) await mkPost(w.user.id, now - (i + 2) * 60 - 30);
      for (let i = 0; i < 24; i++) await mkPost(f.id, now - (i + 2) * 60 - 10, { communityId: k.id });
      // A repost is a row of its own in the list, so it has its own id.
      originalId = (await mkPost(f.id, now - 100 * 60)).id;
      repostId = (await mkPost(f.id, now - 60, { desc: null, rePostId: originalId })).id;
    });

    it.each(TIME_FEEDS)('%s: the seen posts are gone, and the others keep their order on every page', async (_name, q) => {
      const full = await walk(w, q);
      expect(full.length).toBeGreaterThanOrEqual(24);
      const seen = [full[0], full[3], full[11]];

      const res = await as(w).get(`/api/posts?${q}&cursor=1&seen=${seen.join(',')}`);
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual(full.filter((id) => !seen.includes(id)).slice(0, 10));
      expect(await walk(w, q, seen)).toEqual(full.filter((id) => !seen.includes(id)));
    });

    it('a repost row is left out by its own id, and the reposted post stays', async () => {
      const left = await walk(w, '', [repostId]);
      expect(left).not.toContain(repostId);
      expect(left).toContain(originalId);
    });
  });

  describe('TC3: a wrong seen is 400', () => {
    let u: U;
    beforeAll(async () => {
      u = await createUserWithCookie({ username: uniq('seen3') });
    });

    it.each(['abc', '1,,2', '', '1,', ',1', '-1', '1.5', '1 ,2', '1e3', '2147483648', '99999999999999999999'])(
      'seen=%j',
      async (bad) => {
        for (const q of ['', 'algo=social', 'feed=following']) {
          const res = await as(u).get(`/api/posts?${q}&cursor=1&seen=${encodeURIComponent(bad)}`);
          expect(res.status).toBe(400);
        }
      },
    );

    it('two seen parameters are 400', async () => {
      expect((await as(u).get('/api/posts?cursor=1&seen=1&seen=2')).status).toBe(400);
    });

    it('501 ids are 400, and 500 ids work', async () => {
      const list = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join(',');
      for (const q of ['', 'algo=chrono', 'feed=following', 'feed=communities']) {
        expect((await as(u).get(`/api/posts?${q}&cursor=1&seen=${list(501)}`)).status).toBe(400);
        expect((await as(u).get(`/api/posts?${q}&cursor=1&seen=${list(500)}`)).status).toBe(200);
      }
    });

    it('seen with Explore, a profile, one community or an unknown feed is 400', async () => {
      for (const q of ['feed=explore', `user=${u.user.id}`, 'communityId=1', 'feed=bogus', 'feed=following&user=x']) {
        expect((await as(u).get(`/api/posts?${q}&cursor=1&seen=1`)).status).toBe(400);
      }
    });

    it('seen from a guest is 401', async () => {
      expect((await guest().get('/api/posts?cursor=1&seen=1')).status).toBe(401);
    });
  });

  describe('TC4 and TC5: the page cache', () => {
    let redis: RedisService;
    beforeAll(() => {
      redis = app.get(RedisService, { strict: false });
    });

    const pageKeys = async (userId: string) => (await redis.keys(`feed:${userId}:*`)).sort();

    it.each([
      ['For you', '', 'home'],
      ['Chronological', 'algo=chrono', 'algo-chrono'],
    ])('%s: a request with seen neither reads nor writes the cache', async (_name, q, mode) => {
      const x = await createUserWithCookie({ username: uniq('cache') });
      const y = await createUser({ username: uniq('cachef') });
      await follow(x.user.id, y.id, nowSec() - DAY);
      const p1 = await mkPost(y.id, nowSec() - 10);
      const url = `/api/posts?${q}&cursor=1`;
      // The key of a page, as it was before the option: viewer, mode, user, community, cursor, v:user, asOf.
      const key = `feed:${x.user.id}:${mode}::0:1:0:`;

      // A request with seen writes nothing.
      expect(ids(await as(x).get(`${url}&seen=${p1.id}`))).not.toContain(p1.id);
      expect(await pageKeys(x.user.id)).toEqual([]);

      // A request without seen is cached under the old key.
      const first = await as(x).get(url);
      expect(ids(first)).toContain(p1.id);
      expect(await pageKeys(x.user.id)).toEqual([key]);

      // A new post of a followee, written past the app, so no version moves.
      const p2 = await mkPost(y.id, nowSec() - 2);

      // TC5: without seen, the cached page is served.
      expect((await as(x).get(url)).body).toEqual(first.body);

      // TC4: with seen, the new post is there at once, and the cached page is not used.
      const fresh = await as(x).get(`${url}&seen=${p1.id}`);
      expect(ids(fresh)).toContain(p2.id);
      expect(ids(fresh)).not.toContain(p1.id);

      // And that answer did not replace the cached page.
      expect((await as(x).get(url)).body).toEqual(first.body);
      expect(await pageKeys(x.user.id)).toEqual([key]);
    });
  });

  describe('TC6: the communities of a user, in two groups', () => {
    /** A new community with these members. */
    async function community(memberIds: string[], name = uniq('club')) {
      const k = await prisma().community.create({ data: { name, slug: name } });
      await prisma().communityMember.createMany({ data: memberIds.map((userId) => ({ userId, communityId: k.id })) });
      return k.id;
    }
    const users = async (prefix: string, n: number) =>
      (await Promise.all(Array.from({ length: n }, (_, i) => createUser({ username: uniq(`${prefix}${i}`) })))).map((u) => u.id);
    const idsOf = (list: { id: number }[]) => list.map((c) => c.id);

    let me: U;
    let joinedIds: { member: number; owner: number };
    let banned: number;
    let order: number[]; // the first six suggested communities, in order

    beforeAll(async () => {
      me = await createUserWithCookie({ username: uniq('mine') });
      const [f1, f2, f3] = await users('t6f', 3);
      for (const f of [f1, f2, f3]) await follow(me.user.id, f, nowSec() - DAY);
      // Follow has no unique key yet (bug T6), so a followee must not count twice.
      await follow(me.user.id, f1, nowSec() - HOUR);

      const others = await users('t6o', 30);
      const member = await community([me.user.id, f1, others[0]], uniq('b_joined'));
      const owner = await community([others[1]], uniq('a_owned'));
      await prisma().communityMember.create({ data: { userId: me.user.id, communityId: owner, role: 'OWNER' } });
      joinedIds = { member, owner };

      banned = await community([f1, f2, f3, ...others.slice(0, 27)]);
      await prisma().communityBannedUser.create({ data: { userId: me.user.id, communityId: banned } });

      const twoFollowees = await community([f1, f2]);
      const oneFollowee5 = await community([f1, ...others.slice(0, 4)]);
      const oneFollowee3 = await community([f2, ...others.slice(0, 2)]);
      const oneFollowee3Later = await community([f3, ...others.slice(2, 4)]);
      const noFollowee30 = await community(others);
      const noFollowee29 = await community(others.slice(0, 29));
      order = [twoFollowees, oneFollowee5, oneFollowee3, oneFollowee3Later, noFollowee30, noFollowee29];

      for (let i = 0; i < 20; i++) await community([others[0]]);
    });

    it('joined holds the communities of the user with the role, by name', async () => {
      const res = await as(me).get('/api/users/me/communities');
      expect(res.status).toBe(200);
      expect(res.body.joined).toEqual([
        expect.objectContaining({ id: joinedIds.owner, role: 'OWNER', membersCount: 2, followees: 0 }),
        expect.objectContaining({ id: joinedIds.member, role: 'MEMBER', membersCount: 3, followees: 1 }),
      ]);
      expect(Object.keys(res.body.joined[0]).sort()).toEqual(
        ['description', 'followees', 'id', 'img', 'membersCount', 'name', 'role', 'slug'],
      );
    });

    it('suggested has no joined and no banned community, at most 20: followees inside, then members, then id', async () => {
      const res = await as(me).get('/api/users/me/communities');
      const suggested: { id: number; role: null; membersCount: number; followees: number }[] = res.body.suggested;
      expect(suggested).toHaveLength(20);
      for (const gone of [joinedIds.member, joinedIds.owner, banned]) expect(idsOf(suggested)).not.toContain(gone);
      expect(suggested.every((c) => c.role === null)).toBe(true);
      expect(idsOf(suggested).slice(0, 6)).toEqual(order);
      expect(suggested.slice(0, 6).map((c) => [c.followees, c.membersCount])).toEqual([
        [2, 2], [1, 5], [1, 3], [1, 3], [0, 30], [0, 29],
      ]);
      const sorted = [...suggested].sort((a, b) => b.followees - a.followees || b.membersCount - a.membersCount || a.id - b.id);
      expect(idsOf(suggested)).toEqual(idsOf(sorted));
    });

    it('a user with no community and no followee gets an empty joined and the largest ones', async () => {
      const lone = await createUserWithCookie({ username: uniq('lone') });
      const res = await as(lone).get('/api/users/me/communities');
      expect(res.status).toBe(200);
      expect(res.body.joined).toEqual([]);
      const sizes: number[] = res.body.suggested.map((c: { membersCount: number }) => c.membersCount);
      expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
      expect(res.body.suggested.every((c: { followees: number }) => c.followees === 0)).toBe(true);
    });

    it('a guest gets 401', async () => {
      expect((await guest().get('/api/users/me/communities')).status).toBe(401);
    });
  });
});
