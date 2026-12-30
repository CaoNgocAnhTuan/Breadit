import { buildPool, combine, poolParts, rankOf, rankPool, scorer, topicCountsAsOf, userFeaturesAsOf } from "@breadit/ranking";
import type { AsOf, BaseSpec, Follow, Membership, Positive, Post, PostFeatures, PostId, TieBreak, TopicInfo, UserFeatureData, UserFeatures, UserId } from "@breadit/ranking";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { loadDataset } from "../canonical/dataset.ts";
import { sha256Hex } from "../canonical/csv.ts";
import { bucketOf, cutTime } from "../checks/buckets.ts";
import { allCutTimes, loadFrozen } from "../frozen.ts";
import { CoverageTracker, GROUPS, groupsOf, summarize } from "../metrics.ts";
import type { CoverageRow, RankRow, SummaryRow } from "../metrics.ts";
import { isPoolMethod, validateConfig, variantsFor } from "./config.ts";
import type { ModeName, PoolName, RunConfig, Variant } from "./config.ts";
import { buildDataIndex, followeeEngagement, positiveEvents, uid, userEventCount, userFollows, userMemberships, windowCandidates } from "./index-data.ts";
import type { DataIndex } from "./index-data.ts";
import { fastPostFeatures, referencePositives, referencePostFeatures, userFeatureData } from "./post-features.ts";
import type { DatasetTables } from "./random-data.ts";
import { shuffleWithinPosts } from "./shuffle.ts";
import { splitItems } from "./split.ts";
import type { Event, SplitName } from "./split.ts";

// The harness run (design "Approach", "One run"). For each user's item it builds the as-of user features and the pool with
// the functions of @breadit/ranking, ranks the pool with each method, and records where the item landed.

const DAY = 86400;
/** Canonical data has no blocked users (design "Failure modes"). */
const NO_BLOCKED: ReadonlySet<UserId> = new Set();

export interface PoolSetting {
  windowSec: number;
  maxPosts: number;
}

/** "normal" is W and N_max of super-plan section 7, "large" is W_L and N_L (E8). */
export function poolSetting(name: PoolName): PoolSetting {
  const f = loadFrozen();
  if (name === "normal") return { windowSec: f.windowDays * DAY, maxPosts: f.poolCap };
  return { windowSec: f.poolLarge.windowDays * DAY, maxPosts: f.poolLarge.poolCap };
}

export interface RunParams {
  split: SplitName;
  variants: Variant[];
  pool: PoolName;
  mode: ModeName;
  /** Order of posts with equal scores. Default "id-desc", the production order. */
  tieBreak?: TieBreak;
  /** The base of the pool methods of round 2. */
  base?: BaseSpec;
  /** Keep nCommunities and poolSocial in the per-user rows, for the special groups of pairs.csv. */
  specialFields?: boolean;
  /** A follow younger than this at the item's time counts for no score (design "Amendment 1"). */
  minFollowAgeSec?: number;
}

export interface DatasetRunOptions {
  /** T must equal this value (cutTimes of frozen-v1.json), or the run stops. */
  expectedT?: number;
  /** Use this T and do not compute it (the leakage test holds T fixed). */
  holdT?: number;
  /** Rank only these users' items. */
  onlyUsers?: ReadonlySet<number>;
  /** Count items and left-out users, and rank nothing. */
  countOnly?: boolean;
  /**
   * Find only the rank of the item (rankOf) and sort no list: the same ranks, faster for many weights. No coverage is
   * counted. Only the tuning of round 2 uses it.
   */
  rankOnly?: boolean;
  /**
   * Keep the per-user rows (default true). When false, no PerUserRow is kept, but the ranks still go to the summary and the
   * coverage. Tuning uses it: it needs only the summary (design "Tuning memory").
   */
  keepPerUser?: boolean;
  /** The dataset name written in every row (default: the dataset id). The shuffled run of E5 uses `<id>-shuffled`. */
  label?: string;
}

export interface PerUserRow {
  dataset: string;
  split: string;
  method: string;
  userId: number;
  bucket: string;
  nHistory: number;
  nFollowees: number;
  testPostId: number;
  rank: number;
  // In memory only (never a column of per_user.csv), and only with `specialFields`.
  /** Communities the user had joined before the item. */
  nCommunities?: number;
  /** True when at least one post of the pool is by a followee or has a followee's earlier positive. */
  poolSocial?: boolean;
}

export interface LeftOutRow {
  dataset: string;
  split: string;
  bucket: string;
  nTestUsers: number;
  nLeftOut: number;
}

