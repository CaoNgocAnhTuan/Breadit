import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { poolParts } from "@breadit/ranking";
import type { BaseSpec, PoolParts, PostFeatures, PostId } from "@breadit/ranking";
import { sha256Hex } from "./canonical/csv.ts";
import { loadDataset } from "./canonical/dataset.ts";
import { canonicalJson } from "./canonical/manifest.ts";
import { allCutTimes, loadFrozen, loadFrozen2 } from "./frozen.ts";
import { parseRunConfig } from "./harness/config.ts";
import type { RunConfig } from "./harness/config.ts";
import { parseCsvRecords } from "./harness/freeze.ts";
import { defaultDataDir, itemFeatures, poolSetting, prepare, prepareItem, resolveT } from "./harness/run.ts";
import { splitItems } from "./harness/split.ts";
import { TUNING_HEADER } from "./harness/tuning.ts";
import { f6, ndcgAt } from "./metrics.ts";
import { csvText } from "./results-csv.ts";
import { pairedBootstrap, statOpts } from "./stats.ts";

// Other splits of the two halves of the Social Boost (task p11-round2-dataset-v2, Amendment 4), on validation only:
//   S = l A + (1 - l) n / (n + 1), l = 0 to 1 in tenths; l = 0.5 is the Social Boost of round 2.
// It is exploratory, and it changes neither V2 nor packages/ranking: it adds up the parts that poolParts already gives.
// The best cell of the grid looks better than it is on the users who chose it, so the gain to report is the crossed one:
// each half of the users is scored with the point that the other half chose.

export const BOOST_SPLIT_RUN = "p11-boost-split";
/** The units that tuned weights in round 2. Their configs give the datasets, the base and the pool. */
const UNITS: readonly string[] = ["bluesky", "digg", "w2m", "S1", "S2", "B0", "C1", "C2"];
const K = 10;
/** The split of round 2, in tenths. */
const FIXED = 5;

export interface Point {
  /** Weight of the social part, in tenths; the base has the rest. */
  ws: number;
  /** Share of the author half, in tenths. */
  share: number;
}

/** The base alone, then each weight with each split. The weights and the splits are the frozen weight grid (0 to 10). */
export const POINTS: readonly Point[] = [
  { ws: 0, share: FIXED },
  ...loadFrozen2().weightGrid.filter((ws) => ws > 0).flatMap((ws) => loadFrozen2().weightGrid.map((share) => ({ ws, share }))),
];
const WIDTH = POINTS.length;

/**
 * One whole number per post, 10 times the score of `combine`: 10 we E + ws (share A + (10 - share) n/(n+1)), with the two
 * halves of the parts doubled to their full size. With no signal in the pool it is E alone, the rule of `combine`.
 */
export function splitScores(parts: PoolParts, p: Point): Int32Array {
  const a = 2 * p.ws * p.share;
  const e = 2 * p.ws * (10 - p.share);
  const silent = (a === 0 || parts.Sauthor.every((x) => x === 0)) && (e === 0 || parts.Sengager.every((x) => x === 0));
  const base = p.ws > 0 && silent ? 1 : 10 * (10 - p.ws);
  const out = new Int32Array(parts.E.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = base * (parts.E[i] as number) + (silent ? 0 : a * (parts.Sauthor[i] as number) + e * (parts.Sengager[i] as number));
  }
  return out;
}

/**
 * The rank of the post `ids[target]` at every point: the same as rankOf on splitScores, but it does not score every post
 * for every point. The posts with no signal differ only in E, so they are sorted once and counted with a binary search.
 */
