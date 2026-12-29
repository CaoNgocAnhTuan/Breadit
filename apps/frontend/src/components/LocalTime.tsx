"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// The hour and minute, or with `full` the date of a post too, in the reader's time zone. The
// server does not know it (in Docker it runs on UTC), so it renders a blank that keeps the
// line height, and the browser fills in the time.
export default function LocalTime({ date, full = false }: { date: string; full?: boolean }) {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  if (!inBrowser) return "\u00a0";
  const at = new Date(date);
  if (!full) return at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const time = at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  const day = at.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${time} · ${day}`;
}
