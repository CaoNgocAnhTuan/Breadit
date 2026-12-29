/**
 * How long ago, in short: now, 5m, 3h, 2d, then the date (Dec 15, or Dec 15, 2025 in another year).
 * The date is written in UTC, so the server and the browser write the same text.
 */
export function shortTime(date: string | Date): string {
  const then = new Date(date);
  const minutes = Math.floor((Date.now() - then.getTime()) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const sameYear = then.getUTCFullYear() === new Date().getUTCFullYear();
  return then.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
}

export function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}
