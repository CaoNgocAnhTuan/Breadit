import { csvText } from "../results-csv.ts";
import { formatP, gridValue, roundDecimal } from "./round.ts";
import type { RunFilesMap } from "./read.ts";

// Macros (design "Macros and tables", blueprint 2.8). One macro is one cell of a results CSV, rounded by the rule of round.ts. Every
// macro traces to its cell through macros.csv: name, value, file, row_key, column. The list of macros is a fixed table.

export interface MacroRow {
  name: string;
  /** The cell after `roundDecimal` or `formatP`; counts stay plain integers; a name that ends in `Full` keeps 6 decimals; a grid value is as written. */
  value: string;
  /** Relative to .docs/results/: `<runId>/<file>`. */
  file: string;
  /** The key cells of the row, joined with "|", in the order of KEY_COLUMNS. */
  rowKey: string;
  column: string;
}

export interface MacroSpec {
  /** The words of the name: experiment, dataset, metric, K, group, what. A name has letters only. */
  parts: string[];
  run: string;
  file: string;
  /** Key column to value: it finds one row of the file. */
  key: Record<string, string>;
  column: string;
}

/** The columns that name a row of each results file (blueprint 2.7). */
export const KEY_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  "compare.csv": ["dataset", "family", "method", "ref", "k", "bucket"],
  "summary.csv": ["dataset", "split", "method", "k", "bucket"],
  "coverage.csv": ["dataset", "split", "method", "k"],
  "leftout.csv": ["dataset", "split", "bucket"],
  "density.csv": ["dataset", "density_bin", "method", "ref"],
  "tuning.csv": ["dataset", "method", "param", "value"],
  // E7 (task p7-cost-benchmark): one row per algo.
  "latency.csv": ["algo"],
  "queries.csv": ["algo"],
  // The Orientation group comparison (task p9-orientation-metrics): one row per dataset, group, metric and K.
  "groups.csv": ["dataset", "group", "metric", "k"],
};

const LETTERS = /^[A-Za-z]+$/;

/**
 * The name of a macro: its words put together. Letters only, because LaTeX does not allow a digit in a command name. With `used`, a
 * name that is already in the set is an error, and a new name is added to it.
 */
export function macroName(parts: readonly string[], used?: Set<string>): string {
  const name = parts.join("");
  if (name === "") throw new Error("a macro name cannot be empty");
  if (!LETTERS.test(name)) throw new Error(`macro name "${name}" must have letters only (no digit, space or sign)`);
  if (used !== undefined) {
    if (used.has(name)) throw new Error(`macro name "${name}" is used twice`);
    used.add(name);
  }
  return name;
}

/**
 * How a macro is written. A name that ends in `Full` keeps the 6 decimals of its cell (for numbers that 3 decimals hide). The column
 * `value` of tuning.csv is a grid value, printed as written. Then p-values by `formatP`, counts as they are, every other number to 3
 * decimals. `buildMacros` and `verifyMacros` both call it, so they use one rule.
 */
function formatCell(column: string, cell: string, name: string): string {
  if (name.endsWith("Full")) return roundDecimal(cell, 6);
  if (column === "value") return gridValue(cell);
  if (column === "p_holm" || column === "p_raw") return formatP(cell);
  if (column === "n" || column === "n_users" || column === "n_test_users" || column === "n_left_out") return cell;
  return roundDecimal(cell, 3);
}

// ---- the words ----

