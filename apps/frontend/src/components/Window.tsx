"use client";

import Image from "./Image";
import Modal from "./Modal";

// The frame of every window: close button at the left, title, action at the right.
export default function Window({
  title,
  onClose,
  size = "md",
  action,
  footer,
  closeOnBackdrop = false,
  children,
}: {
  title: string;
  // `false` keeps the window (see Modal).
  onClose: () => boolean | void;
  // md is 600 px wide, and the whole screen under 500 px. sm is 400 px, for Report and Repost.
  size?: "md" | "sm";
  action?: React.ReactNode;
  // Stays at the bottom while the inside scrolls.
  footer?: React.ReactNode;
  // Closes on a click beside the box. Off where a stray click would lose a text.
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
}) {
  const small = size === "sm";

  return (
    <Modal label={title} onClose={onClose}>
      <div
        className={`fixed inset-0 flex items-center justify-center bg-[#5b708366] ${small ? "p-4" : "xsm:p-4"}`}
        onClick={closeOnBackdrop ? (e) => { if (e.target === e.currentTarget) onClose(); } : undefined}
      >
        {/* 650 px at the most, and never higher than the screen: the inside scrolls. */}
        <div
          className={`flex w-full flex-col overflow-hidden bg-black ${
            small
              ? "max-h-full max-w-[400px] rounded-2xl"
              : "h-full max-w-[600px] xsm:h-auto xsm:max-h-[min(650px,100%)] xsm:rounded-2xl"
          }`}
        >
          <div className="flex h-[53px] shrink-0 items-center gap-4 px-4">
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
            >
              <Image path="icons/close.svg" alt="" w={20} h={20} />
            </button>
            <h2 className="min-w-0 flex-1 truncate text-title font-bold">{title}</h2>
            {action}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="shrink-0 border-t border-borderGray px-4 py-2">{footer}</div>}
        </div>
      </div>
    </Modal>
  );
}