export function pointRanks(parts: PoolParts, ids: ArrayLike<number>, target: number): number[] {
  const id = ids[target] as number;
  const E = parts.E;
  const own = E[target] as number;
  let baseRank = 1;
  const signal: number[] = [];
  let author = false;
  let engager = false;
  for (let i = 0; i < E.length; i++) {
    if ((E[i] as number) > own || (E[i] === own && (ids[i] as number) > id)) baseRank++;
    if (parts.Sauthor[i] !== 0) author = true;
    if (parts.Sengager[i] !== 0) engager = true;
    if (parts.Sauthor[i] !== 0 || parts.Sengager[i] !== 0) signal.push(i);
  }
  if (signal.length === 0) return new Array<number>(WIDTH).fill(baseRank);
  const loud = new Set(signal);
  const quiet: number[] = [];
  let newerQuiet = 0;
  for (let i = 0; i < E.length; i++) {
    if (loud.has(i)) continue;
    quiet.push(i);
    if ((ids[i] as number) > id) newerQuiet++;
  }
  quiet.sort((x, y) => (E[y] as number) - (E[x] as number) || (ids[y] as number) - (ids[x] as number));
  return POINTS.map((p) => {
    const a = 2 * p.ws * p.share;
    const e = 2 * p.ws * (10 - p.share);
    if ((a === 0 || !author) && (e === 0 || !engager)) return baseRank; // the rule of splitScores for a silent pool
    const w = 10 * (10 - p.ws);
    const score = (i: number): number => w * (E[i] as number) + a * (parts.Sauthor[i] as number) + e * (parts.Sengager[i] as number);
    const mine = score(target);
    const above = (i: number, s: number): boolean => s > mine || (s === mine && (ids[i] as number) > id);
    let rank = 1;
    for (const i of signal) if (above(i, score(i))) rank++;
    if (w === 0) return rank + (mine === 0 ? newerQuiet : 0); // every quiet post scores 0
    let lo = 0;
    let hi = quiet.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const i = quiet[mid] as number;
      if (above(i, w * (E[i] as number))) lo = mid + 1;
      else hi = mid;
    }
    return rank + lo;
  });
}

/** The rank of the item of every kept validation user of one dataset at every point: user u, point i is ranks[u * WIDTH + i]. */
export interface SeedRanks {
  dataset: string;
  users: Int32Array;
  /** 1 for a user with 0-4 earlier interactions. */
  cold: Uint8Array;
  ranks: Uint16Array;
}

export function seedRanks(datasetId: string, dataDir: string, cfg: RunConfig): SeedRanks {
  if (cfg.split !== "validation") throw new Error("the split of the Social Boost is tried on validation only");
  const base = cfg.base?.[datasetId] as BaseSpec | undefined;
  if (base === undefined) throw new Error(`the config has no base for ${datasetId}`);
  if (cfg.tieBreak !== undefined && cfg.tieBreak !== "id-desc") throw new Error("only the production order of equal scores is supported");
  const prep = prepare(datasetId, loadDataset(join(dataDir, datasetId)), cfg.mode);
  const T = resolveT(prep, { expectedT: allCutTimes()[datasetId] as number });
  const items = splitItems(prep.events, T, "validation");
  const setting = poolSetting(cfg.pool);
  const params = { m: loadFrozen().priorStrength };
  const users: number[] = [];
  const cold: number[] = [];
  const ranks = new Uint16Array(items.size * WIDTH);
  for (const user of [...items.keys()].sort((x, y) => x - y)) {
    const pi = prepareItem(prep, items.get(user) as never, setting);
    if (!pi.inPool) continue;
    const { uf, of } = itemFeatures(prep, pi);
    const feats = new Map<PostId, PostFeatures>();
    for (const post of pi.pool) feats.set(post.id, of(post));
    const parts = poolParts({ user: pi.userId, asOf: pi.asOf, uf, params }, pi.pool, feats, base);
    const at = users.length * WIDTH;
    ranks.set(pointRanks(parts, pi.pool.map((p) => p.id), pi.pool.findIndex((p) => p.id === pi.ev.post)), at);
    users.push(user);
    cold.push(pi.nHistory <= 4 ? 1 : 0);
  }
  return { dataset: datasetId, users: Int32Array.from(users), cold: Uint8Array.from(cold), ranks: ranks.slice(0, users.length * WIDTH) };
}

/** NDCG@10 of each point in millionths, as summary.csv rounds it, over the users that `keep` takes (in id order). Null: no user. */
function seedMeans(s: SeedRanks, keep: (u: number) => boolean): number[] | null {
  const sums = new Float64Array(WIDTH);
  let n = 0;
  for (let u = 0; u < s.users.length; u++) {
    if (!keep(u)) continue;
    n++;
    for (let i = 0; i < WIDTH; i++) sums[i] = (sums[i] as number) + ndcgAt(s.ranks[u * WIDTH + i] as number, K);
  }
  return n === 0 ? null : Array.from(sums, (x) => Math.round(Number(f6(x / n)) * 1_000_000));
}

/** The mean of the seeds, each seed with the same weight (the rule of round 2). */
function unitMeans(seeds: readonly SeedRanks[], keep: (s: SeedRanks, u: number) => boolean): number[] {
  const each = seeds.map((s) => {
    const m = seedMeans(s, (u) => keep(s, u));
    if (m === null) throw new Error(`${s.dataset}: a group has no validation user`);
    return m;
  });
  return POINTS.map((_, i) => each.reduce((sum, m) => sum + (m[i] as number), 0) / seeds.length);
}

