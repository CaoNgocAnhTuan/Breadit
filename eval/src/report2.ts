import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { sha256Hex } from "./canonical/csv.ts";
import { canonicalJson } from "./canonical/manifest.ts";
import { h3Verdicts, pairVerdictLines, parsePairs, unitOf } from "./harness/pairs.ts";
import type { PairRow } from "./harness/pairs.ts";
import { f6 } from "./metrics.ts";
import { readRun } from "./report/read.ts";
import type { CsvTable, RunFiles } from "./report/read.ts";
import { csvText } from "./results-csv.ts";
import { statOpts } from "./stats.ts";

// The final table and the figure data of round 2 (task p11-round2-dataset-v2, DW10, Step 16). It reads the eleven approved
// test runs in .docs/results/, each CSV file checked against its run manifest, and writes .docs/results/p11-report/.
// Every number is a cell of a results file, copied as written. Only three things are computed here, with 6 decimals: the
// Coverage@10 of a synthetic world (the mean of its five seeds), candidate recall (kept / eligible) and the verdicts, which
// use the functions of the harness. It reads no clock, so two runs write the same bytes. `--check` writes nothing and
// compares the files on disk with what it would write.

export const REPORT2_DIR = "p11-report";

/** The units of the report, in the order of every file: the two datasets of round 1, the new real one, then the worlds. */
const UNITS: ReadonlyArray<{ unit: string; runId: string }> = [
  { unit: "digg2009", runId: "p11-test-digg" },
  { unit: "syn-W2M-M", runId: "p11-test-w2m" },
  { unit: "bluesky2023", runId: "p11-test-bluesky" },
  { unit: "syn2-S1", runId: "p11-test-S1" },
  { unit: "syn2-S2", runId: "p11-test-S2" },
  { unit: "syn2-B0", runId: "p11-test-B0" },
  { unit: "syn2-C1", runId: "p11-test-C1" },
  { unit: "syn2-C2", runId: "p11-test-C2" },
];
const GATE = { unit: "syn2-N0", runId: "p11-test-N0" };
/** The three follow ages of Amendment 1, in seconds, on bluesky2023. */
const AGE_UNIT = "bluesky2023";
const AGE_RUNS: ReadonlyArray<{ ageSec: number; runId: string }> = [
  { ageSec: 0, runId: "p11-test-bluesky" },
  { ageSec: 3600, runId: "p11-test-bluesky-f1h" },
  { ageSec: 86400, runId: "p11-test-bluesky-f1d" },
];
export const REPORT2_RUNS: readonly string[] = [...new Set([...UNITS.map((u) => u.runId), ...AGE_RUNS.map((a) => a.runId), GATE.runId])];

/** The eight methods of DW10 (base + trust is B+trust, base + Social Boost is B+boost), then BL0 (Amendment 2). */
const TABLE_METHODS: readonly string[] = ["BL2", "H", "BL4", "BL5", "TD", "B+trust", "B+boost", "HV2", "BL0"];
const TABLE_GROUPS: readonly string[] = ["all", "0-4"];
const HISTORY_GROUPS: readonly string[] = ["0", "1-4", "0-4", "5-19", "20+", "all"];
const GAIN_GROUPS: ReadonlyArray<[string, readonly string[]]> = [
  ["history", HISTORY_GROUPS],
  ["followees", ["0", "1-4", "0-4", "5-19", "20+"]],
  ["special", ["cold_with_followee", "pool_social", "no_social_ties"]],
];
const F3_GROUPS: readonly string[] = ["0-4", "5-19", "20+"];
const METRICS = ["ndcg@10", "recall@10"] as const;
const PART_GROUPS: readonly string[] = ["all", "0-4", "5-19", "20+"];
const ABLATIONS: ReadonlyArray<[string, string]> = [
  ["B+boost", "base"],
  ["B+boost-noauthor", "base"],
  ["B+boost-noengager", "base"],
  ["B+trust", "base"],
  ["B+boost-noauthor", "B+boost"],
  ["B+boost-noengager", "B+boost"],
  ["B+trust", "B+boost"],
];
const AGE_PAIRS: ReadonlyArray<[string, string]> = [
  ["B+boost", "base"],
  ["B+trust", "base"],
  ["BL0", "base"],
  ["B+boost", "BL0"],
  ["B+trust", "B+boost"],
];
const SIGNALS: readonly string[] = ["B+comm", "B+topic"];

