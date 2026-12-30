import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sha256Hex } from "../../canonical/csv.ts";
import { loadDataset } from "../../canonical/dataset.ts";
import { writeFixture, tempDir } from "../../checks/fixture.ts";
import { checkFormat } from "../../checks/format.ts";
import { checkV2, followeeGroupShares, largestTopicShare } from "../../checks/v2.ts";
import { loadFrozen2 } from "../../frozen.ts";
import { rng } from "../../rng.ts";
import { datasetDir } from "../generate.ts";
import { genUsers } from "../users.ts";
import { genCommunitiesV2 } from "./communities.ts";
import { asSharedParams, loadConfigV2, makeParamsV2, WORLDS_V2 } from "./config.ts";
import { datasetIdsV2, generateDatasetV2, parseDatasetIdV2 } from "./generate.ts";

// TC8 (task p11-round2-dataset-v2, design "Approach" 3): synthetic data v2, on a small size.

const SMALL = { users: 600, posts: 20000 };
const FILES = ["communities.csv", "follows.csv", "interactions.csv", "memberships.csv", "post_topics.csv", "posts.csv", "users.csv"];
const out = tempDir("eval-v2-");
const made = new Set<string>();
/** Generates a small dataset once and returns its folder. */
function small(id: string): string {
  if (!made.has(id)) {
    generateDatasetV2(id, out, SMALL);
    made.add(id);
  }
  return datasetDir(out, id);
}
const text = (dir: string, file: string): string => readFileSync(join(dir, file), "utf8");

test("thirty datasets: six worlds with five seeds each, in a fixed order", () => {
  const ids = datasetIdsV2();
  assert.equal(ids.length, 30);
  assert.deepEqual(ids.slice(0, 6), ["syn2-N0-r1", "syn2-N0-r2", "syn2-N0-r3", "syn2-N0-r4", "syn2-N0-r5", "syn2-B0-r1"]);
  assert.equal(ids[29], "syn2-C2-r5");
  assert.deepEqual(parseDatasetIdV2("syn2-S1-r3"), { world: "S1", replica: 3 });
  for (const bad of ["syn2-S3-r1", "syn2-S1-r6", "syn2-S1-r0", "syn-W0-M", "syn2-S1"]) assert.throws(() => parseDatasetIdV2(bad), /unknown/);
  assert.deepEqual(loadFrozen2().seeds, [20270101, 20270102, 20270103, 20270104, 20270105]);
  assert.deepEqual(loadFrozen2().size, { users: 5000, posts: 20000 });
});

test("each world changes one influence only, and N0 has none", () => {
  const c = loadConfigV2();
  const knobs = (w: (typeof WORLDS_V2)[number]): number[] => {
    const p = makeParamsV2(c, w, SMALL);
    return [p.homophily, p.influenceSocial, p.influenceCommunity];
  };
  assert.deepEqual([...WORLDS_V2], ["N0", "B0", "S1", "S2", "C1", "C2"]);
  assert.deepEqual(knobs("N0"), [0, 0, 0]);
  assert.deepEqual(knobs("B0"), [0.7, 0, 0]);
  assert.deepEqual(knobs("S1"), [0.7, 2, 0]);
  assert.deepEqual(knobs("S2"), [0.7, 8, 0]);
  assert.deepEqual(knobs("C1"), [0.7, 0, 2]);
  assert.deepEqual(knobs("C2"), [0.7, 0, 8]);
  const rest = (w: (typeof WORLDS_V2)[number]): unknown => {
    const { world, homophily, influenceSocial, influenceCommunity, ...other } = makeParamsV2(c, w, SMALL);
    return other;
  };
  for (const w of WORLDS_V2) assert.deepEqual(rest(w), rest("N0"), w);
});

test("40 communities: two for each main topic, with two other side topics", () => {
  const p = makeParamsV2(loadConfigV2(), "B0", SMALL);
  const users = genUsers(rng(20270101, "users"), asSharedParams(p));
  const { communities, topics, memberships } = genCommunitiesV2(rng(20270101, "communities"), p, users);
  assert.equal(communities.length, 40);
  assert.equal(topics.length, 40);
  const perMain = new Map<number, number>();
  for (const t of topics) {
    perMain.set(t.main, (perMain.get(t.main) ?? 0) + 1);
    assert.equal(new Set([t.main, t.side1, t.side2]).size, 3);
    for (const z of [t.main, t.side1, t.side2]) assert.ok(z >= 0 && z < 20);
  }
  assert.equal(perMain.size, 20);
  assert.ok([...perMain.values()].every((n) => n === 2));
  assert.ok(memberships.some((m) => m.communityId > 20), "communities above the number of topics have members");
});

