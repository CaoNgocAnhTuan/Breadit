"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { resolve } from "./Image";
import { videoSrc } from "./Video";
import Modal from "./Modal";
import PostInteractions from "./PostInteractions";
import type { PostWithDetails } from "./Post";

// Loaded on the first click, so a page with many posts does not carry it.
const ViewerPanel = dynamic(() => import("./ViewerPanel"), { ssr: false });

// The panel needs room beside the picture.
const PANEL_FROM = "(min-width: 988px)";
const onResize = (change: () => void) => {
  const query = window.matchMedia(PANEL_FROM);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const useWide = () =>
  useSyncExternalStore(onResize, () => window.matchMedia(PANEL_FROM).matches, () => false);

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The arrow keys belong to these when they have the focus: they move a cursor or a video.
const OWN_ARROWS = "input, textarea, select, video, [contenteditable]:not([contenteditable=false])";

const ARROW = "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-white/10";

type MediaViewerProps = {
  // The pictures and videos, in their order. "VIDEO" is a video, anything else a picture.
  items: { url: string; type: string }[];
  start: number;
  // Where the video at `start` goes on from, in seconds.
  second?: number;
  // The post of the files. A picture in a message has none, and no panel.
  post?: PostWithDetails;
  onClose: () => void;
};

// The files stand side by side in one row that scrolls sideways and stops at each one. So a finger and a
// trackpad move through them with no code, and the arrows and keys only scroll the same row.
const MediaViewer = ({ items, start, second, post, onClose }: MediaViewerProps) => {
  const wide = useWide();
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  // The file in view.
  const [index, setIndex] = useState(start);
  // The file the row goes to. It is ahead of `index` while the row is on its way.
  const aim = useRef(start);
  const goingByCode = useRef(false);
  const width = useRef(0);
  const count = items.length;

  const scrollTo = useCallback((i: number, behavior: ScrollBehavior) => {
    const el = row.current!;
    el.scrollTo({ left: i * el.clientWidth, behavior });
  }, []);

  const go = useCallback(
    (step: -1 | 1) => {
      const next = Math.max(0, Math.min(count - 1, aim.current + step));
      aim.current = next;
      goingByCode.current = true;
      scrollTo(next, still() ? "instant" : "smooth");
    },
    [count, scrollTo],
  );

  // Before the paint, after the window opened. It stays on its file when the window changes size.
  useLayoutEffect(() => {
    const el = row.current!;
    const keep = () => {
      width.current = el.clientWidth;
      scrollTo(aim.current, "instant");
    };
    keep();
    const observer = new ResizeObserver(keep);
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if ((e.target as Element).closest(OWN_ARROWS)) return;
      // Only while the viewer is on top: a window or a menu above it has the keys.
      const top = [...document.querySelectorAll("dialog[open]")].pop();
      if (top !== box.current!.closest("dialog") || document.querySelector(":popover-open")) return;
      e.preventDefault();
      go(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Only the video in view plays. A person who asked for less motion starts the others by hand.
  useEffect(() => {
    videos.current.forEach((video, i) => {
      if (!video) return;
      if (i === index) {
        if (i === start || !still()) video.play().catch(() => {});
        return;
      }
      video.pause();
      // The keys must not stay with a video that is out of view.
      if (document.activeElement === video) box.current!.focus();
    });
  }, [index, start]);

  // A link to another page closes the viewer. A link to a place inside the panel does not.
  const leaveOnLink = (e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const link = (e.target as HTMLElement).closest('a[href], [role="link"]');
    if (!link || link.getAttribute("href")?.startsWith("#") || link.getAttribute("target") === "_blank") return;
    // The text of a post is a link too, but not when the click ends a text selection.
    if (link.getAttribute("role") === "link" && window.getSelection()?.toString()) return;
    // After the click: the link must still be there when it goes to its page.
    setTimeout(onClose, 0);
  };

  const closeOnDark = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  // An arrow that goes away must not take the focus with it, or the keys stop working.
  const arrow = (step: -1 | 1) => {
    go(step);
    const last = step === 1 ? count - 1 : 0;
    if (aim.current === last) box.current!.focus();
  };

  return (
    <Modal label="Picture" onClose={onClose}>
      {/* It takes the focus first. On the close button it would show a ring after a click with the mouse. */}
      <div
        ref={box}
        tabIndex={-1}
        data-autofocus
        className="fixed inset-0 flex bg-black/90 text-left outline-none"
        onClickCapture={leaveOnLink}
      >
        <div className="relative flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-white/10"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>

          {count > 1 && (
            <p
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-meta font-bold text-white"
            >
              {index + 1} / {count}
            </p>
          )}

          <div
            ref={row}
            onScroll={(e) => {
              const el = e.currentTarget;
              // A change of size moves the row too. `keep` puts it back, so it does not count.
              if (el.clientWidth !== width.current) return;
              const i = Math.round(el.scrollLeft / el.clientWidth);
              setIndex(i);
              if (!goingByCode.current) aim.current = i;
            }}
            // A swipe by hand: from here on the file in view is the one to stay on.
            onWheel={() => (goingByCode.current = false)}
            onPointerDown={() => (goingByCode.current = false)}
            className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
          >
            {items.map((item, i) => (
              <div
                key={i}
                className="flex w-full shrink-0 snap-center snap-always items-center justify-center px-2 pb-2 pt-14"
                onClick={closeOnDark}
              >
                {item.type === "VIDEO" ? (
                  <video
                    ref={(el) => {
                      videos.current[i] = el;
                    }}
                    src={videoSrc(item.url)}
                    controls
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(e) => {
                      if (i === start && second) e.currentTarget.currentTime = second;
                    }}
                    className="max-h-full max-w-full"
                  />
                ) : (
                  <img src={resolve(item.url)} alt="media" className="max-h-full max-w-full object-contain" />
                )}
              </div>
            ))}
          </div>

          {index > 0 && (
            <button type="button" aria-label="Previous" onClick={() => arrow(-1)} className={`left-3 ${ARROW}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}
          {index < count - 1 && (
            <button type="button" aria-label="Next" onClick={() => arrow(1)} className={`right-3 ${ARROW}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}

          {/* The row of actions, where there is no panel that has it. */}
          {post && !wide && (
            <div className="mx-auto w-full max-w-[600px] bg-black px-4 py-3 text-body">
              <PostInteractions
                username={post.user.username}
                postId={post.id}
                count={post._count}
                isLiked={!!post.likes?.length}
                isRePosted={!!post.rePosts?.length}
                isSaved={!!post.saves?.length}
              />
            </div>
          )}
        </div>

        {post && wide && (
          <aside className="w-[350px] shrink-0 overflow-y-auto overscroll-contain border-l border-borderGray bg-black">
            <ViewerPanel post={post} />
          </aside>
        )}
      </div>
    </Modal>
  );
};

export default MediaViewer;
