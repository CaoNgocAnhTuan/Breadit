import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PAIRS_HEADER, bootstrapMany, h3Verdicts, pairRows, pairVerdictLines, pairsText, unitOf } from "./pairs.ts";
import type { PairRow } from "./pairs.ts";
import { harnessCommand } from "./commands.ts";
import type { RunConfig } from "./config.ts";
import type { DatasetRun, PerUserRow, RunResult } from "./run.ts";
import { computeCutTime } from "./run.ts";
import { positiveEvents } from "./index-data.ts";
import { loadDataset } from "../canonical/dataset.ts";
import { tempDir, writeFixture } from "../checks/fixture.ts";
import { holm, pairedBootstrap, randomizationTest, statOpts } from "../stats.ts";
import { f6 } from "../metrics.ts";

// TC13 and TC14 (task p11-round2-dataset-v2, design "Approach" 6 and 7): pairs.csv, the H3 rule and the N0 gate.

const STATS = { ...statOpts(), resamples: 2000, permutations: 2000 };

interface U {
  user: number;
  h: number;
  followees: number;
  communities: number;
  social: boolean;
  base: number;
  boost: number;
}

const bucket = (n: number): string => (n === 0 ? "0" : n <= 4 ? "1-4" : n <= 19 ? "5-19" : "20+");

function run(dataset: string, users: readonly U[]): DatasetRun {
  const perUser: PerUserRow[] = [];
  for (const [method, pick] of [["BL5", (u: U) => u.base], ["B+boost", (u: U) => u.boost]] as const) {
    for (const u of users) {
      perUser.push({
        dataset, split: "validation", method, userId: u.user, bucket: bucket(u.h), nHistory: u.h, nFollowees: u.followees,
        testPostId: 1, rank: pick(u), nCommunities: u.communities, poolSocial: u.social,
      });
    }
  }
  return { dataset, split: "validation", T: 0, perUser, summary: [], coverage: [], leftOut: [] };
}

const R1: U[] = [
  { user: 1, h: 0, followees: 2, communities: 0, social: true, base: 3, boost: 1 },
  { user: 2, h: 2, followees: 0, communities: 0, social: false, base: 2, boost: 2 },
  { user: 3, h: 7, followees: 5, communities: 1, social: true, base: 11, boost: 4 },
  { user: 4, h: 30, followees: 25, communities: 2, social: true, base: 1, boost: 3 },
];
const R2: U[] = [
  { user: 1, h: 0, followees: 0, communities: 0, social: false, base: 2, boost: 1 },
  { user: 2, h: 3, followees: 3, communities: 1, social: true, base: 5, boost: 5 },
];
const RESULT: RunResult = { datasets: [run("syn2-S1-r1", R1), run("syn2-S1-r2", R2)], inputs: {} };
const CFG: RunConfig = {
  datasets: ["syn2-S1-r1", "syn2-S1-r2"],
  split: "validation",
  methods: ["BL5", "B+boost"],
  params: { BL5: { gravity: 1.5 }, "B+boost": { ws: 4, we: 6 } },
  base: { "syn2-S1-r1": { method: "BL5", params: { gravity: 1.5 } }, "syn2-S1-r2": { method: "BL5", params: { gravity: 1.5 } } },
  pairs: [{ method: "B+boost", ref: "base", family: "F3" }],
  pool: "normal",
  mode: "fast",
};
const rows = pairRows(RESULT, CFG, STATS);

function row(dataset: string, metric: string, groupBy: string, group: string): PairRow {
  const hit = rows.filter((r) => r.dataset === dataset && r.metric === metric && r.groupBy === groupBy && r.group === group);
  assert.equal(hit.length, 1, `${dataset} ${metric} ${groupBy} ${group}`);
  return hit[0] as PairRow;
}

const close = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const nd = (rank: number): number => (rank <= 10 ? 1 / Math.log2(rank + 1) : 0);
const mean = (x: readonly number[]): number => x.reduce((a, b) => a + b, 0) / x.length;
const sd = (x: readonly number[]): number => Math.sqrt(x.reduce((a, b) => a + (b - mean(x)) ** 2, 0) / (x.length - 1));

