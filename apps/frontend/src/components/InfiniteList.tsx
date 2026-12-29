"use client";

import { useEffect, useRef, type RefObject } from "react";
import LoadError from "./LoadError";

// An endless list: it loads the next page when its end is on screen. A scroll event is not needed,
// so a tall window simply loads more pages.
export default function InfiniteList({
  hasMore,
  isLoading,
  isError,
  onLoadMore,
  root,
  end,
  children,
}: {
  hasMore: boolean;
  // Anything is loading, not only a next page: a new call would cancel the running fetch.
  isLoading: boolean;
  isError: boolean;
  onLoadMore: () => void;
  // The box that scrolls, when it is not the page.
  root?: RefObject<HTMLElement | null>;
  end?: React.ReactNode;
  children: React.ReactNode;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  // After a failed page the end is still on screen, so loading by itself would repeat for ever.
  const canLoad = hasMore && !isLoading && !isError;

  useEffect(() => {
    if (!canLoad || !sentinel.current) return;
    // A new observer reports at once. So a window that the last page did not fill gets the next one.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        onLoadMore();
      },
      { root: root?.current ?? null, rootMargin: "200px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [canLoad, onLoadMore, root]);

  return (
    <>
      {children}
      <div ref={sentinel} className="h-px" />
      {!hasMore ? (
        end
      ) : isLoading ? (
        <p className="p-4 text-center text-body text-textGray">Loading…</p>
      ) : (
        isError && <LoadError text="Could not load more." onRetry={onLoadMore} />
      )}
    </>
  );
}