export interface DatasetRun {
  dataset: string;
  split: string;
  T: number;
  perUser: PerUserRow[];
  summary: SummaryRow[];
  coverage: CoverageRow[];
  leftOut: LeftOutRow[];
}

export interface RunResult {
  datasets: DatasetRun[];
  /** Dataset id to the SHA-256 of its manifest.json. */
  inputs: Record<string, string>;
}

interface RefData {
  data: UserFeatureData;
  positives: Positive[];
}

export interface Prepared {
  datasetId: string;
  idx: DataIndex;
  /** All positives sorted by (t, id). */
  events: Event[];
  mode: ModeName;
  /** Reference mode only: every follow, membership and positive of the dataset. */
  ref: RefData | null;
  /** The topic of each post, for B+topic. Only a dataset with post_topics.csv has it. */
  postTopic: Map<PostId, number> | null;
}

export function prepare(datasetId: string, data: DatasetTables, mode: ModeName): Prepared {
  const idx = buildDataIndex(datasetId, data);
  let ref: RefData | null = null;
  if (mode === "reference") {
    const follows: Follow[] = data.follows.map((f) => ({ followerId: uid(f.followerId), followeeId: uid(f.followeeId), t: f.createdAt }));
    const memberships: Membership[] = data.memberships.map((m) => ({ userId: uid(m.userId), communityId: m.communityId, t: m.joinedAt }));
    const positives = referencePositives(data);
    ref = { data: { follows, memberships, positives, postInfo: idx.postInfo }, positives };
  }
  const postTopic = data.postTopics === undefined ? null : new Map<PostId, number>(data.postTopics.map((p) => [p.postId, p.topic]));
  return { datasetId, idx, events: positiveEvents(data), mode, ref, postTopic };
}

/** T by the rule of blueprint section 3.1, with the q of super-plan section 7. */
export function computeCutTime(events: readonly Event[]): number {
  return cutTime(events, String(loadFrozen().cutQuantile));
}

/** T of a run: held as given, or computed from the data and checked against the recorded value. */
export function resolveT(prep: Prepared, opts: DatasetRunOptions): number {
  if (opts.holdT !== undefined) return opts.holdT;
  if (opts.expectedT === undefined) {
    throw new Error(`no recorded T for dataset ${prep.datasetId}: pass expectedT (cutTimes of frozen-v1.json), or record it with --record-t first`);
  }
  const T = computeCutTime(prep.events);
  if (T !== opts.expectedT) {
    throw new Error(
      `T of dataset ${prep.datasetId} is ${T}, but cutTimes says ${opts.expectedT}: the dataset or the rule changed. Check the dataset, then super-plan section 7`,
    );
  }
  return T;
}

/** The state of one user at one asOf: history, bucket and the pool. No item is needed (the `rank` command uses this). */
export interface PreparedAt {
  user: number;
  userId: UserId;
  asOf: AsOf;
  nHistory: number;
  bucket: string;
  /** Posts of the user's positives before asOf. */
  earlier: Set<PostId>;
  pool: Post[];
}

export interface PreparedItem extends PreparedAt {
  ev: Event;
  inPool: boolean;
}

/** History, bucket and pool of a user at asOf (design "Approach": everything goes through the AsOf rule and buildPool). */
export function prepareAt(prep: Prepared, user: number, asOf: AsOf, setting: PoolSetting): PreparedAt {
  const idx = prep.idx;
  const userId = uid(user);
  const earlier = new Set<PostId>();
  const nHistory = userEventCount(idx, user, asOf);
  for (let i = 0; i < nHistory; i++) earlier.add(idx.uPost[(idx.uStart[user] as number) + i] as number);
  const candidates = prep.mode === "fast" ? windowCandidates(idx, asOf.t, setting.windowSec) : idx.posts;
  const pool = buildPool({ user: userId, asOf, candidates, blocked: NO_BLOCKED, earlierPositives: earlier }, setting);
  return { user, userId, asOf, nHistory, bucket: bucketOf(nHistory), earlier, pool };
}

/** `prepareAt` at the item's time, plus the checks on the item (design F8). */
export function prepareItem(prep: Prepared, ev: Event, setting: PoolSetting): PreparedItem {
  const at = prepareAt(prep, ev.user, { t: ev.t, beforeEventId: ev.id }, setting);
  const info = prep.idx.postInfo.get(ev.post);
  if (info === undefined) throw new Error(`item of user ${ev.user} is on post ${ev.post}, which is not in posts.csv`);
  if (info.authorId === at.userId) throw new Error(`item of user ${ev.user} is on their own post ${ev.post}`);
  if (at.earlier.has(ev.post)) throw new Error(`item of user ${ev.user} is on post ${ev.post}, which the user touched before`);
  return { ...at, ev, inPool: at.pool.some((p) => p.id === ev.post) };
}

