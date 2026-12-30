import { test } from "node:test";
import assert from "node:assert/strict";
import { computeCutTime, runDataset } from "./run.ts";
import type { PerUserRow, RunParams } from "./run.ts";
import { resultTexts } from "./write.ts";
import { fixedVariants } from "./config.ts";
import type { RunConfig } from "./config.ts";
import { positiveEvents } from "./index-data.ts";
import { splitItems } from "./split.ts";
import type { Event } from "./split.ts";
import { tuneDataset } from "./tuning.ts";
import { randomDataset } from "./random-data.ts";
import type { DatasetTables } from "./random-data.ts";

// TC10 and TC12 (task p11-round2-dataset-v2): the harness with the round-2 methods, on a small random dataset. Only the
// validation split is used.

function dataset(over: { follows?: number; memberships?: number } = {}): DatasetTables {
  const d = randomDataset({
    seed: 11,
    users: 30,
    posts: 90,
    communities: 3,
    follows: over.follows ?? 120,
    memberships: over.memberships ?? 30,
    interactions: 600,
    timeSpan: 400,
  });
  return { ...d, postTopics: d.posts.map((p, i) => ({ postId: p.postId, topic: 1 + (i % 4) })) };
}

const BASE = { method: "BL5" as const, params: { gravity: 1.5 } };
const METHODS = ["BL5", "TD", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "B+comm", "B+topic", "HV2"];
const CONFIG: RunConfig = {
  datasets: ["x"],
  split: "validation",
  methods: METHODS,
  params: {
    BL5: { gravity: 1.5 },
    TD: { gamma: 0.5, gravity: 1.0 },
    "B+trust": { ws: 6, we: 4 },
    "B+boost": { ws: 4, we: 6 },
    "B+boost-noauthor": { ws: 4, we: 6 },
    "B+boost-noengager": { ws: 4, we: 6 },
    "B+comm": { wc: 3, we: 7 },
    "B+topic": { wt: 5, we: 5 },
    HV2: { ws: 3, wc: 2, we: 5 },
  },
  base: { x: BASE },
  pool: "normal",
  mode: "fast",
};

const data = dataset();
const T = computeCutTime(positiveEvents(data));
const run: RunParams = { split: "validation", variants: fixedVariants(CONFIG), pool: "normal", mode: "fast", base: BASE, specialFields: true };

function rowsOf(d: DatasetTables, user: number): PerUserRow[] {
  return runDataset("x", d, run, { holdT: T, onlyUsers: new Set([user]) }).perUser;
}

/** Events after the item: deleted, changed, or new ones (also the user's own, after T, so the item stays the same). */
function mutate(d: DatasetTables, item: Event, kind: "delete" | "change" | "add"): DatasetTables {
  const after = (e: { createdAt: number; eventId: number }): boolean => e.createdAt > item.t || (e.createdAt === item.t && e.eventId > item.id);
  const userIds = d.users.map((u) => u.userId).sort((a, b) => a - b);
  const next = (id: number): number => userIds[(userIds.indexOf(id) + 1) % userIds.length] as number;
  if (kind === "delete") {
    return {
      ...d,
      interactions: d.interactions.filter((e) => !after(e)),
      follows: d.follows.filter((f) => f.createdAt < item.t),
      memberships: d.memberships.filter((m) => m.joinedAt < item.t),
    };
  }
  if (kind === "change") {
    const rotate = { like: "comment", comment: "repost", repost: "like" } as const;
    return {
      ...d,
      interactions: d.interactions.map((e) => (after(e) ? { ...e, type: rotate[e.type] } : e)),
      follows: d.follows.map((f) => (f.createdAt >= item.t && next(f.followeeId) !== f.followerId ? { ...f, followeeId: next(f.followeeId) } : f)),
      memberships: d.memberships.map((m) => (m.joinedAt >= item.t ? { ...m, communityId: m.communityId + 100 } : m)),
      posts: d.posts.map((p) => (p.createdAt >= item.t && p.postId !== item.post ? { ...p, authorId: next(p.authorId), communityId: null } : p)),
      postTopics: d.postTopics?.map((pt) => {
        const post = d.posts.find((p) => p.postId === pt.postId);
        return post !== undefined && post.createdAt >= item.t && pt.postId !== item.post ? { ...pt, topic: 9 } : pt;
      }),
    };
  }
  let id = d.interactions.reduce((m, e) => Math.max(m, e.eventId), 0);
  const older = d.posts.filter((p) => p.createdAt < item.t).slice(0, 20);
  const interactions = [...d.interactions];
  for (const p of older) {
    for (const u of userIds) {
      if (u === p.authorId) continue;
      // The other users act at the item time with a larger id (not visible) and later; the user only after T.
      if (u !== item.user) interactions.push({ eventId: ++id, userId: u, postId: p.postId, type: "like", createdAt: item.t });
      interactions.push({ eventId: ++id, userId: u, postId: p.postId, type: "repost", createdAt: T + 1 });
    }
  }
  const follows = [...d.follows];
  for (const u of userIds) if (u !== item.user) follows.push({ followerId: item.user, followeeId: u, createdAt: item.t });
  const memberships = [...d.memberships];
  for (const c of d.communities) memberships.push({ userId: item.user, communityId: c.communityId, joinedAt: item.t });
  return { ...d, interactions, follows, memberships };
}

