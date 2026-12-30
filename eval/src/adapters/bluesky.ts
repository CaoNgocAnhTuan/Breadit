import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { sha256Hex, writeTable } from "../canonical/csv.ts";
import type { FileEntry, Row } from "../canonical/csv.ts";
import { writeManifest } from "../canonical/manifest.ts";
import type { Manifest } from "../canonical/manifest.ts";
import { SCHEMAS, TABLES } from "../canonical/schema.ts";
import type { InteractionType, TableName } from "../canonical/schema.ts";
import { datasetDir } from "../generator/generate.ts";

// The Bluesky User Events Stream (task p11-round2-dataset-v2, design "Approach" 4): one JSON object per line, one file
// per day. Only root posts are items; a like, a repost or a direct reply on a root post is a positive. The post text and
// the account ids are read and never written: users and posts get whole numbers in the order they first appear.
// The files are data from others: they are only parsed, and an error never prints a line of them.

export interface BlueskyFile {
  name: string;
  bytes: number;
  sha256: string;
}

export interface BlueskyConfig {
  version: number;
  datasetId: string;
  source: { name: string; url: string; revision: string; license: string };
  /** The first and the last day of the files. No event outside them is used. */
  dates: { first: string; last: string };
  files: BlueskyFile[];
}

export function loadBlueskyConfig(): BlueskyConfig {
  return JSON.parse(readFileSync(new URL("../../config/bluesky2023.json", import.meta.url), "utf8")) as BlueskyConfig;
}

/** Lines read and rows dropped by each rule, in the order of the counts table. */
export interface BlueskyCounts {
  lines: number;
  /** Profiles, blocks and any other type: not used. */
  otherEvents: number;
  outsideDates: number;
  repeatedUri: number;
  rootPosts: number;
  replyPosts: number;
  repliesWithNoParent: number;
  /** Likes, reposts and replies with a parent. */
  candidatePositives: number;
  postNotInFiles: number;
  postNotRoot: number;
  ownPost: number;
  notAfterPost: number;
  repeatedPair: number;
  positives: number;
  likes: number;
  comments: number;
  reposts: number;
  followRows: number;
  selfFollows: number;
  repeatedFollows: number;
  follows: number;
  users: number;
}

export const RULES: readonly string[] = [
  "item: a root post (a post with no reply field)",
  "positive: a like, a repost or a direct reply (the parent is the post) on a root post",
  "dates: an event before the first day or after the last day of the files is dropped",
  "repeatedUri: an event with the uri of an earlier one is dropped",
  "ownPost: a positive on an own post is dropped",
  "notAfterPost: a positive at or before the second of its post is dropped",
  "repeatedPair: a user has one positive on a post, the earliest",
  "follows: the earliest follow of a pair is kept, a self-follow is dropped",
  "ids: users and posts get 1, 2, ... in the order they first appear in a kept row; joined_at is the earliest time of the user",
  "times: whole UTC seconds since 1970, a fraction is cut off; blocks are not used",
];

const TIME = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d+)?(Z|[+-]\d\d:\d\d)$/;

/** Unix seconds (fraction cut off) of an ISO time with a zone, or null when the text is not one. */
export function parseTime(text: string): number | null {
  const m = TIME.exec(text);
  if (m === null) return null;
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number) as [number, number, number, number, number, number];
  const ms = Date.UTC(y, mo - 1, d, h, mi, s);
  const back = new Date(ms);
  const same = back.getUTCMonth() === mo - 1 && back.getUTCDate() === d && back.getUTCHours() === h && back.getUTCMinutes() === mi && back.getUTCSeconds() === s;
  if (!same) return null;
  const zone = m[7] as string;
  let offset = 0;
  if (zone !== "Z") {
    const oh = Number(zone.slice(1, 3));
    const om = Number(zone.slice(4, 6));
    if (oh > 23 || om > 59) return null;
    offset = (zone.startsWith("-") ? -1 : 1) * (oh * 3600 + om * 60);
  }
  return ms / 1000 - offset;
}

interface PostRow {
  did: string;
  t: number;
  root: boolean;
  /** Line number over all files: the order of first appearance. */
  order: number;
}

interface Candidate {
  did: string;
  target: string;
  type: InteractionType;
  t: number;
  order: number;
}

interface FollowRow {
  did: string;
  subject: string;
  t: number;
  order: number;
}

interface Events {
  posts: Map<string, PostRow>;
  positives: Candidate[];
  follows: FollowRow[];
}

const DAY = 86400;
const USED_TYPES: ReadonlySet<string> = new Set(["app.bsky.feed.post", "app.bsky.feed.like", "app.bsky.feed.repost", "app.bsky.graph.follow"]);

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

const isAddress = (v: unknown): v is string => typeof v === "string" && v.startsWith("at://");
const isDid = (v: unknown): v is string => typeof v === "string" && v.startsWith("did:");

