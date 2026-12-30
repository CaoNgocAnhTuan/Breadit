import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sha256Hex } from "./canonical/csv.ts";
import { pairsText } from "./harness/pairs.ts";
import type { PairMetric, PairRow } from "./harness/pairs.ts";
import { COVERAGE_HEADER, LEFTOUT_HEADER, SUMMARY_HEADER } from "./harness/write.ts";
import { csvText } from "./results-csv.ts";
import { parseCsv } from "./report/read.ts";
import { report2Command } from "./report2.ts";

// TC16 (design DW10): the final table has the eight methods of DW10 plus BL0, both groups and all columns, and each row has its
// label. The fixture writes small result folders with made-up numbers. Every number is a function of (dataset, method, group,
// metric), so the expected cells are worked out here and not read back from the code under test.

const SEEDS = [1, 2, 3, 4, 5];
const HISTORY = ["0", "1-4", "0-4", "5-19", "20+", "all"];
const FOLLOWEES = ["0", "1-4", "0-4", "5-19", "20+"];
const SPECIAL = ["cold_with_followee", "pool_social", "no_social_ties"];
const METHODS = ["BL0", "BL2", "BL4", "BL5", "H", "TD", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "B+comm", "B+topic", "HV2"];
const METRICS: PairMetric[] = ["ndcg@10", "recall@10"];

interface RunSpec {
  runId: string;
  unit: string;
  datasets: string[];
  methods: string[];
  base: string;
  /** (method, ref) pairs; ref "base" stands for the base. */
  pairs: Array<[string, string]>;
}

const pairList = (methods: string[], base: string): Array<[string, string]> => {
  const out: Array<[string, string]> = methods.filter((m) => m !== base).map((m) => [m, "base"]);
  for (const m of ["HV2", "B+trust", "B+boost-noauthor", "B+boost-noengager"]) if (methods.includes(m)) out.push([m, "B+boost"]);
  if (methods.includes("BL0")) out.push(["B+boost", "BL0"]);
  return out;
};

const spec = (runId: string, unit: string, datasets: string[], methods: string[], base: string): RunSpec =>
  ({ runId, unit, datasets, methods, base, pairs: pairList(methods, base) });

const world = (w: string): string[] => SEEDS.map((r) => `syn2-${w}-r${r}`);
const COMMON = METHODS.filter((m) => m !== "B+comm" && m !== "B+topic");
const WITH_SIGNALS = METHODS;
const AGE_METHODS = ["BL0", "BL5", "B+trust", "B+boost"];

const SPECS: RunSpec[] = [
  spec("p11-test-digg", "digg2009", ["digg2009"], COMMON, "TD"),
  spec("p11-test-w2m", "syn-W2M-M", ["syn-W2M-M"], METHODS.filter((m) => m !== "B+topic"), "BL4"),
  spec("p11-test-bluesky", "bluesky2023", ["bluesky2023"], COMMON, "BL5"),
  spec("p11-test-bluesky-f1h", "bluesky2023", ["bluesky2023"], AGE_METHODS, "BL5"),
  spec("p11-test-bluesky-f1d", "bluesky2023", ["bluesky2023"], AGE_METHODS, "BL5"),
  spec("p11-test-S1", "syn2-S1", world("S1"), WITH_SIGNALS, "BL2"),
  spec("p11-test-S2", "syn2-S2", world("S2"), WITH_SIGNALS, "TD"),
  spec("p11-test-B0", "syn2-B0", world("B0"), WITH_SIGNALS, "BL4"),
  spec("p11-test-C1", "syn2-C1", world("C1"), WITH_SIGNALS, "TD"),
  spec("p11-test-C2", "syn2-C2", world("C2"), WITH_SIGNALS, "BL5"),
  { runId: "p11-test-N0", unit: "syn2-N0", datasets: world("N0"), methods: ["BL2", "B+boost"], base: "BL2", pairs: [["B+boost", "base"]] },
];

const f6 = (x: number): string => x.toFixed(6);