const DATASET_WORD: Readonly<Record<string, string>> = {
  "syn-W0-M": "WZero",
  "syn-W1-M": "WOne",
  "syn-W2L-M": "WTwoL",
  "syn-W2M-M": "WTwoM",
  "syn-W2H-M": "WTwoH",
  "syn-W2M-M-shuffled": "WTwoMShuffled",
  digg2009: "Digg",
};
const METHOD_WORD: Readonly<Record<string, string>> = {
  BL0: "BLZero",
  BL1: "BLOne",
  BL2: "BLTwo",
  BL2t: "BLTwoT",
  BL3: "BLThree",
  BL4: "BLFour",
  BL5: "BLFive",
  BL6: "BLSix",
  H: "H",
  "H-follow": "HFollow",
  "H-comm": "HComm",
  "H-noauthor": "HNoauthor",
  "H-noengager": "HNoengager",
};
/** The two tuning points of H on syn-W2M-M that the text compares (the value of the `alpha/beta` grid). */
const GRID_WORD: Readonly<Record<string, string>> = { "512/512": "FiveTwelve", "1024/1024": "TenTwentyFour" };
const ALGO_WORD: Readonly<Record<string, string>> = { chrono: "Chrono", engagement: "Engagement", social: "Social" };
const K_WORD: Readonly<Record<number, string>> = { 5: "Five", 10: "Ten", 20: "Twenty" };
const GROUP_WORD: Readonly<Record<string, string>> = { "0": "Zero", "1-4": "OneFour", "0-4": "ZeroFour", "5-19": "FiveNineteen", "20+": "TwentyPlus", all: "All", "0-5": "ZeroFive", "21+": "TwentyOnePlus" };
/** The two metrics of groups.csv. */
const METRIC_WORD: Readonly<Record<string, string>> = { recall: "Recall", ndcg: "Ndcg" };
const WHAT_WORD: Readonly<Record<string, string>> = {
  mean_diff: "Gain",
  ci_low: "CiLow",
  ci_high: "CiHigh",
  p_holm: "PHolm",
  n: "N",
  ndcg: "Value",
  coverage: "Value",
  n_test_users: "N",
  n_left_out: "N",
};

function word<T>(table: Readonly<Record<string | number, T>>, key: string | number, what: string): T {
  const w = table[key];
  if (w === undefined) throw new Error(`no macro word for ${what} "${String(key)}"`);
  return w;
}

const MAIN_DATASETS = ["syn-W2M-M", "digg2009"];
const NINE_METHODS = ["BL0", "BL1", "BL2", "BL2t", "BL3", "BL4", "BL5", "BL6", "H"];
const TUNED_METHODS = ["H", "BL2t", "BL4", "BL5", "BL6"];
const F1_GROUPS = ["0", "1-4", "0-4", "5-19", "20+"];
const F1_COLUMNS = ["mean_diff", "ci_low", "ci_high", "p_holm", "n"];

/** A row of compare.csv: the gain of `method` over BL2. `metric` is "Ndcg", "Ndcg" plus the method word, or "TopicNdcg" (E5 topic row). */
function cmp(exp: string, run: string, dataset: string, family: string, method: string, bucket: string, column: string, metric = "Ndcg"): MacroSpec {
  return {
    parts: [exp, word(DATASET_WORD, dataset, "dataset"), metric, K_WORD[10] as string, word(GROUP_WORD, bucket, "group"), word(WHAT_WORD, column, "column")],
    run,
    file: "compare.csv",
    key: { dataset, family, method, ref: "BL2", k: "10", bucket },
    column,
  };
}

/** A row of summary.csv: NDCG@10 of `method`, all users, on the test split. */
function sum(exp: string, run: string, dataset: string, method: string): MacroSpec {
  return {
    parts: [exp, word(DATASET_WORD, dataset, "dataset"), `Ndcg${word(METHOD_WORD, method, "method")}`, "Ten", "All", "Value"],
    run,
    file: "summary.csv",
    key: { dataset, split: "test", method, k: "10", bucket: "all" },
    column: "ndcg",
  };
}

/** The pair with the largest NDCG@10 change between E1 and E6 (the one Chapter 6 names). `checkTieChanges` keeps this true. */
export const E6_LARGEST: Readonly<{ dataset: string; method: string }> = { dataset: "syn-W2M-M", method: "BL4" };