test("the unit of a dataset: a synthetic v2 world joins its seeds, any other dataset stands alone", () => {
  assert.equal(unitOf("syn2-S1-r3"), "syn2-S1");
  assert.equal(unitOf("bluesky2023"), "bluesky2023");
  assert.equal(unitOf("syn-W2M-M"), "syn-W2M-M");
});

test("bootstrapMany gives, for each list, what pairedBootstrap gives", () => {
  const a = [0.5, 0, 0.25, -0.5, 1, 0, 0, 0.125];
  const b = [0, 0, 0, 1, 0, 0, 0, 0];
  const c = [-1, -0.5, 0.3, 0.1, 0.2, 0.7, -0.2, 0.9];
  assert.deepEqual(bootstrapMany([a, b, c], STATS), [a, b, c].map((d) => pairedBootstrap(d, STATS)));
});

test("means, difference, interval and d_z equal the hand work", () => {
  const d = [nd(1) - nd(3), 0]; // users 1 and 2 of r1: history 0-4
  const r = row("syn2-S1-r1", "ndcg@10", "history", "0-4");
  assert.equal(r.n, 2);
  close(r.meanMethod, (nd(1) + nd(2)) / 2);
  close(r.meanRef, (nd(3) + nd(2)) / 2);
  close(r.meanDiff, 0.25);
  const b = pairedBootstrap(d, STATS);
  assert.deepEqual([r.ciLow, r.ciHigh], [b.ciLow, b.ciHigh]);
  assert.equal(f6(r.dz), "0.707107"); // mean 0.25 over the sample sd of [0.5, 0]
  assert.equal(r.method, "B+boost");
  assert.equal(r.ref, "BL5");
  assert.equal(r.vsBase, true);
  const recall = row("syn2-S1-r1", "recall@10", "history", "all");
  assert.equal(recall.n, 4);
  close(recall.meanMethod, 1);
  close(recall.meanRef, 0.75);
  close(recall.meanDiff, 0.25);
});

test("joined seeds keep each user once, with user ids that repeat across seeds", () => {
  const d = [nd(1) - nd(3), 0, nd(4) - nd(11), nd(3) - nd(1), nd(1) - nd(2), 0];
  const r = row("syn2-S1", "ndcg@10", "history", "all");
  assert.equal(r.n, 6);
  close(r.meanDiff, mean(d));
  close(r.dz, mean(d) / sd(d));
  const b = pairedBootstrap(d, STATS);
  assert.deepEqual([r.ciLow, r.ciHigh], [b.ciLow, b.ciHigh]);
  assert.equal(row("syn2-S1", "ndcg@10", "history", "0-4").n, 4);
});

test("followee groups and the three special groups", () => {
  const n = (groupBy: string, group: string): number => row("syn2-S1", "ndcg@10", groupBy, group).n;
  assert.deepEqual(["0", "1-4", "0-4", "5-19", "20+"].map((g) => n("followees", g)), [2, 2, 4, 1, 1]);
  assert.equal(n("special", "cold_with_followee"), 1); // user 1 of r1 only: user 1 of r2 follows nobody
  assert.equal(n("special", "pool_social"), 4);
  assert.equal(n("special", "no_social_ties"), 2); // no followee and no community
  close(row("syn2-S1", "ndcg@10", "special", "cold_with_followee").meanDiff, nd(1) - nd(3));
  // A group with no user has n 0 and empty cells; one user, or equal differences, has no d_z.
  const empty = row("syn2-S1-r2", "ndcg@10", "history", "20+");
  assert.equal(empty.n, 0);
  assert.ok(Number.isNaN(empty.meanDiff) && Number.isNaN(empty.dz));
  assert.ok(Number.isNaN(row("syn2-S1", "ndcg@10", "special", "cold_with_followee").dz));
});

