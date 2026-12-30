import { ageHours, computeExploreScoreFixed, rankPool, scorer, socialTerm, trust, userFeaturesAsOf } from "@breadit/ranking";
import type { AsOf, Follow, MethodId, Post, PostFeatures, PostId, UserFeatures, UserId } from "@breadit/ranking";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { sha256Hex } from "./canonical/csv.ts";
import type { FileEntry } from "./canonical/csv.ts";
import { loadDataset } from "./canonical/dataset.ts";
import { canonicalJson } from "./canonical/manifest.ts";
import { BUCKET_LABELS, bucketOf } from "./checks/buckets.ts";
import { loadFrozen } from "./frozen.ts";
import { datasetDir } from "./generator/generate.ts";
import { parseRunConfig, variantsFor } from "./harness/config.ts";
import { followeeEngagement, uid, userFollows } from "./harness/index-data.ts";
import type { DatasetTables } from "./harness/random-data.ts";
import { itemFeatures, poolSetting, prepare, prepareItem, resolveT } from "./harness/run.ts";
import type { PoolSetting } from "./harness/run.ts";
import { splitItems } from "./harness/split.ts";
import type { Event, SplitName } from "./harness/split.ts";
import { GROUPS, f6, groupsOf } from "./metrics.ts";
import { csvText, writeCsvText } from "./results-csv.ts";

// E9 (task p11-round2-dataset-v2, design "Approach" 5): why the V1 hybrid adds so little. It takes the items, the pools and
// the as-of features of the harness (prepareItem, itemFeatures), so its groups and pools are those of P7, and counts what
// the V1 signals are, by the user's history group and followee group. Nothing here is tuned, and no V2 method runs.
//
// Definitions.
//  - "followee behind a post": the author when the user follows them, and each followee with a positive on the post before t.
//  - social: the V1 social term (the sum of the trust of the followees behind the post), before the weight alpha.
//  - trust: the trust of one followee behind a post, one value for each (post, followee) pair.
//  - engagement: the BL2 score, likes + 2 comments + 3 reposts - 0.25 x age in hours.
//  - age: hours from the post to t.
// Percentiles use the nearest rank. They come from counts of whole numbers (likes, age in seconds, BL2 score x 100, social
// and trust in units of 1/1,000,000), so no value list is kept in memory.

const REPO_ROOT = new URL("../../", import.meta.url).pathname;
/** The config of the P7 main run: the source of the V1 weights and of the approval of the two seen test splits. */
const V1_CONFIG = join(REPO_ROOT, "eval", "config", "runs", "p7-main.json");
/** The default result folder is .docs/results/p11-e9-<name>. */
const RUN_NAMES: Readonly<Record<string, string>> = { digg2009: "digg", "syn-W2M-M": "w2m" };

export interface AuditWeights {
  /** The weights of H (p7-main.json). */
  alpha: number;
  beta: number;
  /** The gravity of BL5 (p7-main.json). */
  gravity: number;
}

export interface AuditOptions {
  split: SplitName;
  weights: AuditWeights;
  /** T must equal this value, or the audit stops. */
  expectedT?: number;
  holdT?: number;
  /** K of the top lists of BL2 and BL5 and of "share in the top K". Default 10. */
  topK?: number;
  /** The pool window and cap. Default: the normal pool. */
  setting?: PoolSetting;
}

export interface AuditTables {
  reach: string;
  dist: string;
  rankShift: string;
  checks: string;
  forYou: string;
}

const FILES: ReadonlyArray<[string, keyof AuditTables]> = [
  ["checks.csv", "checks"],
  ["dist.csv", "dist"],
  ["foryou.csv", "forYou"],
  ["rank_shift.csv", "rankShift"],
  ["reach.csv", "reach"],
];

// ---------------------------------------------------------------- counts of whole numbers

const PAGE = 1024;

/** How often each whole number occurs, in lazy pages: enough for exact percentiles, mean and non-zero share. */
export class Histogram {
  private readonly pages = new Map<number, Uint32Array>();
  n = 0;
  private zeros = 0;

