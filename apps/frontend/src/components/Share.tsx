"use client";

import React, { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "./Image";
import NextImage from "next/image";
import ImageEditor from "./ImageEditor";
import MentionInput, { type MentionInputHandle } from "./MentionInput";
import { useSession } from "@/providers/SessionProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiMultipart } from "@/lib/api";
import { buttonClass } from "@/lib/ui";
import Avatar from "./Avatar";

const MAX_ATTACHMENTS = 10;

type Props = {
  communityId?: number;
  // Called after a post, so the Compose window can close.
  onDone?: () => void;
};

const Share = ({ communityId, onDone }: Props) => {
  const [mediaList, setMediaList] = useState<{ file: File; preview: string }[]>([]);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [settings, setSettings] = useState<{
    type: "original" | "wide" | "square";
    sensitive: boolean;
  }>({
    type: "original",
    sensitive: false,
  });
  const [error, setError] = useState<string | null>(null);

  const descRef = useRef<MentionInputHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The Compose window has a composer too: a fixed id would send its picture to the box behind.
  const fileId = useId();

  const session = useSession();
  const user = session?.user;
  const router = useRouter();

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      const descVal = descRef.current?.getValue();
      if (descVal) formData.append("desc", descVal);
      formData.append("imgType", settings.type);
      if (settings.sensitive) formData.append("isSensitive", "true");
      if (communityId) formData.append("communityId", communityId.toString());
      mediaList.forEach(({ file }) => {
        formData.append("file", file);
      });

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      if (descRef.current) descRef.current.setValue("");
      mediaList.forEach((m) => URL.revokeObjectURL(m.preview));
      setMediaList([]);
      setSettings({ type: "original", sensitive: false });
      if (fileInputRef.current) fileInputRef.current.value = "";
      setError(null);
    },
    onError: (err: Error) => {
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

  const handlePost = () => {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    if (!user.emailVerified) {
      setError("Please verify your email before posting.");
      return;
    }
    // Given here, not to useMutation: it does not run if the window was closed meanwhile,
    // and closing twice would go back two pages.
    mutation.mutate(undefined, { onSuccess: () => onDone?.() });
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files);
      const remainingSlots = MAX_ATTACHMENTS - mediaList.length;
      if (remainingSlots <= 0) {
        setError(`You can attach up to ${MAX_ATTACHMENTS} files.`);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      if (selected.length > remainingSlots) {
        setError(`You can attach up to ${MAX_ATTACHMENTS} files.`);
      } else {
        setError(null);
      }

      const newFiles = selected.slice(0, remainingSlots).map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      setMediaList((prev) => [...prev, ...newFiles]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeMedia = (idx: number) => {
    setMediaList((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[idx].preview);
      updated.splice(idx, 1);
      return updated;
    });
  };

  const openEditor = (idx: number) => {
    setEditingIdx(idx);
    setIsEditorOpen(true);
  };

  return (
    <div className={`flex gap-2 px-4 pt-4 pb-2 ${onDone ? "" : "border-b border-borderGray"}`}>
      <Avatar img={user?.img} size={40} />
      {/* OTHERS */}
      <div className="flex min-w-0 flex-1 flex-col break-words">
        <MentionInput
          ref={descRef}
          variant="input"
          placeholder="What is happening?!"
          className="h-10 w-full bg-transparent text-title outline-none placeholder:text-textGray"
        />
        {/* PREVIEW MEDIA LIST */}
        {mediaList.length > 0 && (
          <div className={`mt-3 grid gap-2 ${mediaList.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {mediaList.map((m, idx) => (
              <div key={idx} className="relative rounded-xl overflow-hidden group">
                {m.file.type.includes("image") ? (
                  <NextImage
                    src={m.preview}
                    alt=""
                    width={600}
                    height={600}
                    className={`w-full h-full object-cover`}
                  />
                ) : (
                  <video src={m.preview} controls className="w-full h-full object-cover" />
                )}
                
                <div className="absolute top-2 left-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {m.file.type.includes("image") && (
                    <div
                      className="bg-black bg-opacity-50 text-white py-1 px-4 rounded-full font-bold text-body cursor-pointer"
                      onClick={() => openEditor(idx)}
                    >
                      Edit
                    </div>
                  )}
                </div>
                <div
                  className="absolute top-2 right-2 bg-black bg-opacity-50 text-white h-8 w-8 flex items-center justify-center rounded-full cursor-pointer font-bold text-body opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeMedia(idx)}
                >
                  X
                </div>
              </div>
            ))}
          </div>
        )}

        {isEditorOpen && editingIdx !== null && mediaList[editingIdx] && (
          <ImageEditor
            onClose={() => {
              setIsEditorOpen(false);
              setEditingIdx(null);
            }}
            previewURL={mediaList[editingIdx].preview}
            settings={settings}
            setSettings={setSettings}
          />
        )}
        <div className="mt-4 flex items-center justify-between gap-4">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleMediaChange}
            className="hidden"
            id={fileId}
            accept="image/*,video/*"
            multiple
          />
          <label
            htmlFor={fileId}
            className="-ml-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-iconBlue/10"
          >
            <Image path="icons/image.svg" alt="Add a picture or a video" w={20} h={20} />
          </label>
          <button onClick={handlePost} disabled={mutation.isPending} className={buttonClass("white", 36)}>
            {mutation.isPending ? "Posting" : "Post"}
          </button>
        </div>
        {error && <p className="mt-2 text-meta text-red-300">{error}</p>}
      </div>
    </div>
  );
};

export default Share;
