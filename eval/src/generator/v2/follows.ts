import type { Follow } from "../../canonical/dataset.ts";
import type { Rng } from "../../rng.ts";
import { linkTime } from "../follows.ts";
import { homophilyWeight, userSimilarity } from "../interest.ts";
import { harmonicCount } from "../users.ts";
import type { UserInfo } from "../users.ts";
import { asSharedParams } from "./config.ts";
import type { GenParamsV2 } from "./config.ts";

// Stage 2 of v2. Each user draws, with three draws each: a followee group with Digg's shares, a length inside the groups
// 1-4 and 5-19 (weight 1/k), and a key that orders the users of the group 20 or more. That group takes its lengths from
// the quantiles of a Pareto tail, so the mean list is the same on every seed. Followees are chosen as in v1: without
// replacement, with weight popularity x (1 - h + h x similarity). No link is returned.

interface Plan {
  user: UserInfo;
  /** The group: 0 none, 1 is 1-4, 2 is 5-19, 3 is 20 or more. */
  group: number;
  count: number;
  key: number;
}

/** The list length of every user, in user order. */
function listLengths(r: Rng, p: GenParamsV2, users: readonly UserInfo[]): number[] {
  const [s0, s1, s2] = p.followeeShares;
  const plans: Plan[] = users.map((user) => {
    const g = r.float();
    const k = r.float();
    const key = r.float();
    const group = g < s0 ? 0 : g < s0 + s1 ? 1 : g < s0 + s1 + s2 ? 2 : 3;
    const count = group === 1 ? harmonicCount(k, 1, 4) : group === 2 ? harmonicCount(k, 5, 19) : 0;
    return { user, group, count, key };
  });
  const tail = plans.filter((x) => x.group === 3).sort((a, b) => a.key - b.key || a.user.userId - b.user.userId);
  tail.forEach((x, i) => {
    const q = (i + 0.5) / tail.length;
    x.count = Math.min(Math.floor(20 * Math.pow(1 - q, -1 / p.followTailAlpha)), p.followeesCap);
  });
  return plans.map((x) => Math.min(x.count, users.length - 1));
}

export function genFollowsV2(r: Rng, p: GenParamsV2, users: readonly UserInfo[]): Follow[] {
  const n = users.length;
  const shared = asSharedParams(p);
  const lengths = listLengths(r, p, users);
  const out: Follow[] = [];
  const w = new Float64Array(n);
  users.forEach((u, k) => {
    const want = lengths[k] as number;
    if (want === 0) return;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = users[i] as UserInfo;
      w[i] = v.userId === u.userId ? 0 : v.popularity * homophilyWeight(shared, userSimilarity(shared, u.mainTopic, v.mainTopic));
      sum += w[i] as number;
    }
    for (let j = 0; j < want; j++) {
      const x = r.float() * sum;
      let acc = 0;
      let pick = -1;
      for (let i = 0; i < n; i++) {
        const wi = w[i] as number;
        if (wi <= 0) continue;
        acc += wi;
        pick = i;
        if (acc > x) break;
      }
      if (pick < 0) break;
      sum -= w[pick] as number;
      w[pick] = 0;
      const v = users[pick] as UserInfo;
      out.push({ followerId: u.userId, followeeId: v.userId, createdAt: linkTime(r, shared, u, v) });
    }
  });
  return out;
}
