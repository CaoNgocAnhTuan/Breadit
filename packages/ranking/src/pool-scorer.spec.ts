import { postFeaturesAsOf, topicCountsAsOf } from './features';
import { combine, percentiles, poolParts, poolScorer } from './pool-scorer';
import { rankPool } from './rank';
import { scorer, socialTerm } from './scorers';
import type { AsOf, BaseSpec, PoolMethodId, PoolParts, Positive, Post, PostFeatures, PostId, ScoreContext, TopicInfo, UserFeatures } from './types';

// The pool scorer of round 2 (task p11-round2-dataset-v2, design "Approach" 1). Every part is a whole number in units of
// 1/1,000,000: E the percentile of the base score in the pool, S the Social Boost, T half of the V1 trust sum,
// C the V1 community term, K the share of the user's earlier positives on the post's topic.

const user = (n: number): string => `u${String(n).padStart(10, '0')}`;
const ME = user(1);
const F1 = user(2);
const F2 = user(3);
const F3 = user(4);
const F4 = user(5);
const X = user(9);
const asOf: AsOf = { t: 360000, beforeEventId: 100 };

function mkPost(id: number, authorId: string, communityId: number | null = null, ageHours = 1): Post {
  return { id, authorId, communityId, createdAt: 360000 - 3600 * ageHours, isApproved: true, deleted: false };
}

function pf(post: Post, likes: number, engagedBy: string[] = []): PostFeatures {
  return { likes, comments: 0, reposts: 0, createdAt: post.createdAt, engagedBy };
}

function features(pool: readonly Post[], rows: ReadonlyArray<[number, string[]]>): Map<PostId, PostFeatures> {
  return new Map(pool.map((p, i) => [p.id, pf(p, (rows[i] as [number, string[]])[0], (rows[i] as [number, string[]])[1])]));
}

function uf(over: Partial<UserFeatures> = {}): UserFeatures {
  return { followees: [], communities: [], nByAuthor: new Map(), nByCommunity: new Map(), nTotal: 0, ...over };
}

const ctx = (u: UserFeatures, params: Record<string, number> = { m: 5 }): ScoreContext => ({ user: ME, asOf, uf: u, params });
const BL2: BaseSpec = { method: 'BL2', params: {} };

describe('percentiles (TC4)', () => {
  it('counts the posts with a strictly lower score, over N - 1', () => {
    // 30: 3 below, 10: 0, 20: 2, 10: 0; N - 1 = 3
    expect(Array.from(percentiles([30, 10, 20, 10]))).toEqual([1000000, 0, 666666, 0]);
  });

  it('gives equal scores one value, and a pool with one score one value', () => {
    expect(Array.from(percentiles([5, 5, 5]))).toEqual([0, 0, 0]);
    expect(Array.from(percentiles([2, 8, 8, 2]))).toEqual([0, 666666, 666666, 0]);
  });

  it('gives one post 0, and an empty pool nothing', () => {
    expect(Array.from(percentiles([7]))).toEqual([0]);
    expect(Array.from(percentiles([]))).toEqual([]);
  });

  it('gives 4,000 different scores 4,000 different values, also with the very low band of BL5', () => {
    const scores = Array.from({ length: 4000 }, (_, i) => (i === 0 ? -(2 ** 31) : (i * 7919) % 100003));
    expect(new Set(scores).size).toBe(4000);
    expect(new Set(percentiles(scores)).size).toBe(4000);
    expect(Math.max(...percentiles(scores))).toBe(1000000);
    expect(Math.min(...percentiles(scores))).toBe(0);
  });

  it('keeps the order of the input scores', () => {
    expect(Array.from(percentiles(Float64Array.from([3, 1, 2])))).toEqual([1000000, 0, 500000]);
  });

  it('throws on a NaN score', () => {
    expect(() => percentiles([1, Number.NaN])).toThrow(/NaN/);
  });
});