  add(value: number, times = 1): void {
    if (!Number.isInteger(value)) throw new Error(`histogram value ${value} is not a whole number`);
    const key = Math.floor(value / PAGE);
    let page = this.pages.get(key);
    if (page === undefined) {
      page = new Uint32Array(PAGE);
      this.pages.set(key, page);
    }
    page[value - key * PAGE]! += times;
    this.n += times;
    if (value === 0) this.zeros += times;
  }

  addAll(other: Histogram): void {
    for (const [key, page] of other.pages) {
      for (let i = 0; i < PAGE; i++) if (page[i] !== 0) this.add(key * PAGE + i, page[i] as number);
    }
  }

  private keys(): number[] {
    return [...this.pages.keys()].sort((a, b) => a - b);
  }

  /** Nearest rank: the value at rank ceil(pct n / 100). */
  percentile(pct: number): number {
    const rank = Math.floor((this.n * pct + 99) / 100);
    let seen = 0;
    for (const key of this.keys()) {
      const page = this.pages.get(key) as Uint32Array;
      for (let i = 0; i < PAGE; i++) {
        seen += page[i] as number;
        if (seen >= rank && page[i] !== 0) return key * PAGE + i;
      }
    }
    throw new Error("percentile of an empty histogram");
  }

  /** The sum in value order. The values are whole numbers, so it is exact below 2^53. */
  sum(): number {
    let s = 0;
    for (const key of this.keys()) {
      const page = this.pages.get(key) as Uint32Array;
      for (let i = 0; i < PAGE; i++) s += (key * PAGE + i) * (page[i] as number);
    }
    return s;
  }

  nonZero(): number {
    return this.n - this.zeros;
  }
}

// ---------------------------------------------------------------- the counters of one group of users

const VARIABLES = ["likes", "age_hours", "engagement", "social", "trust"] as const;
type Variable = (typeof VARIABLES)[number];
/** The stored whole number divided by this is the printed value. */
const SCALE: Readonly<Record<Variable, number>> = { likes: 1, age_hours: 3600, engagement: 100, social: 1_000_000, trust: 1_000_000 };

/** BL1, BL3, BL2 and H, in the order of the columns of rank_shift.csv. */
const RANKED: readonly MethodId[] = ["BL1", "BL3", "BL2", "H"];

const CHECKS = [
  "follows_after_t",
  "followees_only_after_t",
  "left_out_older_than_window",
  "left_out_pool_cap",
  "left_out_other",
  "reversed_with_followee",
  "reversed_test_author",
  "reversed_test_engager",
  "reversed_test_both",
  "reversed_test_any",
] as const;
type Check = (typeof CHECKS)[number];

interface Signals {
  author: number;
  engager: number;
  both: number;
  any: number;
}

interface RankStats {
  n: number;
  ranks: Histogram[];
  top: number[];
  up: number;
  same: number;
  down: number;
  shift: Histogram;
}

interface Cell {
  users: number;
  kept: number;
  withFollowee: number;
  test: Signals;
  keptTestAny: number;
  posts: number;
  pool: Signals;
  /** [set][variable], sets in the order test, pool, BL2 top, BL5 top. */
  dist: Histogram[][];
  /** Ranks of users whose test post has a social signal, and of the others. */
  withSignal: RankStats;
  noSignal: RankStats;
  checks: Record<Check, { count: number; total: number }>;
  followeeAuthor: number;
  inForYou: number;
}

const noSignals = (): Signals => ({ author: 0, engager: 0, both: 0, any: 0 });
const rankStats = (): RankStats => ({ n: 0, ranks: RANKED.map(() => new Histogram()), top: RANKED.map(() => 0), up: 0, same: 0, down: 0, shift: new Histogram() });

