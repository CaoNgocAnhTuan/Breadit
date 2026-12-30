import { mkdirSync, rmSync } from "node:fs";
import { writeTable } from "../../canonical/csv.ts";
import type { FileEntry, Row } from "../../canonical/csv.ts";
import { writeManifest } from "../../canonical/manifest.ts";
import type { Manifest } from "../../canonical/manifest.ts";
import { SCHEMAS } from "../../canonical/schema.ts";
import type { AnyTableName } from "../../canonical/schema.ts";
import { loadFrozen, loadFrozen2 } from "../../frozen.ts";
import { rng } from "../../rng.ts";
import { datasetDir } from "../generate.ts";
import { genInteractions } from "../interactions.ts";
import { activityCap, genUsers } from "../users.ts";
import { genCommunitiesV2 } from "./communities.ts";
import { WORLDS_V2, asSharedParams, configV2Sha256, loadConfigV2, makeParamsV2 } from "./config.ts";
import type { WorldV2 } from "./config.ts";
import { genFollowsV2 } from "./follows.ts";
import { genPostsV2 } from "./posts.ts";

/** The thirty datasets of round 2: `syn2-<world>-r<replica>`, replica r uses the r-th seed of frozen-v2.json. */
export function datasetIdsV2(): string[] {
  return WORLDS_V2.flatMap((w) => loadFrozen2().seeds.map((_, i) => `syn2-${w}-r${i + 1}`));
}

export function parseDatasetIdV2(id: string): { world: WorldV2; replica: number } {
  if (!datasetIdsV2().includes(id)) throw new Error(`unknown v2 dataset id "${id}"`);
  const [, world, r] = id.split("-");
  return { world: world as WorldV2, replica: Number((r as string).slice(1)) };
}

/**
 * Writes the seven CSV files and manifest.json of one dataset into <outDir>/<id>. The folder is deleted first.
 * The streams of a replica are the same for every world, so the worlds are a controlled comparison.
 * `size` is for tests; the default is the size of frozen-v2.json.
 */
export function generateDatasetV2(id: string, outDir: string, size: { users: number; posts: number } = loadFrozen2().size): Manifest {
  const { world, replica } = parseDatasetIdV2(id);
  const seed = loadFrozen2().seeds[replica - 1] as number;
  const epoch = loadFrozen().baseEpoch;
  const p = makeParamsV2(loadConfigV2(), world, size);
  const shared = asSharedParams(p);

  const users = genUsers(rng(seed, "users"), shared);
  const follows = genFollowsV2(rng(seed, "follows"), p, users);
  const { communities, memberships, topics } = genCommunitiesV2(rng(seed, "communities"), p, users);
  const posts = genPostsV2(rng(seed, "posts"), p, users, memberships, topics);
  const { interactions, skipped } = genInteractions(rng(seed, "interactions"), shared, users, follows, memberships, posts, p.communities);

  const dir = datasetDir(outDir, id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const files: Record<string, FileEntry> = {};
  const write = (table: AnyTableName, rows: Row[]): void => {
    files[SCHEMAS[table].file] = writeTable(dir, table, rows);
  };
  write("users", users.map((u) => ({ user_id: u.userId, joined_at: u.joinedAt })));
  write("follows", follows.map((f) => ({ follower_id: f.followerId, followee_id: f.followeeId, created_at: f.createdAt })));
  write("communities", communities.map((c) => ({ community_id: c.communityId, created_at: c.createdAt })));
  write("memberships", memberships.map((m) => ({ user_id: m.userId, community_id: m.communityId, joined_at: m.joinedAt })));
  write("posts", posts.map((x) => ({ post_id: x.postId, author_id: x.authorId, community_id: x.communityId, created_at: x.createdAt })));
  write("interactions", interactions.map((e) => ({ event_id: e.eventId, user_id: e.userId, post_id: e.postId, type: e.type, created_at: e.createdAt })));
  write("post_topics", posts.map((x) => ({ post_id: x.postId, topic: x.topic })));

  const manifest: Manifest = {
    schemaVersion: 1,
    datasetId: id,
    source: {
      kind: "synthetic-v2",
      config: "eval/config/synthetic-v2.json",
      configSha256: configV2Sha256(),
      world,
      replica,
      skippedActions: skipped,
      activityCap: activityCap(shared),
    },
    masterSeed: seed,
    epoch: { iso: epoch.iso, seconds: epoch.seconds },
    node: process.version,
    files,
  };
  writeManifest(dir, manifest);
  return manifest;
}
