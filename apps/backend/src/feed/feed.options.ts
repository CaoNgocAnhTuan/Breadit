import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { SEEN_MAX, isFeedAlgo, type FeedAlgo, type FeedConfig } from './feed.config';

/** `Post.id` is a Postgres INT4. A larger number would make the database query fail. */
const POST_ID_MAX = 2147483647;

/** The raw query values of `GET /api/posts` that decide the mode. */
export interface RawFeedOptions {
  algo?: string;
  asOf?: string;
  /** `unknown`: a repeated parameter arrives as an array. */
  seen?: unknown;
  feed?: string;
  user?: string;
  communityId?: number | string | null;
}

export interface FeedOptions {
  /** `null` for every mode that is not an `algo` feed. */
  algo: FeedAlgo | null;
  /** Unix seconds. `null` when the request has no `asOf`. */
  asOfSec: number | null;
  /** The post ids the feed leaves out. `undefined` when the request has no `seen`. */
  seen?: number[];
}

function parseSeen(raw: unknown): number[] {
  const wrong = () => new BadRequestException('seen must be a list of post ids, separated by commas');
  if (typeof raw !== 'string' || !/^\d+(,\d+)*$/.test(raw)) throw wrong();
  const parts = raw.split(',');
  if (parts.length > SEEN_MAX) throw new BadRequestException(`seen takes at most ${SEEN_MAX} post ids`);
  const ids = parts.map(Number);
  if (ids.some((id) => id > POST_ID_MAX)) throw wrong();
  return ids;
}

/**
 * Checks `algo` and `asOf` (design F14) and applies the default `algo`. The checks run in this order:
 * 1. asOf with the flag off: 400. 2. asOf not a whole number of seconds: 400. 3. unknown algo: 400.
 * 4. algo with feed, user or communityId: 400. 5. algo from a guest: 401.
 * 6. The default algo applies to the logged-in For You only. 7. asOf with no algo and no Explore: 400.
 * 8. seen (F24): not a list of at most 500 post ids: 400; with Explore, a profile, one community or an unknown feed:
 *    400; from a guest: 401.
 */
export function resolveFeedOptions(raw: RawFeedOptions, viewerId: string | undefined, cfg: FeedConfig): FeedOptions {
  let asOfSec: number | null = null;
  if (raw.asOf !== undefined) {
    if (!cfg.asOfEnabled) throw new BadRequestException('asOf is not enabled');
    if (!/^\d+$/.test(raw.asOf) || !Number.isSafeInteger(Number(raw.asOf))) {
      throw new BadRequestException('asOf must be a whole number of Unix seconds');
    }
    asOfSec = Number(raw.asOf);
  }

  let algo: FeedAlgo | null = null;
  if (raw.algo !== undefined) {
    if (!isFeedAlgo(raw.algo)) throw new BadRequestException('Unknown algo');
    algo = raw.algo;
  }

  // `findAll` treats an empty feed or user, and the string "undefined" for user, as not given.
  const hasFeed = !!raw.feed;
  const hasUser = !!raw.user && raw.user !== 'undefined';
  const hasCommunity = raw.communityId != null;
  const isForYou = !hasFeed && !hasUser && !hasCommunity;

  if (algo !== null) {
    if (!isForYou) throw new BadRequestException('algo works only on the For You feed');
    if (!viewerId) throw new UnauthorizedException();
  } else if (isForYou && viewerId) {
    algo = cfg.defaultAlgo;
  }

  if (asOfSec !== null && algo === null && raw.feed !== 'explore') {
    throw new BadRequestException('asOf works only with algo or feed=explore');
  }

  let seen: number[] | undefined;
  if (raw.seen !== undefined) {
    seen = parseSeen(raw.seen);
    const isListFeed = !hasFeed || raw.feed === 'following' || raw.feed === 'communities';
    if (!isListFeed || hasUser || hasCommunity) {
      throw new BadRequestException('seen works only on For You, Following and Communities');
    }
    if (!viewerId) throw new UnauthorizedException();
  }
  return { algo, asOfSec, seen };
}
