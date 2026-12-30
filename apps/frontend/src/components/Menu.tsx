"use client";

import { useId, useRef, useState } from "react";
import Popover from "./Popover";

export type MenuItem = {
  label: string;
  // The choice that is on: it shows a check mark.
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

const ITEM = "flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-body font-bold";

// A button and its list in the top layer. The browser ties them (popoverTarget), so a second click closes it.
export default function Menu({
  button,
  buttonLabel,
  buttonClassName,
  label,
  items,
  note,
  width = "min-w-[160px]",
}: {
  // What the button shows.
  button: React.ReactNode;
  // The name of a button that shows only an icon.
  buttonLabel?: string;
  buttonClassName: string;
  // The name of the list.
  label?: string;
  items: MenuItem[];
  // A line in place of the items, to say what happened.
  note?: React.ReactNode;
  width?: string;
}) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-label={buttonLabel}
        aria-expanded={open}
        className={buttonClassName}
        // The line that holds the button can lead somewhere else.
        onClick={(e) => e.stopPropagation()}
      >
        {button}
      </button>
      <Popover id={id} anchor={anchor} label={label} onOpenChange={setOpen} className={width}>
        {note ??
          items.map((item) => (
            <button
              key={item.label}
              type="button"
              // The browser closes the list, and gives the focus back to the button.
              popoverTarget={id}
              popoverTargetAction="hide"
              disabled={item.disabled}
              aria-current={item.active ? "true" : undefined}
              onClick={(e) => {
                e.stopPropagation();
                item.onSelect();
              }}
              // A list of choices is white. The other lists are gray, and red for what removes something.
              className={`${ITEM} hover:bg-white/10 disabled:opacity-50 ${
                item.danger ? "text-red-400" : item.active === undefined ? "text-textGray" : "text-textGrayLight"
              }`}
            >
              {/* The text is the button's own: a test finds the button by it. */}
              {item.label}
              {item.active && (
                <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0 fill-iconBlue" aria-hidden>
                  <path d="M9.64 18.952l-5.55-4.861 1.317-1.504 3.951 3.459 8.459-10.948L19.4 6.32 9.64 18.952z" />
                </svg>
              )}
            </button>
          ))}
      </Popover>
    </>
  );
}
