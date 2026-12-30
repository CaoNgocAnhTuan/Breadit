import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Param, WorldKnobs } from "../config.ts";
import type { GenParams } from "../config.ts";

// Synthetic v2 (task p11-round2-dataset-v2, design "Approach" 3): 20 topics that are not the 40 communities, followee
// groups with Digg's shares, and six worlds where only one influence changes at a time.

export const WORLDS_V2 = ["N0", "B0", "S1", "S2", "C1", "C2"] as const;
export type WorldV2 = (typeof WORLDS_V2)[number];

export interface SyntheticV2Config {
  version: number;
  params: Record<string, Param>;
  worlds: Record<WorldV2, WorldKnobs>;
}

const DAY = 86400;

export function configV2Text(): string {
  return readFileSync(new URL("../../../config/synthetic-v2.json", import.meta.url), "utf8");
}

export function configV2Sha256(): string {
  return createHash("sha256").update(configV2Text()).digest("hex");
}

export function loadConfigV2(): SyntheticV2Config {
  return JSON.parse(configV2Text()) as SyntheticV2Config;
}

/** The parameters of one v2 dataset: those of v1 (with its own world ids) and the ones of the v2 stages. */
export type GenParamsV2 = Omit<GenParams, "world"> & {
  world: WorldV2;
  communities: number;
  mainTopicShare: number;
  sideTopicShare: number;
  /** Shares of the followee groups 0, 1-4, 5-19 and 20 or more. */
  followeeShares: [number, number, number, number];
  followTailAlpha: number;
  followeesCap: number;
};

/**
 * The v1 stages (users, link times, interactions) read only fields that GenParamsV2 also has. None of them reads
 * `world`, the one field whose type differs.
 */
export function asSharedParams(p: GenParamsV2): GenParams {
  return p as unknown as GenParams;
}

export function makeParamsV2(c: SyntheticV2Config, world: WorldV2, size: { users: number; posts: number }): GenParamsV2 {
  const v = (name: string): number => {
    const p = c.params[name];
    if (!p) throw new Error(`config has no parameter "${name}"`);
    return p.value;
  };
  const w = c.worlds[world];
  if (!w) throw new Error(`config has no world "${world}"`);
  const spanStart = v("beforeDays") * DAY;
  return {
    world,
    nUsers: size.users,
    nPosts: size.posts,
    spanStart,
    spanEnd: spanStart + v("spanDays") * DAY,
    activityTailAlpha: v("activityTailAlpha"),
    activityBinShares: [v("activityBinShare1"), v("activityBinShare2to4"), v("activityBinShare5to19"), v("activityBinShare20plus")],
    maxUserActionShare: v("maxUserActionShare"),
    interactionsPerUserMean: v("interactionsPerUserMean"),
    followeesMean: v("followeesMean"),
    followListShare: v("followListShare"),
    twoWayShare: v("twoWayShare"),
    followInSpanShare: v("followInSpanShare"),
    secondaryParetoAlpha: v("secondaryParetoAlpha"),
    topics: v("topics"),
    interestSpread: v("interestSpread"),
    noMembershipShare: v("noMembershipShare"),
    maxMembershipsPerUser: v("maxMembershipsPerUser"),
    communityPostShare: v("communityPostShare"),
    lateJoinerShare: v("lateJoinerShare"),
    candidateWindowSec: v("candidateWindowDays") * DAY,
    freshnessTauHours: v("freshnessTauHours"),
    popularityPi: v("popularityPi"),
    typeShareLike: v("typeShareLike"),
    typeShareComment: v("typeShareComment"),
    typeShareRepost: v("typeShareRepost"),
    homophily: w.homophily.value,
    influenceSocial: w.influenceSocial.value,
    influenceCommunity: w.influenceCommunity.value,
    communities: v("communities"),
    mainTopicShare: v("mainTopicShare"),
    sideTopicShare: v("sideTopicShare"),
    followeeShares: [v("followeeShare0"), v("followeeShare1to4"), v("followeeShare5to19"), v("followeeShare20plus")],
    followTailAlpha: v("followTailAlpha"),
    followeesCap: v("followeesCap"),
  };
}
