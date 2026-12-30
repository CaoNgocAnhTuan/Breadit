import type { Dataset } from "../canonical/dataset.ts";
import { loadFrozen } from "../frozen.ts";
import { loadConfig, loadTargets } from "../generator/config.ts";
import type { SyntheticConfig } from "../generator/config.ts";
import { loadConfigV2 } from "../generator/v2/config.ts";
import type { WorldV2 } from "../generator/v2/config.ts";
import { BUCKET_LABELS, KEPT_THRESHOLD, bucketOf, buildIndex, cutTime, earlierEvents, inPool, testItems } from "./buckets.ts";
import type { Event } from "./buckets.ts";
import { calibrate } from "./calibration.ts";
import { computeLift } from "./lift.ts";
import { f6, table } from "./text.ts";

// The checks of a synthetic v2 dataset (task p11-round2-dataset-v2, design F7): calibration of activity and follow
// lists, the followee group shares, topics apart from communities, a null world with no influence, and enough kept test
// users in every followee group and in the history group 0-4. No method is run.

const DAY = 86400;
/** The q of blueprint section 3.1, as for v1. */
const Q = "0.8";
/** The largest share of one topic among the posts of a community must be below this (design F7). */
export const TOPIC_SHARE_LIMIT = 0.8;
/** Followee group shares may differ from their targets by this much (5 percentage points). */
const GROUP_TOLERANCE = 0.05;
/** The report groups: each bucket, "0-4" after the two it holds, and "all". */
const GROUPS: readonly string[] = ["0", "1-4", "0-4", "5-19", "20+", "all"];

const inGroup = (group: string, bucket: string): boolean => group === "all" || group === bucket || (group === "0-4" && (bucket === "0" || bucket === "1-4"));

/** The share of all users with 0, 1-4, 5-19 and 20 or more followees. */
export function followeeGroupShares(data: Dataset): Map<string, number> {
  const n = new Map<number, number>();
  for (const f of data.follows) n.set(f.followerId, (n.get(f.followerId) ?? 0) + 1);
  const count = new Map<string, number>(BUCKET_LABELS.map((l) => [l, 0]));
  for (const u of data.users) {
    const b = bucketOf(n.get(u.userId) ?? 0);
    count.set(b, (count.get(b) as number) + 1);
  }
  return new Map([...count].map(([l, c]) => [l, c / data.users.length]));
}

/** The community with the most concentrated topics, and that share. Null without topics or community posts. */
export function largestTopicShare(data: Dataset): { community: number; share: number } | null {
  const topicOf = new Map((data.postTopics ?? []).map((t) => [t.postId, t.topic]));
  const counts = new Map<number, Map<number, number>>();
  for (const p of data.posts) {
    const z = topicOf.get(p.postId);
    if (p.communityId === null || z === undefined) continue;
    let m = counts.get(p.communityId);
    if (m === undefined) {
      m = new Map();
      counts.set(p.communityId, m);
    }
    m.set(z, (m.get(z) ?? 0) + 1);
  }
  let best: { community: number; share: number } | null = null;
  for (const community of [...counts.keys()].sort((a, b) => a - b)) {
    const values = [...(counts.get(community) as Map<number, number>).values()];
    const share = Math.max(...values) / values.reduce((a, b) => a + b, 0);
    if (best === null || share > best.share) best = { community, share };
  }
  return best;
}

interface GroupCounts {
  test: Map<string, number>;
  kept: Map<string, number>;
}

export interface KeptReport {
  cutTime: number;
  testUsers: number;
  history: GroupCounts;
  followees: GroupCounts;
}

/** T, and the test users and kept test users of each history group and followee group at their item's time. */
export function keptByGroups(data: Dataset, windowSec: number, maxPosts: number): KeptReport {
  const pos: Event[] = data.interactions
    .map((e) => ({ id: e.eventId, t: e.createdAt, user: e.userId, post: e.postId }))
    .sort((a, b) => a.t - b.t || a.id - b.id);
  const byUser = new Map<number, Event[]>();
  for (const e of pos) {
    const l = byUser.get(e.user);
    if (l) l.push(e);
    else byUser.set(e.user, [e]);
  }
  const authored = new Map<number, Set<number>>();
  for (const p of data.posts) {
    const s = authored.get(p.authorId);
    if (s) s.add(p.postId);
    else authored.set(p.authorId, new Set([p.postId]));
  }
  const ix = buildIndex(new Map(data.posts.map((p) => [p.postId, p.createdAt])));
  const followDates = new Map<number, number[]>();
  for (const f of data.follows) {
    const l = followDates.get(f.followerId);
    if (l) l.push(f.createdAt);
    else followDates.set(f.followerId, [f.createdAt]);
  }

  const cut = cutTime(pos, Q);
  const tests = testItems(pos, cut);
  const empty = (): GroupCounts => ({ test: new Map(GROUPS.map((g) => [g, 0])), kept: new Map(GROUPS.map((g) => [g, 0])) });
  const history = empty();
  const followees = empty();
  const none: ReadonlySet<number> = new Set();
  const add = (c: GroupCounts, bucket: string, kept: boolean): void => {
    for (const g of GROUPS) {
      if (!inGroup(g, bucket)) continue;
      c.test.set(g, (c.test.get(g) as number) + 1);
      if (kept) c.kept.set(g, (c.kept.get(g) as number) + 1);
    }
  };
  for (const [user, item] of tests) {
    const earlier = earlierEvents(byUser.get(user) as Event[], item);
    const kept = inPool(item.t, item.post, ix, authored.get(user) ?? none, new Set(earlier.map((e) => e.post)), windowSec, maxPosts);
    const nFollowees = (followDates.get(user) ?? []).filter((t) => t < item.t).length;
    add(history, bucketOf(earlier.length), kept);
    add(followees, bucketOf(nFollowees), kept);
  }
  return { cutTime: cut, testUsers: tests.size, history, followees };
}