/** Index of the best point: the largest mean, then the smaller weight, then the split closest to 0.5, then the smaller split. */
export function choosePoint(means: readonly number[], allowed: (p: Point) => boolean = () => true): number {
  let best = -1;
  for (let i = 0; i < WIDTH; i++) {
    const p = POINTS[i] as Point;
    if (!allowed(p)) continue;
    if (best < 0) {
      best = i;
      continue;
    }
    const b = POINTS[best] as Point;
    const by = (means[i] as number) - (means[best] as number) || b.ws - p.ws || Math.abs(b.share - FIXED) - Math.abs(p.share - FIXED) || b.share - p.share;
    if (by > 0) best = i;
  }
  return best;
}
const isFixed = (p: Point): boolean => p.share === FIXED;

/** The half of a user, by the parity of the id. */
export const foldOf = (user: number): number => user % 2;

export interface Crossed {
  /** One rank per user, over the seeds in turn: with the split free, and with the split 0.5. */
  free: number[];
  fixed: number[];
  cold: boolean[];
  /** The points used to score half 0 and half 1: each was chosen on the other half. */
  points: Array<{ free: Point; fixed: Point }>;
}

export function crossRanks(seeds: readonly SeedRanks[]): Crossed {
  const chosen = [0, 1].map((half) => {
    const means = unitMeans(seeds, (s, u) => foldOf(s.users[u] as number) !== half);
    return { free: choosePoint(means), fixed: choosePoint(means, isFixed) };
  });
  const out: Crossed = { free: [], fixed: [], cold: [], points: chosen.map((c) => ({ free: POINTS[c.free] as Point, fixed: POINTS[c.fixed] as Point })) };
  for (const s of seeds) {
    for (let u = 0; u < s.users.length; u++) {
      const c = chosen[foldOf(s.users[u] as number)] as { free: number; fixed: number };
      out.free.push(s.ranks[u * WIDTH + c.free] as number);
      out.fixed.push(s.ranks[u * WIDTH + c.fixed] as number);
      out.cold.push(s.cold[u] === 1);
    }
  }
  return out;
}

export interface UnitGrid {
  n: number;
  nCold: number;
  /** Mean NDCG@10 of each point in millionths, over all users and over group 0-4. */
  all: number[];
  cold: number[];
}

export function mergeUnit(seeds: readonly SeedRanks[]): UnitGrid {
  return {
    n: seeds.reduce((n, s) => n + s.users.length, 0),
    nCold: seeds.reduce((n, s) => n + s.cold.reduce((a, b) => a + b, 0), 0),
    all: unitMeans(seeds, () => true),
    cold: unitMeans(seeds, (s, u) => s.cold[u] === 1),
  };
}

/** At the split 0.5 the grid must be the committed tuning of B+boost, value for value. */
function checkAgainstTuning(seeds: readonly SeedRanks[], tuningText: string, what: string): number {
  const rows = parseCsvRecords(tuningText, TUNING_HEADER, what).filter((r) => r[1] === "B+boost");
  let n = 0;
  for (const s of seeds) {
    const means = seedMeans(s, () => true) as number[];
    for (let i = 0; i < WIDTH; i++) {
      const p = POINTS[i] as Point;
      if (!isFixed(p)) continue;
      const row = rows.find((r) => r[0] === s.dataset && r[3] === `${p.ws}/${10 - p.ws}`);
      const got = f6((means[i] as number) / 1_000_000);
      if (row === undefined || row[4] !== got) throw new Error(`${what}: ${s.dataset} at ws ${p.ws} is ${row?.[4] ?? "missing"}, computed ${got}`);
      n++;
    }
  }
  return n;
}

export const GRID_HEADER = ["unit", "ws", "author_share", "n", "ndcg10", "n_0_4", "ndcg10_0_4"] as const;
export const CHOICE_HEADER = [
  "unit", "base", "fixed_ws", "fixed_ndcg10", "best_ws", "best_author_share", "best_ndcg10", "group", "n",
  "crossed_fixed", "crossed_free", "diff", "ci_low", "ci_high", "points_half_0", "points_half_1",
] as const;

const tenths = (x: number): string => (x / 10).toFixed(1);
const micro = (x: number): string => f6(x / 1_000_000);
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

