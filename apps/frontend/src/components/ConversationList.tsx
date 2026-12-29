"use client";

import { useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import Image from "./Image";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import NewConversationModal from "./NewConversationModal";
import { fetchConversations, type ConversationsPage } from "@/lib/messageCache";

type Props = {
  // Missing when the server could not load the list: then the browser loads it.
  initialData?: ConversationsPage;
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

const ConversationList = ({ initialData }: Props) => {
  const router = useRouter();
  const params = useParams();
  const [showModal, setShowModal] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } = useInfiniteQuery({
    queryKey: ["conversations"],
    queryFn: ({ pageParam }) => fetchConversations(pageParam as number | undefined),
    initialPageParam: undefined as number | undefined,
    initialData: initialData && { pages: [initialData], pageParams: [undefined] },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const allConversations = data?.pages.flatMap((p) => p.items) ?? [];

  // The thread marks the conversation as read when it opens.
  const openConversation = (id: number) => router.push(`/messages/${id}`);

  const activeId = params?.conversationId ? Number(params.conversationId) : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-borderGray">
        <h1 className="font-bold text-xl">Messages</h1>
        <button
          onClick={() => setShowModal(true)}
          className="p-2 rounded-full hover:bg-[#181818]"
          title="New message"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      <div ref={scrollRef} id="conversation-scroll" className="flex-1 overflow-y-auto">
        <InfiniteList
          hasMore={!!hasNextPage}
          isLoading={isFetching}
          isError={isFetchNextPageError}
          onLoadMore={() => fetchNextPage()}
          root={scrollRef}
        >
          {!data ? (
            isError ? (
              <LoadError onRetry={() => refetch()} />
            ) : (
              <p className="text-center text-textGray text-sm py-8">Loading…</p>
            )
          ) : allConversations.length === 0 ? (
            <p className="text-center text-textGray text-sm py-8 px-4">
              No conversations yet
            </p>
          ) : (
            allConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => openConversation(conv.id)}
                className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-[#181818] text-left border-b border-borderGray/30 ${
                  activeId === conv.id ? "bg-[#181818]" : ""
                }`}
              >
                <div className="w-12 h-12 relative rounded-full overflow-hidden shrink-0">
                  <Image
                    path={conv.otherMember.img || "general/noAvatar.png"}
                    alt=""  
                    fill
                    className="object-cover object-center"
                    tr={true}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-sm truncate">
                      {conv.otherMember.displayName || conv.otherMember.username}
                    </span>
                    <span className="text-textGray text-xs shrink-0" suppressHydrationWarning>
                      {conv.lastMessage ? timeAgo(conv.lastMessage.createdAt) : ""}
                    </span>
                  </div>
                  <p className="text-textGray text-xs truncate">
                    @{conv.otherMember.username}
                  </p>
                  {conv.lastMessage && (
                    <p className={`text-sm truncate mt-0.5 ${conv.unreadCount > 0 ? "font-semibold text-white" : "text-textGray"}`}>
                      {conv.lastMessage.body || (conv.lastMessage.mediaUrl ? "📎 Media" : "")}
                    </p>
                  )}
                </div>
                {conv.unreadCount > 0 && (
                  <div className="w-5 h-5 bg-iconBlue rounded-full flex items-center justify-center text-xs shrink-0 mt-1">
                    {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                  </div>
                )}
              </button>
            ))
          )}
        </InfiniteList>
      </div>

      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}
    </div>
  );
};

export default ConversationList;
