import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { canonicalJson } from "../canonical/manifest.ts";
import { sha256Hex } from "../canonical/csv.ts";
import { f6, methodIndex } from "../metrics.ts";
import { datasetIdsV2 } from "../generator/v2/generate.ts";
import { WORLDS_V2 } from "../generator/v2/config.ts";
import { validateConfig } from "./config.ts";
import type { BaseConfig, PairConfig, ParamValue, RunConfig } from "./config.ts";
import { parseCsvRecords } from "./freeze.ts";
import { pairVerdictLines, parsePairs } from "./pairs.ts";
import { TUNING_HEADER, gridFor, pickBest } from "./tuning.ts";
import { SUMMARY_HEADER } from "./write.ts";
import { loadFrozen } from "../frozen.ts";

// round2 (task p11-round2-dataset-v2, design "Approach" 2 and 8). It writes the configs of round 2 in three stages, so no
// number is copied by hand:
//   base     every dataset and world tunes the four base methods on validation; the best one is its strong base
//   weights  the pool methods tune their weights on that base, on validation
//   test     the test configs, with the chosen points. `--approve <name>` is the author's OK for the test split
// A result file is read only when it equals its run manifest and the run used the config that is on disk (design F5).

const REPO_ROOT = new URL("../../../", import.meta.url).pathname;

/** One dataset, or the five seeds of one synthetic world: they share one base and one set of weights. */
interface Unit {
  id: string;
  datasets: string[];
  /** The data has communities: B+comm runs and HV2 tunes wc. */
  community: boolean;
  /** The data has hidden topics: B+topic runs. */
  topics: boolean;
  /** H takes the weights of p7-main, so it is not tuned again. */
  hFromP7: boolean;
  /** B+boost against the base is in family F3 (H3). */
  confirmatory: boolean;
}

/** The production "For You" (followed authors first, newest first): in every test run but the gate, outside every family (Amendment 2). */
const REFERENCE = "BL0";

/** The world whose confirmatory test is the synthetic one, and whose base and weights the null world takes. */
const H3_WORLD = "S1";
const NULL_WORLD = "N0";

function units(): Unit[] {
  const real = (id: string, dataset: string, over: Partial<Unit>): Unit => ({
    id, datasets: [dataset], community: false, topics: false, hFromP7: false, confirmatory: false, ...over,
  });
  return [
    real("digg", "digg2009", { hFromP7: true }),
    real("w2m", "syn-W2M-M", { community: true, hFromP7: true }),
    real("bluesky", "bluesky2023", { confirmatory: true }),
    ...WORLDS_V2.map((w): Unit => ({
      id: w,
      datasets: datasetIdsV2().filter((d) => d.startsWith(`syn2-${w}-`)),
      community: true,
      topics: true,
      hFromP7: false,
      confirmatory: w === H3_WORLD,
    })),
  ];
}

const runId = (stage: "base" | "weights" | "test", unit: Unit): string => `p11-${stage}-${unit.id}`;
/** The null world has no tuning of weights: it takes those of the confirmatory world. */
const weightUnits = (): Unit[] => units().filter((u) => u.id !== NULL_WORLD);

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function inOrder(methods: readonly string[]): string[] {
  return [...new Set(methods)].sort((a, b) => methodIndex(a) - methodIndex(b));
}

// ---- reading a run ----

interface Dirs {
  results: string;
  config: string;
}

/** The named files of a results folder, after the config of the run and the SHA-256 of each file were checked. */
function readRun(dirs: Dirs, id: string, names: readonly string[]): Record<string, string> {
  const dir = join(dirs.results, id);
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) throw new Error(`${id}: no manifest.json in ${dir}. Run the harness on ${id} first`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { files?: Record<string, { sha256: string }>; source?: { configSha256?: string } };
  const configPath = join(dirs.config, `${id}.json`);
  if (!existsSync(configPath)) throw new Error(`${id}: ${configPath} is missing`);
  if (manifest.source?.configSha256 !== sha256Hex(readFileSync(configPath, "utf8"))) {
    throw new Error(`${id}: the results were made by another config than ${configPath}. Run the harness on ${id} again`);
  }
  const out: Record<string, string> = {};
  for (const name of names) {
    const want = manifest.files?.[name]?.sha256;
    if (want === undefined) throw new Error(`${id}: the manifest does not list ${name}`);
    const path = join(dir, name);
    if (!existsSync(path)) throw new Error(`${id}: ${name} is missing in ${dir}`);
    const text = readFileSync(path, "utf8");
    if (sha256Hex(text) !== want) throw new Error(`${id}: ${name} differs from its run manifest (SHA-256). The file was changed after the run`);
    out[name] = text;
  }
  return out;
}