test("only NDCG@10 of the groups 0-4, 5-19 and 20+ of the joined seeds is confirmatory, with Holm over those three", () => {
  const confirmatory = rows.filter((r) => r.label === "confirmatory");
  assert.deepEqual(confirmatory.map((r) => `${r.dataset} ${r.metric} ${r.groupBy} ${r.group}`), [
    "syn2-S1 ndcg@10 history 0-4",
    "syn2-S1 ndcg@10 history 5-19",
    "syn2-S1 ndcg@10 history 20+",
  ]);
  assert.ok(rows.filter((r) => r.label === "exploratory").every((r) => r.pRaw === null && r.pHolm === null));
  const d = [nd(1) - nd(3), 0, nd(1) - nd(2), 0];
  close(confirmatory[0]?.pRaw as number, randomizationTest(d, STATS));
  const adjusted = holm(confirmatory.map((r, i) => ({ key: String(i), p: r.pRaw as number })));
  assert.deepEqual(confirmatory.map((r) => r.pHolm), adjusted);
});

test("pairs.csv has its columns, one row for each pair, metric and group, and empty cells for a missing number", () => {
  assert.deepEqual(PAIRS_HEADER.join(","), "dataset,family,method,ref,vs_base,metric,group_by,group,n,mean_method,mean_ref,mean_diff,ci_low,ci_high,d_z,p_raw,p_holm,label");
  const lines = pairsText(rows).trimEnd().split("\n");
  assert.equal(lines.length - 1, rows.length);
  assert.equal(rows.length, 3 * 2 * 14); // r1, r2 and the joined world, two metrics, 6 + 5 + 3 groups
  assert.ok(lines.includes("syn2-S1-r2,F3,B+boost,BL5,1,ndcg@10,history,20+,0,,,,,,,,,exploratory"));
  assert.equal(pairsText(pairRows(RESULT, CFG, STATS)), pairsText(rows));
});

test("a pair needs the special fields of the run", () => {
  const bare: RunResult = { datasets: RESULT.datasets.map((d) => ({ ...d, perUser: d.perUser.map(({ poolSocial: _p, nCommunities: _n, ...r }) => r) })), inputs: {} };
  assert.throws(() => pairRows(bare, CFG, STATS), /specialFields/);
});

// ---- TC14: the verdicts ----

function fake(over: Partial<PairRow>): PairRow {
  return {
    dataset: "syn2-S1", family: "F3", method: "B+boost", ref: "BL5", vsBase: true, metric: "ndcg@10", groupBy: "history", group: "0-4",
    n: 100, meanMethod: 0.2, meanRef: 0.1, meanDiff: 0.1, ciLow: 0.01, ciHigh: 0.2, dz: 0.3, pRaw: 0.001, pHolm: 0.003, label: "confirmatory", ...over,
  };
}

const seeds = (diffs: readonly number[]): PairRow[] =>
  diffs.map((meanDiff, i) => fake({ dataset: `syn2-S1-r${i + 1}`, meanDiff, pRaw: null, pHolm: null, label: "exploratory" }));

test("H3 passes only when the Holm p, the interval and every seed agree", () => {
  const verdict = (joined: Partial<PairRow>, diffs: readonly number[]): boolean => h3Verdicts([fake(joined), ...seeds(diffs)], STATS)[0]?.pass as boolean;
  const good = [0.1, 0.2, 0.1, 0.3, 0.1];
  assert.equal(verdict({}, good), true);
  assert.equal(verdict({ pHolm: 0.05 }, good), false);
  assert.equal(verdict({ ciLow: 0 }, good), false);
  assert.equal(verdict({}, [0.1, 0.2, 0, 0.3, 0.1]), false);
  assert.equal(verdict({}, [0.1, 0.2, -0.1, 0.3, 0.1]), false);
  const v = h3Verdicts([fake({}), ...seeds([0.1, -0.2, 0.1, 0.3, 0.1])], STATS);
  assert.deepEqual([v.length, v[0]?.unit, v[0]?.seedsAbove, v[0]?.seeds], [1, "syn2-S1", 4, 5]);
  // A real dataset has no seeds: the p and the interval decide.
  assert.equal(h3Verdicts([fake({ dataset: "bluesky2023" })], STATS)[0]?.pass, true);
  assert.deepEqual(h3Verdicts([fake({ label: "exploratory", family: "" })], STATS), []);
});

