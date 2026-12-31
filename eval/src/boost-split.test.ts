import { test } from "node:test";
import assert from "node:assert/strict";
import { combine, rankOf } from "@breadit/ranking";
import type { PoolParts, Post } from "@breadit/ranking";
import { POINTS, choosePoint, crossRanks, foldOf, mergeUnit, pointRanks, splitScores } from "./boost-split.ts";
import { rng } from "./rng.ts";
import type { SeedRanks } from "./boost-split.ts";

// The split of the Social Boost (Amendment 4 of p11, exploratory): the score at each point, the choice and the two halves.

/** Parts of a pool of `n` posts with a fixed pattern: every third post by a followee, engager counts 0 to 4. */
function parts(n: number, signal = true): PoolParts {
  const p: PoolParts = {
    E: new Int32Array(n), S: new Int32Array(n), Sauthor: new Int32Array(n), Sengager: new Int32Array(n),
    T: new Int32Array(n), C: new Int32Array(n), K: new Int32Array(n),
  };
  for (let i = 0; i < n; i++) {
    p.E[i] = Math.floor((((i * 7) % n) * 1_000_000) / (n - 1));
    const engagers = signal ? (i * 5) % 5 === 0 ? i % 4 : 0 : 0;
    p.Sauthor[i] = signal && i % 3 === 0 ? 500_000 : 0;
    p.Sengager[i] = Math.floor((engagers * 1_000_000) / (2 * (engagers + 1)));
    p.S[i] = (p.Sauthor[i] as number) + (p.Sengager[i] as number);
  }
  return p;
}

/** The posts from best to worst, equal scores by place. */
function order(scores: ArrayLike<number>): number[] {
  return Array.from({ length: scores.length }, (_, i) => i).sort((a, b) => (scores[b] as number) - (scores[a] as number) || a - b);
}

test("the grid is the base alone and 10 weights x 11 splits", () => {
  assert.equal(POINTS.length, 111);
  assert.deepEqual(POINTS[0], { ws: 0, share: 5 });
  assert.equal(new Set(POINTS.map((p) => `${p.ws}/${p.share}`)).size, 111);
});

test("splitScores: at the split 0.5 every weight gives the order of B+boost", () => {
  const p = parts(41);
  for (let ws = 0; ws <= 10; ws++) {
    assert.deepEqual(order(splitScores(p, { ws, share: 5 })), order(combine("B+boost", p, { we: 10 - ws, ws })), `ws ${ws}`);
  }
});

test("splitScores: at the two ends only one half counts, with its full weight", () => {
  const p = parts(41);
  // The ablations keep the factor 0.5 of the half that stays, so ws 10 is the weight at which both give the same order.
  assert.deepEqual(order(splitScores(p, { ws: 10, share: 10 })), order(combine("B+boost-noengager", p, { we: 0, ws: 10 })));
  assert.deepEqual(order(splitScores(p, { ws: 10, share: 0 })), order(combine("B+boost-noauthor", p, { we: 0, ws: 10 })));
  const s = splitScores(p, { ws: 4, share: 10 });
  assert.equal(s[0], 10 * 6 * (p.E[0] as number) + 4 * 10 * 1_000_000);
});

test("splitScores: with no signal in the pool the order of the base stays, also when the base has no weight", () => {
  const p = parts(41, false);
  for (const point of [{ ws: 10, share: 0 }, { ws: 10, share: 5 }, { ws: 3, share: 10 }]) assert.deepEqual(order(splitScores(p, point)), order(p.E));
});

test("choosePoint: the best mean, then the smaller weight, then the split closest to 0.5, then the smaller split", () => {
  const means = new Array<number>(POINTS.length).fill(10);
  const at = (ws: number, share: number): number => POINTS.findIndex((p) => p.ws === ws && p.share === share);
  assert.deepEqual(POINTS[choosePoint(means)], { ws: 0, share: 5 });
  for (const [ws, share] of [[7, 5], [3, 2], [3, 8], [3, 9]] as const) means[at(ws, share)] = 20;
  assert.deepEqual(POINTS[choosePoint(means)], { ws: 3, share: 2 });
  means[at(9, 0)] = 21;
  assert.deepEqual(POINTS[choosePoint(means)], { ws: 9, share: 0 });
  assert.deepEqual(POINTS[choosePoint(means, (p) => p.share === 5)], { ws: 7, share: 5 });
});

/** One seed with the ranks given as a function of the user and the point. */
function seed(dataset: string, users: number, rank: (user: number, point: number) => number): SeedRanks {
  const ranks = new Uint16Array(users * POINTS.length);
  for (let u = 0; u < users; u++) for (let i = 0; i < POINTS.length; i++) ranks[u * POINTS.length + i] = rank(u + 1, i);
  return { dataset, users: Int32Array.from({ length: users }, (_, u) => u + 1), cold: new Uint8Array(users).fill(1), ranks };
}

test("crossRanks: a user is scored with the point that the other half chose", () => {
  const at = (ws: number, share: number): number => POINTS.findIndex((p) => p.ws === ws && p.share === share);
  // The odd users like split 1.0, the even users split 0.0; the fixed split is rank 3 for all, everything else rank 50.
  const s = seed("d", 8, (u, i) => (i === at(4, 5) ? 3 : i === (u % 2 === 1 ? at(2, 10) : at(2, 0)) ? 1 : 50));
  assert.deepEqual([foldOf(1), foldOf(2), foldOf(3)], [1, 0, 1]);
  const c = crossRanks([s]);
  // Each half gets the favourite of the other half, which is rank 50 for it: the gain of the grid was not real.
  assert.ok(c.free.every((r) => r === 50));
  assert.ok(c.fixed.every((r) => r === 3));
  assert.deepEqual(c.points.map((p) => p.free), [{ ws: 2, share: 10 }, { ws: 2, share: 0 }]);
  assert.deepEqual(c.points.map((p) => p.fixed), [{ ws: 4, share: 5 }, { ws: 4, share: 5 }]);
});

test("mergeUnit: a world takes the mean of its seeds, not of its users", () => {
  const at = (ws: number, share: number): number => POINTS.findIndex((p) => p.ws === ws && p.share === share);
  // 2 users at rank 1 in one seed, 20 users at rank 50 in the other: the mean of the seeds is 0.5.
  const u = mergeUnit([seed("a", 2, () => 1), seed("b", 20, () => 50)]);
  assert.equal(u.all[at(5, 5)], 500_000);
  assert.equal(u.n, 22);
});

test("pointRanks: the same rank as rankOf on splitScores, for every point, with many equal scores", () => {
  const random = rng(1, "shuffle");
  const pick = (n: number): number => random.int(n);
  for (let round = 0; round < 60; round++) {
    const n = 2 + pick(40);
    const p = parts(n, false);
    const mode = round % 4; // no signal, authors only, engagers only, both
    for (let i = 0; i < n; i++) {
      p.E[i] = pick(4) * 250_000;
      if (mode % 2 === 1 && pick(3) === 0) p.Sauthor[i] = 500_000;
      if (mode >= 2 && pick(3) === 0) p.Sengager[i] = Math.floor(((pick(3) + 1) * 1_000_000) / (2 * (pick(3) + 2)));
    }
    const ids = Array.from({ length: n }, (_, i) => ((i * 17) % 101) + 1); // not in order
    const pool = ids.map((id) => ({ id }) as Post);
    const target = pick(n);
    const got = pointRanks(p, ids, target);
    POINTS.forEach((point, i) => assert.equal(got[i], rankOf(pool, splitScores(p, point), ids[target] as number), `round ${round}, ws ${point.ws}, share ${point.share}`));
  }
});
