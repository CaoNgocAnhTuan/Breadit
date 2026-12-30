"use client";

import { useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Editor } from "@tiptap/core";
import Avatar from "./Avatar";
import FormatBar from "./FormatBar";
import Image from "./Image";
import ImageEditor from "./ImageEditor";
import PostEditor, { type PostEditorHandle } from "./PostEditor";
import Window from "./Window";
import { useSession } from "@/providers/SessionProvider";
import { apiMultipart } from "@/lib/api";
import { POST_MAX } from "@/lib/postText";
import { buttonClass } from "@/lib/ui";

const MAX_ATTACHMENTS = 10;
const FILE_BUTTON = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-iconBlue/10";

type Media = { file: File; preview: string };
type Settings = { type: "original" | "wide" | "square"; sensitive: boolean };

// The window "New post": text with format, pictures and videos. It asks before a text or a file is lost.
// It is loaded when it opens (ComposeBox, the compose pages): the editor is not part of any page.
export default function ComposeWindow({
  community,
  onClose,
}: {
  // The community that the post goes to.
  community?: { id: number; name: string };
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [mediaList, setMediaList] = useState<Media[]>([]);
  // The picture whose settings are open.
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [settings, setSettings] = useState<Settings>({ type: "original", sensitive: false });
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const postEditor = useRef<PostEditorHandle>(null);
  const pictures = useRef<HTMLInputElement>(null);
  const videos = useRef<HTMLInputElement>(null);
  // Set at once, so two fast clicks on Post send one post.
  const sending = useRef(false);

  const user = useSession()?.user;
  const router = useRouter();
  const queryClient = useQueryClient();

  // The previews go with the window.
  const previews = useRef(mediaList);
  useEffect(() => {
    previews.current = mediaList;
  }, [mediaList]);
  useEffect(() => () => previews.current.forEach((m) => URL.revokeObjectURL(m.preview)), []);

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      const desc = postEditor.current?.getText();
      if (desc) formData.append("desc", desc);
      formData.append("imgType", settings.type);
      if (settings.sensitive) formData.append("isSensitive", "true");
      if (community) formData.append("communityId", community.id.toString());
      mediaList.forEach(({ file }) => formData.append("file", file));

      const res = await apiMultipart("/api/posts", formData);
      if (!res.ok) {
        let detail = "";
        try {
          const data = await res.json();
          detail = data?.message ?? "";
        } catch {}
        throw new Error(`${res.status}${detail ? `: ${detail}` : ""}`);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
    onError: (err: Error) => {
      sending.current = false;
      if (err.message.startsWith("401")) {
        router.push("/sign-in");
      } else if (err.message.startsWith("403")) {
        setError("Please verify your email before posting.");
      } else if (err.message.startsWith("413")) {
        setError("File too large (max 500 MB).");
      } else if (err.message.includes("FST_REQ_FILES_LIMIT") || err.message.includes("files limit")) {
        setError(`Too many files (max ${MAX_ATTACHMENTS}).`);
      } else if (err.name === "AbortError") {
        setError("Upload timed out. Try a smaller file or check your connection.");
      } else {
        setError(`Post failed: ${err.message}`);
      }
    },
  });

  // Counted as the backend counts: an emoji is one, and the marks of the format count too.
  const left = POST_MAX - [...text].length;
  const canPost = !mutation.isPending && left >= 0 && (text !== "" || mediaList.length > 0);

  const post = () => {
    if (!canPost || sending.current) return;
    if (!user) {
      router.push("/sign-in");
      return;
    }
    if (!user.emailVerified) {
      setError("Please verify your email before posting.");
      return;
    }
    sending.current = true;
    // Given here, not to useMutation: it does not run if the window has gone meanwhile (the Back button),
    // and closing twice would go back two pages.
    mutation.mutate(undefined, { onSuccess: onClose });
  };

  // Esc and the close button. A window that is sending stays until the answer comes.
  const leave = () => {
    if (mutation.isPending) return false;
    if (mediaList.length === 0 && (postEditor.current?.isEmpty() ?? true)) return onClose();
    setAsking(true);
    return false;
  };

  // "Keep editing": back to the text. Alone, the browser can put the focus on the close button.
  const keep = () => {
    setAsking(false);
    editor?.commands.focus();
  };

  const addFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;
    const free = MAX_ATTACHMENTS - mediaList.length;
    setError(selected.length > free ? `You can attach up to ${MAX_ATTACHMENTS} files.` : null);
    const added = selected.slice(0, free).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setMediaList((prev) => [...prev, ...added]);
  };

  const removeMedia = (idx: number) => {
    URL.revokeObjectURL(mediaList[idx].preview);
    setMediaList((prev) => prev.filter((_, i) => i !== idx));
  };

  const footer = (
    <>
      {error && (
        <p role="alert" className="pb-2 text-meta text-red-300">
          {error}
        </p>
      )}
      {/* One row, or two on a narrow screen. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <input ref={pictures} type="file" accept="image/*" multiple hidden onChange={addFiles} />
        <input ref={videos} type="file" accept="video/*" multiple hidden onChange={addFiles} />
        <div className="-ml-2 flex">
          <button type="button" aria-label="Add pictures" title="Add pictures" onClick={() => pictures.current?.click()} className={FILE_BUTTON}>
            <Image path="icons/image.svg" alt="" w={20} h={20} />
          </button>
          <button type="button" aria-label="Add videos" title="Add videos" onClick={() => videos.current?.click()} className={FILE_BUTTON}>
            <Image path="icons/video.svg" alt="" w={20} h={20} />
          </button>
        </div>
        <FormatBar editor={editor} />
        <div className="ml-auto flex items-center gap-3">
          <span className={`text-meta tabular-nums ${left < 0 ? "text-red-400" : "text-textGray"}`}>
            {left}
            <span className="sr-only"> characters left</span>
          </span>
          <button type="button" onClick={post} disabled={!canPost} className={buttonClass("white", 36)}>
            {mutation.isPending ? "Posting" : "Post"}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      <Window title="New post" onClose={leave} footer={footer}>
        <div className="flex gap-2 px-4 pb-3 pt-1">
          <Avatar img={user?.img} size={40} />
          <div className="min-w-0 flex-1 break-words">
            {community && <p className="truncate text-meta text-textGray">Posting in {community.name}</p>}
            <div className="py-2">
              <PostEditor ref={postEditor} onChange={setText} onSend={post} onEditor={setEditor} />
            </div>
            {mediaList.length > 0 && (
              <div className={`mt-2 grid gap-2 ${mediaList.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                {mediaList.map((m, idx) => {
                  const isPicture = m.file.type.startsWith("image");
                  return (
                    <div key={m.preview} className="relative overflow-hidden rounded-xl">
                      {isPicture ? (
                        <NextImage src={m.preview} alt="" width={600} height={600} className="h-full w-full object-cover" />
                      ) : (
                        <video src={m.preview} controls className="h-full w-full object-cover" />
                      )}
                      {isPicture && (
                        <button
                          type="button"
                          onClick={() => setEditingIdx(idx)}
                          className="absolute left-2 top-2 rounded-full bg-black/70 px-4 py-1 text-body font-bold"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={isPicture ? "Remove picture" : "Remove video"}
                        onClick={() => removeMedia(idx)}
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70"
                      >
                        <Image path="icons/close.svg" alt="" w={16} h={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Window>

      {editingIdx !== null && mediaList[editingIdx] && (
        <ImageEditor
          onClose={() => setEditingIdx(null)}
          previewURL={mediaList[editingIdx].preview}
          settings={settings}
          setSettings={setSettings}
        />
      )}
      {asking && (
        <Window title="Discard this post?" size="sm" onClose={keep} closeOnBackdrop>
          <div className="flex justify-end gap-2 px-4 pb-4">
            <button type="button" data-autofocus onClick={keep} className={buttonClass("border", 36)}>
              Keep editing
            </button>
            <button type="button" onClick={onClose} className={buttonClass("white", 36)}>
              Discard
            </button>
          </div>
        </Window>
      )}
    </>
  );
}
