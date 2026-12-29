"use client";

import { useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import NewConversationModal from "./NewConversationModal";
import PageHeader from "./PageHeader";
import ConversationRow from "./ConversationRow";
import ConversationSearch from "./ConversationSearch";
import { shortTime } from "@/lib/format";
import { fetchConversations, type ConversationsPage } from "@/lib/messageCache";

type Props = {
  // Missing when the server could not load the list: then the browser loads it.
  initialData?: ConversationsPage;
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
      <PageHeader title="Messages">
        <button
          onClick={() => setShowModal(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10"
          title="New message"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </PageHeader>

      <ConversationSearch
        onOpen={openConversation}
        bodyRef={scrollRef}
        bodyId="conversation-scroll"
        bodyClassName="flex-1 overflow-y-auto"
      >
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
              <p className="py-8 text-center text-body text-textGray">Loading…</p>
            )
          ) : allConversations.length === 0 ? (
            <p className="px-4 py-8 text-center text-body text-textGray">
              No conversations yet
            </p>
          ) : (
            allConversations.map((conv) => (
              <ConversationRow
                key={conv.id}
                user={conv.otherMember}
                time={conv.lastMessage ? shortTime(conv.lastMessage.createdAt) : undefined}
                preview={conv.lastMessage ? conv.lastMessage.body || (conv.lastMessage.mediaUrl ? "📎 Media" : "") : undefined}
                unread={conv.unreadCount}
                active={activeId === conv.id}
                onClick={() => openConversation(conv.id)}
              />
            ))
          )}
        </InfiniteList>
      </ConversationSearch>

      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}
    </div>
  );
};

export default ConversationList;
