"use client";

import { usePathname } from "next/navigation";

// Below lg there is room for one column: the list at /messages, the thread at /messages/<id>.
// The hidden column stays mounted, so the list keeps its live updates.
export default function MessagesShell({
  list,
  children,
}: {
  list: React.ReactNode;
  children: React.ReactNode;
}) {
  const inThread = usePathname().startsWith("/messages/");

  return (
    <div className="flex h-screen overflow-hidden">
      <div
        className={`w-full lg:w-[360px] lg:border-r border-borderGray overflow-hidden flex-col shrink-0 ${
          inThread ? "hidden lg:flex" : "flex"
        }`}
      >
        {list}
      </div>
      <div className={`flex-1 min-w-0 overflow-hidden ${inThread ? "" : "hidden lg:block"}`}>
        {children}
      </div>
    </div>
  );
}