test("a small dataset passes the format check, with the topic of every post", () => {
  const dir = small("syn2-S1-r1");
  assert.deepEqual(checkFormat(dir).problems, []);
  const data = loadDataset(dir);
  assert.deepEqual(Object.keys(data.manifest.files), FILES);
  assert.equal(data.postTopics?.length, data.posts.length);
  assert.equal(data.manifest.source.kind, "synthetic-v2");
  assert.equal(data.manifest.source.world, "S1");
  assert.equal(data.manifest.source.replica, 1);
  assert.equal(data.manifest.masterSeed, 20270101);
});

test("a community has several topics, mostly its main one", () => {
  const data = loadDataset(small("syn2-B0-r1"));
  const topicOf = new Map((data.postTopics ?? []).map((t) => [t.postId, t.topic]));
  const counts = new Map<number, Map<number, number>>();
  for (const p of data.posts) {
    if (p.communityId === null) continue;
    const m = counts.get(p.communityId) ?? new Map<number, number>();
    const z = topicOf.get(p.postId) as number;
    m.set(z, (m.get(z) ?? 0) + 1);
    counts.set(p.communityId, m);
  }
  assert.ok(counts.size >= 38, `communities with posts: ${counts.size}`);
  for (const [c, m] of counts) assert.equal(m.size, 3, `community ${c} has 3 topics`);
  const { share } = largestTopicShare(data) as { share: number };
  assert.ok(share > 0.5 && share < 0.8, `largest topic share ${share}`);
});

test("followee groups match their shares, and no list is longer than the cap", () => {
  const data = loadDataset(small("syn2-S1-r1"));
  const shares = followeeGroupShares(data);
  const target: Record<string, number> = { "0": 0.431, "1-4": 0.314, "5-19": 0.164, "20+": 0.091 };
  for (const [label, t] of Object.entries(target)) assert.ok(Math.abs((shares.get(label) as number) - t) <= 0.05, `${label}: ${shares.get(label)}`);
  const list = new Map<number, number>();
  for (const f of data.follows) list.set(f.followerId, (list.get(f.followerId) ?? 0) + 1);
  assert.ok(Math.max(...list.values()) <= Math.min(995, SMALL.users - 1));
});

test("two runs give the same bytes; worlds with the same homophily share all but the interactions", () => {
  const a = small("syn2-S1-r1");
  const again = tempDir("eval-v2-again-");
  generateDatasetV2("syn2-S1-r1", again, SMALL);
  for (const f of [...FILES, "manifest.json"]) assert.equal(sha256Hex(text(a, f)), sha256Hex(text(datasetDir(again, "syn2-S1-r1"), f)), f);

  const b = small("syn2-B0-r1");
  const c = small("syn2-C1-r1");
  for (const f of FILES) {
    if (f === "interactions.csv") {
      assert.notEqual(text(a, f), text(b, f));
      assert.notEqual(text(c, f), text(b, f));
    } else {
      assert.equal(text(a, f), text(b, f), f);
      assert.equal(text(c, f), text(b, f), f);
    }
  }
  assert.notEqual(text(small("syn2-B0-r2"), "follows.csv"), text(b, "follows.csv"));
});

test("the check fails on a dataset where a community equals a topic", () => {
  const post = (post_id: number, community_id: number) => ({ post_id, author_id: 1, community_id, created_at: 100 + post_id });
  const dir = writeFixture({
    users: [{ user_id: 1, joined_at: 0 }, { user_id: 2, joined_at: 0 }],
    communities: [{ community_id: 1, created_at: 0 }],
    memberships: [{ user_id: 1, community_id: 1, joined_at: 0 }],
    posts: [post(1, 1), post(2, 1), post(3, 1)],
    post_topics: [{ post_id: 1, topic: 4 }, { post_id: 2, topic: 4 }, { post_id: 3, topic: 4 }],
    interactions: [{ event_id: 1, user_id: 2, post_id: 1, type: "like", created_at: 200 }],
  });
  assert.deepEqual(checkFormat(dir).problems, []);
  const data = loadDataset(dir);
  assert.deepEqual(largestTopicShare(data), { community: 1, share: 1 });
  const r = checkV2({ ...data, manifest: { ...data.manifest, source: { kind: "synthetic-v2", world: "B0" } } });
  assert.equal(r.pass, false);
  assert.ok(r.lines.some((l) => /largest topic share of a community: 1\.000000 .*FAIL/.test(l)), r.lines.join("\n"));
});

test("the format check wants one topic for each post", () => {
  const post = (post_id: number) => ({ post_id, author_id: 1, community_id: null, created_at: 100 });
  const dir = writeFixture({
    users: [{ user_id: 1, joined_at: 0 }],
    posts: [post(1), post(2)],
    post_topics: [{ post_id: 1, topic: 0 }, { post_id: 7, topic: 1 }],
  });
  assert.deepEqual(
    checkFormat(dir).problems.map((p) => p.rule).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
    ["post-without-topic", "topic-of-unknown-post"],
  );
});