function emptyCell(): Cell {
  return {
    users: 0,
    kept: 0,
    withFollowee: 0,
    test: noSignals(),
    keptTestAny: 0,
    posts: 0,
    pool: noSignals(),
    dist: [0, 1, 2, 3].map(() => VARIABLES.map(() => new Histogram())),
    withSignal: rankStats(),
    noSignal: rankStats(),
    checks: Object.fromEntries(CHECKS.map((c) => [c, { count: 0, total: 0 }])) as Cell["checks"],
    followeeAuthor: 0,
    inForYou: 0,
  };
}

/** Adds every number and histogram of `from` into `into`, which has the same shape. */
function addInto(into: unknown, from: unknown): void {
  const a = into as Record<string, unknown>;
  for (const [k, v] of Object.entries(from as Record<string, unknown>)) {
    if (typeof v === "number") a[k] = (a[k] as number) + v;
    else if (v instanceof Histogram) (a[k] as Histogram).addAll(v);
    else addInto(a[k], v);
  }
}

function addSignals(to: Signals, author: boolean, engager: boolean): void {
  if (author) to.author++;
  if (engager) to.engager++;
  if (author && engager) to.both++;
  if (author || engager) to.any++;
}

// ---------------------------------------------------------------- one post of one user

interface Measured {
  /** In the order of VARIABLES without trust: likes, age in seconds, BL2 score x 100, social term x 10^6. */
  values: [number, number, number, number];
  /** The trust of each followee behind the post, x 10^6. */
  trust: number[];
  author: boolean;
  engager: boolean;
}

interface Viewer {
  uf: UserFeatures;
  followees: ReadonlySet<UserId>;
  asOf: AsOf;
  m: number;
  /** Trust of a followee x 10^6, computed once per user. */
  trustOf: Map<UserId, number>;
}

function trustUnits(v: Viewer, f: UserId): number {
  let t = v.trustOf.get(f);
  if (t === undefined) {
    t = Math.floor(trust(v.uf, f, v.m) * 1_000_000);
    v.trustOf.set(f, t);
  }
  return t;
}

function measure(v: Viewer, post: Post, pf: PostFeatures): Measured {
  const author = v.followees.has(post.authorId);
  const behind: number[] = [];
  if (author) behind.push(trustUnits(v, post.authorId));
  let engager = false;
  for (const f of pf.engagedBy) {
    if (!v.followees.has(f)) continue;
    engager = true;
    behind.push(trustUnits(v, f));
  }
  const bl2 = computeExploreScoreFixed({ likes: pf.likes, comments: pf.comments, reposts: pf.reposts, ageHours: ageHours(post.createdAt, v.asOf) });
  const social = Math.floor(socialTerm(v.uf, post, pf, v.m, true, true) * 1_000_000);
  return { values: [pf.likes, v.asOf.t - post.createdAt, bl2, social], trust: behind, author, engager };
}

function addDist(cell: Cell, set: number, x: Measured): void {
  const d = cell.dist[set] as Histogram[];
  for (let i = 0; i < x.values.length; i++) (d[i] as Histogram).add(x.values[i] as number);
  for (const t of x.trust) (d[4] as Histogram).add(t);
}

function addRanks(stats: RankStats, ranks: readonly number[], k: number): void {
  stats.n++;
  ranks.forEach((r, i) => {
    (stats.ranks[i] as Histogram).add(r);
    if (r <= k) stats.top[i]!++;
  });
  // Positive: the test post is higher under H than under BL2.
  const shift = (ranks[2] as number) - (ranks[3] as number);
  stats.shift.add(shift);
  if (shift > 0) stats.up++;
  else if (shift < 0) stats.down++;
  else stats.same++;
}

// ---------------------------------------------------------------- the audit of one dataset

/** Followers of each user with the date of the link: the follow edges turned around. */
function followersIndex(data: DatasetTables): Map<number, { ids: number[]; t: number[] }> {
  const out = new Map<number, { ids: number[]; t: number[] }>();
  for (const f of data.follows) {
    let e = out.get(f.followeeId);
    if (e === undefined) {
      e = { ids: [], t: [] };
      out.set(f.followeeId, e);
    }
    e.ids.push(f.followerId);
    e.t.push(f.createdAt);
  }
  return out;
}

