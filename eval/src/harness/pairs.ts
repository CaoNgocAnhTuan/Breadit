import type { FileEntry } from "../canonical/csv.ts";
import { BUCKETS_0_4, BUCKET_LABELS, bucketOf } from "../checks/buckets.ts";
import { f6, groupsOf, methodIndex, ndcgAt, recallAt } from "../metrics.ts";
import { csvText, writeCsvText } from "../results-csv.ts";
import { holm, quantileSorted, randomizationTest } from "../stats.ts";
import type { BootstrapResult, StatOpts } from "../stats.ts";
import { rng } from "../rng.ts";
import type { PairConfig, RunConfig } from "./config.ts";
import { parseCsvRecords } from "./freeze.ts";
import type { DatasetRun, PerUserRow, RunResult } from "./run.ts";

// pairs.csv of round 2 (task p11-round2-dataset-v2, design "Approach" 6 and 7): for each pair (method, reference), metric and
// group, both means, the mean difference, the paired bootstrap interval and the effect size d_z. The five seeds of a
// synthetic world are also joined into one set of users. Only the rows of family F3 (H3) get a p-value.

const K = 10;
export const PAIR_METRICS = ["ndcg@10", "recall@10"] as const;
export type PairMetric = (typeof PAIR_METRICS)[number];

export type GroupBy = "history" | "followees" | "special";
/** History groups (with "all"), followee groups (the same bins), and the three special groups of the design. */
const HISTORY_GROUPS: readonly string[] = [...BUCKET_LABELS.slice(0, BUCKETS_0_4.length), "0-4", ...BUCKET_LABELS.slice(BUCKETS_0_4.length), "all"];
const FOLLOWEE_GROUPS: readonly string[] = HISTORY_GROUPS.filter((g) => g !== "all");
const SPECIAL_GROUPS: readonly string[] = ["cold_with_followee", "pool_social", "no_social_ties"];
const GROUP_LIST: ReadonlyArray<[GroupBy, readonly string[]]> = [
  ["history", HISTORY_GROUPS],
  ["followees", FOLLOWEE_GROUPS],
  ["special", SPECIAL_GROUPS],
];
/** The groups of family F3, on NDCG@10 (H3). */
const F3_GROUPS: readonly string[] = ["0-4", "5-19", "20+"];
/** The group of H3 itself. */
const H3_GROUP = "0-4";

export interface PairRow {
  /** A dataset id, or the id of a synthetic world (`syn2-S1`) for its joined seeds. */
  dataset: string;
  /** "F3", "gate" or "". */
  family: string;
  method: string;
  ref: string;
  /** The reference is the strong base of the dataset. */
  vsBase: boolean;
  metric: PairMetric;
  groupBy: GroupBy;
  group: string;
  n: number;
  // NaN when the group has no user; d_z is NaN too with fewer than two users or equal differences.
  meanMethod: number;
  meanRef: number;
  meanDiff: number;
  ciLow: number;
  ciHigh: number;
  dz: number;
  pRaw: number | null;
  pHolm: number | null;
  label: "confirmatory" | "exploratory";
}

