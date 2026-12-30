"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

// From the button, and from the edges of the window.
const GAP = 4;
const EDGE = 8;

// An element, or anything else that has a place in the window, such as a line of an editor.
export type Anchor = { getBoundingClientRect(): DOMRect };

type Props = {
  id: string;
  // What it is put next to: below it, or above when there is no room below.
  anchor: React.RefObject<Anchor | null>;
  // "auto": the button with popoverTarget opens it, and a click outside or Esc closes it (a menu).
  // "manual": `open` shows and hides it, and `onClose` asks to close it (the list of names).
  mode?: "auto" | "manual";
  open?: boolean;
  onClose?: () => void;
  onOpenChange?: React.Dispatch<boolean>;
  // As wide as the anchor. Else it is as wide as its content, and its right edge is the right edge of the anchor.
  fill?: boolean;
  label?: string;
  className?: string;
  children: React.ReactNode;
};

// A box in the top layer of the browser: it cannot make the page longer and no scrolling box can cut it.
// A scroll of the page closes it. No class here may set `display`, or the box stays on the page when closed.
export default function Popover({
  id,
  anchor,
  mode = "auto",
  open = false,
  onClose,
  onOpenChange,
  fill = false,
  label,
  className = "",
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Where the anchor was when the box was put next to it.
  const placedAt = useRef({ top: 0, left: 0 });
  const [toggled, setToggled] = useState(false);
  const shown = mode === "manual" ? open : toggled;

  const place = useCallback(() => {
    const box = ref.current;
    const at = anchor.current?.getBoundingClientRect();
    if (!box || !at) return;
    placedAt.current = { top: at.top, left: at.left };
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    if (fill) box.style.width = `${at.width}px`;
    box.style.maxHeight = "";
    const tall = box.offsetHeight;
    const below = height - at.bottom - GAP - EDGE;
    const above = at.top - GAP - EDGE;
    const down = tall <= below || (tall > above && below >= above);
    const room = Math.max(down ? below : above, 0);
    box.style.maxHeight = `${room}px`;
    box.style.top = `${down ? at.bottom + GAP : at.top - GAP - Math.min(tall, room)}px`;
    const left = fill ? at.left : at.right - box.offsetWidth;
    box.style.left = `${Math.max(EDGE, Math.min(left, width - box.offsetWidth - EDGE))}px`;
  }, [anchor, fill]);

  useLayoutEffect(() => {
    if (mode !== "manual") return;
    const box = ref.current!;
    if (open && !box.matches(":popover-open")) box.showPopover();
    if (!open && box.matches(":popover-open")) box.hidePopover();
    if (open) place();
  }, [mode, open, place]);

  // While it is shown: placed again when its content or the window changes, and closed by a scroll of the page.
  useEffect(() => {
    if (!shown) return;
    const box = ref.current!;
    const onScroll = () => {
      // Only a scroll that moves the anchor counts. A scroll inside the box, or one that was still on its way
      // when the box was opened, changes nothing.
      const at = anchor.current?.getBoundingClientRect();
      const was = placedAt.current;
      if (!at || (Math.abs(at.top - was.top) < 1 && Math.abs(at.left - was.left) < 1)) return;
      if (mode === "manual") onClose?.();
      else box.hidePopover();
    };
    const observer = new ResizeObserver(place);
    observer.observe(content.current!);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [shown, mode, anchor, onClose, place]);

  return (
    <div
      ref={ref}
      id={id}
      popover={mode}
      aria-label={label}
      onBeforeToggle={(e) => {
        if (mode === "manual" || e.target !== e.currentTarget) return;
        const next = e.newState === "open";
        // Drawn before the browser shows the box, so it is placed with its real size.
        if (next) {
          flushSync(() => setToggled(true));
          requestAnimationFrame(place);
        } else setToggled(false);
        onOpenChange?.(next);
      }}
      className={`fixed inset-auto m-0 overflow-y-auto rounded-xl border border-borderGray bg-black p-0 text-inherit shadow-lg ${className}`}
    >
      {/* Empty while closed, so nothing hidden in it is found on the page. */}
      <div ref={content}>{shown && children}</div>
    </div>
  );
}
