import type { MethodId, PoolMethodId, TieBreak } from "@breadit/ranking";
import { loadFrozen, loadFrozen2 } from "../frozen.ts";
import { METHOD_ORDER } from "../metrics.ts";
import type { SplitName } from "./split.ts";

// Run configs (design "Runs are configs"). A config is a JSON file, eval/config/runs/<runId>.json. It is checked before
// any dataset is loaded: a bad split, a bad method or a missing param stops the run at once (design F6, F10).

/** A number, "grid" (the value is tuned on the validation split) or "frozen" (only for `m`: the value of super-plan section 7). */
export type ParamValue = number | "grid" | "frozen";
export type PoolName = "normal" | "large";
export type ModeName = "fast" | "reference";
/** What goes into compare.csv: the families of blueprint 3.3, or every method against `ref` with no family. */
export type CompareMode = "families" | "none";
export interface CompareConfig {
  mode: CompareMode;
  ref: string;
}
/** The methods that can be the strong base of a dataset (round 2). */
export const BASE_METHODS = ["BL2", "BL4", "BL5", "TD"] as const;
export interface BaseConfig {
  method: MethodId;
  /** Every param of the method, at a point of its grid. */
  params: Record<string, number>;
}
/** One row group of pairs.csv: a method against "base" (the base of the dataset) or against another method. */
export interface PairConfig {
  method: string;
  ref: string;
  /** "F3" is the confirmatory family of H3, "gate" is the N0 gate. No family: exploratory. */
  family?: "F3" | "gate";
}

export interface RunConfig {
  datasets: string[];
  split: SplitName;
  methods: string[];
  /** Per method, every param the method needs (see REQUIRED_PARAMS). */
  params: Record<string, Record<string, ParamValue>>;
  pool: PoolName;
  /** "fast" always, except in the tests that compare it with "reference". */
  mode: ModeName;
  /** Needed for split "test": the author's approval, written in the file. */
  testApprovedBy?: string;
  // The keys of P7. All are optional: a config without them runs as in P5 (design "Approach", the six keys).
  /** Per dataset, per method: numbers that replace `params` for that dataset (each dataset has its own tuned values). */
  datasetParams?: Record<string, Record<string, Record<string, number>>>;
  /** Order of posts with equal scores. Default "id-desc", the production order. "id-asc" is E6. */
  tieBreak?: TieBreak;
  /** E5: run on interactions shuffled inside each post. */
  shuffle?: boolean;
  /** Which rows go into compare.csv. */
  compare?: CompareConfig;
  /** E3: write density.csv. Needs `compare` and H. */
  density?: boolean;
  /** Check the H0 gate after the run. */
  h0Gate?: boolean;
  // The keys of round 2.
  /** Per dataset, the strong base of the pool methods. */
  base?: Record<string, BaseConfig>;
  /** Write pairs.csv with these comparisons. */
  pairs?: PairConfig[];
  /** A follow counts for the scores only when it is at least this old at the item's time (design "Amendment 1"). */
  minFollowAgeSec?: number;
}

/**
 * The params each method needs (a missing one makes the scorer throw). The order is the order of the tuple in tuning, so a
 * tie goes to the smaller value of the first one. A pool method takes its weights; its `m` is the frozen prior strength.
 */
export const REQUIRED_PARAMS: Readonly<Record<MethodId | PoolMethodId, readonly string[]>> = {
  BL0: [],
  BL1: [],
  BL2: [],
  BL2t: ["ageWeight"],
  BL3: [],
  BL4: ["divisor"],
  BL5: ["gravity"],
  BL6: ["alpha"],
  H: ["alpha", "beta", "m"],
  "H-follow": ["alpha", "m"],
  "H-comm": ["beta", "m"],
  "H-noauthor": ["alpha", "beta", "m"],
  "H-noengager": ["alpha", "beta", "m"],
  TD: ["gamma", "gravity"],
  "B+trust": ["ws", "we"],
  "B+boost": ["ws", "we"],
  "B+boost-noauthor": ["ws", "we"],
  "B+boost-noengager": ["ws", "we"],
  "B+comm": ["wc", "we"],
  "B+topic": ["wt", "we"],
  HV2: ["ws", "wc", "we"],
};