/** Parses the files in order. `counts` gets the numbers of the rules that need only one line. */
function readEvents(rawDir: string, config: BlueskyConfig, counts: BlueskyCounts): Events {
  const from = parseTime(`${config.dates.first}T00:00:00Z`) as number;
  const to = (parseTime(`${config.dates.last}T00:00:00Z`) as number) + DAY;
  const out: Events = { posts: new Map(), positives: [], follows: [] };
  const uris = new Set<string>();
  let order = 0;
  for (const file of config.files) {
    const lines = readFileSync(join(rawDir, file.name), "utf8").split("\n");
    if (lines[lines.length - 1] === "") lines.pop();
    for (let i = 0; i < lines.length; i++) {
      const stop = (why: string): never => {
        throw new Error(`${file.name}: line ${i + 1}: ${why}`);
      };
      let e: unknown;
      try {
        e = JSON.parse(lines[i] as string);
      } catch {
        stop("not JSON");
      }
      if (!isObject(e) || typeof e.$type !== "string") stop("no $type");
      const event = e as Record<string, unknown>;
      counts.lines++;
      order++;
      const type = event.$type as string;
      if (!USED_TYPES.has(type)) {
        counts.otherEvents++;
        continue;
      }
      const did = isDid(event.did) ? event.did : stop("did is not an account id");
      const uri = isAddress(event.uri) ? event.uri : stop("uri is not an address");
      const time = typeof event.createdAt === "string" ? parseTime(event.createdAt) : null;
      const t = time ?? stop("createdAt is not a time with a zone");
      if (t < from || t >= to) {
        counts.outsideDates++;
        continue;
      }
      if (uris.has(uri)) {
        counts.repeatedUri++;
        continue;
      }
      uris.add(uri);

      if (type === "app.bsky.graph.follow") {
        const subject = isDid(event.subject) ? event.subject : stop("subject is not an account id");
        counts.followRows++;
        out.follows.push({ did, subject, t, order });
        continue;
      }
      if (type === "app.bsky.feed.post") {
        const reply = event.reply;
        out.posts.set(uri, { did, t, root: reply === undefined, order });
        if (reply === undefined) {
          counts.rootPosts++;
          continue;
        }
        counts.replyPosts++;
        const parent = isObject(reply) && isObject(reply.parent) ? reply.parent.uri : stop("reply has no parent object");
        if (!isAddress(parent)) {
          counts.repliesWithNoParent++;
          continue;
        }
        out.positives.push({ did, target: parent, type: "comment", t, order });
        continue;
      }
      const subject = event.subject;
      const target = isObject(subject) && isAddress(subject.uri) ? subject.uri : stop("subject has no address");
      out.positives.push({ did, target, type: type === "app.bsky.feed.like" ? "like" : "repost", t, order });
    }
  }
  counts.candidatePositives = out.positives.length;
  return out;
}

const byTime = (a: { t: number; order: number }, b: { t: number; order: number }): number => a.t - b.t || a.order - b.order;

/** The rules that need all files: the post of each positive, one positive per pair, one follow per pair, the ids. */
function toTables(events: Events, counts: BlueskyCounts): Record<TableName, Row[]> {
  const onRootPosts = events.positives.filter((c) => {
    const post = events.posts.get(c.target);
    if (post === undefined) counts.postNotInFiles++;
    else if (!post.root) counts.postNotRoot++;
    else if (post.did === c.did) counts.ownPost++;
    else if (c.t <= post.t) counts.notAfterPost++;
    else return true;
    return false;
  });
  const pairs = new Set<string>();
  const positives: Candidate[] = [];
  for (const c of onRootPosts.sort(byTime)) {
    const key = `${c.did} ${c.target}`;
    if (pairs.has(key)) {
      counts.repeatedPair++;
      continue;
    }
    pairs.add(key);
    positives.push(c);
  }

  const linked = new Set<string>();
  const follows: FollowRow[] = [];
  for (const f of [...events.follows].sort(byTime)) {
    if (f.did === f.subject) {
      counts.selfFollows++;
      continue;
    }
    const key = `${f.did} ${f.subject}`;
    if (linked.has(key)) {
      counts.repeatedFollows++;
      continue;
    }
    linked.add(key);
    follows.push(f);
  }

  // Ids in the order of first appearance among the kept rows.
  const roots = [...events.posts].filter(([, p]) => p.root).sort((a, b) => a[1].order - b[1].order);
  const rows: Array<{ order: number; t: number; accounts: string[] }> = [
    ...roots.map(([, p]) => ({ order: p.order, t: p.t, accounts: [p.did] })),
    ...positives.map((c) => ({ order: c.order, t: c.t, accounts: [c.did] })),
    ...follows.map((f) => ({ order: f.order, t: f.t, accounts: [f.did, f.subject] })),
  ].sort((a, b) => a.order - b.order);
  const userId = new Map<string, number>();
  const joined: number[] = [];
  for (const row of rows) {
    for (const account of row.accounts) {
      let id = userId.get(account);
      if (id === undefined) {
        id = userId.size + 1;
        userId.set(account, id);
        joined.push(row.t);
      } else if (row.t < (joined[id - 1] as number)) joined[id - 1] = row.t;
    }
  }
  const postId = new Map<string, number>(roots.map(([uri], i) => [uri, i + 1]));
  const user = (account: string): number => userId.get(account) as number;

  counts.positives = positives.length;
  counts.likes = positives.filter((c) => c.type === "like").length;
  counts.comments = positives.filter((c) => c.type === "comment").length;
  counts.reposts = positives.filter((c) => c.type === "repost").length;
  counts.follows = follows.length;
  counts.users = userId.size;

  return {
    users: joined.map((t, i) => ({ user_id: i + 1, joined_at: t })),
    follows: follows.map((f) => ({ follower_id: user(f.did), followee_id: user(f.subject), created_at: f.t })),
    communities: [],
    memberships: [],
    posts: roots.map(([, p], i) => ({ post_id: i + 1, author_id: user(p.did), community_id: null, created_at: p.t })),
    // `positives` is in (t, order) order, so the event ids follow the sort key of the table.
    interactions: positives.map((c, i) => ({ event_id: i + 1, user_id: user(c.did), post_id: postId.get(c.target) as number, type: c.type, created_at: c.t })),
  };
}

