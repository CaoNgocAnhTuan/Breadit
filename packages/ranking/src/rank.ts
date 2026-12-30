import type { Post, PostId, TieBreak } from './types';

/**
 * Ranks the pool by (scoreFixed desc, postId desc). The order does not depend on the input order.
 * `tieBreak` "id-asc" puts posts with equal scores in postId asc order instead (E6 of the thesis). The default is the production order.
 * `score` is called once per post, in input order. A NaN score throws: it has no place in a total order.
 */
export function rankPool(pool: readonly Post[], score: (p: Post) => number, tieBreak: TieBreak = 'id-desc'): PostId[] {
  const scored = pool.map((p) => {
    const s = score(p);
    if (Number.isNaN(s)) throw new Error(`score of post ${p.id} is NaN`);
    return { id: p.id, s };
  });
  const idOrder = tieBreak === 'id-asc' ? 1 : -1;
  scored.sort((a, b) => (a.s < b.s ? 1 : a.s > b.s ? -1 : idOrder * (a.id - b.id)));
  return scored.map((x) => x.id);
}

/**
 * The rank (1 = first) that `target` has in the order of `rankPool`, found without sorting: 1 + the number of posts that
 * come before it. `scores` is aligned with `pool`. Tuning needs only this rank, for many weights of the same pool.
 */
export function rankOf(pool: readonly Post[], scores: ArrayLike<number>, target: PostId, tieBreak: TieBreak = 'id-desc'): number {
  if (scores.length !== pool.length) throw new Error(`rankOf: ${scores.length} scores for ${pool.length} posts`);
  let at = -1;
  for (let i = 0; i < pool.length; i++) {
    if (Number.isNaN(scores[i])) throw new Error(`score of post ${pool[i].id} is NaN`);
    if (pool[i].id === target) at = i;
  }
  if (at < 0) throw new Error(`rankOf: post ${target} is not in the pool`);
  const own = scores[at] as number;
  let rank = 1;
  for (let i = 0; i < pool.length; i++) {
    const s = scores[i] as number;
    if (s > own) rank++;
    else if (s === own && i !== at && (tieBreak === 'id-asc' ? pool[i].id < target : pool[i].id > target)) rank++;
  }
  return rank;
}