export interface ScoredItem {
  nFollowees: number;
  /** Variant label to the whole ranked pool, best first. */
  ranked: Map<string, PostId[]>;
}

export interface ItemFeatures {
  uf: UserFeatures;
  /** The PostFeatures of any post of the dataset at the item's asOf: the pool posts and, for the audit, the test post. */
  of: (post: Post) => PostFeatures;
}

/** The as-of features of one user's item, by the fast or the reference path of the prepared dataset. */
export function itemFeatures(prep: Prepared, pi: PreparedAt): ItemFeatures {
  if (prep.mode === "fast") {
    const uf = userFeaturesAsOf(pi.userId, pi.asOf, userFeatureData(prep.idx, pi.user));
    const engaged = followeeEngagement(prep.idx, uf.followees, pi.asOf);
    return { uf, of: (post) => fastPostFeatures(post, pi.asOf, engaged, prep.idx) };
  }
  const ref = prep.ref as RefData;
  const uf = userFeaturesAsOf(pi.userId, pi.asOf, ref.data);
  return { uf, of: (post) => referencePostFeatures(post, pi.asOf, ref.positives) };
}

/** The topic counts of the user at asOf, for B+topic. */
function topicInfo(prep: Prepared, pi: PreparedAt): TopicInfo {
  if (prep.postTopic === null) throw new Error(`method B+topic needs post_topics.csv, and dataset ${prep.datasetId} has none`);
  const positives = prep.ref === null ? userFeatureData(prep.idx, pi.user).positives : prep.ref.positives;
  return { postTopic: prep.postTopic, nByTopic: topicCountsAsOf(pi.userId, pi.asOf, positives, prep.postTopic) };
}

/**
 * `uf` with only the followees whose follow was made at least `minFollowAgeSec` seconds before the item (design
 * "Amendment 1"). Only the followee list changes, so the author part, the engager part and the trust see it. The history,
 * the pool and the groups of the rows stay those of `uf`.
 */
export function agedFollowees(prep: Prepared, pi: PreparedAt, uf: UserFeatures, minFollowAgeSec: number): UserFeatures {
  const follows = prep.ref === null ? userFollows(prep.idx, pi.user) : prep.ref.data.follows.filter((f) => f.followerId === pi.userId);
  const old = new Set<UserId>();
  for (const f of follows) if (pi.asOf.t - f.t >= minFollowAgeSec) old.add(f.followeeId);
  return { ...uf, followees: uf.followees.filter((f) => old.has(f)) };
}

/**
 * The scores of the pool of one item, for each variant. The as-of features are built once. The parts of the pool methods
 * are built once too, and each variant only adds them up with its weights.
 */
function poolScores(prep: Prepared, pi: PreparedAt, variants: readonly Variant[], base?: BaseSpec, minFollowAgeSec?: number) {
  const { uf, of } = itemFeatures(prep, pi);
  // What the scorers see. The engager lists of the posts are whole: a scorer counts only the engagers it finds in here.
  const scoring = minFollowAgeSec === undefined ? uf : agedFollowees(prep, pi, uf, minFollowAgeSec);
  const feats = new Map<PostId, PostFeatures>();
  for (const post of pi.pool) feats.set(post.id, of(post));
  const pooled = variants.filter((v) => isPoolMethod(v.method));
  let scoresOf: ((v: Variant) => Int32Array) | null = null;
  /** Post id to its place in the pool: the scores of a pool method are an array in pool order. */
  let at: Map<PostId, number> | null = null;
  if (pooled.length > 0) {
    if (base === undefined) throw new Error(`method ${(pooled[0] as Variant).method} needs a base`);
    const topics = pooled.some((v) => v.method === "B+topic") ? topicInfo(prep, pi) : undefined;
    const ctx = { user: pi.userId, asOf: pi.asOf, uf: scoring, params: { m: loadFrozen().priorStrength } };
    const parts = poolParts(ctx, pi.pool, feats, base, topics);
    scoresOf = (v) => (isPoolMethod(v.method) ? combine(v.method, parts, v.params) : new Int32Array(0));
    at = new Map(pi.pool.map((p, i) => [p.id, i]));
  }
  /** One score per post, in the order of the variant. For a single-post method it is the scorer of the package. */
  const scoreFn = (v: Variant): ((post: Post) => number) => {
    if (isPoolMethod(v.method)) {
      const scores = (scoresOf as (v: Variant) => Int32Array)(v);
      return (post) => scores[(at as Map<PostId, number>).get(post.id) as number] as number;
    }
    const score = scorer(v.method);
    const ctx = { user: pi.userId, asOf: pi.asOf, uf: scoring, params: v.params };
    return (post) => score(ctx, post, feats.get(post.id) as PostFeatures);
  };
  /** The same scores as an array aligned with the pool, for rankOf. */
  const scoreArray = (v: Variant): ArrayLike<number> => {
    if (isPoolMethod(v.method)) return (scoresOf as (v: Variant) => Int32Array)(v);
    const one = scoreFn(v);
    const out = new Float64Array(pi.pool.length);
    for (let i = 0; i < out.length; i++) out[i] = one(pi.pool[i] as Post);
    return out;
  };
  return { uf, feats, scoreFn, scoreArray };
}