test("leakage: deleting, changing or adding events after t_u leaves the rows of every new method as they were", () => {
  const items = splitItems(positiveEvents(data), T, "validation");
  const whole = runDataset("x", data, run, { holdT: T }).perUser;
  const users = [...new Set(whole.map((r) => r.userId))];
  assert.ok(users.length >= 15, `${users.length} kept users`);
  // The methods do not all give one order, so an equal rank after a change means something.
  const ranks = (m: string): string => whole.filter((r) => r.method === m).map((r) => r.rank).join(",");
  assert.ok(new Set(METHODS.map(ranks)).size >= 6, "too few different methods");
  for (const user of users) {
    const item = items.get(user) as Event;
    const before = rowsOf(data, user);
    for (const kind of ["delete", "change", "add"] as const) {
      assert.deepEqual(rowsOf(mutate(data, item, kind), user), before, `user ${user} after "${kind}"`);
    }
  }
});

test("fast and reference modes give the same rows for the new methods", () => {
  const fast = runDataset("x", data, run, { holdT: T });
  const ref = runDataset("x", data, { ...run, mode: "reference" }, { holdT: T });
  assert.deepEqual(ref.perUser, fast.perUser);
  assert.equal(resultTexts({ datasets: [ref], inputs: {} }).coverage, resultTexts({ datasets: [fast], inputs: {} }).coverage);
});

test("the fields of the special groups: memberships of the user and a social signal anywhere in the pool", () => {
  const rows = runDataset("x", data, run, { holdT: T }).perUser;
  const items = splitItems(positiveEvents(data), T, "validation");
  for (const r of rows.filter((x) => x.method === "BL5")) {
    const item = items.get(r.userId) as Event;
    const joined = new Set(data.memberships.filter((m) => m.userId === r.userId && m.joinedAt < item.t).map((m) => m.communityId));
    assert.equal(r.nCommunities, joined.size, `user ${r.userId}`);
    assert.equal(typeof r.poolSocial, "boolean");
  }
  // With no follow at all, no pool post has a social signal. The CSV columns do not change.
  const lonely = runDataset("x", dataset({ follows: 0 }), run, { holdT: T }).perUser;
  assert.ok(lonely.length > 0 && lonely.every((r) => r.poolSocial === false && r.nFollowees === 0));
  assert.ok(rows.some((r) => r.poolSocial === true));
  assert.equal(resultTexts({ datasets: [runDataset("x", data, run, { holdT: T })], inputs: {} }).perUser.split("\n")[0], "dataset,split,method,user_id,bucket,n_history,n_followees,test_post_id,rank");
  // Without the flag the rows have no such fields (the P7 path).
  const plain = runDataset("x", data, { ...run, specialFields: false }, { holdT: T }).perUser;
  assert.ok(plain.every((r) => r.nCommunities === undefined && r.poolSocial === undefined));
});

test("B+topic needs the topics of the posts", () => {
  const { postTopics: _none, ...noTopics } = data;
  assert.throws(() => runDataset("x", noTopics, run, { holdT: T }), /post_topics/);
});