const NO_POSTS = new Map<PostId, never>();

export function auditDataset(datasetId: string, data: DatasetTables, o: AuditOptions): AuditTables {
  const frozen = loadFrozen();
  const m = frozen.priorStrength;
  const k = o.topK ?? 10;
  const setting = o.setting ?? poolSetting("normal");
  const prep = prepare(datasetId, data, "fast");
  const idx = prep.idx;
  const T = resolveT(prep, o);
  const items = splitItems(prep.events, T, o.split);
  const users = [...items.keys()].sort((a, b) => a - b);
  const postById = new Map<PostId, Post>(idx.posts.map((p) => [p.id, p]));
  const followers = followersIndex(data);

  // One cell for each history bucket and one for each followee bucket; the groups of the files add them up.
  const byHistory = BUCKET_LABELS.map(() => emptyCell());
  const byFollowees = BUCKET_LABELS.map(() => emptyCell());

  for (const user of users) {
    const ev = items.get(user) as Event;
    const pi = prepareItem(prep, ev, setting);
    const { uf, of } = itemFeatures(prep, pi);
    const cells = [byHistory[BUCKET_LABELS.indexOf(pi.bucket)] as Cell, byFollowees[BUCKET_LABELS.indexOf(bucketOf(uf.followees.length))] as Cell];
    const viewer: Viewer = { uf, followees: new Set(uf.followees), asOf: pi.asOf, m, trustOf: new Map() };
    const testPost = postById.get(ev.post) as Post;
    const test = measure(viewer, testPost, of(testPost));

    // The follow edges as they are and turned around.
    const links = userFollows(idx, user);
    const late = links.filter((f) => f.t >= pi.asOf.t).length;
    const back = followers.get(user);
    const reversedLinks: Follow[] = back === undefined ? [] : back.ids.map((id, i) => ({ followerId: pi.userId, followeeId: uid(id), t: back.t[i] as number }));
    const reversedUf = userFeaturesAsOf(pi.userId, pi.asOf, { follows: reversedLinks, memberships: [], positives: [], postInfo: NO_POSTS });
    const reversed = new Set(reversedUf.followees);
    const reversedAuthor = reversed.has(testPost.authorId);
    const reversedEngager = reversed.size > 0 && itemEngagers(prep, reversedUf.followees, pi.asOf, testPost.id);

    for (const c of cells) {
      c.users++;
      if (uf.followees.length > 0) c.withFollowee++;
      addSignals(c.test, test.author, test.engager);
      if (test.author) {
        c.followeeAuthor++;
        // The real For You: own posts and followees', no community post, no window.
        if (testPost.communityId === null) c.inForYou++;
      }
      const flag = (name: Check, hit: boolean): void => {
        c.checks[name].total++;
        if (hit) c.checks[name].count++;
      };
      c.checks.follows_after_t.count += late;
      c.checks.follows_after_t.total += links.length;
      flag("followees_only_after_t", uf.followees.length === 0 && late > 0);
      const out = !pi.inPool;
      const old = testPost.createdAt < pi.asOf.t - setting.windowSec;
      const eligible = testPost.createdAt < pi.asOf.t && testPost.authorId !== pi.userId && !pi.earlier.has(testPost.id);
      flag("left_out_older_than_window", out && old);
      flag("left_out_pool_cap", out && !old && eligible);
      flag("left_out_other", out && !old && !eligible);
      flag("reversed_with_followee", reversed.size > 0);
      flag("reversed_test_author", reversedAuthor);
      flag("reversed_test_engager", reversedEngager);
      flag("reversed_test_both", reversedAuthor && reversedEngager);
      flag("reversed_test_any", reversedAuthor || reversedEngager);
    }
    if (!pi.inPool) continue;

    const feats = new Map<PostId, PostFeatures>();
    for (const p of pi.pool) feats.set(p.id, of(p));
    const ranking = (method: MethodId, params: Record<string, number>): PostId[] => {
      const score = scorer(method);
      const ctx = { user: pi.userId, asOf: pi.asOf, uf, params };
      return rankPool(pi.pool, (p) => score(ctx, p, feats.get(p.id) as PostFeatures));
    };
    const bl2 = ranking("BL2", {});
    const orders = [ranking("BL1", {}), ranking("BL3", {}), bl2, ranking("H", { alpha: o.weights.alpha, beta: o.weights.beta, m })];
    const ranks = orders.map((order) => order.indexOf(ev.post) + 1);
    const topBl2 = new Set(bl2.slice(0, k));
    const topBl5 = new Set(ranking("BL5", { gravity: o.weights.gravity }).slice(0, k));

    for (const c of cells) {
      c.kept++;
      if (test.author || test.engager) c.keptTestAny++;
      addDist(c, 0, test);
      addRanks(test.author || test.engager ? c.withSignal : c.noSignal, ranks, k);
    }
    for (const p of pi.pool) {
      const x = measure(viewer, p, feats.get(p.id) as PostFeatures);
      const inBl2 = topBl2.has(p.id);
      const inBl5 = topBl5.has(p.id);
      for (const c of cells) {
        c.posts++;
        addSignals(c.pool, x.author, x.engager);
        addDist(c, 1, x);
        if (inBl2) addDist(c, 2, x);
        if (inBl5) addDist(c, 3, x);
      }
    }
  }

  return tables(datasetId, o.split, k, data, byHistory, byFollowees);
}