function unitRows(unit: string, base: string, seeds: readonly SeedRanks[]): { grid: string[][]; choice: string[][] } {
  const g = mergeUnit(seeds);
  const grid = POINTS.map((p, i) => [
    unit, tenths(p.ws), p.ws === 0 ? "" : tenths(p.share), String(g.n), micro(g.all[i] as number), String(g.nCold), micro(g.cold[i] as number),
  ]);
  const best = choosePoint(g.all);
  const fixed = choosePoint(g.all, isFixed);
  const c = crossRanks(seeds);
  const text = (p: Point): string => (p.ws === 0 ? "base" : `${tenths(p.ws)}/${tenths(p.share)}`);
  const points = c.points.map((p) => `free ${text(p.free)} fixed ${text(p.fixed)}`);
  const o = statOpts();
  const choice = ["all", "0-4"].map((group) => {
    const kept = c.free.map((_, i) => i).filter((i) => group === "all" || c.cold[i]);
    const free = kept.map((i) => ndcgAt(c.free[i] as number, K));
    const fix = kept.map((i) => ndcgAt(c.fixed[i] as number, K));
    const boot = pairedBootstrap(free.map((x, i) => x - (fix[i] as number)), o);
    const b = POINTS[best] as Point;
    return [
      unit, base, tenths((POINTS[fixed] as Point).ws), micro(g.all[fixed] as number), tenths(b.ws), b.ws === 0 ? "" : tenths(b.share), micro(g.all[best] as number),
      group, String(kept.length), f6(mean(fix)), f6(mean(free)), f6(boot.meanDiff), f6(boot.ciLow), f6(boot.ciHigh), points[0] as string, points[1] as string,
    ];
  });
  return { grid, choice };
}

/**
 * `boost-split [--unit <id>]... [--results-dir <dir>] [--config-dir <dir>] [--data-dir <dir>] [--out <dir>]`. Reads the
 * weight configs of round 2, and writes grid.csv, choice.csv and manifest.json. With --unit it only prints those units.
 */
export function boostSplitCommand(argv: string[]): string[] {
  const { values } = parseArgs({
    args: argv,
    options: {
      unit: { type: "string", multiple: true }, "results-dir": { type: "string" }, "config-dir": { type: "string" }, "data-dir": { type: "string" }, out: { type: "string" },
    },
    strict: true,
  });
  const root = new URL("../../", import.meta.url).pathname;
  const resultsDir = resolve(values["results-dir"] ?? join(root, ".docs", "results"));
  const configDir = resolve(values["config-dir"] ?? join(root, "eval", "config", "runs"));
  const dataDir = resolve(values["data-dir"] ?? defaultDataDir());
  for (const u of values.unit ?? []) if (!UNITS.includes(u)) throw new Error(`unknown unit "${u}"; the units are ${UNITS.join(", ")}`);

  const inputs: Record<string, string> = {};
  const read = (path: string, key: string): string => {
    if (!existsSync(path)) throw new Error(`${path} does not exist: run the weight runs of round 2 first`);
    const text = readFileSync(path, "utf8");
    inputs[key] = sha256Hex(text);
    return text;
  };
  const grid: string[][] = [];
  const choice: string[][] = [];
  const lines: string[] = [];
  for (const unit of UNITS.filter((u) => values.unit === undefined || values.unit.includes(u))) {
    const id = `p11-weights-${unit}`;
    const cfg = parseRunConfig(read(join(configDir, `${id}.json`), `${id}.json`));
    const tuning = read(join(resultsDir, id, "tuning.csv"), `${id}/tuning.csv`);
    for (const d of cfg.datasets) read(join(dataDir, d, "manifest.json"), `${d}/manifest.json`);
    const seeds = cfg.datasets.map((d) => seedRanks(d, dataDir, cfg));
    const checked = checkAgainstTuning(seeds, tuning, `${id}/tuning.csv`);
    const rows = unitRows(unit, (cfg.base?.[cfg.datasets[0] as string] as BaseSpec).method, seeds);
    grid.push(...rows.grid);
    choice.push(...rows.choice);
    lines.push(`${unit}: ${checked} points at 0.5 equal the committed tuning`, ...rows.choice.map((r) => `  ${r.join(",")}`));
  }
  if (values.unit !== undefined) return lines;

  const files: Record<string, string> = { "choice.csv": csvText(CHOICE_HEADER, choice), "grid.csv": csvText(GRID_HEADER, grid) };
  const outDir = resolve(values.out ?? join(resultsDir, BOOST_SPLIT_RUN));
  mkdirSync(outDir, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text, "utf8");
  const manifest = {
    schemaVersion: 1,
    runId: BOOST_SPLIT_RUN,
    masterSeed: statOpts().masterSeed,
    node: process.version,
    source: { inputs, split: "validation" },
    files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, { rows: text.split("\n").length - 2, sha256: sha256Hex(text) }])),
  };
  writeFileSync(join(outDir, "manifest.json"), canonicalJson(manifest), "utf8");
  return [...lines, `results: ${outDir}`];
}