describe('poolParts: the Social Boost and the trust part (TC5)', () => {
  const me = uf({ followees: [F1, F2, F3, F4], nTotal: 0 });
  const pool = [mkPost(1, F1), mkPost(2, X), mkPost(3, X), mkPost(4, F4), mkPost(5, X), mkPost(6, F1)];

  it('S = (A (n + 1) + n) / (2 (n + 1)) with A = follows the author and n = followees with a positive', () => {
    const feats = features(pool, [
      [0, []], // A = 1, n = 0: 1/2
      [0, []], // A = 0, n = 0: 0
      [3, [F1, F2, F3]], // A = 0, n = 3: 3/8
      [3, [F1, F2, F3]], // A = 1, n = 3: 7/8
      [2, [X, user(8)]], // engagers the user does not follow do not count
      [1, [F2]], // A = 1, n = 1: 3/4
    ]);
    const parts = poolParts(ctx(me), pool, feats, BL2);
    expect(Array.from(parts.S)).toEqual([500000, 0, 375000, 875000, 0, 750000]);
    expect(Array.from(parts.Sauthor)).toEqual([500000, 0, 0, 500000, 0, 500000]);
    expect(Array.from(parts.Sengager)).toEqual([0, 0, 375000, 375000, 0, 250000]);
    for (let i = 0; i < pool.length; i++) expect(parts.S[i]).toBe((parts.Sauthor[i] as number) + (parts.Sengager[i] as number));
  });

  it('counts a followee with several interactions on a post once (engagedBy is distinct)', () => {
    const positives: Positive[] = (['like', 'comment', 'repost'] as const).map((type, i) => ({ id: i + 1, userId: F1, postId: 1, type, t: 1000 + i }));
    const post = mkPost(1, X);
    const f = postFeaturesAsOf(post, asOf, positives);
    expect(f.likes + f.comments + f.reposts).toBe(3);
    const parts = poolParts(ctx(me), [post], new Map([[1, f]]), BL2);
    expect(Array.from(parts.S)).toEqual([250000]);
  });

  it('stays below 1 with 100,000 followees behind a post', () => {
    const many = Array.from({ length: 100000 }, (_, i) => user(1000 + i));
    const heavy = uf({ followees: [...many, F4] });
    const posts = [mkPost(1, F4), mkPost(2, X)];
    const feats = features(posts, [
      [0, many],
      [0, many],
    ]);
    const parts = poolParts(ctx(heavy), posts, feats, BL2);
    // floor((100001 + 100000) * 10^6 / 200002) and floor(100000 * 10^6 / 200002)
    expect(Array.from(parts.S)).toEqual([999995, 499995]);
    expect(Math.max(...parts.S)).toBeLessThan(1000000);
  });

  it('T is half of the V1 social term', () => {
    // |F| = 2, m = 5, N = 5, three on posts of F1: trust(F1) = (3 + 2.5)/10 = 0.55, trust(F2) = 2.5/10 = 0.25.
    const two = uf({ followees: [F1, F2], nByAuthor: new Map([[F1, 3]]), nTotal: 5 });
    const posts = [mkPost(1, F1), mkPost(2, X), mkPost(3, F2), mkPost(4, X)];
    const feats = features(posts, [
      [1, [F2]], // 0.55 + 0.25
      [2, [F1, F2]], // 0.25 + 0.55
      [0, []], // the author F2: 0.25
      [1, [X]], // nothing
    ]);
    const parts = poolParts(ctx(two), posts, feats, BL2);
    expect(Array.from(parts.T)).toEqual([400000, 400000, 125000, 0]);
    posts.forEach((p, i) => {
      expect(parts.T[i]).toBe(Math.floor((socialTerm(two, p, feats.get(p.id) as PostFeatures, 5, true, true) / 2) * 1000000));
    });
  });
});