type Cells = Record<string, string>;

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** One run, with its pairs and summary rows found by key. */
interface Loaded {
  runId: string;
  manifestSha256: string;
  pairs: CsvTable;
  /** dataset|method|reference|metric|group_by|group; the reference is "base" for a row against the strong base. */
  pairIndex: Map<string, Cells>;
  summary: Map<string, Cells>;
  coverage: Map<string, string>;
  leftOut: CsvTable;
  /** The datasets of summary.csv, sorted. */
  datasets: string[];
}

function tableOf(run: RunFiles, name: string): CsvTable {
  const t = run.files.get(name);
  if (t === undefined) throw new Error(`${run.runId}: the manifest lists no ${name}`);
  return t;
}

function load(resultsDir: string, runId: string): Loaded {
  const run = readRun(resultsDir, runId);
  const pairs = tableOf(run, "pairs.csv");
  const pairIndex = new Map<string, Cells>();
  for (const r of pairs.rows) {
    const ref = r.vs_base === "1" ? "base" : (r.ref as string);
    const key = [r.dataset, r.method, ref, r.metric, r.group_by, r.group].join("|");
    if (pairIndex.has(key)) throw new Error(`${runId}: pairs.csv has two rows for ${key}`);
    pairIndex.set(key, r);
  }
  const summary = new Map<string, Cells>();
  for (const r of tableOf(run, "summary.csv").rows) {
    if (r.split !== "test") throw new Error(`${runId}: summary.csv has a row of split "${r.split}", the report reads test runs only`);
    summary.set([r.dataset, r.method, r.k, r.bucket].join("|"), r);
  }
  const coverage = new Map<string, string>();
  for (const r of tableOf(run, "coverage.csv").rows) coverage.set([r.dataset, r.method, r.k].join("|"), r.coverage as string);
  const datasets = [...new Set([...summary.values()].map((r) => r.dataset as string))].sort(compare);
  return { runId, manifestSha256: run.manifestSha256, pairs, pairIndex, summary, coverage, leftOut: tableOf(run, "leftout.csv"), datasets };
}

function pair(run: Loaded, dataset: string, method: string, ref: string, metric: string, groupBy: string, group: string): Cells {
  const key = [dataset, method, ref, metric, groupBy, group].join("|");
  const r = run.pairIndex.get(key);
  if (r === undefined) throw new Error(`${run.runId}: pairs.csv has no row ${key}`);
  return r;
}

const hasMethod = (run: Loaded, dataset: string, method: string): boolean => run.pairIndex.has([dataset, method, "base", "ndcg@10", "history", "all"].join("|"));

/** The strong base of a unit: the one reference of its rows against the base. */
function baseOf(run: Loaded, unit: string): string {
  const refs = new Set(run.pairs.rows.filter((r) => r.dataset === unit && r.vs_base === "1").map((r) => r.ref as string));
  if (refs.size !== 1) throw new Error(`${run.runId}: ${unit} has ${refs.size} strong bases in pairs.csv, not one`);
  return [...refs][0] as string;
}

/** The datasets behind a unit: the unit itself, or the five seeds of a world. */
function seedsOf(run: Loaded, unit: string): string[] {
  const own = run.datasets.filter((d) => unitOf(d) === unit);
  if (own.length === 0) throw new Error(`${run.runId}: summary.csv has no dataset of ${unit}`);
  return own;
}

function coverageOf(run: Loaded, unit: string, method: string): string {
  const values = seedsOf(run, unit).map((d) => {
    const c = run.coverage.get([d, method, "10"].join("|"));
    if (c === undefined) throw new Error(`${run.runId}: coverage.csv has no row for ${d} ${method} at K 10`);
    return c;
  });
  if (values.length === 1) return values[0] as string;
  let sum = 0;
  for (const v of values) sum += Number(v);
  return f6(sum / values.length);
}

/** For a real dataset, the means of pairs.csv must be the ones of summary.csv: the two files are of one run. */
function checkSummary(run: Loaded, dataset: string, method: string, group: string, ndcg: string, recall: string, n: string): void {
  const s = run.summary.get([dataset, method, "10", group].join("|"));
  if (s === undefined) throw new Error(`${run.runId}: summary.csv has no row for ${dataset} ${method} ${group}`);
  if (s.ndcg !== ndcg || s.recall !== recall || s.n_users !== n) {
    throw new Error(`${dataset} ${method} ${group}: summary.csv (ndcg ${s.ndcg}, recall ${s.recall}, n ${s.n_users}) and pairs.csv (ndcg ${ndcg}, recall ${recall}, n ${n}) differ`);
  }
}