/** The test users and kept test users of each followee group, as a table. */
export function followeeTable(k: KeptReport): string[] {
  return [
    "followee groups at the time of the test item:",
    ...table(
      ["group", "test_users", "kept"],
      GROUPS.map((g) => [g, String(k.followees.test.get(g)), String(k.followees.kept.get(g))]),
    ),
  ];
}

/**
 * No single user may dominate: at most the cap of the generator, and at most the share of all actions that v1 allows. The
 * generator's own share parameter is not the limit here: it sets the cap from the nominal total, and a seed can draw fewer.
 */
export function topUserVerdict(top: { actions: number; share: number | null }, limits: { cap: number | undefined; shareLimit: number }): boolean {
  return limits.cap !== undefined && top.share !== null && top.actions <= limits.cap && top.share <= limits.shareLimit;
}

export interface V2CheckResult {
  pass: boolean;
  lines: string[];
  lift: number | null;
}

export function checkV2(data: Dataset): V2CheckResult {
  const frozen = loadFrozen();
  const config = loadConfigV2();
  const targets = loadTargets(config as unknown as SyntheticConfig);
  const windowSec = frozen.windowDays * DAY;
  const lines: string[] = [];
  let pass = true;
  const verdict = (ok: boolean): string => {
    if (!ok) pass = false;
    return ok ? "pass" : "FAIL";
  };

  const world = data.manifest.source.world as WorldV2;
  const knobs = config.worlds[world];
  const values = [knobs.homophily.value, knobs.influenceSocial.value, knobs.influenceCommunity.value];
  lines.push(`world ${world}: homophily ${values[0]}, social ${values[1]}, community ${values[2]}`);
  if (world === "N0") lines.push(`  the null world has no influence: ${verdict(values.every((v) => v === 0))}`);

  const shareLimit = loadConfig().params.maxUserActionShare?.value as number;
  const cap = typeof data.manifest.source.activityCap === "number" ? data.manifest.source.activityCap : undefined;
  const cal = calibrate(data, targets, { maxUserActionShare: shareLimit, ...(cap !== undefined ? { cap } : {}) });
  lines.push(`calibration: ${verdict(cal.pass)}`);
  lines.push(
    ...table(
      ["value", "generated", "target", "tolerance", "result"],
      cal.rows.map((r) => [r.name, f6(r.generated), f6(r.target), r.tolerance, r.pass ? "pass" : "FAIL"]),
    ),
  );
  const topOk = topUserVerdict({ actions: cal.topUserActions, share: cal.topUserShare }, { cap, shareLimit });
  lines.push(`top user: ${cal.topUserActions} actions (${f6(cal.topUserShare)} of all), users at the cap ${cap ?? "none"}: ${cal.usersAtCap ?? "none"}, at most the cap and ${shareLimit} of all: ${verdict(topOk)}`);

  const shares = followeeGroupShares(data);
  const wanted = [config.params.followeeShare0, config.params.followeeShare1to4, config.params.followeeShare5to19, config.params.followeeShare20plus];
  lines.push("followee groups (share of all users):");
  lines.push(
    ...table(
      ["group", "generated", "target", "result"],
      BUCKET_LABELS.map((label, i) => {
        const g = shares.get(label) ?? 0;
        const t = wanted[i]?.value as number;
        return [label, f6(g), f6(t), verdict(Math.abs(g - t) <= GROUP_TOLERANCE + 1e-9)];
      }),
    ),
  );

  const topic = largestTopicShare(data);
  lines.push(
    topic === null
      ? `largest topic share of a community: none (no topics or no community post): ${verdict(false)}`
      : `largest topic share of a community: ${f6(topic.share)} (community ${topic.community}, below ${TOPIC_SHARE_LIMIT}): ${verdict(topic.share < TOPIC_SHARE_LIMIT)}`,
  );

  const k = keptByGroups(data, windowSec, frozen.poolCap);
  const iso = new Date((data.manifest.epoch.seconds + k.cutTime) * 1000).toISOString();
  lines.push(`buckets (q ${Q}): T ${k.cutTime} (${iso}), test users ${k.testUsers}`);
  lines.push(
    ...table(
      ["group", "history_test", "history_kept", "followees_test", "followees_kept"],
      GROUPS.map((g) => [g, ...[k.history.test, k.history.kept, k.followees.test, k.followees.kept].map((m) => String(m.get(g)))]),
    ),
  );
  for (const [name, n] of [
    ["history group 0-4", k.history.kept.get("0-4") as number],
    ...BUCKET_LABELS.map((l) => [`followee group ${l}`, k.followees.kept.get(l) as number]),
  ] as Array<[string, number]>) {
    lines.push(`  kept test users in ${name}: ${n} (threshold ${KEPT_THRESHOLD}): ${verdict(n >= KEPT_THRESHOLD)}`);
  }

  const lift = computeLift(data, windowSec);
  lines.push(
    `lift: ${f6(lift.lift)} (actions ${lift.actions}, on exposed posts ${lift.exposedActions}, expected exposed ${f6(lift.expectedExposed)})` +
      (lift.note ? ` ${lift.note}` : ""),
  );
  return { pass, lines, lift: lift.lift };
}
