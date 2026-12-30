// The types of blueprint 2.6 (H-c). Signatures are fixed: the harness and the feed module both call them.
// A user id is a string, `u` plus the integer padded to 10 digits (blueprint 2.5). Compare ids with `<` and `>`, never with a locale function.

export type UserId = string;
export type PostId = number;
/** Integer seconds. */
export type Sec = number;

export interface AsOf {
  t: Sec;
  beforeEventId?: number;
}
// An event e is visible at asOf iff e.t < asOf.t, or e.t === asOf.t and e.id < asOf.beforeEventId.
// The harness passes the test event's id. The live app passes no id (strictly before t).

export interface Post {
  id: PostId;
  authorId: UserId;
  communityId: number | null;
  createdAt: Sec;
  isApproved: boolean;
  deleted: boolean;
}

export interface Positive {
  id: number;
  userId: UserId;
  postId: PostId;
  type: 'like' | 'comment' | 'repost';
  t: Sec;
}

/** Values: super-plan section 7, "Window W / pool cap N_max". */
export interface PoolParams {
  windowSec: number;
  maxPosts: number;
}

export interface UserFeatures {
  /** Distinct, sorted. */
  followees: UserId[];
  /** Distinct, sorted. */
  communities: number[];
  nByAuthor: ReadonlyMap<UserId, number>;
  nByCommunity: ReadonlyMap<number, number>;
  nTotal: number;
}

export interface PostFeatures {
  likes: number;
  comments: number;
  reposts: number;
  createdAt: Sec;
  /** Distinct, sorted. */
  engagedBy: UserId[];
}

export type MethodId =
  | 'BL0'
  | 'BL1'
  | 'BL2'
  | 'BL2t'
  | 'BL3'
  | 'BL4'
  | 'BL5'
  | 'BL6'
  | 'H'
  | 'H-follow'
  | 'H-comm'
  | 'H-noauthor'
  | 'H-noengager'
  | 'TD';

export interface ScoreContext {
  user: UserId;
  asOf: AsOf;
  uf: UserFeatures;
  params: Readonly<Record<string, number>>;
}

/** Order of posts with equal scores. "id-desc" is the production order; "id-asc" is the reversed one of E6. */
export type TieBreak = 'id-desc' | 'id-asc';

/** Returns scoreFixed, an integer. */
export type Scorer = (ctx: ScoreContext, post: Post, pf: PostFeatures) => number;

// ---------------------------------------------------------------- the pool methods of round 2
// Time-decay looks at one post and is a MethodId. The methods below see the whole pool, so they have their own function
// (poolScorer) and their own ids. The live feed does not use them.

export type PoolMethodId = 'B+trust' | 'B+boost' | 'B+boost-noauthor' | 'B+boost-noengager' | 'B+comm' | 'B+topic' | 'HV2';

/** The base of a pool method: one scorer of a single post, with its params. */
export interface BaseSpec {
  method: MethodId;
  params: Readonly<Record<string, number>>;
}

/** The topic of each post, and the number of the user's earlier positives on each topic (topicCountsAsOf). */
export interface TopicInfo {
  postTopic: ReadonlyMap<PostId, number>;
  nByTopic: ReadonlyMap<number, number>;
}

/** The parts of a pool, one array each, aligned with the pool. Whole numbers in units of 1/1,000,000. */
export interface PoolParts {
  /** Percentile of the base score in the pool. */
  E: Int32Array;
  /** The Social Boost, and its two halves: S = Sauthor + Sengager. */
  S: Int32Array;
  Sauthor: Int32Array;
  Sengager: Int32Array;
  /** Half of the V1 social term (the trust sum, at most 2). */
  T: Int32Array;
  /** The V1 community term. */
  C: Int32Array;
  /** The share of the user's earlier positives on the post's topic. */
  K: Int32Array;
}
