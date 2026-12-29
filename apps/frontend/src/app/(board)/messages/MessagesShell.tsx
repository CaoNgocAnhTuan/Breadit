"use client";

import { useSelectedLayoutSegment } from "next/navigation";

// Below lg there is room for one column: the list at /messages, the thread at /messages/<id>.
// The hidden column stays mounted, so the list keeps its live updates.
export default function MessagesShell({
  list,
  children,
}: {
  list: React.ReactNode;
  children: React.ReactNode;
}) {
  // The conversation id, or null at /messages. Not the pathname: Compose changes the URL to
  // /compose/post while the thread behind its window stays.
  const inThread = useSelectedLayoutSegment() !== null;

  return (
    <div className="flex h-screen overflow-hidden">
      <div
        className={`w-full lg:w-[360px] xxl:w-[415px] lg:border-r border-borderGray overflow-hidden flex-col shrink-0 ${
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