const FINAL_HEADER = [
  "unit", "method", "base_method", "group", "n", "ndcg10", "recall10", "coverage10",
  "ndcg_diff", "ndcg_ci_low", "ndcg_ci_high", "ndcg_d_z", "recall_diff", "recall_ci_low", "recall_ci_high", "recall_d_z",
  "p_raw", "p_holm", "label",
] as const;

/** Coverage@10 is over all kept users of a run: the harness keeps no top list per group, so group 0-4 has no value. */
function finalTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  for (const { unit, runId } of UNITS) {
    const run = runs.get(runId) as Loaded;
    const base = baseOf(run, unit);
    const real = seedsOf(run, unit).length === 1;
    for (const group of TABLE_GROUPS) {
      for (const method of TABLE_METHODS) {
        const coverage = group === "all" ? coverageOf(run, unit, method) : "";
        if (method === base) {
          // The base's own values are the reference side of any comparison with it.
          const nd = pair(run, unit, "B+boost", "base", "ndcg@10", "history", group);
          const rc = pair(run, unit, "B+boost", "base", "recall@10", "history", group);
          if (real) checkSummary(run, unit, method, group, nd.mean_ref as string, rc.mean_ref as string, nd.n as string);
          rows.push([unit, method, base, group, nd.n as string, nd.mean_ref as string, rc.mean_ref as string, coverage, "", "", "", "", "", "", "", "", "", "", "exploratory"]);
          continue;
        }
        const nd = pair(run, unit, method, "base", "ndcg@10", "history", group);
        const rc = pair(run, unit, method, "base", "recall@10", "history", group);
        if (real) checkSummary(run, unit, method, group, nd.mean_method as string, rc.mean_method as string, nd.n as string);
        rows.push([
          unit, method, base, group, nd.n as string, nd.mean_method as string, rc.mean_method as string, coverage,
          nd.mean_diff as string, nd.ci_low as string, nd.ci_high as string, nd.d_z as string,
          rc.mean_diff as string, rc.ci_low as string, rc.ci_high as string, rc.d_z as string,
          nd.p_raw as string, nd.p_holm as string, nd.label as string,
        ]);
      }
    }
  }
  return rows;
}

const H3_HEADER = ["unit", "dataset", "group", "n", "mean_boost", "mean_base", "diff", "ci_low", "ci_high", "d_z", "p_raw", "p_holm", "label", "seeds_above", "seeds", "verdict"] as const;

function pairRowsOf(run: Loaded): PairRow[] {
  const lines = [run.pairs.header.join(","), ...run.pairs.rows.map((r) => run.pairs.header.map((h) => r[h] as string).join(","))];
  return parsePairs(`${lines.join("\n")}\n`, `${run.runId}/pairs.csv`);
}

/** The three F3 rows of each unit that has them, the gain of each seed in group 0-4, and the verdict of H3. */
function h3Table(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  for (const { unit, runId } of UNITS) {
    const run = runs.get(runId) as Loaded;
    if (!run.pairs.rows.some((r) => r.family === "F3" && r.dataset === unit)) continue;
    const verdict = h3Verdicts(pairRowsOf(run), statOpts()).find((v) => v.unit === unit);
    if (verdict === undefined) throw new Error(`${runId}: family F3 has no verdict for ${unit}`);
    const line = (dataset: string, group: string, tail: string[]): string[] => {
      const r = pair(run, dataset, "B+boost", "base", "ndcg@10", "history", group);
      return [unit, dataset, group, r.n as string, r.mean_method as string, r.mean_ref as string, r.mean_diff as string,
        r.ci_low as string, r.ci_high as string, r.d_z as string, r.p_raw as string, r.p_holm as string, r.label as string, ...tail];
    };
    for (const group of F3_GROUPS) {
      const tail = group === "0-4" ? [String(verdict.seedsAbove), String(verdict.seeds), verdict.pass ? "pass" : "fail"] : ["", "", ""];
      rows.push(line(unit, group, tail));
    }
    const seeds = seedsOf(run, unit);
    if (seeds.length > 1) for (const seed of seeds) rows.push(line(seed, "0-4", ["", "", ""]));
  }
  return rows;
}

const GATE_HEADER = ["dataset", "metric", "group", "n", "mean_boost", "mean_base", "diff", "ci_low", "ci_high", "d_z", "verdict"] as const;

