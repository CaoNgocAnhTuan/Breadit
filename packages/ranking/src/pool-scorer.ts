import { communityTerm, followeeSet, scorer, socialTerm } from './scorers';
import type { BaseSpec, PoolMethodId, PoolParts, Post, PostFeatures, PostId, ScoreContext, TopicInfo } from './types';

// The methods of round 2 that see the whole pool (task p11-round2-dataset-v2, design "Approach" 1). Each part is a whole
// number in units of 1/1,000,000:
//   E = floor(below * 10^6 / (N - 1)), below = the posts of the pool with a strictly lower base score (N = 1 gives 0)
//   S = floor((A (n + 1) + n) * 10^6 / (2 (n + 1))), A = 1 when the user follows the author, n = followees with a positive
//   T = floor(social_V1 / 2 * 10^6)    C = floor(community_V1 * 10^6)    K = floor(n_topic * 10^6 / N_u)
//   score = we E + ws (S or T) + wc C + wt K, the weights whole tenths that add up to 10.
// When every weighted part other than E is 0 for the whole pool, the score is E alone: else we = 0 would tie every post.

const UNIT = 1_000_000;
/** The sum of the weights: they are written in tenths. */
const WEIGHT_SUM = 10;

type Weight = 'we' | 'ws' | 'wc' | 'wt';
const WEIGHT_NAMES: readonly Weight[] = ['we', 'ws', 'wc', 'wt'];

interface Recipe {
  weights: readonly Weight[];
  /** The part that `ws` weighs. */
  social?: 'S' | 'Sauthor' | 'Sengager' | 'T';
}

const RECIPES: ReadonlyMap<string, Recipe> = new Map<PoolMethodId, Recipe>([
  ['B+trust', { weights: ['we', 'ws'], social: 'T' }],
  ['B+boost', { weights: ['we', 'ws'], social: 'S' }],
  ['B+boost-noauthor', { weights: ['we', 'ws'], social: 'Sengager' }],
  ['B+boost-noengager', { weights: ['we', 'ws'], social: 'Sauthor' }],
  ['B+comm', { weights: ['we', 'wc'] }],
  ['B+topic', { weights: ['we', 'wt'] }],
  ['HV2', { weights: ['we', 'ws', 'wc'], social: 'S' }],
]);

function recipe(method: PoolMethodId): Recipe {
  const r = RECIPES.get(method);
  if (r === undefined) throw new Error(`unknown pool method "${String(method)}"`);
  return r;
}

/** E of every score: the number of strictly lower scores over N - 1, in units of 1/1,000,000, in the input order. */
export function percentiles(scores: ArrayLike<number>): Int32Array {
  const n = scores.length;
  const sorted = Float64Array.from(scores);
  if (sorted.some((s) => Number.isNaN(s))) throw new Error('percentiles: a score is NaN');
  sorted.sort((a, b) => a - b);
  const out = new Int32Array(n);
  if (n < 2) return out;
  for (let i = 0; i < n; i++) {
    const own = scores[i] as number;
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if ((sorted[mid] as number) < own) lo = mid + 1;
      else hi = mid;
    }
    out[i] = Math.floor((lo * UNIT) / (n - 1));
  }
  return out;
}

/**
 * The parts of every post of the pool for one user. `ctx.params` holds the prior strength `m`; the base scorer gets the
 * params of `base`. Without `topics`, K is 0.
 */