/** The made-up value of a method: it depends on the dataset (or joined unit), the group, the metric and the follow age. */
function value(dataset: string, method: string, group: string, metric: PairMetric, runId: string): number {
  const d = [...dataset].reduce((s, c) => s + c.charCodeAt(0), 0) % 97;
  const age = method.startsWith("B+") || method === "BL0" ? (runId.endsWith("f1h") ? 1 : runId.endsWith("f1d") ? 2 : 0) : 0;
  return (100000 + 1000 * METHODS.indexOf(method) + 100 * HISTORY.indexOf(group) + d + (metric === "recall@10" ? 200000 : 0) - 7 * age) / 1e6;
}
const nOf = (dataset: string, group: string): number => 100 + 10 * HISTORY.indexOf(group) + (dataset.length % 7);
const dzOf = (method: string): number => (METHODS.indexOf(method) + 1) / 1000;
const covOf = (dataset: string, method: string): number => (METHODS.indexOf(method) + 1 + Number(/r(\d)$/.exec(dataset)?.[1] ?? 0)) / 100;
const testUsers = (dataset: string, bucket: string): number => 1000 + HISTORY.indexOf(bucket) * 10 + (dataset.length % 5);
const leftOut = (dataset: string, bucket: string): number => 100 + HISTORY.indexOf(bucket) + (dataset.length % 3);

/** The gain of B+boost on syn2-S1 in group 0-4 by seed: seed 3 is negative, so H3 fails on S1. Every other diff is the values'. */
const S1_SEED_GAIN = [0.002, 0.001, -0.001, 0.003, 0.002];

function pairRowsOf(s: RunSpec): PairRow[] {
  const units = s.datasets.length > 1 ? [...s.datasets, s.unit] : s.datasets;
  const rows: PairRow[] = [];
  for (const dataset of units) {
    const joined = dataset === s.unit;
    for (const [method, ref] of s.pairs) {
      const refId = ref === "base" ? s.base : ref;
      const f3 = method === "B+boost" && ref === "base" && (s.runId === "p11-test-bluesky" || s.runId === "p11-test-S1");
      const gate = s.runId === "p11-test-N0";
      for (const metric of METRICS) {
        for (const [groupBy, groups] of [["history", HISTORY], ["followees", FOLLOWEES], ["special", SPECIAL]] as const) {
          for (const group of groups) {
            const mm = value(dataset, method, group, metric, s.runId);
            const mr = value(dataset, refId, group, metric, s.runId);
            // The made-up gate row is below the base, so the gate passes; a test turns it around.
            let diff = gate ? -0.001 : mm - mr;
            const seed = /^syn2-S1-r(\d)$/.exec(dataset)?.[1];
            if (f3 && metric === "ndcg@10" && groupBy === "history" && group === "0-4" && seed !== undefined) diff = S1_SEED_GAIN[Number(seed) - 1] as number;
            const confirmatory = f3 && joined && metric === "ndcg@10" && groupBy === "history" && ["0-4", "5-19", "20+"].includes(group);
            rows.push({
              dataset, family: f3 ? "F3" : gate ? "gate" : "", method, ref: refId, vsBase: ref === "base", metric, groupBy, group,
              n: nOf(dataset, group), meanMethod: mm, meanRef: mr, meanDiff: diff, ciLow: diff - 0.0005, ciHigh: diff + 0.0005, dz: dzOf(method),
              pRaw: confirmatory ? 0.001 : null, pHolm: confirmatory ? 0.003 : null, label: confirmatory ? "confirmatory" : "exploratory",
            });
          }
        }
      }
    }
  }
  return rows;
}

function writeRun(dir: string, s: RunSpec): void {
  const out = join(dir, s.runId);
  mkdirSync(out, { recursive: true });
  const summary: string[][] = [];
  const coverage: string[][] = [];
  const left: string[][] = [];
  for (const dataset of s.datasets) {
    for (const method of s.methods) {
      for (const bucket of HISTORY) {
        summary.push([dataset, "test", method, "10", bucket, String(nOf(dataset, bucket)), f6(value(dataset, method, bucket, "recall@10", s.runId)), f6(value(dataset, method, bucket, "ndcg@10", s.runId))]);
      }
      coverage.push([dataset, "test", method, "10", f6(covOf(dataset, method))]);
    }
    for (const bucket of HISTORY) left.push([dataset, "test", bucket, String(testUsers(dataset, bucket)), String(leftOut(dataset, bucket))]);
  }
  const files: Record<string, string> = {
    "coverage.csv": csvText(COVERAGE_HEADER, coverage),
    "leftout.csv": csvText(LEFTOUT_HEADER, left),
    "pairs.csv": pairsText(pairRowsOf(s)),
    "summary.csv": csvText(SUMMARY_HEADER, summary),
  };
  const entries: Record<string, { rows: number; sha256: string }> = {};
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(out, name), text);
    entries[name] = { rows: text.split("\n").length - 2, sha256: sha256Hex(text) };
  }
  writeFileSync(join(out, "manifest.json"), JSON.stringify({ files: entries }) + "\n");
}

function fixture(): string {
  const dir = mkdtempSync(join(tmpdir(), "report2-"));
  for (const s of SPECS) writeRun(dir, s);
  return dir;
}