/** The null world. A failed gate stops the report: no other test result may be used then (design F14). */
function gateTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const run = runs.get(GATE.runId) as Loaded;
  const verdict = pairVerdictLines(pairRowsOf(run), statOpts());
  if (verdict.lines.length === 0) throw new Error(`${GATE.runId}: pairs.csv has no gate row`);
  if (verdict.gateFailed) throw new Error(["N0 gate failed: the report is not built. Look for a bug or a leak.", ...verdict.lines].join("\n"));
  const rows: string[][] = [];
  for (const dataset of [GATE.unit, ...seedsOf(run, GATE.unit)]) {
    for (const metric of METRICS) {
      const r = pair(run, dataset, "B+boost", "base", metric, "history", "all");
      const word = dataset === GATE.unit && metric === "ndcg@10" ? "pass" : "";
      rows.push([dataset, metric, "all", r.n as string, r.mean_method as string, r.mean_ref as string, r.mean_diff as string, r.ci_low as string, r.ci_high as string, r.d_z as string, word]);
    }
  }
  return rows;
}

const GAIN_HEADER = ["unit", "group_by", "group", "metric", "n", "mean_boost", "mean_base", "diff", "ci_low", "ci_high", "d_z"] as const;

/** The gain of B+boost over the base, by history group, followee group and special group. */
function gainTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  for (const { unit, runId } of UNITS) {
    const run = runs.get(runId) as Loaded;
    for (const [groupBy, groups] of GAIN_GROUPS) {
      for (const group of groups) {
        for (const metric of METRICS) {
          const r = pair(run, unit, "B+boost", "base", metric, groupBy, group);
          rows.push([unit, groupBy, group, metric, r.n as string, r.mean_method as string, r.mean_ref as string, r.mean_diff as string, r.ci_low as string, r.ci_high as string, r.d_z as string]);
        }
      }
    }
  }
  return rows;
}

const ABLATION_HEADER = ["unit", "method", "ref", "group", "metric", "n", "mean_method", "mean_ref", "diff", "ci_low", "ci_high", "d_z"] as const;

const comparison = (r: Cells): string[] => [r.n as string, r.mean_method as string, r.mean_ref as string, r.mean_diff as string, r.ci_low as string, r.ci_high as string, r.d_z as string];

function ablationTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  for (const { unit, runId } of UNITS) {
    const run = runs.get(runId) as Loaded;
    for (const [method, ref] of ABLATIONS) {
      for (const group of PART_GROUPS) {
        for (const metric of METRICS) rows.push([unit, method, ref, group, metric, ...comparison(pair(run, unit, method, ref, metric, "history", group))]);
      }
    }
  }
  return rows;
}

const AGE_HEADER = ["age_sec", "method", "ref", "group", "metric", "n", "mean_method", "mean_ref", "diff", "ci_low", "ci_high", "d_z"] as const;

/** Bluesky at the three follow ages. The base reads no follow, so its values must be the same in the three runs. */
function ageTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  const main = runs.get((AGE_RUNS[0] as { runId: string }).runId) as Loaded;
  for (const { ageSec, runId } of AGE_RUNS) {
    const run = runs.get(runId) as Loaded;
    for (const group of HISTORY_GROUPS) {
      for (const metric of METRICS) {
        const a = pair(run, AGE_UNIT, "B+boost", "base", metric, "history", group);
        const b = pair(main, AGE_UNIT, "B+boost", "base", metric, "history", group);
        if (a.n !== b.n || a.mean_ref !== b.mean_ref || a.ref !== b.ref) {
          throw new Error(`follow age ${ageSec}: the base of ${AGE_UNIT} differs from the main run in group ${group} (${metric}: ${a.mean_ref} against ${b.mean_ref})`);
        }
      }
    }
    for (const [method, ref] of AGE_PAIRS) {
      for (const group of HISTORY_GROUPS) {
        for (const metric of METRICS) rows.push([String(ageSec), method, ref, group, metric, ...comparison(pair(run, AGE_UNIT, method, ref, metric, "history", group))]);
      }
    }
  }
  return rows;
}

const SIGNAL_HEADER = ["unit", "method", "group", "metric", "n", "mean_method", "mean_base", "diff", "ci_low", "ci_high", "d_z"] as const;

/** B+comm and B+topic where they ran: syn-W2M-M (communities) and the worlds. */
function signalTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  for (const { unit, runId } of UNITS) {
    const run = runs.get(runId) as Loaded;
    for (const method of SIGNALS.filter((m) => hasMethod(run, unit, m))) {
      for (const group of TABLE_GROUPS) {
        for (const metric of METRICS) rows.push([unit, method, group, metric, ...comparison(pair(run, unit, method, "base", metric, "history", group))]);
      }
    }
  }
  return rows;
}