// ---- choosing ----

/** Metrics are printed with 6 decimals, so sums of millionths are exact whole numbers. */
const micro = (text: string): number => Math.round(Number(text) * 1_000_000);

export interface Point {
  /** The tuned params in order, and their values. */
  names: string[];
  tuple: number[];
  /** The mean validation NDCG@10 over the datasets of the unit. */
  mean: number;
}

/** The grid point of one method with the best mean over the datasets; a tie goes to the smaller tuple. */
function bestPoint(rows: readonly string[][], unit: Unit, method: string, id: string): Point {
  const points = new Map<string, { names: string[]; tuple: number[]; sum: number; datasets: Set<string> }>();
  for (const c of rows) {
    const [dataset, m, param, value, ndcg] = c as string[];
    if (m !== method) continue;
    let p = points.get(value!);
    if (p === undefined) {
      p = { names: param!.split("/"), tuple: value!.split("/").map(Number), sum: 0, datasets: new Set() };
      points.set(value!, p);
    }
    p.sum += micro(ndcg!);
    p.datasets.add(dataset!);
  }
  if (points.size === 0) throw new Error(`${id}: no tuning row of ${method}`);
  const list = [...points.values()];
  if (list.some((p) => p.datasets.size !== unit.datasets.length || unit.datasets.some((d) => !p.datasets.has(d)))) {
    throw new Error(`${id}: ${method} does not have every grid point on every dataset of ${unit.datasets.join(", ")}`);
  }
  const best = list[pickBest(list.map((p) => ({ tuple: p.tuple, ndcg: p.sum })))]!;
  return { names: best.names, tuple: best.tuple, mean: best.sum / unit.datasets.length / 1_000_000 };
}

const numbers = (p: Point): Record<string, number> => Object.fromEntries(p.names.map((n, i) => [n, p.tuple[i] as number]));

const BASE_ORDER = ["BL2", "BL4", "BL5", "TD"] as const;

interface BaseChoice {
  base: BaseConfig;
  /** The best point of each tuned method of the base run (BL4, BL5, TD and H). */
  points: Map<string, Point>;
  /** The mean validation NDCG@10 of each base candidate at its best point. */
  means: Map<string, number>;
}

// The configs of the base stage. They depend on nothing.
function baseConfig(unit: Unit): RunConfig {
  const methods = inOrder([...BASE_ORDER, ...(unit.hFromP7 ? [] : ["H"])]);
  const params: Record<string, Record<string, ParamValue>> = {
    BL4: { divisor: "grid" },
    BL5: { gravity: "grid" },
    TD: { gamma: "grid", gravity: "grid" },
    ...(unit.hFromP7 ? {} : { H: { alpha: "grid", beta: "grid", m: "frozen" } }),
  };
  return { datasets: unit.datasets, split: "validation", methods, params, pool: "normal", mode: "fast" };
}

const text = (cfg: RunConfig): string => canonicalJson(cfg);

/** The config on disk must be the one this command writes now, so that the results are of the present choice. */
function checkConfig(dirs: Dirs, id: string, cfg: RunConfig): void {
  const path = join(dirs.config, `${id}.json`);
  if (!existsSync(path) || readFileSync(path, "utf8") !== text(cfg)) {
    throw new Error(`${id}: the config on disk is another config than the one round2 writes now. Write it again and run the harness`);
  }
}

