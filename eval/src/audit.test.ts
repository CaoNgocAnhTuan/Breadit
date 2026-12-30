import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditCommand, auditDataset } from "./audit.ts";
import type { AuditTables } from "./audit.ts";
import { loadDataset } from "./canonical/dataset.ts";
import { tempDir, writeFixture } from "./checks/fixture.ts";
import type { FixtureTables } from "./checks/fixture.ts";

// TC1 (E9, design "Approach" 5). One hand-made dataset: every column of the five E9 files equals the value worked out by
// hand. Times are hours x 3600. T is the time of the 16th of the 20 positives (q = 0.8), 215 h = 774000 s; events 17 to 20
// are the test items. Posts: (id, author, community, created h)
//   p1 (u2, -, 10)  p2 (u3, c1, 20)  p3 (u2, -, 100)  p4 (u3, -, 150)  p5 (u6, -, 200)  p6 (u2, c1, 210)
// Follows (follower -> followee, hour): 1->2 (0), 1->3 (5), 1->6 (1000, after every item), 5->2 (0), 5->3 (1),
//   4->3 (999), 7->3 (0), 2->1 (0), 6->4 (0), 3->7 (0).
//
// Test items:
//   u1: event 17, likes p5 at 220 h. History 1 (p1, author u2): bucket 1-4. Followees {2, 3}: followee bucket 1-4.
//       Pool (window 52 h to 220 h): {p6, p5, p4, p3}; p5 is in it.
//   u4: event 18, likes p4 at 230 h. History 0. No followee at 230 h: followee bucket 0. Pool {p6, p5, p4, p3}.
//   u7: event 19, likes p4 at 235 h. History 0. Followees {3}: followee bucket 1-4. Pool {p6, p5, p4, p3}.
//   u5: event 20, likes p2 at 240 h. History 1. Followees {2, 3}: 1-4. p2 (20 h) is older than the window: left out.
//
// Weights of the test: alpha 40, beta 0, gravity 0.1; K (top lists and "share in the top K") = 2.
// Trust of u1 (m = 5, |F| = 2, one positive on a post of u2, none on u3): u2 = (1 + 2.5)/6 = 0.583333, u3 = 2.5/6 = 0.416666.
// Trust of u7 (|F| = 1, no history): u3 = 5/5 = 1. u4 has no followee.
const H = 3600;
const T = 215 * H;

const post = (post_id: number, author_id: number, community_id: number | null, hours: number) => ({
  post_id,
  author_id,
  community_id,
  created_at: hours * H,
});
const follow = (follower_id: number, followee_id: number, hours: number) => ({ follower_id, followee_id, created_at: hours * H });
const ev = (event_id: number, user_id: number, post_id: number, type: "like" | "comment" | "repost", hours: number) => ({
  event_id,
  user_id,
  post_id,
  type,
  created_at: hours * H,
});

const TABLES: FixtureTables = {
  users: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((user_id) => ({ user_id, joined_at: 0 })),
  follows: [
    follow(1, 2, 0),
    follow(1, 3, 5),
    follow(1, 6, 1000),
    follow(5, 2, 0),
    follow(5, 3, 1),
    follow(4, 3, 999),
    follow(7, 3, 0),
    follow(2, 1, 0),
    follow(6, 4, 0),
    follow(3, 7, 0),
  ],
  communities: [{ community_id: 1, created_at: 0 }],
  memberships: [],
  posts: [post(1, 2, null, 10), post(2, 3, 1, 20), post(3, 2, null, 100), post(4, 3, null, 150), post(5, 6, null, 200), post(6, 2, 1, 210)],
  interactions: [
    ev(1, 2, 2, "like", 21),
    ev(2, 6, 1, "like", 22),
    ev(3, 8, 1, "like", 23),
    ev(4, 9, 1, "like", 24),
    ev(5, 10, 1, "like", 25),
    ev(6, 11, 1, "like", 26),
    ev(7, 6, 3, "like", 101),
    ev(8, 3, 3, "like", 102),
    ev(9, 1, 1, "like", 103),
    ev(10, 2, 4, "comment", 151),
    ev(11, 6, 1, "comment", 152), // the second positive of u6 on p1: one repeated interaction
    ev(12, 3, 1, "like", 153),
    ev(13, 5, 1, "like", 154),
    ev(14, 6, 4, "repost", 155), // u6's validation item: a post not touched before, as the split rule needs
    ev(15, 2, 5, "like", 205),
    ev(16, 3, 6, "like", 215),
    ev(17, 1, 5, "like", 220),
    ev(18, 4, 4, "like", 230),
    ev(19, 7, 4, "like", 235),
    ev(20, 5, 2, "like", 240),
  ],
};