test("HV2 with wc = 0 ranks as B+boost does", () => {
  const variants = fixedVariants({
    ...CONFIG,
    methods: ["B+boost", "HV2"],
    params: { "B+boost": { ws: 4, we: 6 }, HV2: { ws: 4, wc: 0, we: 6 } },
  });
  const rows = runDataset("x", data, { ...run, variants }, { holdT: T }).perUser;
  const ranks = (m: string): number[] => rows.filter((r) => r.method === m).map((r) => r.rank);
  assert.deepEqual(ranks("HV2"), ranks("B+boost"));
});

const GRID: RunConfig = {
  ...CONFIG,
  methods: ["BL2", "BL4", "BL5", "TD", "B+trust", "B+boost", "B+comm", "B+topic", "HV2"],
  params: {
    BL4: { divisor: "grid" },
    BL5: { gravity: 1.5 },
    TD: { gamma: "grid", gravity: "grid" },
    "B+trust": { ws: "grid", we: "grid" },
    "B+boost": { ws: "grid", we: "grid" },
    "B+comm": { wc: "grid", we: "grid" },
    "B+topic": { wt: "grid", we: "grid" },
    HV2: { ws: "grid", wc: "grid", we: "grid" },
  },
};

test("tuning with the rank-only path gives the same table as tuning with full lists", () => {
  const rankOnly = tuneDataset("x", data, GRID, { holdT: T, rankOnly: true });
  const full = tuneDataset("x", data, GRID, { holdT: T, rankOnly: false });
  assert.deepEqual(rankOnly.rows, full.rows);
  assert.deepEqual(rankOnly.variants, full.variants);
  // The default of a round-2 config is the rank-only path: the same table again.
  assert.deepEqual(tuneDataset("x", data, GRID, { holdT: T }).rows, full.rows);
  const points = (m: string): number => full.rows.filter((r) => r.method === m).length;
  assert.deepEqual(
    ["BL4", "TD", "B+trust", "B+boost", "B+comm", "B+topic", "HV2"].map(points),
    [7, 10, 11, 11, 11, 11, 66],
  );
  assert.ok(new Set(full.rows.map((r) => r.valNdcg10)).size > 10, "the grid points differ");
  assert.equal(full.rows.find((r) => r.method === "B+boost" && r.value === "4/6")?.param, "ws/we");
  assert.equal(full.rows.find((r) => r.method === "HV2" && r.value === "1/2/7")?.param, "ws/wc/we");
});

test("equal values go to the smaller weight", () => {
  // No follow and no community post: S, T and C are 0 everywhere, so every weight gives the order of the base. (C also
  // counts the user's earlier positives in a community, so dropping the memberships alone would not make it 0.)
  const bare = dataset({ follows: 0, memberships: 0 });
  const lonely = { ...bare, posts: bare.posts.map((p) => ({ ...p, communityId: null })) };
  const out = tuneDataset("x", lonely, { ...GRID, methods: ["BL5", "B+trust", "B+boost", "HV2"], params: pick(["BL5", "B+trust", "B+boost", "HV2"]) }, { holdT: computeCutTime(positiveEvents(lonely)) });
  const chosen = (m: string): string | undefined => out.rows.find((r) => r.method === m && r.chosen)?.value;
  assert.equal(chosen("B+trust"), "0/10");
  assert.equal(chosen("B+boost"), "0/10");
  assert.equal(chosen("HV2"), "0/0/10");
});

function pick(methods: string[]): RunConfig["params"] {
  return Object.fromEntries(methods.filter((m) => GRID.params[m] !== undefined).map((m) => [m, GRID.params[m] as Record<string, "grid" | number>]));
}

test("HV2 with a fixed wc = 0 is tuned on ws alone and gives the values of B+boost", () => {
  const out = tuneDataset(
    "x",
    data,
    { ...GRID, methods: ["B+boost", "HV2"], params: { "B+boost": { ws: "grid", we: "grid" }, HV2: { ws: "grid", wc: 0, we: "grid" } } },
    { holdT: T },
  );
  const values = (m: string): string[] => out.rows.filter((r) => r.method === m).map((r) => r.valNdcg10);
  assert.equal(values("HV2").length, 11);
  assert.deepEqual(values("HV2"), values("B+boost"));
});