const RECALL_HEADER = ["dataset", "unit", "bucket", "n_test_users", "n_left_out", "n_kept", "candidate_recall"] as const;

/** Candidate recall of each dataset, kept over eligible, from leftout.csv; a world also with its seeds added up. */
function recallTable(runs: ReadonlyMap<string, Loaded>): string[][] {
  const rows: string[][] = [];
  const row = (dataset: string, unit: string, bucket: string, n: number, left: number): string[] =>
    [dataset, unit, bucket, String(n), String(left), String(n - left), n === 0 ? "" : f6((n - left) / n)];
  for (const { unit, runId } of [...UNITS, GATE]) {
    const run = runs.get(runId) as Loaded;
    const sums = new Map<string, { n: number; left: number }>();
    for (const r of run.leftOut.rows) {
      const n = Number(r.n_test_users);
      const left = Number(r.n_left_out);
      rows.push(row(r.dataset as string, unit, r.bucket as string, n, left));
      const sum = sums.get(r.bucket as string) ?? { n: 0, left: 0 };
      sums.set(r.bucket as string, { n: sum.n + n, left: sum.left + left });
    }
    if (seedsOf(run, unit).length > 1) for (const [bucket, sum] of sums) rows.push(row(unit, unit, bucket, sum.n, sum.left));
  }
  return rows;
}

/** The files of the report, without its manifest. Every run is read and checked before the first row is made. */
export function report2Files(resultsDir: string): { files: Record<string, string>; inputs: Record<string, string> } {
  const runs = new Map<string, Loaded>(REPORT2_RUNS.map((id) => [id, load(resultsDir, id)]));
  const gate = gateTable(runs); // first: a failed gate stops everything
  const files: Record<string, string> = {
    "ablations.csv": csvText(ABLATION_HEADER, ablationTable(runs)),
    "candidate-recall.csv": csvText(RECALL_HEADER, recallTable(runs)),
    "final-table.csv": csvText(FINAL_HEADER, finalTable(runs)),
    "follow-age.csv": csvText(AGE_HEADER, ageTable(runs)),
    "gain.csv": csvText(GAIN_HEADER, gainTable(runs)),
    "gate.csv": csvText(GATE_HEADER, gate),
    "h3.csv": csvText(H3_HEADER, h3Table(runs)),
    "signals.csv": csvText(SIGNAL_HEADER, signalTable(runs)),
  };
  const inputs = Object.fromEntries(REPORT2_RUNS.map((id) => [id, (runs.get(id) as Loaded).manifestSha256]));
  return { files, inputs };
}

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** `report2 [--results-dir d] [--out d] [--check]`. */
export function report2Command(argv: string[]): string[] {
  const { values } = parseArgs({ args: argv, options: { "results-dir": { type: "string" }, out: { type: "string" }, check: { type: "boolean" } }, strict: true });
  const resultsDir = values["results-dir"] !== undefined ? resolve(values["results-dir"]) : join(REPO_ROOT, ".docs", "results");
  const outDir = values.out !== undefined ? resolve(values.out) : join(resultsDir, REPORT2_DIR);

  const { files, inputs } = report2Files(resultsDir);
  const entries: Record<string, { rows: number; sha256: string }> = {};
  for (const name of Object.keys(files).sort(compare)) {
    const text = files[name] as string;
    entries[name] = { rows: text.split("\n").length - 2, sha256: sha256Hex(text) };
  }
  const all: Record<string, string> = {
    ...files,
    "manifest.json": canonicalJson({ schemaVersion: 1, runId: REPORT2_DIR, node: process.version, source: { inputs }, files: entries }),
  };
  const names = Object.keys(all).sort(compare);

  if (values.check === true) {
    const differ = names.filter((n) => !existsSync(join(outDir, n)) || readFileSync(join(outDir, n), "utf8") !== all[n]);
    if (differ.length > 0) throw new Error(`--check: ${outDir} differs from the results in ${differ.join(", ")}`);
    return [`report2 --check: ${names.length} files equal`];
  }

  mkdirSync(outDir, { recursive: true });
  for (const name of names) writeFileSync(join(outDir, name), all[name] as string, "utf8");
  return [
    `report2: ${names.length - 1} files from ${REPORT2_RUNS.length} runs`,
    ...names.filter((n) => n !== "manifest.json").map((n) => `  ${n}: ${(entries[n] as { rows: number }).rows} rows`),
    `results: ${outDir}`,
    `manifest sha256 ${sha256Hex(all["manifest.json"] as string)}`,
  ];
}
