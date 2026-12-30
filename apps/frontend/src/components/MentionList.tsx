"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import Avatar from "./Avatar";
import Popover, { type Anchor } from "./Popover";
import { api } from "@/lib/api";

type FollowingUser = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
};

export type MentionListHandle = {
  // Gets every key of the field. It prevents the default of a key that the list used, so the field leaves it alone.
  onKeyDown: React.Dispatch<Pick<KeyboardEvent, "key" | "preventDefault">>;
};

// The list of people to mention, next to the field or line that has the name in it. It is in the top layer,
// so it does not make the page longer. The field keeps the focus and gives the list its keys.
export default function MentionList({
  mention,
  anchor,
  onPick,
  ref,
}: {
  // The name being typed after "@", a new object at each input. null when the cursor is not in a name.
  mention: { query: string } | null;
  anchor: React.RefObject<Anchor | null>;
  // Gets the user name.
  onPick: React.Dispatch<string>;
  ref?: React.Ref<MentionListHandle>;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [people, setPeople] = useState<FollowingUser[]>([]);
  const [selected, setSelected] = useState(0);
  // Closed by hand (Esc, a click elsewhere, a scroll). The next input can open it again.
  const [dismissed, setDismissed] = useState(false);
  const open = !!mention && !dismissed && people.length > 0;
  const dismiss = useCallback(() => setDismissed(true), []);

  useEffect(() => {
    setSelected(0);
    if (!mention) {
      setPeople([]);
      return;
    }
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api(`/api/users/me/following/search?q=${encodeURIComponent(mention.query)}`);
        if (!res.ok) return;
        const data: FollowingUser[] = await res.json();
        if (stale) return;
        setPeople(data);
        setDismissed(false);
      } catch {
        /* ignore */
      }
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [mention]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!list.current?.contains(e.target as Node)) dismiss();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open, dismiss]);

  useImperativeHandle(
    ref,
    () => ({
      onKeyDown(e) {
        if (!open) return;
        if (e.key === "ArrowDown") setSelected((i) => (i + 1) % people.length);
        else if (e.key === "ArrowUp") setSelected((i) => (i - 1 + people.length) % people.length);
        else if (e.key === "Enter" || e.key === "Tab") onPick(people[selected].username);
        // Without this the window around the field closes too.
        else if (e.key === "Escape") dismiss();
        else return;
        e.preventDefault();
      },
    }),
    [open, people, selected, onPick, dismiss],
  );

  return (
    <Popover id={id} anchor={anchor} mode="manual" open={open} onClose={dismiss} fill label="Following">
      <div ref={list} className="max-h-48 overflow-y-auto">
        <p className="px-3 pb-1 pt-2 text-meta font-semibold uppercase tracking-wide text-textGray">Following</p>
        {people.map((user, idx) => (
          <button
            key={user.id}
            type="button"
            // The field keeps the focus and the cursor.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(user.username)}
            onMouseEnter={() => setSelected(idx)}
            className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
              idx === selected ? "bg-white/10" : "hover:bg-white/5"
            }`}
          >
            <Avatar img={user.img} size={32} alt={user.username} />
            <div className="min-w-0">
              <p className="truncate text-body font-bold">{user.displayName ?? user.username}</p>
              <p className="truncate text-meta text-textGray">@{user.username}</p>
            </div>
          </button>
        ))}
      </div>
    </Popover>
  );
}