/** The strong base of a unit: the best of BL2, BL4, BL5 and TD on validation; a tie goes to the earlier method. */
function chooseBase(dirs: Dirs, unit: Unit): BaseChoice {
  const id = runId("base", unit);
  const files = readRun(dirs, id, ["tuning.csv", "summary.csv"]);
  checkConfig(dirs, id, baseConfig(unit));
  const tuning = parseCsvRecords(files["tuning.csv"] as string, TUNING_HEADER, `${id}/tuning.csv`);
  const summary = parseCsvRecords(files["summary.csv"] as string, SUMMARY_HEADER, `${id}/summary.csv`);
  const points = new Map<string, Point>();
  for (const m of ["BL4", "BL5", "TD", ...(unit.hFromP7 ? [] : ["H"])]) points.set(m, bestPoint(tuning, unit, m, id));
  let bl2 = 0;
  for (const d of unit.datasets) {
    const row = summary.find((c) => c[0] === d && c[1] === "validation" && c[2] === "BL2" && c[3] === "10" && c[4] === "all");
    if (row === undefined || row[7] === "") throw new Error(`${id}: summary.csv has no NDCG@10 (all) of BL2 on ${d}`);
    bl2 += micro(row[7] as string);
  }
  const means = new Map<string, number>([["BL2", bl2 / unit.datasets.length / 1_000_000]]);
  for (const m of ["BL4", "BL5", "TD"]) means.set(m, (points.get(m) as Point).mean);
  let method: string = BASE_ORDER[0];
  for (const m of BASE_ORDER) if ((means.get(m) as number) > (means.get(method) as number)) method = m;
  const point = points.get(method);
  return { base: { method: method as BaseConfig["method"], params: point === undefined ? {} : numbers(point) }, points, means };
}

const paramsText = (params: Readonly<Record<string, number>>): string => Object.entries(params).map(([k, v]) => `${k} ${v}`).join(", ");
const methodText = (method: string, params: Readonly<Record<string, number>>): string =>
  Object.keys(params).length === 0 ? method : `${method} (${paramsText(params)})`;

/** One warning for each chosen point at the end of its grid (design F11): a better value may lie outside. */
function edgeWarnings(unit: Unit, points: ReadonlyMap<string, Point>): string[] {
  const out: string[] = [];
  for (const [method, p] of points) {
    p.names.forEach((name, i) => {
      const grid = gridFor(method, name);
      const v = p.tuple[i] as number;
      if (v === grid[0] || v === grid[grid.length - 1]) out.push(`warning: ${unit.id} ${method} ${name} ${v} is at the edge of its grid`);
    });
  }
  return out;
}

function baseLines(dirs: Dirs): string[] {
  const lines: string[] = [];
  const warnings: string[] = [];
  for (const unit of units()) {
    const c = chooseBase(dirs, unit);
    const each = BASE_ORDER.map((m) => {
      const p = c.points.get(m);
      return `${methodText(m, p === undefined ? {} : numbers(p))} ${f6(c.means.get(m) as number)}`;
    }).join(" | ");
    lines.push(`${unit.id}  ${each}  base ${methodText(c.base.method, c.base.params)}`);
    const h = c.points.get("H");
    if (h !== undefined) lines.push(`${unit.id}  ${methodText("H", numbers(h))} ${f6(h.mean)}`);
    warnings.push(...edgeWarnings(unit, c.points));
  }
  return [...lines, ...warnings];
}

// ---- the weight configs ----

const bases = (unit: Unit, base: BaseConfig): Record<string, BaseConfig> => Object.fromEntries(unit.datasets.map((d) => [d, base]));
const baseParams = (base: BaseConfig): Record<string, Record<string, ParamValue>> =>
  Object.keys(base.params).length === 0 ? {} : { [base.method]: { ...base.params } };

function weightsConfig(unit: Unit, choice: BaseChoice): RunConfig {
  const pool: Record<string, Record<string, ParamValue>> = {
    "B+trust": { ws: "grid", we: "grid" },
    "B+boost": { ws: "grid", we: "grid" },
    ...(unit.community ? { "B+comm": { wc: "grid", we: "grid" } } : {}),
    ...(unit.topics ? { "B+topic": { wt: "grid", we: "grid" } } : {}),
    HV2: { ws: "grid", wc: unit.community ? "grid" : 0, we: "grid" },
  };
  return {
    datasets: unit.datasets,
    split: "validation",
    methods: inOrder([choice.base.method, ...Object.keys(pool)]),
    params: { ...baseParams(choice.base), ...pool },
    base: bases(unit, choice.base),
    pool: "normal",
    mode: "fast",
  };
}

