import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sha256Hex } from "../canonical/csv.ts";
import { loadDataset } from "../canonical/dataset.ts";
import { tempDir } from "../checks/fixture.ts";
import { checkFormat } from "../checks/format.ts";
import { adaptBluesky, countsTable, loadBlueskyConfig, parseTime } from "./bluesky.ts";
import type { BlueskyConfig } from "./bluesky.ts";

// TC9 (task p11-round2-dataset-v2, design "Approach" 4). Every account here is invented. The post text carries a marker,
// so the test can show that no output holds it.

const DID = (name: string): string => `did:plc:invented-${name}`;
const uri = (who: string, kind: string, key: string): string => `at://${DID(who)}/app.bsky.${kind}/${key}`;
const MARK = "SECRETTEXT";
const day1 = (hhmmss: string): string => `2022-11-17T${hhmmss}Z`;
const day2 = (hhmmss: string): string => `2022-11-18T${hhmmss}Z`;

const post = (who: string, key: string, createdAt: string, reply?: { parent: string; root: string }) => ({
  did: DID(who),
  $type: "app.bsky.feed.post",
  createdAt,
  uri: uri(who, "feed.post", key),
  text: `${MARK} ${key}`,
  ...(reply === undefined ? {} : { reply: { parent: { cid: "c", uri: reply.parent }, root: { cid: "c", uri: reply.root } } }),
});
const vote = (kind: "like" | "repost", who: string, key: string, createdAt: string, target: string) => ({
  did: DID(who),
  $type: `app.bsky.feed.${kind}`,
  createdAt,
  uri: uri(who, `feed.${kind}`, key),
  subject: { cid: "c", uri: target },
});
const follow = (who: string, whom: string, key: string, createdAt: string) => ({
  did: DID(who),
  $type: "app.bsky.graph.follow",
  createdAt,
  uri: uri(who, "graph.follow", key),
  subject: DID(whom),
});

const P1 = uri("alice", "feed.post", "p1");
const P2 = uri("bob", "feed.post", "p2");
const P3 = uri("alice", "feed.post", "p3");
const R1 = uri("carol", "feed.post", "r1");

const DAY_ONE = [
  post("alice", "p1", day1("10:00:00.000")),
  post("bob", "p2", day1("10:05:00")),
  post("carol", "r1", day1("10:10:00"), { parent: P1, root: P1 }), // a direct reply: carol's positive on p1
  vote("like", "bob", "l1", day1("10:12:00"), P1),
  vote("like", "bob", "l2", day1("10:11:00"), P1), // the same pair, earlier in time: this one is kept
  vote("like", "alice", "l3", day1("10:13:00"), P1), // on the own post
  follow("dave", "alice", "f1", day1("09:00:00")),
  follow("dave", "alice", "f2", day1("08:00:00")), // the same pair, earlier: this date is kept
  follow("carol", "carol", "f3", day1("09:00:00")), // a self-follow
  { did: DID("alice"), $type: "app.bsky.actor.profile", createdAt: day1("07:00:00") },
  { did: DID("alice"), $type: "app.bsky.graph.block", createdAt: day1("07:00:00"), uri: uri("alice", "graph.block", "b1"), subject: DID("bob") },
];
const DAY_TWO = [
  vote("like", "dave", "l4", day2("09:00:00"), R1), // on a reply, not on a root post
  post("dave", "r2", day2("09:01:00"), { parent: R1, root: P1 }), // a reply to a reply
  vote("repost", "dave", "x1", "2022-11-17T10:04:59.999Z", P2), // before the post
  vote("repost", "dave", "x2", "2022-11-17T10:05:00.500Z", P2), // in the same second as the post
  vote("like", "erin", "l5", day2("10:00:00"), uri("nobody", "feed.post", "gone")), // the post is not in the files
  vote("like", "bob", "l1", day2("10:00:00"), P2), // the uri of an earlier like
  vote("like", "frank", "l6", "2022-11-16T23:59:59Z", P2), // before the first file
  vote("repost", "erin", "x3", "2022-11-18T12:00:00.123456+01:00", P1), // 11:00:00 UTC
  { ...post("gina", "r3", day2("11:30:00")), reply: { parent: { cid: "", uri: "" }, root: { cid: "c", uri: P1 } } }, // a reply with no parent
  post("alice", "p3", "2024-01-01T00:00:00Z"), // after the last file
  vote("like", "bob", "l7", day2("12:00:00"), P3), // so this post is not in the files
];

