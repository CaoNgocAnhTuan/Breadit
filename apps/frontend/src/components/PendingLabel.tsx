"use client";

import { useLinkStatus } from "next/link";

// The text of a tab, dimmed while its page loads. It must be inside the <Link>.
// loading.tsx does not run when only ?feed= or ?algo= changes, so the tab shows the wait.
export default function PendingLabel({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "opacity-50" : ""}>{children}</span>;
}
