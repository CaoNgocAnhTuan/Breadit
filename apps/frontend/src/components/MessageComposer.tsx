"use client";

import { useEffect, useImperativeHandle, useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, apiMultipart, jsonOrThrow } from "@/lib/api";
import { appendMessage, updateConversationLists } from "@/lib/messageCache";
import type { MessageItem } from "@breadit/shared";

export type MessageComposerHandle = {
  addFiles: React.Dispatch<FileList | File[]>;
};

type PendingFile = { file: File; preview: string };

type Props = {
  ref?: React.Ref<MessageComposerHandle>;
  conversationId: number;
  variant: "page" | "popup";
  onTyping: () => void;
  onSent: () => void;
};

/** The files in a paste, for the thread and the popup to hand to the box. */
export const pastedFiles = (data: DataTransfer | null) =>
  Array.from(data?.items ?? [])
    .map((item) => (item.kind === "file" ? item.getAsFile() : null))
    .filter((f): f is File => f !== null);

// The text, the files and the send code of one chat. It has its own state, so typing
// draws only this box again and not the whole thread.
export default function MessageComposer({ ref, conversationId, variant, onTyping, onSent }: Props) {
  const queryClient = useQueryClient();
  const page = variant === "page";

  const [body, setBody] = useState("");
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // State is too late to stop a second key press: the ref changes at once.
  const sendingRef = useRef(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/"),
    );
    if (!arr.length) return;
    setPending((prev) => [
      ...prev,
      ...arr.map((f) => ({ file: f, preview: URL.createObjectURL(f) })),
    ]);
  }, []);
  useImperativeHandle(ref, () => ({ addFiles }), [addFiles]);

  const removeFile = (item: PendingFile) => {
    URL.revokeObjectURL(item.preview);
    setPending((prev) => prev.filter((p) => p !== item));
    setFailed(false);
  };

  // Free the preview pictures that are still in the box when it goes away.
  const pendingRef = useRef(pending);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  // An empty box goes back to one line.
  useEffect(() => {
    if (!body && textRef.current) textRef.current.style.height = "";
  }, [body]);

  const post = async (data: { body: string } | { mediaUrl: string }) => {
    const message = await jsonOrThrow<MessageItem>(
      await api(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    );
    // The server tells only the other side, so this box writes its own message.
    appendMessage(queryClient, conversationId, message);
    updateConversationLists(queryClient, { conversationId, message }, true)();
  };

  // Each part leaves the box only when the server has it. What was not sent stays.
  const send = async () => {
    const typed = body;
    const text = typed.trim();
    if ((!text && pending.length === 0) || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setFailed(false);
    onSent();

    try {
      if (text) await post({ body: text });
      // Keep what was typed while the request ran.
      setBody((now) => (now.startsWith(typed) ? now.slice(typed.length) : now));

      // Each file is its own message.
      for (const item of pending) {
        const form = new FormData();
        form.append("file", item.file);
        const { filename } = await jsonOrThrow<{ filename: string }>(
          await apiMultipart("/api/uploads", form),
        );
        await post({ mediaUrl: filename });
        URL.revokeObjectURL(item.preview);
        setPending((now) => now.filter((p) => p !== item));
      }
    } catch {
      setFailed(true);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Shift + Enter is a new line. Enter alone, or with ⌘ or Ctrl, sends.
    if (e.key !== "Enter" || e.shiftKey) return;
    // This Enter ends a word that is still being typed (Vietnamese and others).
    // Safari tells it only by keyCode 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    void send();
  };

  const canSend = (body.trim().length > 0 || pending.length > 0) && !sending;

  return (
    <>
      {/* ── file previews ── */}
      {pending.length > 0 && (
        <div className={page ? "px-4 pt-3 border-t border-borderGray/50 shrink-0" : "px-3 pt-2 shrink-0"}>
          <div className={`flex flex-wrap ${page ? "gap-2" : "gap-1.5"}`}>
            {pending.map((p) => {
              const thumb = `object-cover border border-borderGray ${page ? "w-20 h-20 rounded-xl" : "w-14 h-14 rounded-lg"}`;
              return (
                <div key={p.preview} className="relative group">
                  {p.file.type.startsWith("video/") ? (
                    <video src={p.preview} className={thumb} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.preview} alt="preview" className={thumb} />
                  )}
                  <button
                    onClick={() => removeFile(p)}
                    disabled={sending}
                    aria-label="Remove file"
                    className={`absolute bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-500 opacity-0 group-hover:opacity-100 transition-opacity ${
                      page ? "-top-1.5 -right-1.5 w-5 h-5 text-xs" : "-top-1 -right-1 w-4 h-4 text-[10px]"
                    }`}
                  >
                    ✕
                  </button>
                  {page && p.file.type.startsWith("video/") && (
                    <div className="absolute bottom-1 left-1 bg-black/60 rounded px-1 text-[10px]">▶</div>
                  )}
                </div>
              );
            })}
            {page && (
              <button
                onClick={() => fileRef.current?.click()}
                className="w-20 h-20 rounded-xl border border-dashed border-borderGray flex items-center justify-center text-textGray hover:border-iconBlue hover:text-iconBlue transition-colors text-2xl"
              >
                +
              </button>
            )}
          </div>
        </div>
      )}

      {failed && (
        <p role="alert" className={`text-red-400 text-xs pt-2 shrink-0 ${page ? "px-4" : "px-3"}`}>
          Could not send. Try again.
        </p>
      )}

      {/* ── input bar ── */}
      <div
        className={`flex items-end shrink-0 border-t ${
          page ? "px-4 py-3 gap-3 border-borderGray" : "px-3 py-2 gap-2 border-borderGray/50"
        }`}
      >
        <button
          onClick={() => fileRef.current?.click()}
          className={
            page
              ? "p-2 rounded-full hover:bg-[#181818] shrink-0 text-textGray hover:text-white transition-colors"
              : "p-1 rounded-full hover:bg-[#181818] text-textGray shrink-0"
          }
          title={page ? "Attach media (or paste)" : "Attach (or paste)"}
        >
          <svg width={page ? 20 : 18} height={page ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div className={`flex-1 min-w-0 bg-[#2f3336] rounded-2xl ${page ? "px-4 py-2" : "px-3 py-1.5"}`}>
          <textarea
            ref={textRef}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setFailed(false);
              onTyping();
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, page ? 120 : 80) + "px";
            }}
            onKeyDown={onKeyDown}
            placeholder={
              page
                ? pending.length ? "Add a caption…" : "Start a new message"
                : pending.length ? "Add caption…" : "Aa"
            }
            rows={1}
            className="block w-full bg-transparent outline-none resize-none text-sm overflow-hidden leading-5"
            style={{ minHeight: "20px", maxHeight: page ? "120px" : "80px" }}
          />
        </div>

        <button
          onClick={() => void send()}
          disabled={!canSend}
          aria-label="Send"
          title="Send (Enter)"
          className={`rounded-full bg-iconBlue disabled:opacity-40 shrink-0 ${
            page ? "p-2.5 hover:bg-blue-500 transition-colors" : "p-1.5"
          }`}
        >
          {sending ? (
            <svg width={page ? 18 : 16} height={page ? 18 : 16} viewBox="0 0 24 24" className="animate-spin" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a10 10 0 1 0 10 10" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width={page ? 18 : 16} height={page ? 18 : 16} viewBox="0 0 24 24" fill="currentColor">
              <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
            </svg>
          )}
        </button>
      </div>

      {/* hint text */}
      {page && pending.length === 0 && (
        <p className="text-center text-textGray text-[11px] pb-1">
          Enter to send · Shift+Enter for a new line · Paste or drag images/videos
        </p>
      )}
    </>
  );
}