const lines = (events: readonly unknown[]): string => events.map((e) => JSON.stringify(e)).join("\n") + "\n";

/** A raw folder with the two files and a config that names them. */
function raw(one: readonly unknown[] = DAY_ONE, two: readonly unknown[] = DAY_TWO): { dir: string; config: BlueskyConfig } {
  const dir = tempDir("bsky-raw-");
  const files = [
    ["2022-11-17.jsonl", lines(one)],
    ["2022-11-18.jsonl", lines(two)],
  ].map(([name, text]) => {
    writeFileSync(join(dir, name as string), text as string, "utf8");
    return { name: name as string, bytes: Buffer.byteLength(text as string), sha256: sha256Hex(text as string) };
  });
  const config: BlueskyConfig = {
    version: 1,
    datasetId: "bluesky2023",
    source: { name: "invented", url: "https://example.org", revision: "r", license: "Apache-2.0" },
    dates: { first: "2022-11-17", last: "2022-11-18" },
    files,
  };
  return { dir, config };
}

const T = (iso: string): number => Date.parse(iso) / 1000;

test("each drop rule has its count", () => {
  const { dir, config } = raw();
  const { counts } = adaptBluesky(dir, tempDir("bsky-out-"), config);
  assert.deepEqual(counts, {
    lines: DAY_ONE.length + DAY_TWO.length,
    otherEvents: 2,
    outsideDates: 2,
    repeatedUri: 1,
    rootPosts: 2,
    replyPosts: 3,
    repliesWithNoParent: 1,
    candidatePositives: 11,
    postNotInFiles: 2,
    postNotRoot: 2,
    ownPost: 1,
    notAfterPost: 2,
    repeatedPair: 1,
    positives: 3,
    likes: 1,
    comments: 1,
    reposts: 1,
    followRows: 3,
    selfFollows: 1,
    repeatedFollows: 1,
    follows: 1,
    users: 5,
  });
  const table = countsTable(counts).join("\n");
  for (const word of ["outside the file dates", "repeated uri", "not in the files", "not a root post", "own post", "at or before", "self-follows", "repeated follow pairs"]) {
    assert.ok(table.includes(word), word);
  }
});

test("root posts are the items, a reply counts on a root post, the earliest of a pair wins", () => {
  const { dir, config } = raw();
  const out = tempDir("bsky-out-");
  adaptBluesky(dir, out, config);
  const folder = join(out, "bluesky2023");
  assert.deepEqual(checkFormat(folder).problems, []);
  const d = loadDataset(folder);
  // Ids in the order of first appearance: alice 1, bob 2, carol 3, dave 4, erin 5.
  assert.deepEqual(d.users, [
    { userId: 1, joinedAt: T("2022-11-17T08:00:00Z") },
    { userId: 2, joinedAt: T("2022-11-17T10:05:00Z") },
    { userId: 3, joinedAt: T("2022-11-17T10:10:00Z") },
    { userId: 4, joinedAt: T("2022-11-17T08:00:00Z") },
    { userId: 5, joinedAt: T("2022-11-18T11:00:00Z") },
  ]);
  assert.deepEqual(d.posts, [
    { postId: 1, authorId: 1, communityId: null, createdAt: T("2022-11-17T10:00:00Z") },
    { postId: 2, authorId: 2, communityId: null, createdAt: T("2022-11-17T10:05:00Z") },
  ]);
  assert.deepEqual(d.interactions, [
    { eventId: 1, userId: 3, postId: 1, type: "comment", createdAt: T("2022-11-17T10:10:00Z") },
    { eventId: 2, userId: 2, postId: 1, type: "like", createdAt: T("2022-11-17T10:11:00Z") },
    { eventId: 3, userId: 5, postId: 1, type: "repost", createdAt: T("2022-11-18T11:00:00Z") },
  ]);
  assert.deepEqual(d.follows, [{ followerId: 4, followeeId: 1, createdAt: T("2022-11-17T08:00:00Z") }]);
  assert.deepEqual(d.communities, []);
  assert.deepEqual(d.memberships, []);
  assert.equal(d.manifest.epoch.seconds, 0);
});

test("no output holds post text, a DID or an at:// address", () => {
  const { dir, config } = raw();
  const out = tempDir("bsky-out-");
  const { counts } = adaptBluesky(dir, out, config);
  const folder = join(out, "bluesky2023");
  const all = readdirSync(folder)
    .map((n) => readFileSync(join(folder, n), "utf8"))
    .join("\n") + countsTable(counts).join("\n");
  for (const bad of [MARK, "did:", "at://", "invented-"]) assert.ok(!all.includes(bad), bad);
});