/** True when one of the given users has a positive on the post before asOf. */
function itemEngagers(prep: ReturnType<typeof prepare>, who: readonly UserId[], asOf: AsOf, post: PostId): boolean {
  return followeeEngagement(prep.idx, who, asOf).has(post);
}

// ---------------------------------------------------------------- the five files

const share = (count: number, total: number): string => (total === 0 ? "" : f6(count / total));

interface GroupRow {
  groupBy: string;
  group: string;
  cell: Cell;
}

function groupRows(byHistory: readonly Cell[], byFollowees: readonly Cell[]): GroupRow[] {
  const out: GroupRow[] = [];
  for (const [groupBy, cells] of [["history", byHistory], ["followees", byFollowees]] as const) {
    for (const group of GROUPS) {
      const cell = emptyCell();
      BUCKET_LABELS.forEach((label, i) => {
        if (groupsOf(label).includes(group)) addInto(cell, cells[i]);
      });
      out.push({ groupBy, group, cell });
    }
  }
  return out;
}

/** The number of (user, post) pairs with more than one positive, counted once for each extra positive. */
function repeatedInteractions(data: DatasetTables): number {
  const seen = new Map<number, Set<number>>();
  let repeated = 0;
  for (const e of data.interactions) {
    let posts = seen.get(e.userId);
    if (posts === undefined) {
      posts = new Set();
      seen.set(e.userId, posts);
    }
    if (posts.has(e.postId)) repeated++;
    else posts.add(e.postId);
  }
  return repeated;
}

