import { readFileSync } from "node:fs";

export interface HistoryBucket {
  label: string;
  min: number;
  max: number | null;
}

export interface Frozen {
  /** Super-plan section 7, row "alpha, beta grid". */
  alphaBetaGrid: number[];
  baseEpoch: { iso: string; seconds: number };
  /** Row "Baseline grids": the tuning grid of each tuned baseline. */
  baselineGrids: { BL2t: number[]; BL4: number[]; BL5: number[] };
  bootstrapResamples: number;
  confidenceLevel: number;
  /** The q of row "Cut time T" (blueprint section 3.1). */
  cutQuantile: number;
  /** Row "Cut time T": dataset id to T. The harness stops when its own T differs. */
  cutTimes: Record<string, number>;
  historyBuckets: HistoryBucket[];
  holmLevel: number;
  /** Row "K". */
  k: number[];
  masterSeed: number;
  permutations: number;
  poolCap: number;
  /** Row "Larger pool (W_L, N_L) for E8". */
  poolLarge: { windowDays: number; poolCap: number };
  /** Row "Prior strength m". */
  priorStrength: number;
  sizes: { M: { posts: number; users: number }; S: { posts: number; users: number } };
  windowDays: number;
}

// The values of super-plan section 7 that eval code reads. frozen.test.ts keeps this file equal to section 7.
export function loadFrozen(): Frozen {
  const text = readFileSync(new URL("../config/frozen-v1.json", import.meta.url), "utf8");
  return JSON.parse(text) as Frozen;
}

/** The frozen values of round 2 (task p11-round2-dataset-v2). Round 1 keeps frozen-v1.json unchanged. */
export interface Frozen2 {
  version: number;
  /** Master seeds of synthetic v2, one per replica. */
  seeds: number[];
  /** Users and posts of one synthetic v2 dataset. */
  size: { users: number; posts: number };
  /** The scores of the new methods are whole numbers in units of 1 / scoreUnit. */
  scoreUnit: number;
  /** Tuning grid of TD. */
  timeDecayGrid: { gamma: number[]; gravity: number[] };
  /** The weights of the pool methods: whole tenths from this list that add up to weightSum. */
  weightGrid: number[];
  weightSum: number;
  /** T of the new datasets, written at lock 1. */
  cutTimes: Record<string, number>;
}

export function loadFrozen2(): Frozen2 {
  const text = readFileSync(new URL("../config/frozen-v2.json", import.meta.url), "utf8");
  return JSON.parse(text) as Frozen2;
}

/** The recorded T of every dataset: those of round 1 and those of round 2. No id is in both. */
export function allCutTimes(): Record<string, number> {
  return { ...loadFrozen().cutTimes, ...loadFrozen2().cutTimes };
}

export function pinnedNodeVersion(): string {
  return readFileSync(new URL("../../.nvmrc", import.meta.url), "utf8").trim();
}

// Stops the run unless the Node version is the one in .nvmrc (design F1).
export function checkNode(version: string = process.version): void {
  const pinned = pinnedNodeVersion();
  if (version !== pinned) {
    throw new Error(`Node ${version} is not the version in .nvmrc (${pinned}). Run "nvm use" in the repo root first.`);
  }
}
