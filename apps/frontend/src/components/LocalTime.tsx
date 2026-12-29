"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// The hour and minute in the reader's own locale and time zone. The server knows neither
// (in Docker it runs on UTC), so it renders a blank that keeps the line height, and the
// browser fills in the time.
export default function LocalTime({ date }: { date: string }) {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  if (!inBrowser) return "\u00a0";
  return new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
