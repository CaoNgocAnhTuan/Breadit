"use client";

import { useEffect, useRef, useState } from "react";
import Image from "./Image";
import Video from "./Video";
import MediaViewer from "./MediaViewer";
import TypingDots from "./TypingDots";
import LoadError from "./LoadError";
import MessageComposer, { pastedFiles, type MessageComposerHandle } from "./MessageComposer";
import { useTypingIndicator } from "@/hooks/useTypingIndicator";
import { useMessages } from "@/hooks/useMessages";
import { registerOpen } from "@/lib/openConversations";
import { socket } from "@/socket";
import { useSession } from "@/providers/SessionProvider";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

const isVideo = (url: string) =>
  /\.(mp4|mov|webm|ogg)$/i.test(url) || url.includes("/video/upload/");

const resolveMedia = (url: string) =>
  url.startsWith("http") ? url : `${BACKEND_URL}/uploads/${url}`;

const timeLabel = (d: string) =>
  new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export type OtherUser = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
  lastReadAt?: string | null;
};

export type ChatPopupHandle = {
  conversationId: number;
  otherUser: OtherUser;
  minimized: boolean;
  unread: number;
};

type Props = {
  popup: ChatPopupHandle;
  onClose: () => void;
  onToggleMinimize: () => void;
  onRead: () => void;
};

