"use client";

import { useEffect, useRef, useState } from "react";
import { videoSrc } from "./Video";
import { isLocked, onLockChange } from "@/hooks/useScrollLock";

// At most one video of the page plays: the one that is most in view, and at least half of it.
const shares = new Map<HTMLVideoElement, number>();
let playing: HTMLVideoElement | null = null;
let observer: IntersectionObserver | null = null;

// The one place that says which video plays. A window on top of the page stops all of them.
function choose() {
  let best: HTMLVideoElement | null = null;
  let most = 0;
  if (!isLocked()) {
    for (const [video, share] of shares) {
      // Of two that are as much in view, the one that plays goes on.
      if (share >= 0.5 && (share > most || (share === most && video === playing))) {
        best = video;
        most = share;
      }
    }
  }
  if (best === playing) return;
  if (playing) {
    playing.pause();
    playing.muted = true;
  }
  playing = best;
  if (best) {
    // A browser starts a video by itself only without sound.
    best.muted = true;
    // Refused: the play sign stays, and a click opens the viewer.
    best.play().catch(() => {});
  }
}

function watch(video: HTMLVideoElement) {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const v = e.target as HTMLVideoElement;
          if (shares.has(v)) shares.set(v, e.intersectionRatio);
        }
        choose();
      },
      { threshold: [0, 0.25, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
    );
    onLockChange(choose);
  }
  shares.set(video, 0);
  observer.observe(video);
  return () => {
    observer!.unobserve(video);
    shares.delete(video);
    if (playing === video) {
      video.pause();
      playing = null;
    }
    choose();
  };
}

// A video in a post. It plays without sound while it is in view, and it has one button, for the sound.
// A click anywhere else opens the viewer, as for a picture.
export default function FeedVideo({
  path,
  className,
  auto,
  onOpen,
}: {
  path: string;
  className: string;
  // False for a sensitive post: nothing plays by itself.
  auto: boolean;
  // Gets the second the video is at.
  onOpen: React.Dispatch<number>;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [plays, setPlays] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = ref.current!;
    video.muted = true;
    // A person who asked the computer for less motion starts every video by hand.
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return watch(video);
  }, [auto, path]);

  const open = () => onOpen(ref.current!.currentTime);

  return (
    <>
      <video
        ref={ref}
        src={videoSrc(path)}
        loop
        playsInline
        preload="metadata"
        className={className}
        onClick={open}
        onPlaying={() => setPlays(true)}
        onPause={() => setPlays(false)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      />
      {/* For the keyboard: the video has no controls of its own. */}
      <button
        type="button"
        onClick={open}
        className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:left-2 focus-visible:top-2 focus-visible:rounded-full focus-visible:bg-black focus-visible:px-3 focus-visible:py-1 focus-visible:text-meta focus-visible:font-bold"
      >
        Open video
      </button>
      {!plays && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-iconBlue">
            <svg width="24" height="24" viewBox="0 0 24 24" className="fill-white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
      )}
      {plays && (
        <button
          type="button"
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          onClick={() => {
            const video = ref.current!;
            video.muted = !video.muted;
          }}
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M11 5L6 9H3v6h3l5 4z" fill="currentColor" />
            {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />}
          </svg>
        </button>
      )}
    </>
  );
}
