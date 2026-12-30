"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import Image from "./Image";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import NewConversationModal from "./NewConversationModal";
import ConversationRow, { type OtherMember } from "./ConversationRow";
import ConversationSearch from "./ConversationSearch";
import { shortTime } from "@/lib/format";
import { fetchConversations } from "@/lib/messageCache";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function ChatDrawer({ open, onClose }: Props) {
  const [showModal, setShowModal] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } =
    useInfiniteQuery({
      // V1: not the key of ConversationList (it has server initialData), so the two lists do not share one entry.
      queryKey: ["conversations", "drawer"],
      queryFn: ({ pageParam }) =>
        fetchConversations(pageParam as number | undefined),
      initialPageParam: undefined as number | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      enabled: open,
    });

  const conversations = useMemo(
    () => data?.pages.flatMap((p) => p.items) ?? [],
    [data],
  );

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    // While the "New message" window is open, Esc is for that window.
    const onEsc = (e: KeyboardEvent) => {
      // Esc closes only what is on top: an open menu comes first.
      if (e.key === "Escape" && !showModal && !document.querySelector(":popover-open")) onClose();
    };

    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("keydown", onEsc);
    };
  }, [open, onClose, showModal]);

  const openPopup = (conversationId: number, otherMember: OtherMember) => {
    window.dispatchEvent(
      new CustomEvent("open-chat-popup", {
        detail: { conversationId, senderHint: otherMember },
      }),
    );
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70]">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close chat drawer"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div
        ref={panelRef}
        className="fixed bottom-20 right-4 lg:right-8 w-[360px] max-w-[calc(100vw-32px)] max-h-[calc(100dvh-6rem)] flex flex-col bg-black border border-borderGray rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-[53px] shrink-0 items-center gap-2 border-b border-borderGray px-4">
          <div className="min-w-0">
            <p className="text-title font-bold">Chat</p>
            <p className="text-meta text-textGray">All</p>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="p-2 rounded-full hover:bg-white/10 text-textGray hover:text-white transition-colors"
              title="New message"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-textGray hover:text-white transition-colors"
              title="Close"
            >
              <Image path="icons/close.svg" alt="close" w={18} h={18} />
            </button>
          </div>
        </div>

        <ConversationSearch
          onOpen={openPopup}
          inputRef={inputRef}
          bodyRef={bodyRef}
          bodyClassName="min-h-0 max-h-[520px] overflow-y-auto"
        >
          {!data ? (
            isError ? (
              <LoadError onRetry={() => refetch()} />
            ) : (
              <p className="px-4 py-6 text-center text-body text-textGray">
                Loading…
              </p>
            )
          ) : conversations.length === 0 ? (
            <p className="px-4 py-6 text-center text-body text-textGray">
              No conversations yet
            </p>
          ) : (
            <InfiniteList
              hasMore={!!hasNextPage}
              isLoading={isFetching}
              isError={isFetchNextPageError}
              onLoadMore={() => fetchNextPage()}
              root={bodyRef}
            >
              {conversations.map((conv) => (
                <ConversationRow
                  key={conv.id}
                  user={conv.otherMember}
                  time={conv.lastMessage ? shortTime(conv.lastMessage.createdAt) : undefined}
                  preview={conv.lastMessage ? conv.lastMessage.body || (conv.lastMessage.mediaUrl ? "📎 Media" : "") : undefined}
                  unread={conv.unreadCount}
                  onClick={() => openPopup(conv.id, conv.otherMember)}
                />
              ))}
            </InfiniteList>
          )}
        </ConversationSearch>
      </div>

      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