/** Scores the pool of one item with each variant and ranks it with `rankPool` of the package. */
export function scoreItem(
  prep: Prepared,
  pi: PreparedAt,
  variants: readonly Variant[],
  tieBreak: TieBreak = "id-desc",
  base?: BaseSpec,
  minFollowAgeSec?: number,
): ScoredItem {
  const { uf, scoreFn } = poolScores(prep, pi, variants, base, minFollowAgeSec);
  const ranked = new Map<string, PostId[]>();
  for (const v of variants) ranked.set(v.label, rankPool(pi.pool, scoreFn(v), tieBreak));
  return { nFollowees: uf.followees.length, ranked };
}

/** True when a post of the pool is by a followee of the user or has an earlier positive of a followee. */
function hasSocialSignal(uf: UserFeatures, pool: readonly Post[], feats: ReadonlyMap<PostId, PostFeatures>): boolean {
  const followees = new Set(uf.followees);
  return pool.some((p) => followees.has(p.authorId) || (feats.get(p.id) as PostFeatures).engagedBy.some((u) => followees.has(u)));
}

/** One dataset, one split: items, pools, ranks, and the per-user, summary, coverage and left-out rows. */
export function runDataset(datasetId: string, data: DatasetTables, rp: RunParams, opts: DatasetRunOptions = {}): DatasetRun {
  const frozen = loadFrozen();
  const label = opts.label ?? datasetId;
  const keepPerUser = opts.keepPerUser ?? true;
  const prep = prepare(datasetId, data, rp.mode);
  const T = resolveT(prep, opts);
  const items = splitItems(prep.events, T, rp.split);
  const users = [...items.keys()].filter((u) => opts.onlyUsers === undefined || opts.onlyUsers.has(u)).sort((a, b) => a - b);
  const setting = poolSetting(rp.pool);
  const ks = frozen.k;
  const maxK = Math.max(...ks);
  const cov = new CoverageTracker(ks);
  const counts = new Map<string, { n: number; left: number }>(GROUPS.map((g) => [g, { n: 0, left: 0 }]));
  const perUser: PerUserRow[] = [];
  const rankRows = new Map<string, RankRow[]>(rp.variants.map((v) => [v.label, []]));

  for (const user of users) {
    const ev = items.get(user) as Event;
    const pi = prepareItem(prep, ev, setting);
    for (const g of groupsOf(pi.bucket)) (counts.get(g) as { n: number }).n++;
    if (!pi.inPool) {
      for (const g of groupsOf(pi.bucket)) (counts.get(g) as { left: number }).left++;
      continue;
    }
    if (opts.countOnly) continue;
    const scores = poolScores(prep, pi, rp.variants, rp.base, rp.minFollowAgeSec);
    const nFollowees = scores.uf.followees.length;
    const special = rp.specialFields === true ? { nCommunities: scores.uf.communities.length, poolSocial: hasSocialSignal(scores.uf, pi.pool, scores.feats) } : {};
    if (!opts.rankOnly) cov.addPool(pi.pool.map((p) => p.id));
    for (const v of rp.variants) {
      let rank: number;
      if (opts.rankOnly) rank = rankOf(pi.pool, scores.scoreArray(v), ev.post, rp.tieBreak);
      else {
        const order = rankPool(pi.pool, scores.scoreFn(v), rp.tieBreak);
        rank = order.indexOf(ev.post) + 1;
        cov.addTop(v.label, order.slice(0, maxK));
      }
      if (keepPerUser) {
        perUser.push({
          dataset: label,
          split: rp.split,
          method: v.label,
          userId: user,
          bucket: pi.bucket,
          nHistory: pi.nHistory,
          nFollowees,
          testPostId: ev.post,
          rank,
          ...special,
        });
      }
      (rankRows.get(v.label) as RankRow[]).push({ userId: user, bucket: pi.bucket, rank });
    }
  }

  const labels = rp.variants.map((v) => v.label);
  const summary = labels.flatMap((l) => summarize(label, rp.split, l, rankRows.get(l) as RankRow[], ks));
  const leftOut: LeftOutRow[] = GROUPS.map((g) => {
    const c = counts.get(g) as { n: number; left: number };
    return { dataset: label, split: rp.split, bucket: g, nTestUsers: c.n, nLeftOut: c.left };
  });
  return { dataset: label, split: rp.split, T, perUser, summary, coverage: cov.rows(label, rp.split, labels), leftOut };
}