const WEIGHTS = { alpha: 40, beta: 0, gravity: 0.1 };
const OPTS = { split: "test" as const, weights: WEIGHTS, expectedT: T, topK: 2 };

const data = () => loadDataset(writeFixture(TABLES, { datasetId: "hand" }));
const run = (): AuditTables => auditDataset("hand", data(), OPTS);

/** The rows of a CSV text as objects. */
function rows(text: string): Record<string, string>[] {
  const lines = text.trimEnd().split("\n");
  const head = (lines[0] as string).split(",");
  return lines.slice(1).map((l) => Object.fromEntries(l.split(",").map((c, i) => [head[i] as string, c])));
}

function find(text: string, keys: Record<string, string>): Record<string, string> {
  const hit = rows(text).filter((r) => Object.entries(keys).every(([k, v]) => r[k] === v));
  assert.equal(hit.length, 1, `one row for ${JSON.stringify(keys)}, got ${hit.length}`);
  return hit[0] as Record<string, string>;
}

const header = (text: string): string => text.split("\n")[0] as string;

test("reach.csv: every column by history and by followee group", () => {
  const t = run().reach;
  assert.equal(
    header(t),
    "dataset,split,group_by,group,n_users,n_kept,candidate_recall,share_with_followee,test_author,test_engager,test_both,test_any,kept_test_any,pool_posts,pool_author,pool_engager,pool_both,pool_any",
  );
  // 2 group_by x 6 groups.
  assert.equal(rows(t).length, 12);
  const row = (group_by: string, group: string): string => {
    const r = find(t, { dataset: "hand", split: "test", group_by, group });
    return Object.values(r).slice(4).join(",");
  };
  // n_users, n_kept, recall, with followee, test author/engager/both/any, kept any, pool posts, pool author/engager/both/any
  // History 0 (u4, u7): u7's test post p4 is by u3 (followed), no followee engaged with it. u7's pool: author p4, engager p3 and p6.
  assert.equal(row("history", "0"), "2,2,1.000000,0.500000,0.500000,0.000000,0.000000,0.500000,0.500000,8,0.125000,0.250000,0.000000,0.375000");
  // History 1-4 (u1, u5): u1: p5 by u6 (not followed), u2 liked it. u5: p2 by u3 (followed), u2 liked it.
  // u1's pool: author p3, p4, p6; engager all four.
  assert.equal(row("history", "1-4"), "2,1,0.500000,1.000000,0.500000,1.000000,0.500000,1.000000,1.000000,4,0.750000,1.000000,0.750000,1.000000");
  assert.equal(row("history", "0-4"), "4,3,0.750000,0.750000,0.500000,0.500000,0.250000,0.750000,0.666667,12,0.333333,0.500000,0.250000,0.583333");
  assert.equal(row("history", "all"), row("history", "0-4"));
  assert.equal(row("history", "5-19"), "0,0,,,,,,,,0,,,,");
  assert.equal(row("history", "20+"), "0,0,,,,,,,,0,,,,");
  assert.equal(row("followees", "0"), "1,1,1.000000,0.000000,0.000000,0.000000,0.000000,0.000000,0.000000,4,0.000000,0.000000,0.000000,0.000000");
  assert.equal(row("followees", "1-4"), "3,2,0.666667,1.000000,0.666667,0.666667,0.333333,1.000000,1.000000,8,0.500000,0.750000,0.375000,0.875000");
  assert.equal(row("followees", "0-4"), "4,3,0.750000,0.750000,0.500000,0.500000,0.250000,0.750000,0.666667,12,0.333333,0.500000,0.250000,0.583333");
});