function build(): MacroSpec[] {
  const out: MacroSpec[] = [];
  // Tuning (p7-tune-main): the chosen value of each tuned method on both main datasets, and two validation NDCG@10 of H at full precision.
  for (const d of MAIN_DATASETS) {
    for (const m of TUNED_METHODS) {
      out.push({ parts: ["tune", word(DATASET_WORD, d, "dataset"), word(METHOD_WORD, m, "method"), "Chosen"], run: "p7-tune-main", file: "tuning.csv", key: { dataset: d, method: m, chosen: "1" }, column: "value" });
    }
  }
  for (const point of ["512/512", "1024/1024"]) {
    out.push({
      parts: ["tune", word(DATASET_WORD, "syn-W2M-M", "dataset"), word(METHOD_WORD, "H", "method"), "ValNdcgTen", word(GRID_WORD, point, "tuning point"), "Full"],
      run: "p7-tune-main",
      file: "tuning.csv",
      key: { dataset: "syn-W2M-M", method: "H", value: point },
      column: "val_ndcg10",
    });
  }
  // H1 (E2): the F1 row H - BL2, K 10, every group (gain, interval, p_holm, n), both datasets. The Digg group 0-4 gain and interval also at full precision.
  for (const d of MAIN_DATASETS) {
    for (const g of F1_GROUPS) for (const column of F1_COLUMNS) out.push(cmp("eTwo", "p7-main", d, "F1", "H", g, column));
  }
  for (const column of ["mean_diff", "ci_low", "ci_high"]) {
    const s3 = cmp("eTwo", "p7-main", "digg2009", "F1", "H", "0-4", column);
    out.push({ ...s3, parts: [...s3.parts, "Full"] });
  }
  // H0 gate (amendment 1: on H-follow): K 10, all users: gain and interval.
  for (const column of ["mean_diff", "ci_low", "ci_high"]) out.push(cmp("hZero", "p7-h0", "syn-W0-M", "none", "H-follow", "all", column, `Ndcg${word(METHOD_WORD, "H-follow", "method")}`));
  // E5 topic row: H on W0 (the values of syn-W2M-M), K 10, all users: gain and interval. The name has "Topic" so it does not repeat the E5 world macro.
  for (const column of ["mean_diff", "ci_low", "ci_high"]) out.push(cmp("eFive", "p7-h0", "syn-W0-M", "none", "H", "all", column, "TopicNdcg"));
  // E1: NDCG@10 of all nine methods, and Coverage@10 of H and BL2.
  for (const d of MAIN_DATASETS) {
    for (const m of NINE_METHODS) out.push(sum("eOne", "p7-main", d, m));
    for (const m of ["H", "BL2"]) {
      out.push({
        parts: ["eOne", word(DATASET_WORD, d, "dataset"), `Cov${word(METHOD_WORD, m, "method")}`, "Ten", "All", "Value"],
        run: "p7-main",
        file: "coverage.csv",
        key: { dataset: d, split: "test", method: m, k: "10" },
        column: "coverage",
      });
    }
  }
  // H against BL0, the production For You (family F2 of p7-main): K 10, each history group and all users: gain, interval and p_holm.
  for (const d of MAIN_DATASETS) {
    for (const g of ["0-4", "5-19", "20+", "all"]) {
      for (const column of ["mean_diff", "ci_low", "ci_high", "p_holm"]) {
        const s = cmp("eOne", "p7-main", d, "F2", "H", g, column, "NdcgHVsBLZero");
        out.push({ ...s, key: { ...s.key, ref: "BL0" } });
      }
    }
  }
  // Left out: test users and left out, group all.
  for (const d of MAIN_DATASETS) {
    for (const [column, metric] of [["n_test_users", "TestUsers"], ["n_left_out", "LeftOut"]] as const) {
      out.push({ parts: ["eOne", word(DATASET_WORD, d, "dataset"), metric, "All", "N"], run: "p7-main", file: "leftout.csv", key: { dataset: d, split: "test", bucket: "all" }, column });
    }
  }
  // E3: the gain in the density bins 0 and 20+. The three W2 cells come from p7-e5-worlds, Digg from p7-main (the sources of fig-e3-density.csv).
  for (const [run, d] of [["p7-e5-worlds", "syn-W2L-M"], ["p7-e5-worlds", "syn-W2M-M"], ["p7-e5-worlds", "syn-W2H-M"], ["p7-main", "digg2009"]] as const) {
    for (const bin of ["0", "20+"]) {
      out.push({
        parts: ["eThree", word(DATASET_WORD, d, "dataset"), "Ndcg", "Ten", word(GROUP_WORD, bin, "bin"), "Gain"],
        run,
        file: "density.csv",
        key: { dataset: d, density_bin: bin, method: "H", ref: "BL2" },
        column: "mean_diff",
      });
    }
  }
  // E3: the number of users in the bin 1-4 of the three W2 cells (the text says the bin is too small to read). One cell each.
  for (const d of ["syn-W2L-M", "syn-W2M-M", "syn-W2H-M"]) {
    out.push({
      parts: ["eThree", word(DATASET_WORD, d, "dataset"), "Ndcg", "Ten", word(GROUP_WORD, "1-4", "bin"), word(WHAT_WORD, "n", "column")],
      run: "p7-e5-worlds",
      file: "density.csv",
      key: { dataset: d, density_bin: "1-4", method: "H", ref: "BL2" },
      column: "n",
    });
  }
  // E4: the gain of each ablation (Digg leaves out H-comm: its community term is 0) and of each m of the sweep.
  for (const d of MAIN_DATASETS) {
    for (const m of ["H", "H-follow", "H-comm", "H-noauthor", "H-noengager"]) {
      if (d === "digg2009" && m === "H-comm") continue;
      out.push(cmp("eFour", "p7-e4-terms", d, "none", m, "all", "mean_diff", `Ndcg${word(METHOD_WORD, m, "method")}`));
    }
    for (const [run, mWord] of [["p7-e4-m0", "Zero"], ["p7-e4-m2", "Two"], ["p7-e4-m10", "Ten"]] as const) out.push(cmp("eFour", run, d, "none", "H", "all", "mean_diff", `NdcgHM${mWord}`));
  }
  // E5: the gain and the lower end of the interval in each world, and with the shuffled timestamps.
  for (const [run, d] of [["p7-e5-worlds", "syn-W0-M"], ["p7-e5-worlds", "syn-W1-M"], ["p7-e5-worlds", "syn-W2L-M"], ["p7-e5-worlds", "syn-W2M-M"], ["p7-e5-worlds", "syn-W2H-M"], ["p7-e5-shuffle", "syn-W2M-M-shuffled"]] as const) {
    for (const column of ["mean_diff", "ci_low"]) out.push(cmp("eFive", run, d, "none", "H", "all", column));
  }
  // E6: NDCG@10 of all nine methods with the reversed tie-break, like E1. The pair the text names (BL4 on syn-W2M-M, the largest change,
  // see checkTieChanges) also at full precision, in E1 and in E6, because 3 decimals hide most of the change.
  for (const d of MAIN_DATASETS) for (const m of NINE_METHODS) out.push(sum("eSix", "p7-e6-ties", d, m));
  for (const [exp, run] of [["eOne", "p7-main"], ["eSix", "p7-e6-ties"]] as const) {
    const s6 = sum(exp, run, E6_LARGEST.dataset, E6_LARGEST.method);
    out.push({ ...s6, parts: [...s6.parts, "Full"] });
  }
  // E8: NDCG@10 of H and BL2 with the larger pool.
  for (const m of ["H", "BL2"]) out.push(sum("eEight", "p7-e8-pool", "syn-W2M-M", m));
  // The Orientation groups (p9-orient-groups, exploratory): for each dataset, group and metric at K 10, the mean of H and of BL2, the gain
  // and its interval; and the number of users of each group.
  for (const d of MAIN_DATASETS) {
    for (const g of ["0-5", "21+"]) {
      for (const metric of ["recall", "ndcg"]) {
        const key = { dataset: d, group: g, metric, k: "10" };
        const base = ["orient", word(DATASET_WORD, d, "dataset")];
        const m = word(METRIC_WORD, metric, "metric");
        const gw = word(GROUP_WORD, g, "group");
        for (const [column, what] of [["mean_diff", "Gain"], ["ci_low", "CiLow"], ["ci_high", "CiHigh"]] as const) {
          out.push({ parts: [...base, m, "Ten", gw, what], run: "p9-orient-groups", file: "groups.csv", key, column });
        }
        for (const [column, method] of [["h", "H"], ["bl2", "BL2"]] as const) {
          out.push({ parts: [...base, `${m}${word(METHOD_WORD, method, "method")}`, "Ten", gw, "Value"], run: "p9-orient-groups", file: "groups.csv", key, column });
        }
        if (metric === "recall") out.push({ parts: [...base, gw, "N"], run: "p9-orient-groups", file: "groups.csv", key, column: "n" });
      }
    }
  }
  // E7: the cost of the three feeds. Median latency of the kept runs with its interval and p95 (latency.csv, ms), and the mean Prisma queries per request.
  for (const algo of ["chrono", "engagement", "social"]) {
    for (const [what, column] of [["Median", "median_ms"], ["CiLow", "ci_low_ms"], ["CiHigh", "ci_high_ms"], ["PNinetyFive", "p95_ms"]] as const) {
      out.push({ parts: ["eSeven", word(ALGO_WORD, algo, "algo"), what], run: "p7-e7", file: "latency.csv", key: { algo }, column });
    }
    out.push({ parts: ["eSeven", word(ALGO_WORD, algo, "algo"), "QueriesMean"], run: "p7-e7", file: "queries.csv", key: { algo }, column: "mean" });
  }
  return out;
}

