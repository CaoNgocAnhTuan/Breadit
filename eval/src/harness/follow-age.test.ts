import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { harnessCommand } from "./commands.ts";
import { fixedVariants, validateConfig } from "./config.ts";
import type { RunConfig, Variant } from "./config.ts";
import { agedFollowees, computeCutTime, itemFeatures, poolSetting, prepare, prepareAt, runDataset, scoreItem } from "./run.ts";
import type { PerUserRow, RunParams } from "./run.ts";
import { positiveEvents, uid } from "./index-data.ts";
import { splitItems } from "./split.ts";
import type { Event } from "./split.ts";
import { randomDataset } from "./random-data.ts";
import type { DatasetTables } from "./random-data.ts";
import { loadDataset } from "../canonical/dataset.ts";
import { tempDir, writeFixture } from "../checks/fixture.ts";

// TC18 (task p11-round2-dataset-v2, design "Amendment 1"): a follow younger than minFollowAgeSec counts for no score.
// Hand-made and random data only, on the validation split.

const LIMIT = 3600;
const ITEM_T = 100_000;
const BL2 = { method: "BL2" as const, params: {} };
const BOOST: Variant = { label: "B+boost", method: "B+boost", params: { ws: 10, we: 0 } };

/**
 * Viewer 1 likes post 11 at ITEM_T. The viewer follows 2 and 4 exactly LIMIT or more before it, 3 one second less, 6 one
 * second before, and 8 at the second of the like (never counted). Users 4 and 6 liked posts 12 and 13 of user 5.
 */
function hand(): DatasetTables {
  const post = (postId: number, authorId: number) => ({ postId, authorId, communityId: null, createdAt: 40_000 });
  const follow = (followeeId: number, age: number) => ({ followerId: 1, followeeId, createdAt: ITEM_T - age });
  return {
    users: [1, 2, 3, 4, 5, 6, 7, 8].map((userId) => ({ userId, joinedAt: 0 })),
    follows: [follow(2, LIMIT), follow(3, LIMIT - 1), follow(4, 90_000), follow(6, 1), follow(8, 0)],
    communities: [],
    memberships: [],
    posts: [post(10, 2), post(11, 3), post(12, 5), post(13, 5), post(14, 5), post(15, 8)],
    interactions: [
      { eventId: 1, userId: 4, postId: 12, type: "like", createdAt: 50_000 },
      { eventId: 2, userId: 6, postId: 13, type: "like", createdAt: 50_001 },
      { eventId: 3, userId: 1, postId: 11, type: "like", createdAt: ITEM_T },
    ],
  };
}

test("a follow younger than the limit counts neither for the author part nor for the engager part", () => {
  for (const mode of ["fast", "reference"] as const) {
    const prep = prepare("hand", hand(), mode);
    const at = prepareAt(prep, 1, { t: ITEM_T, beforeEventId: 3 }, poolSetting("normal"));
    const order = (age?: number): number[] => scoreItem(prep, at, [BOOST], "id-desc", BL2, age).ranked.get("B+boost") as number[];
    // Without the key: authors 2 and 3 (posts 10, 11), then engagers 4 and 6 (posts 12, 13).
    assert.deepEqual(order(), [11, 10, 13, 12, 15, 14], mode);
    // At the limit a follow counts, one second younger does not: post 11 and post 13 lose their signal.
    assert.deepEqual(order(LIMIT), [10, 12, 15, 14, 13, 11], mode);
    assert.deepEqual(order(LIMIT - 1), [11, 10, 12, 15, 14, 13], mode);
    assert.deepEqual(order(0), order(), mode);
    // The followee count of the row stays that of the run without the key (the follow at ITEM_T is in no run).
    assert.equal(scoreItem(prep, at, [BOOST], "id-desc", BL2, LIMIT).nFollowees, 4, mode);
    // Only the followee list changes, and the trust prior m / |F| follows it.
    const { uf } = itemFeatures(prep, at);
    const aged = agedFollowees(prep, at, uf, LIMIT);
    assert.deepEqual(aged.followees, [uid(2), uid(4)], mode);
    assert.deepEqual({ ...aged, followees: uf.followees }, uf, mode);
  }
});

function random(): DatasetTables {
  return randomDataset({ seed: 11, users: 30, posts: 90, communities: 3, follows: 120, memberships: 30, interactions: 600, timeSpan: 400 });
}

const AGE = 60;
const METHODS = ["BL5", "H", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "HV2"];
const CONFIG: RunConfig = {
  datasets: ["x"],
  split: "validation",
  methods: METHODS,
  params: {
    BL5: { gravity: 1.5 },
    H: { alpha: 64, beta: 4, m: "frozen" },
    "B+trust": { ws: 6, we: 4 },
    "B+boost": { ws: 4, we: 6 },
    "B+boost-noauthor": { ws: 4, we: 6 },
    "B+boost-noengager": { ws: 4, we: 6 },
    HV2: { ws: 3, wc: 2, we: 5 },
  },
  base: { x: { method: "BL5", params: { gravity: 1.5 } } },
  pool: "normal",
  mode: "fast",
};

const data = random();
const T = computeCutTime(positiveEvents(data));
const run: RunParams = { split: "validation", variants: fixedVariants(CONFIG), pool: "normal", mode: "fast", base: CONFIG.base!.x!, specialFields: true };
const without = runDataset("x", data, run, { holdT: T });
const aged = runDataset("x", data, { ...run, minFollowAgeSec: AGE }, { holdT: T });

