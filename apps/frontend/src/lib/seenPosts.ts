// The posts of a feed that were on the screen, for each user and feed (task p10-compose-format). The memory
// is in sessionStorage: it stays after a reload and is gone with the browser tab. The server cannot read it,
// so a cookie names the feeds that have one. For these the server draws no first page, and no old post shows
// for a moment. This file has no import and no state: the server reads the cookie with it too.

// The backend takes at most this many ids (SEEN_MAX in feed.config.ts).
const SEEN_MAX = 500;
export const SEEN_COOKIE = "breadit_seen";
// The event of a click on the open tab. Its detail is the name of the feed.
export const FEED_AGAIN = "feed:again";
const PREFIX = "breadit_seen:";

export type FeedName = "foryou" | "chrono" | "engagement" | "social" | "following" | "communities";

/** The feed that has a memory, from the `feed` and `algo` of the address. Explore has none. */
export function feedName(feed?: string, algo?: string): FeedName | undefined {
  if (feed === "following" || feed === "communities") return feed;
  if (feed) return undefined;
  if (algo === "chrono" || algo === "engagement" || algo === "social") return algo;
  return "foryou";
}

/** Whether the value of the cookie names this feed. */
export const inSeenCookie = (value: string | undefined, name: FeedName) => !!value?.split(".").includes(name);

const cookieValue = () =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${SEEN_COOKIE}=`))
    ?.slice(SEEN_COOKIE.length + 1);

/** The ids of the memory, the oldest first. Empty on the server, and when the browser gives no storage. */
export function list(userId: string, name: FeedName): number[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(`${PREFIX}${userId}:${name}`) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is number => Number.isInteger(id)).slice(-SEEN_MAX) : [];
  } catch {
    return [];
  }
}

export function add(userId: string, name: FeedName, ids: number[]) {
  try {
    const now = new Set(ids);
    const next = [...list(userId, name).filter((id) => !now.has(id)), ...now].slice(-SEEN_MAX);
    sessionStorage.setItem(`${PREFIX}${userId}:${name}`, JSON.stringify(next));
  } catch {
    // A private window can refuse to store. Then the feed works without memory.
    return;
  }
  const value = cookieValue();
  if (inSeenCookie(value, name)) return;
  document.cookie = `${SEEN_COOKIE}=${value ? `${value}.` : ""}${name}; path=/; samesite=lax`;
}

/** Forgets every feed of every user: at sign-out, at a ban and at a sign-in. */
export function clear() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(PREFIX)) sessionStorage.removeItem(key);
    }
  } catch {
    // No storage, so there is nothing to forget.
  }
  document.cookie = `${SEEN_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