test("dist.csv: every column of the distributions of likes, age, engagement, social and trust", () => {
  const t = run().dist;
  assert.equal(header(t), "dataset,split,group_by,group,variable,set,n,p10,p50,p90,p99,mean,nonzero_share");
  // 2 group_by x 6 groups x 5 variables x 4 sets.
  assert.equal(rows(t).length, 240);
  const row = (group_by: string, group: string, variable: string, set: string): string => {
    const r = find(t, { group_by, group, variable, set });
    return Object.values(r).slice(6).join(",");
  };
  // n, p10, p50, p90, p99, mean, nonzero share. Group "all" = u1, u4, u7 (u5 is left out and has no ranking).
  assert.equal(row("history", "all", "likes", "test"), "3,0.000000,1.000000,1.000000,1.000000,0.666667,0.666667");
  assert.equal(row("history", "all", "age_hours", "test"), "3,20.000000,80.000000,85.000000,85.000000,61.666667,1.000000");
  assert.equal(row("history", "all", "engagement", "test"), "3,-15.250000,-15.000000,-4.000000,-4.000000,-11.416667,1.000000");
  assert.equal(row("history", "all", "social", "test"), "3,0.000000,0.583333,1.000000,1.000000,0.527778,0.666667");
  // trust: one value per followee behind the post: u2 behind p5 (u1), u3 behind p4 (u7).
  assert.equal(row("history", "all", "trust", "test"), "2,0.583333,0.583333,1.000000,1.000000,0.791667,1.000000");
  // The pool: 12 (user, post) pairs.
  assert.equal(row("history", "all", "likes", "pool"), "12,0.000000,1.000000,2.000000,2.000000,1.250000,0.833333");
  assert.equal(row("history", "all", "age_hours", "pool"), "12,20.000000,35.000000,130.000000,135.000000,63.333333,1.000000");
  assert.equal(row("history", "all", "engagement", "pool"), "12,-30.500000,-12.500000,-4.000000,-1.500000,-13.333333,1.000000");
  assert.equal(row("history", "all", "social", "pool"), "12,0.000000,0.583333,1.000000,1.000000,0.548611,0.583333");
  assert.equal(row("history", "all", "trust", "pool"), "10,0.416666,0.583333,1.000000,1.000000,0.658333,1.000000");
  // The top 2 of BL2 (p6, p5 for all three) and of BL5 at gravity 0.1 (p3, p6 for u1; p5, p3 for u4 and u7).
  assert.equal(row("history", "all", "age_hours", "bl2_top2"), "6,10.000000,20.000000,35.000000,35.000000,23.333333,1.000000");
  assert.equal(row("history", "all", "age_hours", "bl5_top2"), "6,10.000000,35.000000,135.000000,135.000000,76.666667,1.000000");
  assert.equal(row("history", "all", "likes", "bl2_top2"), "6,1.000000,1.000000,2.000000,2.000000,1.333333,1.000000");
  // By followee group: u4 alone in 0, u1 and u7 in 1-4.
  assert.equal(row("followees", "0", "age_hours", "test"), "1,80.000000,80.000000,80.000000,80.000000,80.000000,1.000000");
  assert.equal(row("followees", "0", "trust", "test"), "0,,,,,,");
  assert.equal(row("followees", "1-4", "likes", "test"), "2,1.000000,1.000000,1.000000,1.000000,1.000000,1.000000");
  assert.equal(row("history", "0", "social", "test"), "2,0.000000,0.000000,1.000000,1.000000,0.500000,0.500000");
  assert.equal(row("history", "1-4", "engagement", "test"), "1,-4.000000,-4.000000,-4.000000,-4.000000,-4.000000,1.000000");
  assert.equal(row("history", "5-19", "likes", "pool"), "0,,,,,,");
});