describe('poolParts: base, community and topic', () => {
  const me = uf({ communities: [7, 8], nByCommunity: new Map([[7, 2]]), nTotal: 5 });
  const pool = [mkPost(1, X, 7), mkPost(2, X, 8), mkPost(3, X, 9), mkPost(4, X, null)];
  const feats = features(pool, [
    [9, []],
    [3, []],
    [5, []],
    [1, []],
  ]);
  const topics: TopicInfo = {
    postTopic: new Map([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 1],
    ]),
    nByTopic: new Map([
      [1, 3],
      [2, 2],
    ]),
  };

  it('E is the percentile of the base score, C the V1 community term, K the topic share of the history', () => {
    const parts = poolParts(ctx(me), pool, feats, BL2, topics);
    // BL2 order: post 1 > 3 > 2 > 4
    expect(Array.from(parts.E)).toEqual([1000000, 333333, 666666, 0]);
    // community(7) = (2 + 5/2)/10 = 0.45, community(8) = 2.5/10, 9 is not a community of the user and has no history
    expect(Array.from(parts.C)).toEqual([450000, 250000, 0, 0]);
    expect(Array.from(parts.K)).toEqual([600000, 400000, 0, 600000]);
    expect(Array.from(parts.S)).toEqual([0, 0, 0, 0]);
  });

  it('takes the params of the base, for any base method', () => {
    const base: BaseSpec = { method: 'TD', params: { gamma: 1, gravity: 1.8 } };
    const score = scorer('TD');
    const direct = pool.map((p) => score({ user: ME, asOf, uf: me, params: base.params }, p, feats.get(p.id) as PostFeatures));
    expect(Array.from(poolParts(ctx(me), pool, feats, base).E)).toEqual(Array.from(percentiles(direct)));
    expect(() => poolParts(ctx(me), pool, feats, { method: 'TD', params: {} })).toThrow(/gamma/);
  });

  it('K is 0 with no history and with no topics', () => {
    expect(Array.from(poolParts(ctx(uf()), pool, feats, BL2, { postTopic: topics.postTopic, nByTopic: new Map() }).K)).toEqual([0, 0, 0, 0]);
    expect(Array.from(poolParts(ctx(me), pool, feats, BL2).K)).toEqual([0, 0, 0, 0]);
  });

  it('throws on a post with no features or no topic, and on a missing m', () => {
    expect(() => poolParts(ctx(me), [...pool, mkPost(5, X)], feats, BL2)).toThrow(/post 5/);
    expect(() => poolParts(ctx(me), pool, feats, BL2, { postTopic: new Map([[1, 1]]), nByTopic: new Map() })).toThrow(/topic/);
    expect(() => poolParts(ctx(me, {}), pool, feats, BL2)).toThrow(/"m"/);
  });

  it('topicCountsAsOf counts only the positives of the user visible at asOf', () => {
    const at = (id: number, userId: string, postId: number, t: number): Positive => ({ id, userId, postId, type: 'like', t });
    const positives = [at(1, ME, 1, 10), at(2, ME, 4, 20), at(3, ME, 2, 360000), at(200, ME, 3, 360000), at(4, ME, 3, 360001), at(5, X, 2, 10), at(6, ME, 77, 10)];
    // id 3 is at asOf.t with a smaller id: visible. 200 and the one after asOf are not. X is another user. Post 77 has no topic.
    expect([...topicCountsAsOf(ME, asOf, positives, topics.postTopic)].sort((a, b) => a[0] - b[0])).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });
});