/** Rewrites one listed file of a run and its manifest entry, so only the content changes. */
function rewrite(dir: string, runId: string, name: string, change: (text: string) => string): void {
  const path = join(dir, runId, name);
  const text = change(readFileSync(path, "utf8"));
  writeFileSync(path, text);
  const m = JSON.parse(readFileSync(join(dir, runId, "manifest.json"), "utf8")) as { files: Record<string, { sha256: string }> };
  (m.files[name] as { sha256: string }).sha256 = sha256Hex(text);
  writeFileSync(join(dir, runId, "manifest.json"), JSON.stringify(m) + "\n");
}

function run(dir: string, extra: string[] = []): string {
  const out = join(dir, "p11-report");
  report2Command(["--results-dir", dir, "--out", out, ...extra]);
  return out;
}

const table = (out: string, name: string): Record<string, string>[] => parseCsv(readFileSync(join(out, name), "utf8"), name).rows;
const find = (rows: Record<string, string>[], want: Record<string, string>): Record<string, string> => {
  const hit = rows.filter((r) => Object.entries(want).every(([k, v]) => r[k] === v));
  assert.equal(hit.length, 1, `one row for ${JSON.stringify(want)}, got ${hit.length}`);
  return hit[0] as Record<string, string>;
};

test("TC16: the final table has nine methods, both groups and all columns, and each row has its label", () => {
  const dir = fixture();
  const out = run(dir);
  const text = readFileSync(join(out, "final-table.csv"), "utf8");
  assert.equal(
    text.split("\n")[0],
    "unit,method,base_method,group,n,ndcg10,recall10,coverage10,ndcg_diff,ndcg_ci_low,ndcg_ci_high,ndcg_d_z,recall_diff,recall_ci_low,recall_ci_high,recall_d_z,p_raw,p_holm,label",
  );
  const rows = table(out, "final-table.csv");
  const units = ["digg2009", "syn-W2M-M", "bluesky2023", "syn2-S1", "syn2-S2", "syn2-B0", "syn2-C1", "syn2-C2"];
  assert.deepEqual([...new Set(rows.map((r) => r.unit))], units);
  for (const unit of units) {
    for (const group of ["all", "0-4"]) {
      const own = rows.filter((r) => r.unit === unit && r.group === group);
      assert.deepEqual(own.map((r) => r.method), ["BL2", "H", "BL4", "BL5", "TD", "B+trust", "B+boost", "HV2", "BL0"], `${unit} ${group}`);
      for (const r of own) assert.ok(r.label === "confirmatory" || r.label === "exploratory", "every row has a label");
    }
  }
  assert.equal(rows.length, 8 * 2 * 9);

  // A method against the base of a real dataset (bluesky2023, base BL5), group all.
  const h = find(rows, { unit: "bluesky2023", method: "H", group: "all" });
  const mh = value("bluesky2023", "H", "all", "ndcg@10", "p11-test-bluesky");
  const mb = value("bluesky2023", "BL5", "all", "ndcg@10", "p11-test-bluesky");
  assert.equal(h.base_method, "BL5");
  assert.equal(h.n, String(nOf("bluesky2023", "all")));
  assert.equal(h.ndcg10, f6(mh));
  assert.equal(h.recall10, f6(value("bluesky2023", "H", "all", "recall@10", "p11-test-bluesky")));
  assert.equal(h.coverage10, f6(covOf("bluesky2023", "H")));
  assert.equal(h.ndcg_diff, f6(mh - mb));
  assert.equal(h.ndcg_ci_low, f6(mh - mb - 0.0005));
  assert.equal(h.ndcg_ci_high, f6(mh - mb + 0.0005));
  assert.equal(h.ndcg_d_z, f6(dzOf("H")));
  assert.equal(h.p_raw, "");
  assert.equal(h.label, "exploratory");

  // The base row: its values, no difference.
  const base = find(rows, { unit: "bluesky2023", method: "BL5", group: "all" });
  assert.equal(base.ndcg10, f6(mb));
  assert.equal(base.recall10, f6(value("bluesky2023", "BL5", "all", "recall@10", "p11-test-bluesky")));
  for (const c of ["ndcg_diff", "ndcg_ci_low", "ndcg_ci_high", "ndcg_d_z", "recall_diff", "p_raw", "p_holm"]) assert.equal(base[c], "", c);
  assert.equal(base.label, "exploratory");

  // Group 0-4 has no coverage: the harness keeps the top lists over all users only.
  assert.equal(find(rows, { unit: "bluesky2023", method: "H", group: "0-4" }).coverage10, "");

  // Only the F3 rows are confirmatory and have a p-value: B+boost in group 0-4 on bluesky2023 and on syn2-S1.
  const confirmatory = rows.filter((r) => r.label === "confirmatory");
  assert.deepEqual(confirmatory.map((r) => `${r.unit} ${r.method} ${r.group}`), ["bluesky2023 B+boost 0-4", "syn2-S1 B+boost 0-4"]);
  for (const r of confirmatory) assert.deepEqual([r.p_raw, r.p_holm], ["0.001000", "0.003000"]);
  assert.equal(rows.filter((r) => r.p_holm !== "").length, 2);
  for (const r of rows.filter((x) => x.unit === "digg2009" || x.unit === "syn-W2M-M")) assert.equal(r.label, "exploratory");

  // A world: the joined rows, and the coverage as the mean of the five seeds.
  const s = find(rows, { unit: "syn2-S2", method: "B+boost", group: "0-4" });
  assert.equal(s.n, String(nOf("syn2-S2", "0-4")));
  assert.equal(s.ndcg10, f6(value("syn2-S2", "B+boost", "0-4", "ndcg@10", "p11-test-S2")));
  const all = find(rows, { unit: "syn2-S2", method: "B+boost", group: "all" });
  assert.equal(all.coverage10, f6(SEEDS.reduce((sum, r) => sum + covOf(`syn2-S2-r${r}`, "B+boost"), 0) / 5));
  rmSync(dir, { recursive: true, force: true });
});