test("rank_shift.csv: ranks of the test post under BL1, BL3, BL2 and H, and the move from BL2 to H", () => {
  const t = run().rankShift;
  assert.equal(
    header(t),
    "dataset,split,group_by,group,test_signal,k,n,bl1_median,bl3_median,bl2_median,h_median,bl1_top,bl3_top,bl2_top,h_top,moved_up,same,moved_down,shift_p10,shift_p50,shift_p90,shift_mean",
  );
  // 2 group_by x 6 groups x 3 values of test_signal.
  assert.equal(rows(t).length, 36);
  const row = (group_by: string, group: string, test_signal: string): string => {
    const r = find(t, { group_by, group, test_signal });
    return Object.values(r).slice(5).join(",");
  };
  // Ranks (BL1, BL3, BL2, H): u1 p5: 2, 3, 2, 3 (down 1). u4 p4: 3, 4, 3, 3. u7 p4: 3, 4, 3, 2 (up 1).
  assert.equal(row("history", "all", "all"), "2,3,3,4,3,3,0.333333,0.000000,0.333333,0.333333,0.333333,0.333333,0.333333,-1,0,1,0.000000");
  assert.equal(row("history", "all", "yes"), "2,2,2,3,2,2,0.500000,0.000000,0.500000,0.500000,0.500000,0.000000,0.500000,-1,-1,1,0.000000");
  assert.equal(row("history", "all", "no"), "2,1,3,4,3,3,0.000000,0.000000,0.000000,0.000000,0.000000,1.000000,0.000000,0,0,0,0.000000");
  assert.equal(row("history", "1-4", "all"), "2,1,2,3,2,3,1.000000,0.000000,1.000000,0.000000,0.000000,0.000000,1.000000,-1,-1,-1,-1.000000");
  assert.equal(row("history", "5-19", "all"), "2,0,,,,,,,,,,,,,,,");
});

test("checks.csv: repeated interactions, late follows, left-out posts and the reach with every edge turned around", () => {
  const t = run().checks;
  assert.equal(header(t), "dataset,split,check,group_by,group,count,total,share");
  const row = (check: string, group_by: string, group: string): string => {
    const r = find(t, { check, group_by, group });
    return `${r.count},${r.total},${r.share}`;
  };
  assert.equal(row("repeated_interactions", "history", "all"), "1,20,0.050000");
  // Follow links of the test users dated at or after their item.
  assert.equal(row("follows_after_t", "history", "0"), "1,2,0.500000");
  assert.equal(row("follows_after_t", "history", "1-4"), "1,5,0.200000");
  assert.equal(row("follows_after_t", "history", "all"), "2,7,0.285714");
  assert.equal(row("follows_after_t", "followees", "1-4"), "1,6,0.166667");
  // Users with no followee at t who have one later (u4).
  assert.equal(row("followees_only_after_t", "history", "0"), "1,2,0.500000");
  assert.equal(row("followees_only_after_t", "history", "1-4"), "0,2,0.000000");
  assert.equal(row("followees_only_after_t", "followees", "0"), "1,1,1.000000");
  assert.equal(row("left_out_older_than_window", "history", "1-4"), "1,2,0.500000");
  assert.equal(row("left_out_older_than_window", "history", "all"), "1,4,0.250000");
  assert.equal(row("left_out_pool_cap", "history", "all"), "0,4,0.000000");
  assert.equal(row("left_out_other", "history", "all"), "0,4,0.000000");
  // Turned around, the followees are the followers: u1 {2}, u4 {6}, u5 {}, u7 {3}.
  assert.equal(row("reversed_with_followee", "history", "0"), "2,2,1.000000");
  assert.equal(row("reversed_with_followee", "history", "1-4"), "1,2,0.500000");
  assert.equal(row("reversed_test_author", "history", "all"), "1,4,0.250000"); // u7 only: u3 wrote p4
  assert.equal(row("reversed_test_engager", "history", "all"), "2,4,0.500000"); // u1 (u2 on p5) and u4 (u6 on p4)
  assert.equal(row("reversed_test_any", "history", "all"), "3,4,0.750000");
  assert.equal(row("reversed_test_any", "history", "0"), "2,2,1.000000");
});

test("foryou.csv: how often the test post is by a followee, and how often the real For You holds it", () => {
  const t = run().forYou;
  assert.equal(header(t), "dataset,split,group_by,group,n_users,followee_author,followee_author_share,in_for_you,for_you_recall");
  assert.equal(rows(t).length, 12);
  const row = (group_by: string, group: string): string => Object.values(find(t, { group_by, group })).slice(4).join(",");
  // u7: p4 by a followee, no community. u5: p2 by a followee but in a community, so For You does not show it.
  assert.equal(row("history", "0"), "2,1,0.500000,1,0.500000");
  assert.equal(row("history", "1-4"), "2,1,0.500000,0,0.000000");
  assert.equal(row("history", "all"), "4,2,0.500000,1,0.250000");
  assert.equal(row("followees", "0"), "1,0,0.000000,0,0.000000");
  assert.equal(row("followees", "1-4"), "3,2,0.666667,1,0.333333");
  assert.equal(row("history", "20+"), "0,0,,0,");
});

