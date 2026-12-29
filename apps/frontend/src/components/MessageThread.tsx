"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Image from "./Image";
import Video from "./Video";
import MediaViewer from "./MediaViewer";
import TypingDots from "./TypingDots";
import MessageComposer, { pastedFiles, type MessageComposerHandle } from "./MessageComposer";
import LocalTime from "./LocalTime";
import { useTypingIndicator } from "@/hooks/useTypingIndicator";
import { useMessages } from "@/hooks/useMessages";
import { socket } from "@/socket";
import { markConversationRead, type MessagesPage } from "@/lib/messageCache";
import { registerOpen } from "@/lib/openConversations";
import { useSession } from "@/providers/SessionProvider";
import type { MessageItem } from "@breadit/shared";

type OtherUser = { id: string; username: string; displayName: string | null; img: string | null; lastReadAt?: string | null; };
type Props = { conversationId: number; initialData: MessagesPage; otherUser: OtherUser };

const isVideo = (url: string) =>
  /\.(mp4|mov|webm|ogg)$/i.test(url) || url.includes("/video/upload/");

// ── main component ──────────────────────────────────────────────────────────
const MessageThread = ({ conversationId, initialData, otherUser }: Props) => {
  const router = useRouter();
  const session = useSession();
  const queryClient = useQueryClient();

  const [dragging, setDragging] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{
    url: string;
    type: "image" | "video";
  } | null>(null);

  const [partnerReadAt, setPartnerReadAt] = useState<Date | null>(() =>
    otherUser.lastReadAt ? new Date(otherUser.lastReadAt) : null
  );

  const { partnerTyping, onKeystroke, onSent } = useTypingIndicator(
    conversationId,
    session?.user.username ?? "",
  );

  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<MessageComposerHandle>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const didScrollRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data, hasNextPage, fetchNextPage } = useMessages(conversationId, { initialData });

  const allMessages = data?.pages.slice().reverse().flatMap((p) => p.items) ?? [];
  const lastId = allMessages[allMessages.length - 1]?.id;

  // scroll to the bottom: at once on first load, then for each new message
  useEffect(() => {
    if (lastId === undefined) return;
    bottomRef.current?.scrollIntoView({ behavior: didScrollRef.current ? "smooth" : "auto" });
    didScrollRef.current = true;
  }, [lastId]);

  // scroll to bottom when partner typing indicator appears
  useEffect(() => {
    if (partnerTyping) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [partnerTyping]);

  // While the thread is on screen, new messages in it are read at once.
  useEffect(() => {
    const close = registerOpen(conversationId);
    void markConversationRead(queryClient, conversationId);
    return close;
  }, [conversationId, queryClient]);

  useEffect(() => {
    const readHandler = (payload: { conversationId: number; readerId: string }) => {
      if (payload.conversationId === conversationId && payload.readerId === otherUser.id) {
        setPartnerReadAt(new Date());
      }
    };

    socket.on("messageRead", readHandler);
    return () => { socket.off("messageRead", readHandler); };
  }, [conversationId, otherUser.id]);

  // paste anywhere in the thread, so the user doesn't have to focus the text box
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = pastedFiles(e.clipboardData);
      if (files.length) {
        e.preventDefault();
        composerRef.current?.addFiles(files);
      }
    };
    el.addEventListener("paste", onPaste);
    return () => el.removeEventListener("paste", onPaste);
  }, []);

  // ── drag & drop ─────────────────────────────────────────────────────────
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    composerRef.current?.addFiles(e.dataTransfer.files);
  };

  const onScroll = () => {
    if (!scrollRef.current || !hasNextPage) return;
    if (scrollRef.current.scrollTop === 0) {
      const prevH = scrollRef.current.scrollHeight;
      fetchNextPage().then(() => {
        if (scrollRef.current)
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight - prevH;
      });
    }
  };

  const myId = session?.user.id;
  // The one message that gets "Seen": my newest one that the partner has read.
  const seenId = partnerReadAt
    ? allMessages.findLast(
        (m) => m.senderId === myId && new Date(m.createdAt).getTime() <= partnerReadAt.getTime(),
      )?.id
    : undefined;

  // ── grouped messages (consecutive same sender = no repeat avatar) ───────
  type GroupedMsg = MessageItem & { showAvatar: boolean; isFirst: boolean };
  const grouped: GroupedMsg[] = allMessages.map((msg, i) => {
    const next = allMessages[i + 1];
    const prev = allMessages[i - 1];
    return {
      ...msg,
      showAvatar: msg.senderId !== myId && (!next || next.senderId !== msg.senderId),
      isFirst: !prev || prev.senderId !== msg.senderId,
    };
  });

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full outline-none"
      tabIndex={-1}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* ── drag overlay ── */}
      {dragging && (
        <div className="absolute inset-0 z-50 bg-iconBlue/20 border-2 border-dashed border-iconBlue rounded-lg flex items-center justify-center pointer-events-none">
          <p className="text-iconBlue font-semibold text-lg">Drop files here</p>
        </div>
      )}

      {/* ── header ── */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-borderGray shrink-0">
        <button
          onClick={() => router.push("/messages")}
          className="p-1 rounded-full hover:bg-[#181818] lg:hidden"
        >
          ←
        </button>
        <div className="w-10 h-10 relative rounded-full overflow-hidden shrink-0">
          <Image path={otherUser.img || "general/noAvatar.png"} alt="" fill className="object-cover object-center" tr={true} />
        </div>
        <div>
          <p className="font-semibold">{otherUser.displayName || otherUser.username}</p>
          <p className="text-textGray text-xs">@{otherUser.username}</p>
        </div>
        <div className="ml-auto">
          <button
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("open-chat-popup", {
                  detail: {
                    conversationId,
                    senderHint: otherUser,
                  },
                })
              );
              router.push("/");
            }}
            className="p-2 rounded-full hover:bg-[#181818] text-textGray hover:text-white"
            title="Pop out chat"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── messages ── */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1"
      >
        {hasNextPage && (
          <button
            onClick={() => {
              const prevH = scrollRef.current?.scrollHeight ?? 0;
              fetchNextPage().then(() => {
                if (scrollRef.current)
                  scrollRef.current.scrollTop = scrollRef.current.scrollHeight - prevH;
              });
            }}
            className="text-iconBlue text-sm text-center py-2 hover:underline"
          >
            Load older messages
          </button>
        )}

        {grouped.map((msg) => {
          const isMe = msg.senderId === myId;
          const isVid = msg.mediaUrl ? isVideo(msg.mediaUrl) : false;
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"} ${
                msg.isFirst ? "mt-3" : "mt-0.5"
              }`}
            >
              {/* other user avatar slot */}
              {!isMe && (
                <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 mb-0.5">
                  {msg.showAvatar ? (
                    <Image
                      path={otherUser.img || "general/noAvatar.png"}
                      alt=""
                      w={28}
                      h={28}
                      tr={true}
                    />
                  ) : (
                    <div className="w-7 h-7" />
                  )}
                </div>
              )}

              <div className={`flex flex-col gap-0.5 max-w-[65%] ${isMe ? "items-end" : "items-start"}`}>
                {msg.mediaUrl && (
                  <div className="rounded-2xl overflow-hidden max-w-[280px]">
                    {isVid ? (
                      <Video path={msg.mediaUrl} className="w-full max-h-64 object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={
                          msg.mediaUrl.startsWith("http")
                            ? msg.mediaUrl
                            : `${process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000"}/uploads/${msg.mediaUrl}`
                        }
                        alt="media"
                        className="w-full max-h-64 object-cover cursor-pointer hover:opacity-90"
                        onClick={() => setSelectedMedia({ url: msg.mediaUrl!, type: "image" })}
                      />
                    )}
                  </div>
                )}
                {msg.body && (
                  <div
                    className={`px-4 py-2 rounded-2xl text-sm break-words ${
                      isMe
                        ? "bg-iconBlue text-white rounded-br-sm"
                        : "bg-[#2f3336] text-white rounded-bl-sm"
                    }`}
                  >
                    {msg.body}
                  </div>
                )}
                {msg.showAvatar && !isMe && (
                  <span className="text-[11px] text-textGray px-1">
                    <LocalTime date={msg.createdAt} />
                  </span>
                )}
                {partnerReadAt && msg.id === seenId && (
                  <span className="text-[11px] text-textGray px-1">
                    Seen <LocalTime date={partnerReadAt.toISOString()} />
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {partnerTyping && (
          <TypingDots avatarPath={otherUser.img} size="md" />
        )}
        <div ref={bottomRef} />
      </div>

      <MessageComposer
        ref={composerRef}
        conversationId={conversationId}
        variant="page"
        onTyping={onKeystroke}
        onSent={onSent}
      />

      {selectedMedia && (
        <MediaViewer
          url={selectedMedia.url}
          type={selectedMedia.type}
          onClose={() => setSelectedMedia(null)}
        />
      )}
    </div>
  );
};

export default MessageThread;