const POOL_METHODS: readonly string[] = ["B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "B+comm", "B+topic", "HV2"];

export function isPoolMethod(method: string): method is PoolMethodId {
  return POOL_METHODS.includes(method);
}

const KEYS = ["datasets", "split", "methods", "params", "pool", "mode", "testApprovedBy", "datasetParams", "tieBreak", "shuffle", "compare", "density", "h0Gate", "base", "pairs", "minFollowAgeSec"];

export function parseRunConfig(text: string): RunConfig {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new Error(`run config is not valid JSON: ${(e as Error).message}`);
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new Error("run config must be a JSON object");
  const obj = raw as Record<string, unknown>;
  for (const k of Object.keys(obj)) if (!KEYS.includes(k)) throw new Error(`run config has an unknown key "${k}"`);
  for (const k of ["datasets", "split", "methods", "params", "pool", "mode"]) {
    if (!(k in obj)) throw new Error(`run config has no "${k}"`);
  }
  const c = obj as unknown as RunConfig;
  validateConfig(c);
  return c;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** The guards. It throws on the first problem, before any data is loaded. */
export function validateConfig(c: RunConfig): void {
  if (!Array.isArray(c.datasets) || c.datasets.length === 0 || c.datasets.some((d) => typeof d !== "string" || d === "")) {
    throw new Error('run config "datasets" must be a non-empty list of dataset ids');
  }
  if (new Set(c.datasets).size !== c.datasets.length) throw new Error('run config "datasets" lists a dataset twice');
  if (c.split !== "validation" && c.split !== "test") throw new Error(`run config "split" must be "validation" or "test", got ${String(c.split)}`);
  if (c.split === "test" && (typeof c.testApprovedBy !== "string" || c.testApprovedBy.trim() === "")) {
    throw new Error('split "test" needs "testApprovedBy" in the run config: the test split runs once, after tuning is frozen, and the author decides');
  }
  if (c.pool !== "normal" && c.pool !== "large") throw new Error(`run config "pool" must be "normal" or "large", got ${String(c.pool)}`);
  if (c.mode !== "fast" && c.mode !== "reference") throw new Error(`run config "mode" must be "fast" or "reference", got ${String(c.mode)}`);
  if (!Array.isArray(c.methods) || c.methods.length === 0) throw new Error('run config "methods" must be a non-empty list');
  if (new Set(c.methods).size !== c.methods.length) throw new Error('run config "methods" lists a method twice');
  for (const m of c.methods) {
    if (!METHOD_ORDER.includes(m)) throw new Error(`unknown method "${m}"; allowed: ${METHOD_ORDER.join(", ")}`);
  }
  if (c.params === null || typeof c.params !== "object") throw new Error('run config "params" must be an object');
  for (const m of Object.keys(c.params)) {
    if (!c.methods.includes(m)) throw new Error(`params are given for "${m}", which is not in "methods"`);
  }
  for (const m of c.methods) {
    const need = REQUIRED_PARAMS[m as MethodId];
    const given = c.params[m] ?? {};
    const isPool = isPoolMethod(m);
    for (const p of need) if (!(p in given)) throw new Error(`method ${m} needs the param "${p}" in the run config`);
    for (const p of Object.keys(given)) if (!need.includes(p)) throw new Error(`method ${m} has no param "${p}"`);
    for (const p of need) {
      const v = given[p];
      if (v === "grid") {
        if (p === "m") throw new Error(`param "m" of ${m} cannot be "grid": m is a frozen value`);
        if (c.split === "test") throw new Error(`param "${p}" of ${m} is "grid": tuning runs on the validation split only`);
      } else if (v === "frozen") {
        if (p !== "m") throw new Error(`only "m" can be "frozen", not "${p}" of ${m}`);
      } else if (!isFiniteNumber(v)) {
        throw new Error(`param "${p}" of ${m} must be a finite number, got ${String(v)}`);
      } else if (p === "divisor" && v <= 0) {
        throw new Error(`param "divisor" of ${m} must be above 0, got ${v}`);
      } else if (isPool) {
        checkWeight(m, p, v);
      }
    }
    if (isPool && need.every((p) => typeof given[p] === "number")) checkWeightSum(m, given as Record<string, number>);
  }
  if (c.minFollowAgeSec !== undefined && (!Number.isInteger(c.minFollowAgeSec) || c.minFollowAgeSec < 0)) {
    throw new Error(`run config "minFollowAgeSec" must be a whole number of seconds from 0, got ${String(c.minFollowAgeSec)}`);
  }
  validateDatasetParams(c);
  validateP7Keys(c);
  validateBase(c);
  validatePairs(c);
}

function checkWeight(method: string, param: string, v: number): void {
  if (!loadFrozen2().weightGrid.includes(v)) {
    throw new Error(`weight "${param}" of ${method} is not on the grid: it must be a whole number of tenths from 0 to 10, got ${v}`);
  }
}

function checkWeightSum(method: string, params: Readonly<Record<string, number>>): void {
  const sum = REQUIRED_PARAMS[method as PoolMethodId].reduce((a, p) => a + (params[p] as number), 0);
  const want = loadFrozen2().weightSum;
  if (sum !== want) throw new Error(`the weights of ${method} must add up to ${want}, got ${sum}`);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/** The families of blueprint 3.3 exist only on these datasets. */
const FAMILY_DATASETS: readonly string[] = ["syn-W2M-M", "digg2009"];
/** The seven baselines of family F2. F1 and F2 also need H and BL2 (the reference). */
export const F2_BASELINES: readonly string[] = ["BL0", "BL1", "BL2t", "BL3", "BL4", "BL5", "BL6"];

function validateDatasetParams(c: RunConfig): void {
  if (c.datasetParams === undefined) return;
  if (!isRecord(c.datasetParams)) throw new Error('run config "datasetParams" must be an object');
  const hasGrid = Object.values(c.params).some((per) => Object.values(per).includes("grid"));
  if (hasGrid) throw new Error('run config has "datasetParams" and a "grid" param: tuning configs take no datasetParams');
  for (const [d, perMethod] of Object.entries(c.datasetParams)) {
    if (!c.datasets.includes(d)) throw new Error(`datasetParams names the dataset "${d}", which is not in "datasets"`);
    if (!isRecord(perMethod)) throw new Error(`datasetParams of ${d} must be an object`);
    for (const [m, given] of Object.entries(perMethod)) {
      if (!c.methods.includes(m)) throw new Error(`datasetParams of ${d} names "${m}", which is not in "methods"`);
      if (!isRecord(given)) throw new Error(`datasetParams of ${d} and ${m} must be an object`);
      const need = REQUIRED_PARAMS[m as MethodId];
      for (const [p, v] of Object.entries(given)) {
        if (!need.includes(p)) throw new Error(`datasetParams of ${d}: method ${m} has no param "${p}"`);
        if (!isFiniteNumber(v)) throw new Error(`datasetParams of ${d}: param "${p}" of ${m} must be a finite number, got ${String(v)}`);
        if (p === "divisor" && v <= 0) throw new Error(`datasetParams of ${d}: param "divisor" of ${m} must be above 0, got ${v}`);
        if (isPoolMethod(m)) checkWeight(m, p, v);
      }
      if (isPoolMethod(m)) checkWeightSum(m, paramsFor(c, d, m));
    }
  }
}

/** The fixed params of one method on one dataset. Only for a method whose params are all numbers or "frozen". */
function paramsFor(c: RunConfig, datasetId: string, method: string): Record<string, number> {
  const given = c.params[method] ?? {};
  const over = c.datasetParams?.[datasetId]?.[method] ?? {};
  const out: Record<string, number> = {};
  for (const p of REQUIRED_PARAMS[method as MethodId]) out[p] = p in over ? (over[p] as number) : resolveParam(given[p] as ParamValue);
  return out;
}

/** The grid a param of a base method must lie on. */
function baseGrid(method: string, param: string): readonly number[] {
  if (method === "BL4" && param === "divisor") return loadFrozen().baselineGrids.BL4;
  if (method === "BL5" && param === "gravity") return loadFrozen().baselineGrids.BL5;
  if (method === "TD" && param === "gamma") return loadFrozen2().timeDecayGrid.gamma;
  if (method === "TD" && param === "gravity") return loadFrozen2().timeDecayGrid.gravity;
  throw new Error(`base method ${method} has no grid for "${param}"`);
}

function validateBase(c: RunConfig): void {
  const pool = c.methods.filter(isPoolMethod);
  if (c.base === undefined) {
    if (pool.length > 0) throw new Error(`method ${pool[0]} needs a "base" for every dataset in the run config`);
    return;
  }
  if (!isRecord(c.base)) throw new Error('run config "base" must be an object, one { method, params } for each dataset');
  for (const d of Object.keys(c.base)) if (!c.datasets.includes(d)) throw new Error(`base names the dataset "${d}", which is not in "datasets"`);
  for (const d of c.datasets) {
    const b = c.base[d] as unknown;
    if (b === undefined) throw new Error(`run config "base" has no entry for dataset ${d}`);
    if (!isRecord(b) || !isRecord(b.params) || Object.keys(b).some((k) => k !== "method" && k !== "params")) {
      throw new Error(`base of ${d} must be { method, params }`);
    }
    const method = b.method as string;
    if (!(BASE_METHODS as readonly string[]).includes(method)) throw new Error(`base of ${d} must be one of ${BASE_METHODS.join(", ")}, got ${String(method)}`);
    const need = REQUIRED_PARAMS[method as MethodId];
    const params = b.params as Record<string, unknown>;
    for (const p of Object.keys(params)) if (!need.includes(p)) throw new Error(`base of ${d}: method ${method} has no param "${p}"`);
    for (const p of need) {
      const v = params[p];
      if (!isFiniteNumber(v)) throw new Error(`base of ${d}: method ${method} needs a number for "${p}"`);
      if (!baseGrid(method, p).includes(v)) throw new Error(`base of ${d}: ${p} ${v} of ${method} is not on its grid ${baseGrid(method, p).join(", ")}`);
    }
    // The base also shows as a row of its own: it must run with the same params there.
    if (c.methods.includes(method)) {
      for (const p of need) {
        if (c.params[method]?.[p] === "grid" || paramsFor(c, d, method)[p] !== params[p]) {
          throw new Error(`base of ${d} is ${method} with ${p} ${String(params[p])}, but "methods" runs ${method} with another ${p}`);
        }
      }
    }
  }
}

function validatePairs(c: RunConfig): void {
  if (c.pairs === undefined) return;
  if (!Array.isArray(c.pairs) || c.pairs.length === 0) throw new Error('run config "pairs" must be a non-empty list of { method, ref, family }');
  const seen = new Set<string>();
  for (const pair of c.pairs as unknown[]) {
    if (!isRecord(pair)) throw new Error('run config "pairs" must hold objects { method, ref, family }');
    for (const k of Object.keys(pair)) if (k !== "method" && k !== "ref" && k !== "family") throw new Error(`run config "pairs" has an unknown key "${k}"`);
    const { method, ref, family } = pair as { method: unknown; ref: unknown; family: unknown };
    if (typeof method !== "string" || !c.methods.includes(method)) throw new Error(`run config "pairs": method ${String(method)} is not in "methods"`);
    if (typeof ref !== "string" || (ref !== "base" && !c.methods.includes(ref))) throw new Error(`run config "pairs": ref ${String(ref)} is not "base" or one of "methods"`);
    if (family !== undefined && family !== "F3" && family !== "gate") throw new Error(`run config "pairs": family must be "F3" or "gate", got ${String(family)}`);
    if (ref === "base") {
      for (const d of c.datasets) {
        const base = c.base?.[d]?.method;
        if (base === undefined) throw new Error(`run config "pairs" uses ref "base", but there is no "base" for dataset ${d}`);
        if (!c.methods.includes(base)) throw new Error(`run config "pairs" uses ref "base": the base ${base} of ${d} must be in "methods"`);
        if (base === method) throw new Error(`run config "pairs": ${method} is compared with itself on ${d}`);
      }
    } else if (ref === method) throw new Error(`run config "pairs": ${method} is compared with itself`);
    const key = `${method} ${ref}`;
    if (seen.has(key)) throw new Error(`run config "pairs" lists ${method} against ${ref} twice`);
    seen.add(key);
  }
}

function validateP7Keys(c: RunConfig): void {
  if (c.tieBreak !== undefined && c.tieBreak !== "id-desc" && c.tieBreak !== "id-asc") {
    throw new Error(`run config "tieBreak" must be "id-desc" or "id-asc", got ${String(c.tieBreak)}`);
  }
  for (const k of ["shuffle", "density", "h0Gate"] as const) {
    if (c[k] !== undefined && typeof c[k] !== "boolean") throw new Error(`run config "${k}" must be true or false, got ${String(c[k])}`);
  }
  if (c.compare !== undefined) {
    if (!isRecord(c.compare)) throw new Error('run config "compare" must be an object { mode, ref }');
    for (const k of Object.keys(c.compare)) if (k !== "mode" && k !== "ref") throw new Error(`run config "compare" has an unknown key "${k}"`);
    const { mode, ref } = c.compare;
    if (mode !== "families" && mode !== "none") throw new Error(`run config "compare.mode" must be "families" or "none", got ${String(mode)}`);
    if (typeof ref !== "string" || !c.methods.includes(ref)) throw new Error(`run config "compare.ref" must be one of "methods", got ${String(ref)}`);
    if (mode === "families") {
      for (const d of c.datasets) {
        if (!FAMILY_DATASETS.includes(d)) throw new Error(`compare mode "families" runs only on ${FAMILY_DATASETS.join(" and ")}, not on ${d}`);
      }
      if (ref !== "BL2") throw new Error(`compare mode "families" needs ref "BL2", got ${ref}`);
      for (const m of ["H", "BL2", ...F2_BASELINES]) {
        if (!c.methods.includes(m)) throw new Error(`compare mode "families" needs ${m} in "methods"`);
      }
    }
  }
  if (c.density === true) {
    if (c.compare === undefined) throw new Error('"density" needs "compare" in the run config');
    if (!c.methods.includes("H")) throw new Error('"density" needs H in "methods"');
  }
  if (c.h0Gate === true) {
    if (c.compare === undefined || c.compare.mode !== "none") throw new Error('"h0Gate" needs "compare" with mode "none"');
    if (c.compare.ref !== "BL2") throw new Error(`"h0Gate" needs compare.ref "BL2", got ${c.compare.ref}`);
    if (!c.methods.includes("H-follow")) throw new Error('"h0Gate" needs H-follow in "methods": the H0 gate is on the H-follow row (amendment 1)');
    if (!c.datasets.includes("syn-W0-M")) throw new Error('"h0Gate" needs the dataset "syn-W0-M"');
  }
}

/** One method with its params, ready for a scorer or for the pool scorer. `label` is the method id in a normal run. */
export interface Variant {
  label: string;
  method: MethodId | PoolMethodId;
  params: Readonly<Record<string, number>>;
}

export function resolveParam(v: ParamValue): number {
  if (v === "frozen") return loadFrozen().priorStrength;
  if (v === "grid") throw new Error('a param is "grid": run it through the tuning first');
  return v;
}

/** The variants of a config with no "grid" left. */
export function fixedVariants(c: RunConfig): Variant[] {
  return buildVariants(c, undefined);
}

/**
 * The variants for one dataset: `fixedVariants`, with that dataset's `datasetParams` replacing the params it names.
 * Another dataset, or a config with no `datasetParams`, gives `fixedVariants`.
 */
export function variantsFor(c: RunConfig, datasetId: string): Variant[] {
  return buildVariants(c, c.datasetParams?.[datasetId]);
}

function buildVariants(c: RunConfig, over: Record<string, Record<string, number>> | undefined): Variant[] {
  return c.methods.map((m) => {
    const given = c.params[m] ?? {};
    const replaced = over?.[m] ?? {};
    const params: Record<string, number> = {};
    for (const p of REQUIRED_PARAMS[m as MethodId]) {
      params[p] = p in replaced ? (replaced[p] as number) : resolveParam(given[p] as ParamValue);
    }
    return { label: m, method: m as MethodId | PoolMethodId, params };
  });
}
