"use client";

import { useLayoutEffect, useRef } from "react";
import { useScrollLock } from "@/hooks/useScrollLock";

type Props = {
  label: string;
  // `false` keeps the window, which can then ask to close again: before a text is lost, for example.
  onClose: () => boolean | void;
  children: React.ReactNode;
  className?: string;
};

// The base of every window. showModal() draws it above everything, makes the page behind
// inactive and gives Esc to the window on top. The children draw the dark layer and the box.
export default function Modal({ label, onClose, children, className = "" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const asked = useRef(false);
  useScrollLock();

  // Before the paint, and closed before the element goes, so the focus goes back.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    // autoFocus does nothing in a dialog that is not open yet.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  // Esc fires "cancel". Chrome also closes a dialog itself when Esc is pressed again and
  // again, and then only "close" fires. Both ask to close, and onClose runs once, unless it says no.
  const close = () => {
    if (asked.current) return;
    asked.current = true;
    if (onClose() !== false) return;
    asked.current = false;
    // Chrome has closed it already in the second case above.
    if (!ref.current!.open) ref.current!.showModal();
  };

  return (
    <dialog
      ref={ref}
      aria-label={label}
      // A file input inside also fires "cancel", when its picker is left. That one is not ours.
      onCancel={(e) => {
        // One that cannot be stopped is followed by "close". Asked here, a question would open now, and the
        // window that opens again after it would cover it.
        if (e.target !== e.currentTarget || !e.cancelable) return;
        e.preventDefault();
        close();
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget && !e.currentTarget.open) close();
      }}
      className={`m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent ${className}`}
    >
      {children}
    </dialog>
  );
}