/** The chosen weights of each tuned pool method of a unit, the fixed ones included. */
function chooseWeights(dirs: Dirs, unit: Unit, choice: BaseChoice): Map<string, Point & { params: Record<string, number> }> {
  const id = runId("weights", unit);
  const cfg = weightsConfig(unit, choice);
  const files = readRun(dirs, id, ["tuning.csv"]);
  checkConfig(dirs, id, cfg);
  const rows = parseCsvRecords(files["tuning.csv"] as string, TUNING_HEADER, `${id}/tuning.csv`);
  const out = new Map<string, Point & { params: Record<string, number> }>();
  for (const [method, given] of Object.entries(cfg.params)) {
    if (!Object.values(given).includes("grid")) continue;
    const point = bestPoint(rows, unit, method, id);
    const chosen = numbers(point);
    const params: Record<string, number> = {};
    for (const [name, v] of Object.entries(given)) params[name] = v === "grid" ? (chosen[name] as number) : (v as number);
    out.set(method, { ...point, params });
  }
  return out;
}

// ---- the test configs ----

interface P7Config {
  datasetParams: Record<string, { H?: { alpha: number; beta: number } }>;
}

function hParams(dirs: Dirs, unit: Unit, choice: BaseChoice): Record<string, ParamValue> {
  if (!unit.hFromP7) return { ...numbers(choice.points.get("H") as Point), m: "frozen" };
  const path = join(dirs.config, "p7-main.json");
  const p7 = JSON.parse(readFileSync(path, "utf8")) as P7Config;
  const h = p7.datasetParams[unit.datasets[0] as string]?.H;
  if (h === undefined) throw new Error(`${path} has no weights of H for ${unit.datasets[0]}`);
  return { alpha: h.alpha, beta: h.beta, m: "frozen" };
}

/** The comparisons of a test run: every method against the base, H against BL2, HV2 and the ablations against B+boost, B+boost against BL0. */
function testPairs(unit: Unit, methods: readonly string[], base: string): PairConfig[] {
  const pairs: PairConfig[] = [{ method: "B+boost", ref: "base", ...(unit.confirmatory ? { family: "F3" as const } : {}) }];
  for (const m of methods) if (m !== "B+boost" && m !== base) pairs.push({ method: m, ref: "base" });
  for (const m of ["HV2", "B+trust", "B+boost-noauthor", "B+boost-noengager"]) if (methods.includes(m)) pairs.push({ method: m, ref: "B+boost" });
  if (base !== "BL2") pairs.push({ method: "H", ref: "BL2" });
  pairs.push({ method: "B+boost", ref: REFERENCE });
  return pairs;
}

function testConfig(dirs: Dirs, unit: Unit, choice: BaseChoice, weights: ReadonlyMap<string, { params: Record<string, number> }>): RunConfig {
  const w = (method: string): Record<string, number> => {
    const chosen = weights.get(method);
    if (chosen === undefined) throw new Error(`no chosen weights of ${method} for ${unit.id}`);
    return { ...chosen.params };
  };
  const point = (method: string): Record<string, number> => numbers(choice.points.get(method) as Point);
  const params: Record<string, Record<string, ParamValue>> = {
    BL4: point("BL4"),
    BL5: point("BL5"),
    H: hParams(dirs, unit, choice),
    TD: point("TD"),
    "B+trust": w("B+trust"),
    "B+boost": w("B+boost"),
    "B+boost-noauthor": w("B+boost"),
    "B+boost-noengager": w("B+boost"),
    ...(unit.community ? { "B+comm": w("B+comm") } : {}),
    ...(unit.topics ? { "B+topic": w("B+topic") } : {}),
    HV2: w("HV2"),
  };
  const methods = inOrder([REFERENCE, "BL2", ...Object.keys(params)]);
  return {
    datasets: unit.datasets,
    split: "test",
    methods,
    params,
    base: bases(unit, choice.base),
    pairs: testPairs(unit, methods, choice.base.method),
    pool: "normal",
    mode: "fast",
  };
}