test("the N0 gate fails only when the interval of the gain over all users lies above 0", () => {
  const gate = (ciLow: number): { lines: string[]; gateFailed: boolean } =>
    pairVerdictLines([fake({ dataset: "syn2-N0", family: "gate", group: "all", ciLow, pRaw: null, pHolm: null, label: "exploratory" })], STATS);
  assert.equal(gate(0.001).gateFailed, true);
  assert.match(gate(0.001).lines.join("\n"), /N0 gate syn2-N0: fail/);
  assert.equal(gate(0).gateFailed, false);
  assert.equal(gate(-0.2).gateFailed, false);
  assert.match(gate(-0.2).lines.join("\n"), /N0 gate syn2-N0: pass/);
  assert.throws(() => pairVerdictLines([fake({ family: "gate", group: "all", n: 0, ciLow: Number.NaN })], STATS), /gate/);
});

// A tiny dataset where the followed author's posts are old and many newer posts are not followed: B+boost lifts the
// liked post, so a gate on this data must fail.
function liftedDataset(): string {
  const users = [...Array.from({ length: 25 }, (_, i) => i + 1), 100, 101].map((id) => ({ user_id: id, joined_at: 0 }));
  const follows = Array.from({ length: 25 }, (_, i) => ({ follower_id: i + 1, followee_id: 100, created_at: 0 }));
  const posts = [
    ...Array.from({ length: 25 }, (_, i) => ({ post_id: i + 1, author_id: 100, community_id: null, created_at: 1000 + i })),
    ...Array.from({ length: 40 }, (_, i) => ({ post_id: 101 + i, author_id: 101, community_id: null, created_at: 2000 + i })),
  ];
  const interactions = Array.from({ length: 25 }, (_, i) => ({ event_id: i + 1, user_id: i + 1, post_id: i + 1, type: "like", created_at: 3000 + i }));
  const dataDir = tempDir("pairs-data-");
  cpSync(writeFixture({ users, follows, posts, interactions }, { datasetId: "x" }), join(dataDir, "x"), { recursive: true });
  return dataDir;
}

test("the harness writes pairs.csv into the manifest, and stops after writing when the gate fails", () => {
  const dataDir = liftedDataset();
  const T = computeCutTime(positiveEvents(loadDataset(join(dataDir, "x"))));
  const config = (ws: number): string => {
    const path = join(tempDir("pairs-cfg-"), "gate.json");
    const cfg: RunConfig = {
      datasets: ["x"], split: "validation", methods: ["BL2", "B+boost"], params: { "B+boost": { ws, we: 10 - ws } },
      base: { x: { method: "BL2", params: {} } }, pairs: [{ method: "B+boost", ref: "base", family: "gate" }], pool: "normal", mode: "fast",
    };
    writeFileSync(path, JSON.stringify(cfg), "utf8");
    return path;
  };
  const passOut = tempDir("pairs-out-");
  const lines = harnessCommand([config(0), "--out", passOut], { dataDir, cutTimes: { x: T } });
  assert.match(lines.join("\n"), /N0 gate x: pass/);
  const failOut = tempDir("pairs-out-");
  assert.throws(() => harnessCommand([config(10), "--out", failOut], { dataDir, cutTimes: { x: T } }), /N0 gate failed/);
  for (const out of [passOut, failOut]) {
    assert.ok(existsSync(join(out, "pairs.csv")));
    const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")) as { files: Record<string, unknown> };
    assert.ok(Object.keys(manifest.files).includes("pairs.csv"));
    // per_user.csv has the columns it always had.
    assert.equal(readFileSync(join(out, "per_user.csv"), "utf8").split("\n")[0], "dataset,split,method,user_id,bucket,n_history,n_followees,test_post_id,rank");
  }
});
