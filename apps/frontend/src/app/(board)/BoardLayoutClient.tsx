"use client";

import { useState } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

export default function BoardLayoutClient({
  leftBar,
  rightBar,
  children,
}: {
  leftBar: React.ReactNode;
  rightBar: React.ReactNode;
  children: React.ReactNode;
}) {
  // The page segment under this layout, not the pathname: Compose changes the URL to /compose/post
  // while the page behind its window stays, and the layout must stay with that page.
  const isMessages = useSelectedLayoutSegment() === "messages";
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  // Messages has no right panel. This is derived, so the panel comes back when the user leaves.
  const rightVisible = showRight && !isMessages;

  return (
    <div className="max-w-screen-md lg:max-w-screen-lg xl:max-w-screen-xl xxl:max-w-screen-xxl mx-auto flex justify-between relative">
      {/* Floating Toggle Controls */}
      <div className="fixed bottom-4 left-4 z-[60] flex gap-2">
        <button
          onClick={() => setShowLeft(!showLeft)}
          className="p-2 rounded-full bg-black/80 backdrop-blur border border-borderGray text-textGray hover:text-white transition-colors shadow-lg"
          title={showLeft ? "Hide Left Menu" : "Show Left Menu"}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {showLeft ? (
              <path d="M15 18l-6-6 6-6" />
            ) : (
              <path d="M9 18l6-6-6-6" />
            )}
          </svg>
        </button>
      </div>

      <div className="fixed bottom-4 right-4 lg:right-8 z-[60] flex gap-2">
        {!isMessages && (
          <button
            onClick={() => setShowRight(!showRight)}
            className="p-2 rounded-full bg-black/80 backdrop-blur border border-borderGray text-textGray hover:text-white transition-colors shadow-lg hidden lg:flex"
            title={showRight ? "Hide Right Panel" : "Show Right Panel"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {showRight ? (
                <path d="M9 18l6-6-6-6" />
              ) : (
                <path d="M15 18l-6-6 6-6" />
              )}
            </svg>
          </button>
        )}
      </div>

      {/* Left Bar Area */}
      {showLeft && (
        <div className="px-2 xxl:px-8 relative z-50 shrink-0 w-[68px] xxl:w-[275px]">
          {leftBar}
        </div>
      )}

      {/* Center Feed Area */}
      <div
        className={`flex-1 min-w-0 border-x-[1px] border-borderGray lg:ml-3 ${
          !showLeft && !rightVisible ? "max-w-3xl mx-auto" : ""
        }`}
      >
        {children}
      </div>

      {/* Right Bar Area */}
      {rightVisible && (
        <div className="hidden lg:flex ml-4 md:ml-8 shrink-0 w-[350px]">
          {rightBar}
        </div>
      )}
    </div>
  );
}