/** The gate of the null world: the base and the weight of the confirmatory world. */
function gateConfig(unit: Unit, choice: BaseChoice, boost: Record<string, number>): RunConfig {
  return {
    datasets: unit.datasets,
    split: "test",
    methods: inOrder([choice.base.method, "B+boost"]),
    params: { ...baseParams(choice.base), "B+boost": { ...boost } },
    base: bases(unit, choice.base),
    pairs: [{ method: "B+boost", ref: "base", family: "gate" }],
    pool: "normal",
    mode: "fast",
  };
}

/** The follow ages of the two extra Bluesky test runs, in seconds: 1 hour and 1 day (design "Amendment 1"). */
const FOLLOW_AGES: ReadonlyArray<[string, number]> = [["f1h", 3600], ["f1d", 86400]];
const FOLLOW_AGE_UNIT = "bluesky";

/**
 * A second Bluesky test run that ignores young follows: the users, the pool, the base and the weights of the main run.
 * Its comparisons have intervals and belong to no family.
 */
function followAgeConfig(main: RunConfig, choice: BaseChoice, minFollowAgeSec: number): RunConfig {
  return {
    ...main,
    methods: inOrder([REFERENCE, choice.base.method, "B+trust", "B+boost"]),
    params: {
      ...baseParams(choice.base),
      "B+trust": main.params["B+trust"] as Record<string, ParamValue>,
      "B+boost": main.params["B+boost"] as Record<string, ParamValue>,
    },
    pairs: [
      { method: "B+boost", ref: "base" }, { method: "B+trust", ref: "base" }, { method: "B+trust", ref: "B+boost" },
      { method: REFERENCE, ref: "base" }, { method: "B+boost", ref: REFERENCE },
    ],
    minFollowAgeSec,
  };
}

/** The eleven test configs, with no approval, and the lines that say what was chosen. */
function testConfigs(dirs: Dirs): { configs: Array<[string, RunConfig]>; lines: string[] } {
  const configs: Array<[string, RunConfig]> = [];
  const lines: string[] = [];
  let gate: { choice: BaseChoice; boost: Record<string, number> } | undefined;
  for (const unit of weightUnits()) {
    const choice = chooseBase(dirs, unit);
    const weights = chooseWeights(dirs, unit, choice);
    lines.push(`${unit.id}  base ${methodText(choice.base.method, choice.base.params)}  ` + [...weights].map(([m, p]) => `${methodText(m, p.params)} ${f6(p.mean)}`).join(" | "));
    if (unit.id === H3_WORLD) gate = { choice, boost: (weights.get("B+boost") as { params: Record<string, number> }).params };
    const main = testConfig(dirs, unit, choice, weights);
    configs.push([runId("test", unit), main]);
    if (unit.id === FOLLOW_AGE_UNIT) {
      for (const [suffix, age] of FOLLOW_AGES) configs.push([`${runId("test", unit)}-${suffix}`, followAgeConfig(main, choice, age)]);
    }
  }
  const nullUnit = units().find((u) => u.id === NULL_WORLD) as Unit;
  if (gate === undefined) throw new Error(`no choice for world ${H3_WORLD}`);
  configs.push([runId("test", nullUnit), gateConfig(nullUnit, gate.choice, gate.boost)]);
  for (const [, cfg] of configs) validateConfig({ ...cfg, testApprovedBy: "check" });
  return { configs: configs.sort((a, b) => compareStrings(a[0], b[0])), lines };
}

// ---- the command ----

