"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { Editor } from "@tiptap/core";
import DiscardWindow from "./DiscardWindow";
import FormatBar from "./FormatBar";
import Image from "./Image";
import PostEditor from "./PostEditor";
import Video from "./Video";
import Window from "./Window";
import type { PostWithDetails } from "./Post";
import { apiMultipartWithMethod } from "@/lib/api";
import { POST_LIST_KEYS, updatePostInCaches } from "@/lib/postCache";
import { POST_MAX, formatPost, parsePost } from "@/lib/postText";
import { buttonClass } from "@/lib/ui";

type Media = { id: number; url: string; type: string };

// The window "Edit post". PostInfo loads it at the first click, because it brings the editor.

export default function EditPostModal({
  postId,
  initialDesc,
  initialMedia,
  onClose,
}: {
  postId: number;
  initialDesc: string | null;
  initialMedia: Media[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  // What the editor gives for the stored text before a change. It can differ from it: a typed "*" gets "\".
  const [first] = useState(() => formatPost(parsePost(initialDesc ?? "")));
  const [text, setText] = useState(first);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [existingMedia, setExistingMedia] = useState<Media[]>(initialMedia);
  const [removedMediaIds, setRemovedMediaIds] = useState<number[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);

  // Without a change the stored text is sent back as it is.
  const desc = text === first ? (initialDesc ?? "") : text;
  const left = POST_MAX - [...desc].length;
  const canSave = left >= 0 && (text !== "" || existingMedia.length > 0 || newFiles.length > 0);

  const mutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("desc", desc);
      if (removedMediaIds.length) {
        fd.append("mediaIdsToRemove", JSON.stringify(removedMediaIds));
      }
      newFiles.forEach((f) => fd.append("files", f));

      const res = await apiMultipartWithMethod(`/api/posts/${postId}`, "PATCH", fd);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
    onSuccess: async (post: PostWithDetails) => {
      const showNew = () =>
        updatePostInCaches(queryClient, postId, () => ({
          desc: post.desc,
          media: post.media,
          mentions: post.mentions,
          updatedAt: post.updatedAt,
        }));
      await showNew();
      router.refresh(); // The post's own page is drawn on the server.
      queryClient.invalidateQueries({ queryKey: ["comments", postId] });
      onClose();
      // The server may still send its page from before the edit (cached 10 s), so the new
      // text goes in once more after the reload.
      await Promise.all(POST_LIST_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      await showNew();
    },
  });

  const save = () => {
    if (canSave && !mutation.isPending) mutation.mutate();
  };

  // Esc, the close button and a click beside the window: they ask when a change would be lost.
  const leave = () => {
    if (mutation.isPending) return false;
    if (text === first && removedMediaIds.length === 0 && newFiles.length === 0) return onClose();
    setAsking(true);
    return false;
  };

  // "Keep editing": back to the text.
  const keep = () => {
    setAsking(false);
    editor?.commands.focus();
  };

  const removeExisting = (id: number) => {
    setRemovedMediaIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setExistingMedia((prev) => prev.filter((m) => m.id !== id));
  };

  const pickNewFiles = (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files);
    setNewFiles((prev) => [...prev, ...picked]);
    setNewPreviews((prev) => [...prev, ...picked.map((f) => URL.createObjectURL(f))]);
  };

  const removeNew = (idx: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <>
      <Window
        title="Edit post"
        onClose={leave}
        closeOnBackdrop
        action={
          <button
            type="button"
            onClick={save}
            disabled={mutation.isPending || !canSave}
            className={buttonClass("white", 32)}
          >
            {mutation.isPending ? "Saving..." : "Save"}
          </button>
        }
      >
        <div className="space-y-4 px-4 pb-4">
          <div>
            <div className="rounded border border-borderGray p-2 focus-within:border-iconBlue">
              <PostEditor
                initialText={initialDesc ?? ""}
                onChange={setText}
                onSend={save}
                onEditor={setEditor}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <FormatBar editor={editor} />
              <span className={`text-meta tabular-nums ${left < 0 ? "text-red-400" : "text-textGray"}`}>
                {left}
                <span className="sr-only"> characters left</span>
              </span>
            </div>
          </div>

          {existingMedia.length > 0 && (
            <div>
              <p className="mb-2 text-meta text-textGray">Current media</p>
              <div className="flex flex-wrap gap-2">
                {existingMedia.map((m) => (
                  <div
                    key={m.id}
                    className="relative overflow-hidden rounded-xl border border-borderGray"
                  >
                    {m.type === "VIDEO" ? (
                      <Video path={m.url} className="w-[220px] h-[220px] object-cover" />
                    ) : (
                      <div className="relative w-[220px] h-[220px]">
                        <Image path={m.url} alt="" fill className="object-cover" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeExisting(m.id)}
                      className="absolute top-2 right-2 bg-black/70 text-white rounded-full w-7 h-7 text-body"
                      aria-label="Remove media"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {newPreviews.length > 0 && (
            <div>
              <p className="mb-2 text-meta text-textGray">New media</p>
              <div className="flex flex-wrap gap-2">
                {newPreviews.map((src, i) => (
                  <div
                    key={src}
                    className="relative overflow-hidden rounded-xl border border-borderGray w-[110px] h-[110px]"
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNew(i)}
                      className="absolute top-1 right-1 bg-black/70 text-white rounded-full w-6 h-6 text-meta"
                      aria-label="Remove new media"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label className="inline-block cursor-pointer text-body text-iconBlue hover:underline">
            Add media
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => pickNewFiles(e.target.files)}
            />
          </label>
        </div>
      </Window>
      {asking && <DiscardWindow title="Discard your changes?" onKeep={keep} onDiscard={onClose} />}
    </>
  );
}