describe('combine and poolScorer (TC6)', () => {
  const pool = [mkPost(1, X, 7), mkPost(2, F1, null), mkPost(3, X, 8), mkPost(4, X, 7), mkPost(5, X, null)];
  const feats = features(pool, [
    [9, []],
    [3, [F2]],
    [5, [F1, F2]],
    [3, []],
    [1, []],
  ]);
  const social = uf({ followees: [F1, F2], communities: [7], nTotal: 0 });
  const topics: TopicInfo = { postTopic: new Map(pool.map((p) => [p.id, p.id])), nByTopic: new Map() };

  const ALL: Array<[PoolMethodId, Record<string, number>]> = [
    ['B+trust', { we: 0, ws: 10 }],
    ['B+boost', { we: 0, ws: 10 }],
    ['B+boost-noauthor', { we: 0, ws: 10 }],
    ['B+boost-noengager', { we: 0, ws: 10 }],
    ['B+comm', { we: 0, wc: 10 }],
    ['B+topic', { we: 0, wt: 10 }],
    ['HV2', { we: 0, ws: 5, wc: 5 }],
  ];

  it('adds the weighted parts, with each method taking its own social part', () => {
    const parts: PoolParts = {
      E: Int32Array.from([1000000, 0]),
      S: Int32Array.from([875000, 500000]),
      Sauthor: Int32Array.from([500000, 500000]),
      Sengager: Int32Array.from([375000, 0]),
      T: Int32Array.from([400000, 100000]),
      C: Int32Array.from([450000, 0]),
      K: Int32Array.from([0, 600000]),
    };
    expect(Array.from(combine('B+trust', parts, { we: 7, ws: 3 }))).toEqual([8200000, 300000]);
    expect(Array.from(combine('B+boost', parts, { we: 7, ws: 3 }))).toEqual([9625000, 1500000]);
    expect(Array.from(combine('B+boost-noauthor', parts, { we: 7, ws: 3 }))).toEqual([8125000, 0]);
    expect(Array.from(combine('B+boost-noengager', parts, { we: 7, ws: 3 }))).toEqual([8500000, 1500000]);
    expect(Array.from(combine('B+comm', parts, { we: 9, wc: 1 }))).toEqual([9450000, 0]);
    expect(Array.from(combine('B+topic', parts, { we: 0, wt: 10 }))).toEqual([0, 6000000]);
    expect(Array.from(combine('HV2', parts, { we: 5, ws: 3, wc: 2 }))).toEqual([8525000, 1500000]);
    // a weight the method does not have may be written as 0
    expect(Array.from(combine('B+boost', parts, { we: 7, ws: 3, wc: 0, wt: 0, m: 5 }))).toEqual([9625000, 1500000]);
  });

  it('gives the exact order of the base when all social, community and topic parts are 0, also at we = 0', () => {
    const none = uf();
    const bare = features(pool, [
      [9, []],
      [3, []],
      [5, []],
      [3, []],
      [1, []],
    ]);
    const base = scorer('BL2');
    const expected = rankPool(pool, (p) => base(ctx(none), p, bare.get(p.id) as PostFeatures));
    expect(expected).toEqual([1, 3, 4, 2, 5]);
    for (const [method, weights] of ALL) {
      const scores = poolScorer(method)(ctx(none, { ...weights, m: 5 }), pool, bare, BL2, topics);
      expect(rankPool(pool, (p) => scores[pool.indexOf(p)] as number)).toEqual(expected);
    }
  });

  it('HV2 with wc = 0 equals B+boost, with and without a social signal', () => {
    for (const me of [social, uf({ communities: [7], nTotal: 0 })]) {
      for (let ws = 0; ws <= 10; ws++) {
        const boost = poolScorer('B+boost')(ctx(me, { we: 10 - ws, ws, m: 5 }), pool, feats, BL2);
        const hv2 = poolScorer('HV2')(ctx(me, { we: 10 - ws, ws, wc: 0, m: 5 }), pool, feats, BL2);
        expect(Array.from(hv2)).toEqual(Array.from(boost));
      }
    }
  });

  it('moves posts with a social signal up as ws grows', () => {
    // BL2 = likes - 0.25: 1 > 3 > 2 = 4 > 5, so E = 1, 1/4, 3/4, 1/4, 0 of posts 1 to 5.
    // S of 2 (author F1, engager F2) = 3/4, of 3 (engagers F1 and F2) = 1/3, the others 0.
    const at = (we: number, ws: number): number[] => Array.from(poolScorer('B+boost')(ctx(social, { we, ws, m: 5 }), pool, feats, BL2));
    const order = (scores: number[]): number[] => rankPool(pool, (p) => scores[pool.indexOf(p)] as number);
    expect(at(10, 0)).toEqual([10000000, 2500000, 7500000, 2500000, 0]);
    expect(order(at(10, 0))).toEqual([1, 3, 4, 2, 5]);
    expect(at(5, 5)).toEqual([5000000, 5000000, 5416665, 1250000, 0]);
    expect(order(at(5, 5))).toEqual([3, 2, 1, 4, 5]);
    expect(at(3, 7)).toEqual([3000000, 6000000, 4583331, 750000, 0]);
    expect(order(at(3, 7))).toEqual([2, 3, 1, 4, 5]);
  });

  it('equals combine over poolParts', () => {
    const c = ctx(social, { we: 6, ws: 4, m: 5 });
    expect(Array.from(poolScorer('B+trust')(c, pool, feats, BL2))).toEqual(Array.from(combine('B+trust', poolParts(c, pool, feats, BL2), c.params)));
  });

  it('throws on weights that do not add up to 10, are not whole, are missing or belong to another method', () => {
    const parts = poolParts(ctx(social), pool, feats, BL2);
    expect(() => combine('B+boost', parts, { we: 5, ws: 4 })).toThrow(/10/);
    expect(() => combine('B+boost', parts, { we: 10, ws: 1 })).toThrow(/10/);
    expect(() => combine('B+boost', parts, { we: 9.5, ws: 0.5 })).toThrow(/whole/);
    expect(() => combine('B+boost', parts, { we: 11, ws: -1 })).toThrow(/whole/);
    expect(() => combine('B+boost', parts, { we: 10 })).toThrow(/"ws"/);
    expect(() => combine('B+boost', parts, { we: 8, ws: 1, wc: 1 })).toThrow(/"wc"/);
    expect(() => combine('HV2', parts, { we: 8, ws: 2 })).toThrow(/"wc"/);
  });

  it('throws on an unknown method, and B+topic needs the topics', () => {
    expect(() => poolScorer('H' as PoolMethodId)).toThrow(/unknown pool method/);
    expect(() => poolScorer('toString' as PoolMethodId)).toThrow(/unknown pool method/);
    expect(() => poolScorer('B+topic')(ctx(social, { we: 5, wt: 5, m: 5 }), pool, feats, BL2)).toThrow(/topics/);
  });
});