const ranks = (rows: readonly PerUserRow[], method: string): number[] => rows.filter((r) => r.method === method).map((r) => r.rank);
/** Everything of a row that says which user, pool and group it is, but not where the item landed. */
const groupOf = (r: PerUserRow): unknown[] => [r.method, r.userId, r.bucket, r.nHistory, r.nFollowees, r.testPostId, r.nCommunities, r.poolSocial];

test("the key gives the ranks of a run whose data has no young follow of the user", () => {
  const items = splitItems(positiveEvents(data), T, "validation");
  const users = [...new Set(without.perUser.map((r) => r.userId))];
  assert.ok(users.length >= 15, `${users.length} kept users`);
  for (const user of users) {
    const item = items.get(user) as Event;
    const cut: DatasetTables = { ...data, follows: data.follows.filter((f) => !(f.followerId === user && item.t - f.createdAt < AGE)) };
    const want = runDataset("x", cut, run, { holdT: T, onlyUsers: new Set([user]) }).perUser;
    const got = aged.perUser.filter((r) => r.userId === user);
    assert.deepEqual(got.map((r) => [r.method, r.rank]), want.map((r) => [r.method, r.rank]), `user ${user}`);
  }
  for (const m of ["H", "B+trust", "B+boost", "HV2"]) assert.notDeepEqual(ranks(aged.perUser, m), ranks(without.perUser, m), `${m}: the key changes nothing`);
});

test("users, pools, buckets and special groups are those of the run without the key", () => {
  assert.deepEqual(aged.perUser.map(groupOf), without.perUser.map(groupOf));
  assert.deepEqual(aged.leftOut, without.leftOut);
  assert.ok(without.perUser.some((r) => (r.nFollowees as number) > 0));
  assert.deepEqual(ranks(aged.perUser, "BL5"), ranks(without.perUser, "BL5"));
  // No follow is old enough: every pool method falls back to the order of the base.
  const none = runDataset("x", data, { ...run, minFollowAgeSec: 1_000_000 }, { holdT: T }).perUser;
  for (const m of ["B+trust", "B+boost"]) assert.deepEqual(ranks(none, m), ranks(without.perUser, "BL5"), m);
});

/** The hand-made dataset as a folder, and a config for it. */
function handFolder(): { dataDir: string; cutTimes: Record<string, number> } {
  const h = hand();
  const dir = writeFixture(
    {
      users: h.users.map((u) => ({ user_id: u.userId, joined_at: u.joinedAt })),
      follows: h.follows.map((f) => ({ follower_id: f.followerId, followee_id: f.followeeId, created_at: f.createdAt })),
      posts: h.posts.map((p) => ({ post_id: p.postId, author_id: p.authorId, community_id: p.communityId, created_at: p.createdAt })),
      interactions: h.interactions.map((e) => ({ event_id: e.eventId, user_id: e.userId, post_id: e.postId, type: e.type, created_at: e.createdAt })),
    },
    { datasetId: "x" },
  );
  const dataDir = tempDir("follow-age-data-");
  cpSync(dir, join(dataDir, "x"), { recursive: true });
  return { dataDir, cutTimes: { x: computeCutTime(positiveEvents(loadDataset(join(dataDir, "x")))) } };
}

function handConfig(over: Partial<RunConfig> = {}): RunConfig {
  return {
    datasets: ["x"],
    split: "validation",
    methods: ["BL2", "B+boost"],
    params: { "B+boost": { ws: 10, we: 0 } },
    base: { x: BL2 },
    pool: "normal",
    mode: "fast",
    ...over,
  };
}

test("the config key is a whole number of seconds from 0, and the harness passes it to the run and to the tuning", () => {
  for (const ok of [0, 1, 3600, 86400]) validateConfig(handConfig({ minFollowAgeSec: ok }));
  for (const bad of [-1, 1.5, "3600", null]) {
    assert.throws(() => validateConfig(handConfig({ minFollowAgeSec: bad as number })), /minFollowAgeSec/, String(bad));
  }
  const env = handFolder();
  const files = (over: Partial<RunConfig>, names: readonly string[]): string[] => {
    const cfg = join(tempDir(), "r.json");
    writeFileSync(cfg, JSON.stringify(handConfig(over)) + "\n", "utf8");
    const out = tempDir("follow-age-out-");
    harnessCommand([cfg, "--out", out], env);
    return names.map((n) => readFileSync(join(out, n), "utf8"));
  };
  const names = ["per_user.csv", "summary.csv", "coverage.csv", "leftout.csv"];
  const plain = files({}, names);
  assert.deepEqual(files({ minFollowAgeSec: 0 }, names), plain);
  const rankOfViewer = (perUser: string): string => (perUser.split("\n").find((l) => l.startsWith("x,validation,B+boost,1,")) as string).split(",").at(-1) as string;
  assert.equal(rankOfViewer(plain[0] as string), "1");
  assert.equal(rankOfViewer(files({ minFollowAgeSec: LIMIT }, names)[0] as string), "6");
  const grid = { params: { "B+boost": { ws: "grid" as const, we: "grid" as const } } };
  assert.notEqual(files({ ...grid, minFollowAgeSec: LIMIT }, ["tuning.csv"])[0], files(grid, ["tuning.csv"])[0]);
});