test("two runs give the same bytes", () => {
  const { dir, config } = raw();
  const a = tempDir("bsky-a-");
  const b = tempDir("bsky-b-");
  adaptBluesky(dir, a, config);
  adaptBluesky(dir, b, config);
  for (const n of readdirSync(join(a, "bluesky2023"))) {
    assert.equal(readFileSync(join(a, "bluesky2023", n), "utf8"), readFileSync(join(b, "bluesky2023", n), "utf8"), n);
  }
});

test("a changed or missing file stops the adapter before anything is written", () => {
  const { dir, config } = raw();
  const out = tempDir("bsky-out-");
  writeFileSync(join(dir, "2022-11-18.jsonl"), lines(DAY_TWO).replace("10:00:00", "10:00:01"), "utf8");
  assert.throws(() => adaptBluesky(dir, out, config), /2022-11-18\.jsonl.*SHA-256/);
  assert.equal(existsSync(join(out, "bluesky2023")), false);
  const whole = raw(); // a fresh folder: the two files are unchanged here
  const missing = { ...whole.config, files: [...whole.config.files, { name: "2022-11-19.jsonl", bytes: 1, sha256: "0".repeat(64) }] };
  assert.throws(() => adaptBluesky(whole.dir, out, missing), /file not found: .*2022-11-19\.jsonl/);
  assert.equal(existsSync(join(out, "bluesky2023")), false);
});

test("a line that does not have the expected shape stops the adapter and is not printed", () => {
  const broken: Array<[unknown, RegExp]> = [
    [{ ...vote("like", "bob", "z", day1("11:00:00"), P1), subject: undefined }, /line 1: .*subject/],
    [{ ...follow("bob", "alice", "z", day1("11:00:00")), subject: 7 }, /line 1: .*subject/],
    [{ ...post("bob", "z", day1("11:00:00")), createdAt: "yesterday" }, /line 1: .*createdAt/],
    [{ ...post("bob", "z", day1("11:00:00")), did: 3 }, /line 1: .*did/],
    [{ ...post("bob", "z", day1("11:00:00")), uri: undefined }, /line 1: .*uri/],
  ];
  for (const [event, message] of broken) {
    const { dir, config } = raw([event], []);
    let text = "";
    assert.throws(
      () => adaptBluesky(dir, tempDir("bsky-out-"), config),
      (e: Error) => {
        text = e.message;
        return message.test(text);
      },
      String(message),
    );
    assert.ok(!text.includes("did:") && !text.includes(MARK), text);
  }
  const { dir, config } = raw();
  writeFileSync(join(dir, "2022-11-17.jsonl"), `{"text": "${MARK}`, "utf8");
  const bad = { ...config, files: [{ name: "2022-11-17.jsonl", bytes: Buffer.byteLength(`{"text": "${MARK}`), sha256: sha256Hex(`{"text": "${MARK}`) }] };
  assert.throws(() => adaptBluesky(dir, tempDir("bsky-out-"), bad), (e: Error) => /line 1: not JSON/.test(e.message) && !e.message.includes(MARK));
});

test("times: whole UTC seconds, with a fraction cut off and an offset applied", () => {
  assert.equal(parseTime("2023-03-04T05:06:07Z"), T("2023-03-04T05:06:07Z"));
  assert.equal(parseTime("2023-03-04T05:06:07.999Z"), T("2023-03-04T05:06:07Z"));
  assert.equal(parseTime("2023-03-04T05:06:07.123456-05:30"), T("2023-03-04T10:36:07Z"));
  for (const bad of ["2023-03-04 05:06:07Z", "2023-03-04T05:06:07", "2023-02-30T00:00:00Z", "2023-03-04T25:00:00Z", "", "x"]) {
    assert.equal(parseTime(bad), null, bad);
  }
});

test("the committed config lists the 135 daily files with a SHA-256 each", () => {
  const c = loadBlueskyConfig();
  assert.equal(c.datasetId, "bluesky2023");
  assert.equal(c.files.length, 135);
  assert.deepEqual(c.dates, { first: "2022-11-17", last: "2023-03-31" });
  assert.equal(c.files[0]?.name, "2022-11-17.jsonl");
  assert.equal(c.files[134]?.name, "2023-03-31.jsonl");
  assert.ok(c.files.every((f) => /^[0-9a-f]{64}$/.test(f.sha256) && f.bytes > 0));
  assert.equal(new Set(c.files.map((f) => f.name)).size, 135);
});