/** Writes the configs, or with `check` compares the files with them (`testApprovedBy` is ignored). */
function writeOrCheck(dirs: Dirs, configs: ReadonlyArray<[string, RunConfig]>, check: boolean, approve: string | undefined): string[] {
  if (check) {
    const differences: string[] = [];
    for (const [id, cfg] of configs) {
      const path = join(dirs.config, `${id}.json`);
      if (!existsSync(path)) {
        differences.push(`${id}: ${path} is missing`);
        continue;
      }
      const { testApprovedBy: _approved, ...rest } = JSON.parse(readFileSync(path, "utf8")) as RunConfig;
      if (canonicalJson(rest) !== canonicalJson(cfg)) differences.push(`${id}: the file is not the config that the results give`);
    }
    if (differences.length > 0) throw new Error(differences.join("\n"));
    return ["equal"];
  }
  mkdirSync(dirs.config, { recursive: true });
  for (const [id, cfg] of configs) {
    writeFileSync(join(dirs.config, `${id}.json`), text(approve === undefined ? cfg : { ...cfg, testApprovedBy: approve }), "utf8");
  }
  const note = configs[0]?.[1].split !== "test" ? "" : approve === undefined ? " (not approved)" : ` with testApprovedBy "${approve}"`;
  return [`wrote ${configs.length} configs to ${dirs.config}${note}`];
}

/** Reads the gate run of the null world and stops when it failed (design F14). */
function gateLines(dirs: Dirs): string[] {
  const id = `p11-test-${NULL_WORLD}`;
  const files = readRun(dirs, id, ["pairs.csv"]);
  const verdict = pairVerdictLines(parsePairs(files["pairs.csv"] as string, `${id}/pairs.csv`), { holmLevel: loadFrozen().holmLevel });
  if (verdict.lines.length === 0) throw new Error(`${id}: pairs.csv has no gate row`);
  if (verdict.gateFailed) throw new Error(["N0 gate failed: no other test result may be used. Look for a bug or a leak.", ...verdict.lines].join("\n"));
  return verdict.lines;
}

const USAGE = "usage: round2 base [--configs] | weights | test [--approve <name>] | gate; with --check to compare files, --results-dir, --config-dir";

/**
 * `round2 base --configs` writes the base configs; `round2 base` prints the chosen bases; `round2 weights` writes the weight
 * configs; `round2 test` writes the test configs; `round2 --approve <name>` writes them with the author's approval;
 * `round2 gate` checks the gate of the null world.
 */
export function round2Command(argv: string[]): string[] {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      configs: { type: "boolean" },
      check: { type: "boolean" },
      approve: { type: "string" },
      "results-dir": { type: "string" },
      "config-dir": { type: "string" },
    },
    allowPositionals: true,
    strict: true,
  });
  if (positionals.length > 1) throw new Error(USAGE);
  const stage = positionals[0] ?? (values.approve !== undefined ? "test" : undefined);
  if (values.approve !== undefined && values.approve.trim() === "") throw new Error("--approve needs the name of the person who approves the test split");
  if (values.approve !== undefined && stage !== "test") throw new Error("--approve goes with the test configs only");
  if (values.approve !== undefined && values.check === true) throw new Error("--check and --approve cannot go together: --check writes nothing");
  const dirs: Dirs = {
    results: values["results-dir"] !== undefined ? resolve(values["results-dir"]) : join(REPO_ROOT, ".docs", "results"),
    config: values["config-dir"] !== undefined ? resolve(values["config-dir"]) : join(REPO_ROOT, "eval", "config", "runs"),
  };
  const check = values.check === true;

  if (stage === "base") {
    if (values.configs !== true) return baseLines(dirs);
    return writeOrCheck(dirs, units().map((u): [string, RunConfig] => [runId("base", u), baseConfig(u)]), check, undefined);
  }
  if (stage === "weights") {
    const configs = weightUnits().map((u): [string, RunConfig] => {
      const cfg = weightsConfig(u, chooseBase(dirs, u));
      validateConfig(cfg);
      return [runId("weights", u), cfg];
    });
    return writeOrCheck(dirs, configs, check, undefined);
  }
  if (stage === "test") {
    const { configs, lines } = testConfigs(dirs);
    return [...lines, ...writeOrCheck(dirs, configs, check, values.approve)];
  }
  if (stage === "gate") return gateLines(dirs);
  throw new Error(USAGE);
}