function tables(dataset: string, split: SplitName, k: number, data: DatasetTables, byHistory: readonly Cell[], byFollowees: readonly Cell[]): AuditTables {
  const groups = groupRows(byHistory, byFollowees);
  const lead = (g: GroupRow): string[] => [dataset, split, g.groupBy, g.group];

  const reach = csvText(
    ["dataset", "split", "group_by", "group", "n_users", "n_kept", "candidate_recall", "share_with_followee", "test_author", "test_engager", "test_both", "test_any", "kept_test_any", "pool_posts", "pool_author", "pool_engager", "pool_both", "pool_any"],
    groups.map((g) => {
      const c = g.cell;
      return [
        ...lead(g),
        String(c.users),
        String(c.kept),
        share(c.kept, c.users),
        share(c.withFollowee, c.users),
        share(c.test.author, c.users),
        share(c.test.engager, c.users),
        share(c.test.both, c.users),
        share(c.test.any, c.users),
        share(c.keptTestAny, c.kept),
        String(c.posts),
        share(c.pool.author, c.posts),
        share(c.pool.engager, c.posts),
        share(c.pool.both, c.posts),
        share(c.pool.any, c.posts),
      ];
    }),
  );

  const sets = ["test", "pool", `bl2_top${k}`, `bl5_top${k}`];
  const distRows: string[][] = [];
  for (const g of groups) {
    VARIABLES.forEach((variable, v) => {
      sets.forEach((set, s) => {
        const h = (g.cell.dist[s] as Histogram[])[v] as Histogram;
        const scale = SCALE[variable];
        const value = (x: number): string => f6(x / scale);
        const numbers =
          h.n === 0
            ? ["", "", "", "", "", ""]
            : [value(h.percentile(10)), value(h.percentile(50)), value(h.percentile(90)), value(h.percentile(99)), f6(h.sum() / h.n / scale), share(h.nonZero(), h.n)];
        distRows.push([...lead(g), variable, set, String(h.n), ...numbers]);
      });
    });
  }
  const dist = csvText(["dataset", "split", "group_by", "group", "variable", "set", "n", "p10", "p50", "p90", "p99", "mean", "nonzero_share"], distRows);

  const shiftRows: string[][] = [];
  for (const g of groups) {
    const all = rankStats();
    addInto(all, g.cell.withSignal);
    addInto(all, g.cell.noSignal);
    for (const [signal, s] of [["all", all], ["yes", g.cell.withSignal], ["no", g.cell.noSignal]] as const) {
      const median = (h: Histogram): string => (h.n === 0 ? "" : String(h.percentile(50)));
      const shift = (pct: number): string => (s.n === 0 ? "" : String(s.shift.percentile(pct)));
      shiftRows.push([
        ...lead(g),
        signal,
        String(k),
        String(s.n),
        ...s.ranks.map(median),
        ...s.top.map((t) => share(t, s.n)),
        share(s.up, s.n),
        share(s.same, s.n),
        share(s.down, s.n),
        shift(10),
        shift(50),
        shift(90),
        s.n === 0 ? "" : f6(s.shift.sum() / s.n),
      ]);
    }
  }
  const rankShift = csvText(
    ["dataset", "split", "group_by", "group", "test_signal", "k", "n", "bl1_median", "bl3_median", "bl2_median", "h_median", "bl1_top", "bl3_top", "bl2_top", "h_top", "moved_up", "same", "moved_down", "shift_p10", "shift_p50", "shift_p90", "shift_mean"],
    shiftRows,
  );

  const repeated = repeatedInteractions(data);
  const checkRows: string[][] = [
    [dataset, split, "repeated_interactions", "history", "all", String(repeated), String(data.interactions.length), share(repeated, data.interactions.length)],
  ];
  for (const name of CHECKS) {
    for (const g of groups) {
      const c = g.cell.checks[name];
      checkRows.push([dataset, split, name, g.groupBy, g.group, String(c.count), String(c.total), share(c.count, c.total)]);
    }
  }
  const checks = csvText(["dataset", "split", "check", "group_by", "group", "count", "total", "share"], checkRows);

  const forYou = csvText(
    ["dataset", "split", "group_by", "group", "n_users", "followee_author", "followee_author_share", "in_for_you", "for_you_recall"],
    groups.map((g) => {
      const c = g.cell;
      return [...lead(g), String(c.users), String(c.followeeAuthor), share(c.followeeAuthor, c.users), String(c.inForYou), share(c.inForYou, c.users)];
    }),
  );

  return { reach, dist, rankShift, checks, forYou };
}

// ---------------------------------------------------------------- the command

export interface AuditEnv {
  dataDir?: string;
  /** The folder of run configs that can approve a test split. */
  configDir?: string;
  cutTimes?: Record<string, number>;
  /** For tests: the V1 weights instead of those of p7-main.json. */
  weights?: AuditWeights;
}

