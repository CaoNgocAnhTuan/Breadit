import type { Membership } from "../../canonical/dataset.ts";
import type { Rng } from "../../rng.ts";
import type { GenPost } from "../posts.ts";
import type { UserInfo } from "../users.ts";
import type { CommunityTopics } from "./communities.ts";
import type { GenParamsV2 } from "./config.ts";

interface Draft {
  authorId: number;
  createdAt: number;
  communityId: number | null;
  topic: number;
  k: number;
}

// Stage 4 of v2. As v1: the author by posting weight, a uniform time after the author joined, a chosen share of posts in
// a community the author is a member of (D1). The difference: a community post draws its topic from the three topics of
// the community, with their shares. The draw is taken for every post, so the stream does not depend on the outcome.
export function genPostsV2(
  r: Rng,
  p: GenParamsV2,
  users: readonly UserInfo[],
  memberships: readonly Membership[],
  communityTopics: readonly CommunityTopics[],
): GenPost[] {
  const prefix: number[] = [];
  let sum = 0;
  for (const u of users) {
    sum += u.postingWeight;
    prefix.push(sum);
  }
  const memberOf = new Map<number, Membership[]>();
  for (const m of memberships) {
    const l = memberOf.get(m.userId);
    if (l) l.push(m);
    else memberOf.set(m.userId, [m]);
  }
  for (const l of memberOf.values()) l.sort((a, b) => a.communityId - b.communityId);

  const drafts: Draft[] = [];
  for (let k = 0; k < p.nPosts; k++) {
    const x = r.float() * sum;
    let lo = 0;
    let hi = users.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if ((prefix[mid] as number) > x) hi = mid;
      else lo = mid + 1;
    }
    const author = users[lo] as UserInfo;
    const from = Math.max(p.spanStart, author.joinedAt);
    const createdAt = from + r.int(p.spanEnd - from);
    const toCommunity = r.float() < p.communityPostShare;
    const pick = r.float();
    const ownTopic = r.float() < 1 - p.interestSpread ? author.mainTopic : r.int(p.topics);
    const topicDraw = r.float();
    let communityId: number | null = null;
    let topic = ownTopic;
    if (toCommunity) {
      const open = (memberOf.get(author.userId) ?? []).filter((m) => m.joinedAt <= createdAt);
      if (open.length > 0) {
        communityId = (open[Math.floor(pick * open.length)] as Membership).communityId;
        const t = communityTopics[communityId - 1] as CommunityTopics;
        topic = topicDraw < p.mainTopicShare ? t.main : topicDraw < p.mainTopicShare + p.sideTopicShare ? t.side1 : t.side2;
      }
    }
    drafts.push({ authorId: author.userId, createdAt, communityId, topic, k });
  }
  drafts.sort((a, b) => a.createdAt - b.createdAt || a.authorId - b.authorId || a.k - b.k);
  return drafts.map((d, i) => ({ postId: i + 1, authorId: d.authorId, communityId: d.communityId, createdAt: d.createdAt, topic: d.topic }));
}
