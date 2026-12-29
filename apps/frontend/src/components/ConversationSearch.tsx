"use client";

import { useEffect, useState } from "react";
import Image from "./Image";
import ConversationRow, { type OtherMember } from "./ConversationRow";
import { api } from "@/lib/api";
import { shortTime } from "@/lib/format";
import type { MessageItem } from "@breadit/shared";

type UserHit = { conversationId: number; otherMember: OtherMember };
type MessageHit = UserHit & { message: MessageItem };
type SearchResponse = { users: UserHit[]; messages: MessageHit[] };

// The search box of a list of conversations, and the scrolling part under it: what the search
// finds, or the list (`children`) while the box is empty.
export default function ConversationSearch({
  onOpen,
  inputRef,
  bodyRef,
  bodyId,
  bodyClassName,
  children,
}: {
  // eslint-disable-next-line no-unused-vars -- names in a type, not variables
  onOpen: (conversationId: number, otherMember: OtherMember) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  bodyRef: React.Ref<HTMLDivElement>;
  bodyId?: string;
  bodyClassName: string;
  children: React.ReactNode;
}) {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!q.trim()) {
      setSearch(null);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api(`/api/conversations/search?q=${encodeURIComponent(q.trim())}`);
        if (res.ok) setSearch(await res.json());
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [q]);

  const open = (hit: UserHit) => {
    setQ("");
    onOpen(hit.conversationId, hit.otherMember);
  };

  const showSearch = q.trim().length > 0;
  const people = search?.users ?? [];
  const messages = search?.messages ?? [];
  const heading = "px-4 pb-1 pt-3 text-title font-bold";
  const none = "px-4 py-2 text-body text-textGray";

  return (
    <>
      <div className="shrink-0 px-4 py-2">
        <div className="flex items-center gap-3 rounded-full bg-inputGray px-4 py-2">
          <Image path="icons/explore.svg" alt="" w={16} h={16} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search messages or people"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full min-w-0 bg-transparent text-body outline-none placeholder:text-textGray"
          />
          {showSearch && (
            <button type="button" onClick={() => setQ("")} className="text-textGray hover:text-white" title="Clear">
              ✕
            </button>
          )}
        </div>
        {searching && <p className="mt-2 px-1 text-meta text-textGray">Searching…</p>}
      </div>

      <div ref={bodyRef} id={bodyId} className={bodyClassName}>
        {showSearch ? (
          <>
            <p className={heading}>People</p>
            {people.length === 0 ? (
              <p className={none}>No users found</p>
            ) : (
              people.map((u) => (
                <ConversationRow
                  key={`u-${u.conversationId}-${u.otherMember.id}`}
                  user={u.otherMember}
                  onClick={() => open(u)}
                />
              ))
            )}

            <p className={heading}>Messages</p>
            {messages.length === 0 ? (
              <p className={none}>No messages found</p>
            ) : (
              messages.map((m) => (
                <ConversationRow
                  key={`m-${m.conversationId}-${m.message.id}`}
                  user={m.otherMember}
                  time={shortTime(m.message.createdAt)}
                  preview={m.message.body || (m.message.mediaUrl ? "📎 Media" : "")}
                  onClick={() => open(m)}
                />
              ))
            )}
          </>
        ) : (
          children
        )}
      </div>
    </>
  );
}