/** The macros of the report (248): the numbers the text is likely to cite. */
export const MACRO_SPECS: readonly MacroSpec[] = build();

function rowKeyOf(file: string, row: Readonly<Record<string, string>>): string {
  const cols = KEY_COLUMNS[file];
  if (cols === undefined) throw new Error(`no key columns for the file ${file}`);
  return cols.map((c) => row[c] as string).join("|");
}

/** The one row of `<run>/<file>` whose key cells equal `key` (a column to value map). */
function findRow(runs: RunFilesMap, run: string, file: string, match: (row: Record<string, string>) => boolean, what: string): Record<string, string> {
  const table = runs.get(run)?.files.get(file);
  if (table === undefined) throw new Error(`${what}: ${run}/${file} is not among the files read`);
  const hits = table.rows.filter(match);
  if (hits.length !== 1) throw new Error(`${what}: ${hits.length} rows in ${run}/${file} match, expected one`);
  return hits[0] as Record<string, string>;
}

/** Builds every macro of `MACRO_SPECS` from the files read, sorted by name. */
export function buildMacros(runs: RunFilesMap): MacroRow[] {
  const used = new Set<string>();
  const rows = MACRO_SPECS.map((s): MacroRow => {
    const name = macroName(s.parts, used);
    const row = findRow(runs, s.run, s.file, (r) => Object.entries(s.key).every(([c, v]) => r[c] === v), `macro ${name}`);
    const cell = row[s.column];
    if (cell === undefined) throw new Error(`macro ${name}: ${s.run}/${s.file} has no column ${s.column}`);
    if (cell === "") throw new Error(`macro ${name}: the cell ${s.column} of ${s.run}/${s.file} (${rowKeyOf(s.file, row)}) is empty`);
    return { name, value: formatCell(s.column, cell, name), file: `${s.run}/${s.file}`, rowKey: rowKeyOf(s.file, row), column: s.column };
  });
  return rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** For each macro: the name is letters only and new, the cell is found again by `file`, `rowKey` and `column`, and it gives the value. */
export function verifyMacros(rows: readonly MacroRow[], runs: RunFilesMap): void {
  const used = new Set<string>();
  for (const m of rows) {
    macroName([m.name], used);
    const slash = m.file.indexOf("/");
    if (slash < 0) throw new Error(`macro ${m.name}: the file "${m.file}" is not <run>/<file>`);
    const run = m.file.slice(0, slash);
    const file = m.file.slice(slash + 1);
    const row = findRow(runs, run, file, (r) => rowKeyOf(file, r) === m.rowKey, `macro ${m.name}`);
    const cell = row[m.column];
    if (cell === undefined || cell === "") throw new Error(`macro ${m.name}: no value in column ${m.column} of ${m.file} (${m.rowKey})`);
    const want = formatCell(m.column, cell, m.name);
    if (want !== m.value) throw new Error(`macro ${m.name} is ${m.value}, but its cell ${m.column} of ${m.file} (${m.rowKey}) gives ${want}`);
  }
}

/** macros.csv: name, value, file, row_key, column. */
export function macrosCsv(rows: readonly MacroRow[]): string {
  return csvText(
    ["name", "value", "file", "row_key", "column"],
    rows.map((r) => [r.name, r.value, r.file, r.rowKey, r.column]),
  );
}

/** The text of a value in LaTeX: a minus sign and `<` go in math mode. */
export function latexValue(value: string): string {
  return value.startsWith("<") || value.startsWith("-") ? `$${value}$` : value;
}

/** results-macros.tex: one `\newcommand{\<name>}{<value>}` per macro. */
export function macrosTex(rows: readonly MacroRow[]): string {
  const lines = ["% Written by `npm run report -w @breadit/eval`. Do not edit: change the results and run it again.", ...rows.map((r) => `\\newcommand{\\${r.name}}{${latexValue(r.value)}}`)];
  return lines.join("\n") + "\n";
}

// ---- the E6 check (task p9-missing-macros) ----
// Chapter 6 names the largest change of NDCG@10 between E1 and E6 and says that H and BL2 do not change. The text cannot type those
// facts as numbers, so the report checks them against the results and stops when they are no longer true.

export interface TieChange {
  dataset: string;
  method: string;
  /** NDCG@10 in E1 (p7-main), as written in the cell (6 decimals). */
  e1: string;
  /** NDCG@10 in E6 (p7-e6-ties), as written in the cell. */
  e6: string;
  /** |E6 - E1| in whole millionths. */
  changeMicro: number;
}

/** A 6-decimal cell as whole millionths, so no float sum decides an order. */
function toMicro(cell: string, what: string): number {
  const m = /^(0|[1-9][0-9]*)\.([0-9]{6})$/.exec(cell);
  if (m === null) throw new Error(`${what}: "${cell}" is not a number with 6 decimals`);
  return Number(m[1]) * 1_000_000 + Number(m[2]);
}

function microText(micro: number): string {
  return `${Math.floor(micro / 1_000_000)}.${String(micro % 1_000_000).padStart(6, "0")}`;
}

function cmpText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** |E6 - E1| of NDCG@10 (test split, K 10, bucket all) for the nine methods on both main datasets: the largest change first, then by dataset, then by method. */
export function tieChanges(runs: RunFilesMap): TieChange[] {
  const ndcg = (run: string, dataset: string, method: string): string => {
    const row = findRow(runs, run, "summary.csv", (r) => r.dataset === dataset && r.split === "test" && r.method === method && r.k === "10" && r.bucket === "all", `tie change ${method} on ${dataset}`);
    return row.ndcg as string;
  };
  const out: TieChange[] = [];
  for (const dataset of MAIN_DATASETS) {
    for (const method of NINE_METHODS) {
      const e1 = ndcg("p7-main", dataset, method);
      const e6 = ndcg("p7-e6-ties", dataset, method);
      out.push({ dataset, method, e1, e6, changeMicro: Math.abs(toMicro(e6, `${method} on ${dataset} in p7-e6-ties`) - toMicro(e1, `${method} on ${dataset} in p7-main`)) });
    }
  }
  return out.sort((a, b) => b.changeMicro - a.changeMicro || cmpText(a.dataset, b.dataset) || cmpText(a.method, b.method));
}

/**
 * Throws when the largest change is not `want`, when another pair has the same change, or when H or BL2 differ between E1 and E6 at 3
 * decimals. The message names the pairs, so the author can change `E6_LARGEST` and the E6 paragraph of Chapter 6 together.
 */
export function checkTieChanges(runs: RunFilesMap, want: Readonly<{ dataset: string; method: string }> = E6_LARGEST): void {
  const changes = tieChanges(runs);
  const top = changes[0];
  if (top === undefined) throw new Error("E6: no change of NDCG@10 to check");
  const label = (c: TieChange): string => `${c.method} on ${c.dataset} (${c.e1} to ${c.e6}, change ${microText(c.changeMicro)})`;
  const tied = changes.filter((c) => c.changeMicro === top.changeMicro);
  if (tied.length > 1) {
    throw new Error(`E6: not one largest pair: ${tied.map(label).join("; ")} share the largest change of NDCG@10. Chapter 6 must name them all`);
  }
  if (top.dataset !== want.dataset || top.method !== want.method) {
    throw new Error(`E6: the largest change of NDCG@10 is ${label(top)}, not ${want.method} on ${want.dataset}. Change E6_LARGEST (macros.ts) and the E6 paragraph of Chapter 6 together`);
  }
  for (const c of changes) {
    if ((c.method === "H" || c.method === "BL2") && roundDecimal(c.e1, 3) !== roundDecimal(c.e6, 3)) {
      throw new Error(`E6: ${label(c)} differs between E1 and E6 at 3 decimals, but Chapter 6 says that ties do not change H and BL2. Change the E6 paragraph of Chapter 6`);
    }
  }
}