test("TC16: h3.csv has the three F3 rows, the seeds of S1 and the verdicts; the gate and the candidate recall", () => {
  const dir = fixture();
  const out = run(dir);
  const rows = table(out, "h3.csv");
  assert.deepEqual(rows.filter((r) => r.unit === "bluesky2023").map((r) => r.group), ["0-4", "5-19", "20+"]);
  const bsky = find(rows, { dataset: "bluesky2023", group: "0-4" });
  assert.equal(bsky.verdict, "pass");
  assert.equal(bsky.p_holm, "0.003000");
  assert.equal(bsky.seeds, "0");
  assert.equal(find(rows, { dataset: "bluesky2023", group: "20+" }).verdict, "");
  const s1 = find(rows, { dataset: "syn2-S1", group: "0-4" });
  assert.deepEqual([s1.verdict, s1.seeds_above, s1.seeds], ["fail", "4", "5"]);
  for (const r of SEEDS) assert.equal(find(rows, { dataset: `syn2-S1-r${r}`, group: "0-4" }).diff, f6(S1_SEED_GAIN[r - 1] as number));
  assert.equal(rows.length, 3 + 3 + 5);

  const gate = find(table(out, "gate.csv"), { dataset: "syn2-N0", metric: "ndcg@10", group: "all" });
  assert.equal(gate.diff, "-0.001000");
  assert.equal(gate.verdict, "pass");

  const recall = table(out, "candidate-recall.csv");
  const one = find(recall, { dataset: "digg2009", bucket: "all" });
  const n = testUsers("digg2009", "all");
  const l = leftOut("digg2009", "all");
  assert.deepEqual([one.n_test_users, one.n_left_out, one.n_kept, one.candidate_recall], [String(n), String(l), String(n - l), f6((n - l) / n)]);
  const joined = find(recall, { dataset: "syn2-S1", bucket: "0-4" });
  const nj = SEEDS.reduce((s2, r) => s2 + testUsers(`syn2-S1-r${r}`, "0-4"), 0);
  const lj = SEEDS.reduce((s2, r) => s2 + leftOut(`syn2-S1-r${r}`, "0-4"), 0);
  assert.equal(joined.candidate_recall, f6((nj - lj) / nj));
  rmSync(dir, { recursive: true, force: true });
});