/** True when a run config with split "test" and an approval names the dataset. */
export function testSplitApproved(configDir: string, datasetId: string): boolean {
  const names = readdirSync(configDir)
    .filter((n) => n.endsWith(".json"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return names.some((n) => {
    const c = JSON.parse(readFileSync(join(configDir, n), "utf8")) as { datasets?: unknown; split?: unknown; testApprovedBy?: unknown };
    return c.split === "test" && typeof c.testApprovedBy === "string" && c.testApprovedBy.trim() !== "" && Array.isArray(c.datasets) && c.datasets.includes(datasetId);
  });
}

function v1Weights(datasetId: string): { weights: AuditWeights; text: string } {
  const text = readFileSync(V1_CONFIG, "utf8");
  const cfg = parseRunConfig(text);
  if (!cfg.datasets.includes(datasetId)) throw new Error(`p7-main.json has no V1 weights for dataset "${datasetId}" (it has ${cfg.datasets.join(", ")})`);
  const variants = variantsFor(cfg, datasetId);
  const params = (method: string): Readonly<Record<string, number>> => variants.find((v) => v.label === method)?.params ?? {};
  return { weights: { alpha: params("H").alpha as number, beta: params("H").beta as number, gravity: params("BL5").gravity as number }, text };
}

/** `audit <datasetId> --split test|validation [--out <dir>] [--data-dir <dir>]`. Returns the lines to print. */
export function auditCommand(argv: string[], env: AuditEnv = {}): string[] {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { split: { type: "string" }, out: { type: "string" }, "data-dir": { type: "string" } },
    allowPositionals: true,
    strict: true,
  });
  const usage = "usage: audit <datasetId> --split test|validation [--out <dir>] [--data-dir <dir>]";
  if (positionals.length !== 1) throw new Error(usage);
  const id = positionals[0] as string;
  const split = values.split;
  if (split !== "test" && split !== "validation") throw new Error(`${usage}: --split has no default`);
  const configDir = env.configDir ?? join(REPO_ROOT, "eval", "config", "runs");
  if (split === "test" && !testSplitApproved(configDir, id)) {
    throw new Error(`the test split of ${id} is not approved: no run config in ${configDir} with split "test" and "testApprovedBy" names it`);
  }
  const dataDir = values["data-dir"] !== undefined ? resolve(values["data-dir"]) : (env.dataDir ?? join(REPO_ROOT, "eval", "data"));
  const dir = datasetDir(dataDir, id);
  const { weights, text } = env.weights !== undefined ? { weights: env.weights, text: canonicalJson(env.weights) } : v1Weights(id);
  const T = (env.cutTimes ?? loadFrozen().cutTimes)[id];
  if (T === undefined) throw new Error(`dataset ${id} has no recorded T`);
  const name = RUN_NAMES[id] ?? id;
  const runId = `p11-e9-${name}`;
  const outDir = values.out !== undefined ? resolve(values.out) : join(REPO_ROOT, ".docs", "results", runId);

  const datasetSha = sha256Hex(readFileSync(join(dir, "manifest.json")));
  const result = auditDataset(id, loadDataset(dir), { split, weights, expectedT: T });

  const files: Record<string, FileEntry> = {};
  for (const [file, key] of FILES) files[file] = writeCsvText(outDir, file, result[key]);
  mkdirSync(outDir, { recursive: true });
  const manifest = { schemaVersion: 1, runId, masterSeed: loadFrozen().masterSeed, node: process.version, source: { configSha256: sha256Hex(text), datasets: { [id]: datasetSha } }, files };
  writeFileSync(join(outDir, "manifest.json"), canonicalJson(manifest), "utf8");

  // The main numbers, for the run log.
  const lines = [`${id}  split ${split}  T ${T}  weights alpha ${weights.alpha} beta ${weights.beta} gravity ${weights.gravity}`];
  const reach = result.reach.trimEnd().split("\n");
  lines.push(reach[0] as string, ...reach.slice(1));
  lines.push(`results: ${outDir}`, `manifest sha256 ${sha256Hex(readFileSync(join(outDir, "manifest.json")))}`);
  return lines;
}