/** A synthetic v2 replica belongs to its world; any other dataset stands alone. */
export function unitOf(datasetId: string): string {
  const m = /^(syn2-[A-Z0-9]+)-r\d+$/.exec(datasetId);
  return m === null ? datasetId : (m[1] as string);
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * `pairedBootstrap` of stats.ts for several lists over the same users, in one pass: the stream restarts for every
 * comparison, so lists of one length get the same index draws. The results are equal to separate calls.
 */
export function bootstrapMany(ds: readonly (readonly number[])[], o: Pick<StatOpts, "masterSeed" | "resamples" | "level">): BootstrapResult[] {
  if (ds.length === 0) return [];
  const n = (ds[0] as readonly number[]).length;
  if (n === 0) throw new Error("bootstrap needs at least one paired value");
  const width = ds.length;
  const values = new Float64Array(n * width);
  ds.forEach((d, k) => {
    if (d.length !== n) throw new Error(`bootstrapMany: lists of ${n} and ${d.length} values`);
    for (let i = 0; i < n; i++) values[i * width + k] = d[i] as number;
  });
  const gen = rng(o.masterSeed, "bootstrap");
  const means = ds.map(() => new Float64Array(o.resamples));
  const sums = new Float64Array(width);
  for (let b = 0; b < o.resamples; b++) {
    sums.fill(0);
    for (let i = 0; i < n; i++) {
      const at = gen.int(n) * width;
      for (let k = 0; k < width; k++) sums[k]! += values[at + k]!;
    }
    for (let k = 0; k < width; k++) (means[k] as Float64Array)[b] = (sums[k] as number) / n;
  }
  return ds.map((d, k) => {
    const m = means[k] as Float64Array;
    m.sort((a, b) => a - b);
    let total = 0;
    for (const x of d) total += x;
    return { meanDiff: total / n, ciLow: quantileSorted(m, (1 - o.level) / 2), ciHigh: quantileSorted(m, (1 + o.level) / 2) };
  });
}

/** One user of one dataset: the fields that put them in a group, and the rank of their item under each method. */
interface Person {
  bucket: string;
  nHistory: number;
  nFollowees: number;
  nCommunities: number;
  poolSocial: boolean;
  rank: Map<string, number>;
}

/** The users of one dataset, or of the joined seeds of a world, in (dataset, user id) order. */
interface UserSet {
  dataset: string;
  /** The reference method of each pair on this set. */
  refs: string[];
  people: Person[];
}

function userSet(run: DatasetRun, pairs: readonly PairConfig[], cfg: RunConfig): UserSet {
  const byUser = new Map<number, Person>();
  for (const r of run.perUser as PerUserRow[]) {
    let p = byUser.get(r.userId);
    if (p === undefined) {
      if (r.nCommunities === undefined || r.poolSocial === undefined) {
        throw new Error(`${run.dataset}: the per-user rows have no nCommunities and poolSocial: pairs need a run with specialFields`);
      }
      p = { bucket: r.bucket, nHistory: r.nHistory, nFollowees: r.nFollowees, nCommunities: r.nCommunities, poolSocial: r.poolSocial, rank: new Map() };
      byUser.set(r.userId, p);
    }
    p.rank.set(r.method, r.rank);
  }
  const refs = pairs.map((pair) => {
    if (pair.ref !== "base") return pair.ref;
    const base = cfg.base?.[run.dataset]?.method;
    if (base === undefined) throw new Error(`${run.dataset}: a pair uses ref "base" and the config has no base for it`);
    return base;
  });
  const people = [...byUser.keys()].sort((a, b) => a - b).map((u) => byUser.get(u) as Person);
  pairs.forEach((pair, i) => {
    for (const method of [pair.method, refs[i] as string]) {
      if (people.some((p) => !p.rank.has(method))) throw new Error(`${run.dataset}: no per-user row of ${method} for every user`);
    }
  });
  return { dataset: run.dataset, refs, people };
}

/** The datasets first, then one joined set for each synthetic world. */
function userSets(result: RunResult, cfg: RunConfig, pairs: readonly PairConfig[]): UserSet[] {
  const own = [...result.datasets].sort((a, b) => compareStrings(a.dataset, b.dataset)).map((run) => userSet(run, pairs, cfg));
  const worlds = new Map<string, UserSet[]>();
  for (const s of own) {
    const unit = unitOf(s.dataset);
    if (unit === s.dataset) continue;
    worlds.set(unit, [...(worlds.get(unit) ?? []), s]);
  }
  const joined = [...worlds].map(([dataset, sets]): UserSet => {
    const refs = (sets[0] as UserSet).refs;
    if (sets.some((s) => s.refs.join(",") !== refs.join(","))) throw new Error(`${dataset}: its datasets have different bases, so they cannot be joined`);
    return { dataset, refs, people: sets.flatMap((s) => s.people) };
  });
  return [...own, ...joined];
}

function inGroup(p: Person, groupBy: GroupBy, group: string): boolean {
  if (groupBy === "history") return groupsOf(p.bucket).includes(group);
  if (groupBy === "followees") return groupsOf(bucketOf(p.nFollowees)).includes(group);
  if (group === "cold_with_followee") return p.nHistory === 0 && p.nFollowees > 0;
  if (group === "pool_social") return p.poolSocial;
  return p.nFollowees === 0 && p.nCommunities === 0;
}

function valueOf(p: Person, method: string, metric: PairMetric): number {
  const rank = p.rank.get(method) as number;
  return metric === "ndcg@10" ? ndcgAt(rank, K) : recallAt(rank, K);
}

function mean(x: readonly number[]): number {
  let s = 0;
  for (const v of x) s += v;
  return s / x.length;
}

/** Mean difference over the sample standard deviation of the differences; NaN with fewer than two or with no spread. */
function effectSize(d: readonly number[]): number {
  if (d.length < 2 || d.every((v) => v === d[0])) return Number.NaN;
  const m = mean(d);
  let s = 0;
  for (const v of d) s += (v - m) * (v - m);
  return m / Math.sqrt(s / (d.length - 1));
}

/** The rows of one set of users and one group: every pair on both metrics, with one bootstrap pass for them all. */
function groupRows(set: UserSet, pairs: readonly PairConfig[], groupBy: GroupBy, group: string, o: StatOpts): PairRow[] {
  const people = set.people.filter((p) => inGroup(p, groupBy, group));
  const unit = unitOf(set.dataset) === set.dataset;
  const rows: PairRow[] = [];
  const diffs: number[][] = [];
  pairs.forEach((pair, i) => {
    const ref = set.refs[i] as string;
    for (const metric of PAIR_METRICS) {
      const a = people.map((p) => valueOf(p, pair.method, metric));
      const b = people.map((p) => valueOf(p, ref, metric));
      const d = a.map((v, j) => v - (b[j] as number));
      const confirmatory = pair.family === "F3" && unit && metric === "ndcg@10" && groupBy === "history" && F3_GROUPS.includes(group);
      if (confirmatory && d.length === 0) throw new Error(`a row of family F3 has no user: ${set.dataset}, group ${group}`);
      rows.push({
        dataset: set.dataset,
        family: pair.family ?? "",
        method: pair.method,
        ref,
        vsBase: pair.ref === "base",
        metric,
        groupBy,
        group,
        n: d.length,
        meanMethod: d.length === 0 ? Number.NaN : mean(a),
        meanRef: d.length === 0 ? Number.NaN : mean(b),
        meanDiff: Number.NaN,
        ciLow: Number.NaN,
        ciHigh: Number.NaN,
        dz: effectSize(d),
        pRaw: confirmatory ? randomizationTest(d, o) : null,
        pHolm: null,
        label: confirmatory ? "confirmatory" : "exploratory",
      });
      diffs.push(d);
    }
  });
  if (people.length > 0) {
    bootstrapMany(diffs, o).forEach((r, i) => Object.assign(rows[i] as PairRow, r));
  }
  return rows;
}

/**
 * The rows of pairs.csv for a run with `pairs`: for each dataset and each joined world, pair, metric and group. Holm runs
 * over the three confirmatory rows of one pair and dataset.
 */
export function pairRows(result: RunResult, cfg: RunConfig, o: StatOpts): PairRow[] {
  const pairs = cfg.pairs;
  if (pairs === undefined) throw new Error('the run config has no "pairs": nothing to compare');
  const rows: PairRow[] = [];
  for (const set of userSets(result, cfg, pairs)) {
    for (const [groupBy, groups] of GROUP_LIST) for (const group of groups) rows.push(...groupRows(set, pairs, groupBy, group, o));
  }
  const families = new Map<string, PairRow[]>();
  for (const r of rows) {
    if (r.pRaw === null) continue;
    const key = `${r.dataset} ${r.method} ${r.ref}`;
    families.set(key, [...(families.get(key) ?? []), r]);
  }
  for (const family of families.values()) {
    const adjusted = holm(family.map((r) => ({ key: String(HISTORY_GROUPS.indexOf(r.group)), p: r.pRaw as number })));
    family.forEach((r, i) => {
      r.pHolm = adjusted[i] as number;
    });
  }
  return sortRows(rows);
}

function groupIndex(r: PairRow): number {
  let at = 0;
  for (const [groupBy, groups] of GROUP_LIST) {
    if (groupBy === r.groupBy) return at + groups.indexOf(r.group);
    at += groups.length;
  }
  throw new Error(`unknown group_by "${r.groupBy}"`);
}

/** By dataset, family, method, reference, metric and group. */
function sortRows(rows: readonly PairRow[]): PairRow[] {
  return [...rows].sort(
    (a, b) =>
      compareStrings(a.dataset, b.dataset) ||
      compareStrings(a.family, b.family) ||
      methodIndex(a.method) - methodIndex(b.method) ||
      methodIndex(a.ref) - methodIndex(b.ref) ||
      Number(a.vsBase) - Number(b.vsBase) ||
      PAIR_METRICS.indexOf(a.metric) - PAIR_METRICS.indexOf(b.metric) ||
      groupIndex(a) - groupIndex(b),
  );
}

export const PAIRS_HEADER = [
  "dataset", "family", "method", "ref", "vs_base", "metric", "group_by", "group", "n",
  "mean_method", "mean_ref", "mean_diff", "ci_low", "ci_high", "d_z", "p_raw", "p_holm", "label",
] as const;

const cell = (x: number | null): string => (x === null || Number.isNaN(x) ? "" : f6(x));

export function pairsText(rows: readonly PairRow[]): string {
  return csvText(
    PAIRS_HEADER,
    sortRows(rows).map((r) => [
      r.dataset, r.family, r.method, r.ref, r.vsBase ? "1" : "0", r.metric, r.groupBy, r.group, String(r.n),
      cell(r.meanMethod), cell(r.meanRef), cell(r.meanDiff), cell(r.ciLow), cell(r.ciHigh), cell(r.dz), cell(r.pRaw), cell(r.pHolm), r.label,
    ]),
  );
}

export function writePairs(dir: string, rows: readonly PairRow[]): FileEntry {
  return writeCsvText(dir, "pairs.csv", pairsText(rows));
}

/** The rows of a pairs.csv text. */
export function parsePairs(text: string, what: string): PairRow[] {
  const num = (s: string): number => (s === "" ? Number.NaN : Number(s));
  return parseCsvRecords(text, PAIRS_HEADER, what).map((c) => {
    const [dataset, family, method, ref, vsBase, metric, groupBy, group, n, meanMethod, meanRef, meanDiff, ciLow, ciHigh, dz, pRaw, pHolm, label] = c as string[];
    return {
      dataset: dataset!, family: family!, method: method!, ref: ref!, vsBase: vsBase === "1", metric: metric as PairMetric, groupBy: groupBy as GroupBy,
      group: group!, n: Number(n), meanMethod: num(meanMethod!), meanRef: num(meanRef!), meanDiff: num(meanDiff!), ciLow: num(ciLow!), ciHigh: num(ciHigh!),
      dz: num(dz!), pRaw: pRaw === "" ? null : Number(pRaw), pHolm: pHolm === "" ? null : Number(pHolm), label: label as PairRow["label"],
    };
  });
}

export interface H3Verdict {
  unit: string;
  pass: boolean;
  meanDiff: number;
  pHolm: number;
  ciLow: number;
  /** Seeds of a synthetic world with a gain above 0, and the number of seeds; 0 of 0 for a real dataset. */
  seedsAbove: number;
  seeds: number;
}

const sameComparison = (a: PairRow, b: PairRow): boolean =>
  a.method === b.method && a.ref === b.ref && a.metric === b.metric && a.groupBy === b.groupBy && a.group === b.group;

/**
 * H3, judged on each dataset alone: on group 0-4 the Holm p is below the Holm level and the lower end of the interval is
 * above 0. A synthetic world also needs a gain above 0 in every one of its seeds.
 */
export function h3Verdicts(rows: readonly PairRow[], o: Pick<StatOpts, "holmLevel">): H3Verdict[] {
  return rows
    .filter((r) => r.label === "confirmatory" && r.group === H3_GROUP)
    .map((row) => {
      const seeds = rows.filter((r) => r.dataset !== row.dataset && unitOf(r.dataset) === row.dataset && sameComparison(r, row));
      const seedsAbove = seeds.filter((r) => r.meanDiff > 0).length;
      if (row.pHolm === null) throw new Error(`the H3 row of ${row.dataset} has no p_holm`);
      const pass = row.pHolm < o.holmLevel && row.ciLow > 0 && seedsAbove === seeds.length;
      return { unit: row.dataset, pass, meanDiff: row.meanDiff, pHolm: row.pHolm, ciLow: row.ciLow, seedsAbove, seeds: seeds.length };
    });
}

/** The lines the harness prints after a run with pairs: H3 of each dataset with family F3, and the N0 gate. */
export function pairVerdictLines(rows: readonly PairRow[], o: Pick<StatOpts, "holmLevel">): { lines: string[]; gateFailed: boolean } {
  const lines = h3Verdicts(rows, o).map(
    (v) =>
      `H3 ${v.unit}: ${v.pass ? "pass" : "fail"}  mean_diff ${f6(v.meanDiff)}  p_holm ${f6(v.pHolm)}  ci_low ${f6(v.ciLow)}` +
      (v.seeds > 0 ? `  seeds above 0: ${v.seedsAbove}/${v.seeds}` : ""),
  );
  let gateFailed = false;
  for (const r of rows) {
    if (r.family !== "gate" || r.metric !== "ndcg@10" || r.groupBy !== "history" || r.group !== "all" || unitOf(r.dataset) !== r.dataset) continue;
    if (r.n === 0 || Number.isNaN(r.ciLow)) throw new Error(`the N0 gate row of ${r.dataset} has no user, so the gate cannot be checked`);
    const pass = r.ciLow <= 0;
    lines.push(`N0 gate ${r.dataset}: ${pass ? "pass" : "fail"}  ${r.method} - ${r.ref}  ci_low ${f6(r.ciLow)}`);
    if (!pass) gateFailed = true;
  }
  return { lines, gateFailed };
}
