"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { resolve } from "./Image";
import Video from "./Video";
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

type MediaViewerProps = {
  url: string;
  type: "image" | "video";
  // The post of the picture. A picture in a message has none, and no panel.
  post?: PostWithDetails;
  onClose: () => void;
};

const MediaViewer = ({ url, type, post, onClose }: MediaViewerProps) => {
  const wide = useWide();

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

  return (
    <Modal label="Picture" onClose={onClose}>
      {/* It takes the focus first. On the close button it would show a ring after a click with the mouse. */}
      <div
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

          <div className="flex min-h-0 flex-1 items-center justify-center px-2 pb-2 pt-14" onClick={closeOnDark}>
            {type === "video" ? (
              <Video path={url} className="max-h-full max-w-full" />
            ) : (
              <img src={resolve(url)} alt="media" className="max-h-full max-w-full object-contain" />
            )}
          </div>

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