test("a pool cap that leaves the test post out is counted as the cap, not as age", () => {
  const t = auditDataset("hand", data(), { ...OPTS, setting: { windowSec: 168 * H, maxPosts: 1 } });
  // With one post per pool only the newest (p6) stays: u1, u4 and u7 lose their item to the cap, u5 to the window.
  const row = (check: string): string => Object.values(find(t.checks, { check, group_by: "history", group: "all" })).slice(5).join(",");
  assert.equal(row("left_out_pool_cap"), "3,4,0.750000");
  assert.equal(row("left_out_older_than_window"), "1,4,0.250000");
  assert.equal(row("left_out_other"), "0,4,0.000000");
});

// ---------------------------------------------------------------- the command

/** A dataset folder <dir>/<id> and an empty folder of run configs. */
function commandEnv(): { dataDir: string; configDir: string } {
  const dataDir = tempDir("audit-data-");
  cpSync(writeFixture(TABLES, { datasetId: "hand" }), join(dataDir, "hand"), { recursive: true });
  return { dataDir, configDir: tempDir("audit-config-") };
}

const APPROVED = { datasets: ["hand"], split: "test", testApprovedBy: "author" };

test("the test split of a dataset with no approved test config is refused, and nothing is written", () => {
  const { dataDir, configDir } = commandEnv();
  const out = join(tempDir("audit-out-"), "e9");
  const env = { dataDir, configDir, cutTimes: { hand: T }, weights: WEIGHTS };
  // The split has no default: the command line always says which split runs.
  assert.throws(() => auditCommand(["hand", "--out", out], env), /--split/);
  assert.throws(() => auditCommand(["hand", "--split", "test", "--out", out], env), /approv/i);
  // A config with no approval, or one that does not name the dataset, is not an approval either.
  writeFileSync(join(configDir, "a.json"), JSON.stringify({ datasets: ["hand"], split: "test" }), "utf8");
  writeFileSync(join(configDir, "b.json"), JSON.stringify({ datasets: ["other"], split: "test", testApprovedBy: "author" }), "utf8");
  writeFileSync(join(configDir, "c.json"), JSON.stringify({ datasets: ["hand"], split: "validation", testApprovedBy: "author" }), "utf8");
  assert.throws(() => auditCommand(["hand", "--split", "test", "--out", out], env), /approv/i);
  assert.throws(() => readdirSync(out), /ENOENT/);
  // The validation split needs no approval.
  assert.doesNotThrow(() => auditCommand(["hand", "--split", "validation", "--out", out], env));
});

test("with an approved config the command writes the five files and a manifest, the same bytes twice", () => {
  const { dataDir, configDir } = commandEnv();
  writeFileSync(join(configDir, "p.json"), JSON.stringify(APPROVED), "utf8");
  const env = { dataDir, configDir, cutTimes: { hand: T }, weights: WEIGHTS };
  const root = tempDir("audit-out-");
  const a = join(root, "a");
  const b = join(root, "b");
  mkdirSync(a);
  auditCommand(["hand", "--split", "test", "--out", a], env);
  auditCommand(["hand", "--split", "test", "--out", b], env);
  const names = ["checks.csv", "dist.csv", "foryou.csv", "manifest.json", "rank_shift.csv", "reach.csv"];
  assert.deepEqual(readdirSync(a).sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)), names);
  for (const n of names) assert.equal(readFileSync(join(a, n), "utf8"), readFileSync(join(b, n), "utf8"), n);
  const manifest = JSON.parse(readFileSync(join(a, "manifest.json"), "utf8")) as { runId: string; files: Record<string, { rows: number }> };
  assert.equal(manifest.runId, "p11-e9-hand");
  assert.deepEqual(Object.keys(manifest.files), names.filter((n) => n !== "manifest.json"));
  assert.equal(manifest.files["reach.csv"]?.rows, 12);
});

test("a wrong T stops the command before anything is written", () => {
  const { dataDir, configDir } = commandEnv();
  writeFileSync(join(configDir, "p.json"), JSON.stringify(APPROVED), "utf8");
  const out = join(tempDir("audit-out-"), "e9");
  assert.throws(() => auditCommand(["hand", "--split", "test", "--out", out], { dataDir, configDir, cutTimes: { hand: T + 1 }, weights: WEIGHTS }), /T of dataset hand/);
  assert.throws(() => readdirSync(out), /ENOENT/);
});