export function poolParts(
  ctx: ScoreContext,
  pool: readonly Post[],
  feats: ReadonlyMap<PostId, PostFeatures>,
  base: BaseSpec,
  topics?: TopicInfo,
): PoolParts {
  const m = ctx.params.m;
  if (typeof m !== 'number' || !Number.isFinite(m)) throw new Error('missing or invalid param "m"');
  const baseScore = scorer(base.method);
  const baseCtx: ScoreContext = { user: ctx.user, asOf: ctx.asOf, uf: ctx.uf, params: base.params };
  const followees = followeeSet(ctx.uf);
  const size = pool.length;
  const raw = new Float64Array(size);
  const parts: PoolParts = {
    E: new Int32Array(size),
    S: new Int32Array(size),
    Sauthor: new Int32Array(size),
    Sengager: new Int32Array(size),
    T: new Int32Array(size),
    C: new Int32Array(size),
    K: new Int32Array(size),
  };
  for (let i = 0; i < size; i++) {
    const post = pool[i] as Post;
    const pf = feats.get(post.id);
    if (pf === undefined) throw new Error(`no features for post ${post.id} of the pool`);
    raw[i] = baseScore(baseCtx, post, pf);
    let n = 0;
    for (const f of pf.engagedBy) if (followees.has(f)) n++;
    // A * 10^6 / 2 is a whole number, so S = floor((A (n + 1) + n) * 10^6 / (2 (n + 1))) is the sum of the two halves.
    const author = followees.has(post.authorId) ? UNIT / 2 : 0;
    const engager = Math.floor((n * UNIT) / (2 * (n + 1)));
    parts.Sauthor[i] = author;
    parts.Sengager[i] = engager;
    parts.S[i] = author + engager;
    parts.T[i] = Math.floor((socialTerm(ctx.uf, post, pf, m, true, true) / 2) * UNIT);
    parts.C[i] = Math.floor(communityTerm(ctx.uf, post.communityId, m) * UNIT);
    if (topics !== undefined) {
      const topic = topics.postTopic.get(post.id);
      if (topic === undefined) throw new Error(`post ${post.id} has no topic`);
      if (ctx.uf.nTotal > 0) parts.K[i] = Math.floor(((topics.nByTopic.get(topic) ?? 0) * UNIT) / ctx.uf.nTotal);
    }
  }
  parts.E = percentiles(raw);
  return parts;
}

/** The weights of the method, checked. A weight the method does not have must be absent or 0; other params are ignored. */
function weightsOf(method: PoolMethodId, given: Readonly<Record<string, number>>): Record<Weight, number> {
  const used = recipe(method).weights;
  const out: Record<Weight, number> = { we: 0, ws: 0, wc: 0, wt: 0 };
  let sum = 0;
  for (const name of WEIGHT_NAMES) {
    const v = given[name];
    if (!used.includes(name)) {
      if (v !== undefined && v !== 0) throw new Error(`method ${method} has no weight "${name}"`);
      continue;
    }
    if (v === undefined) throw new Error(`missing param "${name}" of ${method}`);
    if (!Number.isInteger(v) || v < 0) throw new Error(`weight "${name}" of ${method} must be a whole number of tenths, got ${v}`);
    out[name] = v;
    sum += v;
  }
  if (sum !== WEIGHT_SUM) throw new Error(`the weights of ${method} must add up to ${WEIGHT_SUM}, got ${sum}`);
  return out;
}

/** One whole number per post of the pool: the weighted sum of the parts of the method. */
export function combine(method: PoolMethodId, parts: PoolParts, weights: Readonly<Record<string, number>>): Int32Array {
  const w = weightsOf(method, weights);
  const social = recipe(method).social;
  const terms: Array<[number, Int32Array]> = [];
  if (social !== undefined && w.ws > 0) terms.push([w.ws, parts[social]]);
  if (w.wc > 0) terms.push([w.wc, parts.C]);
  if (w.wt > 0) terms.push([w.wt, parts.K]);
  // No signal anywhere in the pool: E alone, so the order of the base stays, also at we = 0.
  if (terms.length > 0 && terms.every(([, part]) => part.every((x) => x === 0))) return Int32Array.from(parts.E);
  const out = new Int32Array(parts.E.length);
  for (let i = 0; i < out.length; i++) {
    let score = w.we * (parts.E[i] as number);
    for (const [weight, part] of terms) score += weight * (part[i] as number);
    out[i] = score;
  }
  return out;
}

/** The scorer of a pool method: one whole number per post, in pool order. Rank them with rankPool or rankOf. */
export function poolScorer(
  method: PoolMethodId,
): (ctx: ScoreContext, pool: readonly Post[], feats: ReadonlyMap<PostId, PostFeatures>, base: BaseSpec, topics?: TopicInfo) => Int32Array {
  const r = recipe(method);
  return (ctx, pool, feats, base, topics) => {
    if (r.weights.includes('wt') && topics === undefined) throw new Error(`method ${method} needs the topics of the posts`);
    return combine(method, poolParts(ctx, pool, feats, base, topics), ctx.params);
  };
}