/** Items and left-out users per bucket, with no ranking (DW6). */
export function countItems(datasetId: string, data: DatasetTables, split: SplitName, pool: PoolName, opts: DatasetRunOptions = {}): { T: number; leftOut: LeftOutRow[] } {
  const run = runDataset(datasetId, data, { split, variants: [], pool, mode: "fast" }, { ...opts, countOnly: true });
  return { T: run.T, leftOut: run.leftOut };
}

export interface RunConfigOptions {
  /** The folder with one subfolder per dataset id (default: eval/data). */
  dataDir?: string;
  /** Dataset id to its recorded T (default: cutTimes of frozen-v1.json and frozen-v2.json). */
  cutTimes?: Record<string, number>;
  /** The variants to run for each dataset, from the tuning. A config with a "grid" param needs them. */
  variants?: Record<string, Variant[]>;
}

export function defaultDataDir(): string {
  return new URL("../../data", import.meta.url).pathname;
}

/**
 * Runs a config: the guards first (split, methods, params, a recorded T for every dataset), then each dataset in turn.
 * A config with a "grid" param needs `o.variants`, the variants chosen by the tuning (`tuneConfig`).
 * The variants of a dataset are `o.variants[id]`, else `variantsFor(cfg, id)` (its `datasetParams` replace `params`).
 * With `cfg.shuffle`, a dataset runs on its interactions shuffled inside each post, its rows carry the label `<id>-shuffled`,
 * and T is still checked against the T of the source id.
 */
export function runConfig(cfg: RunConfig, o: RunConfigOptions = {}): RunResult {
  validateConfig(cfg);
  const planned = new Map<string, Variant[]>(cfg.datasets.map((id) => [id, o.variants?.[id] ?? variantsFor(cfg, id)]));
  const cutTimes = o.cutTimes ?? allCutTimes();
  for (const id of cfg.datasets) {
    if (cutTimes[id] === undefined) {
      throw new Error(`dataset ${id} has no T in cutTimes: record it with --record-t, write it in super-plan section 7 and frozen-v1.json, then run`);
    }
  }
  const dataDir = o.dataDir ?? defaultDataDir();
  const datasets: DatasetRun[] = [];
  const inputs: Record<string, string> = {};
  for (const id of cfg.datasets) {
    const dir = join(dataDir, id);
    inputs[id] = sha256Hex(readFileSync(join(dir, "manifest.json")));
    let data = loadDataset(dir);
    if (cfg.shuffle === true) data = { ...data, interactions: shuffleWithinPosts(data.interactions, loadFrozen().masterSeed) };
    datasets.push(
      runDataset(
        id,
        data,
        {
          split: cfg.split,
          variants: planned.get(id) as Variant[],
          pool: cfg.pool,
          mode: cfg.mode,
          ...(cfg.tieBreak !== undefined ? { tieBreak: cfg.tieBreak } : {}),
          ...(cfg.base?.[id] !== undefined ? { base: cfg.base[id] } : {}),
          ...(cfg.pairs !== undefined ? { specialFields: true } : {}),
          ...(cfg.minFollowAgeSec !== undefined ? { minFollowAgeSec: cfg.minFollowAgeSec } : {}),
        },
        { expectedT: cutTimes[id] as number, ...(cfg.shuffle === true ? { label: `${id}-shuffled` } : {}) },
      ),
    );
  }
  return { datasets, inputs };
}

/** The whole pool of a user at asOf in rank order, for one variant. Same code path as the harness (the `rank` command). */
export function rankAt(prep: Prepared, user: number, asOf: AsOf, variant: Variant, pool: PoolName): PostId[] {
  if (isPoolMethod(variant.method)) throw new Error(`${variant.method} is a pool method: the rank command does not run it, use a harness run`);
  const at = prepareAt(prep, user, asOf, poolSetting(pool));
  return scoreItem(prep, at, [variant]).ranked.get(variant.label) as PostId[];
}