test("TC16: the figure data: gains by group, ablations, follow ages and the signals of the worlds", () => {
  const dir = fixture();
  const out = run(dir);

  const gain = table(out, "gain.csv");
  const g = find(gain, { unit: "digg2009", group_by: "followees", group: "5-19", metric: "ndcg@10" });
  assert.equal(g.diff, f6(value("digg2009", "B+boost", "5-19", "ndcg@10", "p11-test-digg") - value("digg2009", "TD", "5-19", "ndcg@10", "p11-test-digg")));
  assert.equal(new Set(gain.map((r) => r.unit)).size, 8);

  const abl = table(out, "ablations.csv");
  assert.equal(find(abl, { unit: "bluesky2023", method: "B+boost-noauthor", ref: "B+boost", group: "all", metric: "ndcg@10" }).n, String(nOf("bluesky2023", "all")));
  find(abl, { unit: "syn2-S1", method: "B+boost-noengager", ref: "base", group: "0-4", metric: "recall@10" });

  const ages = table(out, "follow-age.csv");
  assert.deepEqual([...new Set(ages.map((r) => r.age_sec))], ["0", "3600", "86400"]);
  const f1h = find(ages, { age_sec: "3600", method: "B+boost", ref: "BL0", group: "0-4", metric: "ndcg@10" });
  assert.equal(f1h.mean_method, f6(value("bluesky2023", "B+boost", "0-4", "ndcg@10", "p11-test-bluesky-f1h")));
  find(ages, { age_sec: "86400", method: "BL0", ref: "base", group: "all", metric: "ndcg@10" });

  const signals = table(out, "signals.csv");
  assert.deepEqual([...new Set(signals.map((r) => r.unit))], ["syn-W2M-M", "syn2-S1", "syn2-S2", "syn2-B0", "syn2-C1", "syn2-C2"]);
  assert.deepEqual([...new Set(signals.filter((r) => r.unit === "syn-W2M-M").map((r) => r.method))], ["B+comm"]);
  assert.deepEqual([...new Set(signals.filter((r) => r.unit === "syn2-C1").map((r) => r.method))], ["B+comm", "B+topic"]);
  rmSync(dir, { recursive: true, force: true });
});

test("report2: two runs write the same bytes, --check passes, and an edited output or input stops it", () => {
  const dir = fixture();
  const out = run(dir);
  const names = readdirSync(out).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  assert.deepEqual(names, ["ablations.csv", "candidate-recall.csv", "final-table.csv", "follow-age.csv", "gain.csv", "gate.csv", "h3.csv", "manifest.json", "signals.csv"]);
  const first = names.map((n) => readFileSync(join(out, n), "utf8"));
  const manifest = JSON.parse(first[names.indexOf("manifest.json")] as string) as { files: Record<string, { sha256: string }>; source: { inputs: Record<string, string> } };
  for (const n of names.filter((x) => x.endsWith(".csv"))) assert.equal(manifest.files[n]?.sha256, sha256Hex(first[names.indexOf(n)] as string), n);
  assert.equal(Object.keys(manifest.source.inputs).length, SPECS.length);
  run(dir);
  assert.deepEqual(names.map((n) => readFileSync(join(out, n), "utf8")), first);
  run(dir, ["--check"]);

  writeFileSync(join(out, "h3.csv"), readFileSync(join(out, "h3.csv"), "utf8") + "x\n");
  assert.throws(() => run(dir, ["--check"]), /h3\.csv/);

  // An input file changed after its run (the manifest no longer fits): nothing is written.
  rmSync(out, { recursive: true, force: true });
  writeFileSync(join(dir, "p11-test-S1", "pairs.csv"), readFileSync(join(dir, "p11-test-S1", "pairs.csv"), "utf8").replace("exploratory", "explorator_"));
  assert.throws(() => run(dir), /p11-test-S1: pairs\.csv differs from its run manifest/);
  assert.equal(existsSync(out), false);
  rmSync(dir, { recursive: true, force: true });
});

test("report2 builds nothing when the N0 gate failed (design F14)", () => {
  const dir = fixture();
  rewrite(dir, "p11-test-N0", "pairs.csv", (t) =>
    t.replace(/(syn2-N0,gate,B\+boost,BL2,1,ndcg@10,history,all,\d+,\d\.\d{6},\d\.\d{6},)-0\.001000,-0\.001500/, "$10.001000,0.000500"));
  assert.throws(() => run(dir), /N0 gate failed/);
  assert.equal(existsSync(join(dir, "p11-report")), false);
  rmSync(dir, { recursive: true, force: true });
});

test("report2 stops when summary.csv and pairs.csv disagree, and when the base changes with the follow age", () => {
  const dir = fixture();
  rewrite(dir, "p11-test-digg", "summary.csv", (t) => t.replace(/(digg2009,test,H,10,all,\d+,\d\.\d{6},)\d\.\d{6}/, "$10.999999"));
  assert.throws(() => run(dir), /digg2009.*H.*summary\.csv/);
  writeRun(dir, SPECS[0] as RunSpec);
  rewrite(dir, "p11-test-bluesky-f1h", "pairs.csv", (t) =>
    t.replace(/(bluesky2023,,B\+boost,BL5,1,ndcg@10,history,all,\d+,\d\.\d{6},)\d\.\d{6}/, "$10.999999"));
  assert.throws(() => run(dir), /follow age/);
  rmSync(dir, { recursive: true, force: true });
});