export default function ChatPopup({
  popup,
  onClose,
  onToggleMinimize,
  onRead,
}: Props) {
  const session = useSession();
  const myId = session?.user.id;

  // Off while minimized: loading the messages also marks them as read on the server.
  const { data, isError, refetch } = useMessages(popup.conversationId, { enabled: !popup.minimized });
  const messages = data?.pages.slice().reverse().flatMap((p) => p.items) ?? [];
  const lastId = messages[messages.length - 1]?.id;

  const [selectedMedia, setSelectedMedia] = useState<{
    url: string;
    type: "image" | "video";
  } | null>(null);
  const [partnerReadAt, setPartnerReadAt] = useState<Date | null>(() =>
    popup.otherUser.lastReadAt ? new Date(popup.otherUser.lastReadAt) : null
  );

  const { partnerTyping, onKeystroke, onSent } = useTypingIndicator(
    popup.conversationId,
    session?.user.username ?? "",
  );

  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<MessageComposerHandle>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // listen for messageRead
  useEffect(() => {
    const readHandler = (payload: { conversationId: number; readerId: string }) => {
      if (payload.conversationId === popup.conversationId && payload.readerId === popup.otherUser.id) {
        setPartnerReadAt(new Date());
      }
    };
    socket.on("messageRead", readHandler);
    return () => { socket.off("messageRead", readHandler); };
  }, [popup.conversationId, popup.otherUser.id]);

  // While the popup is open, new messages in it are read at once.
  useEffect(() => {
    if (popup.minimized) return;
    return registerOpen(popup.conversationId);
  }, [popup.minimized, popup.conversationId]);

  // mark as read when expanded
  useEffect(() => {
    if (!popup.minimized) onRead();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup.minimized]);

  // scroll to bottom when expanded and for each new message
  useEffect(() => {
    if (!popup.minimized) bottomRef.current?.scrollIntoView();
  }, [popup.minimized, lastId]);

  // scroll to bottom when partner typing dots appear
  useEffect(() => {
    if (partnerTyping && !popup.minimized) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerTyping]);

  // paste
  useEffect(() => {
    const el = containerRef.current;
    if (!el || popup.minimized) return;
    const handler = (e: ClipboardEvent) => {
      const files = pastedFiles(e.clipboardData);
      if (files.length) {
        e.preventDefault();
        composerRef.current?.addFiles(files);
      }
    };
    el.addEventListener("paste", handler);
    return () => el.removeEventListener("paste", handler);
  }, [popup.minimized]);

  return (
    <div
      ref={containerRef}
      className="flex flex-col w-[320px] rounded-t-2xl shadow-2xl border border-borderGray bg-black overflow-hidden"
      style={{ maxHeight: popup.minimized ? "52px" : "440px" }}
    >
      {/* ── header ── */}
      {/* Two sibling buttons: the toggle covers the whole header, and close sits on top of it. */}
      <div className="relative shrink-0 hover:bg-[#181818] transition-colors">
        <button
          type="button"
          onClick={onToggleMinimize}
          aria-expanded={!popup.minimized}
          title={popup.minimized ? "Expand chat" : "Minimize chat"}
          className="flex items-center gap-2 pl-3 pr-[38px] py-3 cursor-pointer w-full text-left"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
              <Image
                path={popup.otherUser.img || "general/noAvatar.png"}
                alt=""
                w={32}
                h={32}
                tr={true}
              />
            </div>
            {popup.minimized && popup.unread > 0 && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-iconBlue rounded-full flex items-center justify-center text-[10px] font-bold">
                {popup.unread > 9 ? "9+" : popup.unread}
              </div>
            )}
          </div>
          <span className="font-semibold text-sm flex-1 truncate">
            {popup.otherUser.displayName || popup.otherUser.username}
          </span>
          {popup.minimized ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-textGray shrink-0">
              <path d="M18 15l-6-6-6 6" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-textGray shrink-0">
              <path d="M6 9l6 6 6-6" />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex p-0.5 rounded-full hover:bg-gray-700 text-textGray"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* ── messages ── */}
      {!popup.minimized && (
        <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1 min-h-0">
          {!data &&
            (isError ? (
              <LoadError onRetry={() => refetch()} />
            ) : (
              <p className="text-textGray text-xs text-center py-4">Loading…</p>
            ))}
          {data && messages.length === 0 && (
            <p className="text-textGray text-xs text-center py-4">
              No messages yet. Say hi!
            </p>
          )}
          {messages.map((msg, i) => {
            const isMe = msg.senderId === myId;
            const prev = messages[i - 1];
            const isFirst = !prev || prev.senderId !== msg.senderId;
            const isVid = msg.mediaUrl ? isVideo(msg.mediaUrl) : false;
            const isLastRead =
              partnerReadAt &&
              isMe &&
              msg.id ===
                messages
                  .filter(
                    (m) => m.senderId === myId && new Date(m.createdAt).getTime() <= partnerReadAt.getTime()
                  )
                  .pop()?.id;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-1.5 ${isMe ? "flex-row-reverse" : "flex-row"} ${isFirst ? "mt-2" : "mt-0.5"}`}
              >
                {!isMe && (
                  <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 mb-0.5">
                    {isFirst ? (
                      <Image
                        path={popup.otherUser.img || "general/noAvatar.png"}
                        alt=""
                        w={24}
                        h={24}
                        tr={true}
                      />
                    ) : (
                      <div className="w-6 h-6" />
                    )}
                  </div>
                )}
                <div className={`flex flex-col gap-0.5 max-w-[75%] ${isMe ? "items-end" : "items-start"}`}>
                  {msg.mediaUrl && (
                    <div className="rounded-xl overflow-hidden max-w-[200px]">
                      {isVid ? (
                        <Video path={msg.mediaUrl} className="w-full max-h-40 object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveMedia(msg.mediaUrl)}
                          alt="media"
                          className="w-full max-h-40 object-cover cursor-pointer hover:opacity-90"
                          onClick={() => setSelectedMedia({ url: msg.mediaUrl!, type: "image" })}
                        />
                      )}
                    </div>
                  )}
                  {msg.body && (
                    <div
                      className={`px-3 py-1.5 rounded-2xl text-sm break-words leading-5 ${
                        isMe
                          ? "bg-iconBlue text-white rounded-br-sm"
                          : "bg-[#2f3336] text-white rounded-bl-sm"
                      }`}
                    >
                      {msg.body}
                    </div>
                  )}
                  {(!messages[i + 1] || messages[i + 1].senderId !== msg.senderId) && !isMe && (
                    <span className="text-[10px] text-textGray px-1">
                      {timeLabel(msg.createdAt)}
                    </span>
                  )}
                  {isLastRead && (
                    <span className="text-[10px] text-textGray px-1">
                      Seen {timeLabel(partnerReadAt.toISOString())}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {partnerTyping && (
            <TypingDots avatarPath={popup.otherUser.img} size="sm" />
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Hidden, not removed, while minimized: the text that was typed must stay. */}
      <div hidden={popup.minimized} className="shrink-0">
        <MessageComposer
          ref={composerRef}
          conversationId={popup.conversationId}
          variant="popup"
          onTyping={onKeystroke}
          onSent={onSent}
        />
      </div>
      {selectedMedia && (
        <MediaViewer
          url={selectedMedia.url}
          type={selectedMedia.type}
          onClose={() => setSelectedMedia(null)}
        />
      )}
    </div>
  );
}
