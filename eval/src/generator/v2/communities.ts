import type { Community, Membership } from "../../canonical/dataset.ts";
import type { Rng } from "../../rng.ts";
import { homophilyWeight, topicAffinity } from "../interest.ts";
import type { UserInfo } from "../users.ts";
import { asSharedParams } from "./config.ts";
import type { GenParamsV2 } from "./config.ts";

const DAY = 86400;

/** The topics of a community: its main one and two other ones. */
export interface CommunityTopics {
  main: number;
  side1: number;
  side2: number;
}

// Stage 3 of v2. The main topic of community c is (c - 1) mod topics, so each topic has the same number of communities;
// two side topics are drawn without the main one. A membership is drawn with weight 1 - h + h x affinity, where the
// affinity is the share-weighted affinity of the user for the three topics of the community.
export function genCommunitiesV2(
  r: Rng,
  p: GenParamsV2,
  users: readonly UserInfo[],
): { communities: Community[]; memberships: Membership[]; topics: CommunityTopics[] } {
  const shared = asSharedParams(p);
  const communities: Community[] = [];
  const topics: CommunityTopics[] = [];
  for (let c = 0; c < p.communities; c++) {
    communities.push({ communityId: c + 1, createdAt: 0 });
    const main = c % p.topics;
    let side1 = r.int(p.topics - 1);
    if (side1 >= main) side1++;
    let side2 = r.int(p.topics - 2);
    if (side2 >= Math.min(main, side1)) side2++;
    if (side2 >= Math.max(main, side1)) side2++;
    topics.push({ main, side1, side2 });
  }

  const memberships: Membership[] = [];
  const w = new Float64Array(p.communities);
  for (const u of users) {
    const none = r.float() < p.noMembershipShare;
    if (none) continue;
    const want = Math.min(1 + r.int(p.maxMembershipsPerUser), p.communities);
    let sum = 0;
    for (let c = 0; c < p.communities; c++) {
      const t = topics[c] as CommunityTopics;
      const affinity =
        p.mainTopicShare * topicAffinity(shared, u.mainTopic, t.main) +
        p.sideTopicShare * topicAffinity(shared, u.mainTopic, t.side1) +
        p.sideTopicShare * topicAffinity(shared, u.mainTopic, t.side2);
      w[c] = homophilyWeight(shared, affinity);
      sum += w[c] as number;
    }
    for (let j = 0; j < want; j++) {
      const x = r.float() * sum;
      let acc = 0;
      let pick = -1;
      for (let c = 0; c < p.communities; c++) {
        const wc = w[c] as number;
        if (wc <= 0) continue;
        acc += wc;
        pick = c;
        if (acc > x) break;
      }
      if (pick < 0) break;
      sum -= w[pick] as number;
      w[pick] = 0;
      const lo = u.joinedAt;
      const hi = lo < p.spanStart ? p.spanStart : p.spanEnd - DAY;
      memberships.push({ userId: u.userId, communityId: pick + 1, joinedAt: lo + r.int(hi - lo) });
    }
  }
  return { communities, memberships, topics };
}
