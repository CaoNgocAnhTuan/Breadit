"use client";

import { useLinkStatus } from "next/link";

// The text of a tab or a menu link, dimmed while its page loads. It must be inside the <Link>.
// loading.tsx does not run when only ?feed= or ?algo= changes, so the link shows the wait.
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
