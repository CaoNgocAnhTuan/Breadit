"use client";

import { useLinkStatus } from "next/link";

// The text of a tab or a menu link, dimmed while its page loads. It must be inside the <Link>.
// There is no (board)/loading.tsx on purpose. With it the server sends a page in parts, and React
// error 418 (the page is drawn a second time) came in 17 of 300 loads on a busy computer, not 2.
export default function PendingLabel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useLinkStatus();
  return <span className={`${className} ${pending ? "opacity-50" : ""}`}>{children}</span>;
}