function emptyCounts(): BlueskyCounts {
  return {
    lines: 0, otherEvents: 0, outsideDates: 0, repeatedUri: 0, rootPosts: 0, replyPosts: 0, repliesWithNoParent: 0,
    candidatePositives: 0, postNotInFiles: 0, postNotRoot: 0, ownPost: 0, notAfterPost: 0, repeatedPair: 0, positives: 0,
    likes: 0, comments: 0, reposts: 0, followRows: 0, selfFollows: 0, repeatedFollows: 0, follows: 0, users: 0,
  };
}

/** Lines of the counts table, one per count. */
export function countsTable(c: BlueskyCounts): string[] {
  const rows: Array<[string, number]> = [
    ["lines read", c.lines],
    ["other events (profiles, blocks)", c.otherEvents],
    ["events outside the file dates", c.outsideDates],
    ["events with a repeated uri", c.repeatedUri],
    ["root posts (the items)", c.rootPosts],
    ["reply posts", c.replyPosts],
    ["replies with no parent", c.repliesWithNoParent],
    ["likes, reposts and replies", c.candidatePositives],
    ["dropped: post not in the files", c.postNotInFiles],
    ["dropped: not a root post", c.postNotRoot],
    ["dropped: own post", c.ownPost],
    ["dropped: at or before the post", c.notAfterPost],
    ["dropped: repeated (user, post)", c.repeatedPair],
    ["positives written", c.positives],
    ["  likes", c.likes],
    ["  comments (direct replies)", c.comments],
    ["  reposts", c.reposts],
    ["follow events", c.followRows],
    ["self-follows dropped", c.selfFollows],
    ["repeated follow pairs dropped", c.repeatedFollows],
    ["follows written", c.follows],
    ["users written", c.users],
  ];
  const width = Math.max(...rows.map((r) => r[0].length));
  return rows.map(([name, n]) => `  ${name.padEnd(width)}  ${String(n).padStart(10)}`);
}

/** Every file of the config is there with its size and SHA-256; the first difference stops the adapter. */
function checkFiles(rawDir: string, config: BlueskyConfig): void {
  for (const file of config.files) {
    const path = join(rawDir, file.name);
    if (!existsSync(path)) throw new Error(`file not found: ${path} (from ${config.source.url})`);
    const bytes = readFileSync(path);
    const got = sha256Hex(bytes);
    if (got !== file.sha256 || bytes.length !== file.bytes) {
      throw new Error(`${file.name}: SHA-256 is ${got} (${bytes.length} bytes), expected ${file.sha256} (${file.bytes} bytes). Nothing was written.`);
    }
  }
}

/**
 * Writes <outDir>/<datasetId>/ in the canonical format with a manifest. The files are checked first, then read; the old
 * folder is deleted only after every line was read, so a failure leaves it as it was.
 */
export function adaptBluesky(rawDir: string, outDir: string, config: BlueskyConfig = loadBlueskyConfig()): { manifest: Manifest; counts: BlueskyCounts } {
  const dir = datasetDir(outDir, config.datasetId);
  checkFiles(rawDir, config);
  const counts = emptyCounts();
  const tables = toTables(readEvents(rawDir, config, counts), counts);

  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const files: Record<string, FileEntry> = {};
  for (const t of TABLES) files[SCHEMAS[t].file] = writeTable(dir, t, tables[t]);
  const manifest: Manifest = {
    schemaVersion: 1,
    datasetId: config.datasetId,
    source: { kind: "bluesky", ...config.source, dates: config.dates, files: config.files, rules: RULES, counts },
    epoch: { iso: "1970-01-01T00:00:00Z", seconds: 0 },
    node: process.version,
    files,
  };
  writeManifest(dir, manifest);
  return { manifest, counts };
}
