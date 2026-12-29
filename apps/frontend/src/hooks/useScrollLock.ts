"use client";

import { useEffect } from "react";

// How many windows are open. The page moves again only when the last one is closed.
let locks = 0;

// Stops the page behind a window from scrolling. Where the scrollbar takes room (Windows),
// padding of the same width keeps the page from moving sideways.
export function useScrollLock() {
  useEffect(() => {
    const root = document.documentElement;
    if (locks++ === 0) {
      root.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
      root.style.overflow = "hidden";
    }
    return () => {
      if (--locks === 0) root.style.overflow = root.style.paddingRight = "";
    };
  }, []);
}
