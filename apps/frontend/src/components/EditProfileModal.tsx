"use client";

import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, apiMultipart } from "@/lib/api";
import type { SessionUser } from "@/lib/session";
import NextImage from "next/image";
import Window from "./Window";
import Field from "./Field";
import Image from "./Image";
import { DEFAULT_AVATAR } from "./Avatar";
import { buttonClass } from "@/lib/ui";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

function resolveImgSrc(path: string | null | undefined, fallback: string) {
  if (!path) return `/${fallback}`;
  if (path.startsWith("http") || path.startsWith("/") || path.startsWith("data:") || path.startsWith("blob:")) return path;
  return `${BACKEND_URL}/uploads/${path}`;
}

export default function EditProfileModal({
  user,
  onClose,
}: {
  user: SessionUser;
  onClose: () => void;
}) {
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [location, setLocation] = useState(user.location ?? "");
  const [job, setJob] = useState(user.job ?? "");
  const [website, setWebsite] = useState(user.website ?? "");

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const mutation = useMutation({
    mutationFn: async () => {
      let imgFilename: string | undefined;
      let coverFilename: string | undefined;

      if (avatarFile) {
        const fd = new FormData();
        fd.append("file", avatarFile);
        fd.append("imgType", "square");
        const res = await apiMultipart("/api/uploads", fd);
        if (!res.ok) throw new Error("Avatar upload failed");
        const data = await res.json() as { filename: string };
        imgFilename = data.filename;
      }

      if (coverFile) {
        const fd = new FormData();
        fd.append("file", coverFile);
        fd.append("imgType", "wide");
        const res = await apiMultipart("/api/uploads", fd);
        if (!res.ok) throw new Error("Cover upload failed");
        const data = await res.json() as { filename: string };
        coverFilename = data.filename;
      }

      const body: Record<string, string> = {
        displayName,
        bio,
        location,
        job,
        website,
      };
      if (imgFilename) body.img = imgFilename;
      if (coverFilename) body.cover = coverFilename;

      const res = await api("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Profile update failed");
    },
    onSuccess: () => {
      window.location.href = `/${user.username}`;
    },
  });

  const currentAvatar = avatarPreview ?? resolveImgSrc(user.img, DEFAULT_AVATAR);
  const currentCover = coverPreview ?? resolveImgSrc(user.cover, "general/noCover.webp");

  return (
    <Window
      title="Edit profile"
      onClose={onClose}
      closeOnBackdrop
      action={
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className={buttonClass("white", 32)}
        >
          {mutation.isPending ? "Saving…" : "Save"}
        </button>
      }
    >
      {/* Cover, in the shape it has on the profile. */}
      <div className="relative w-full aspect-[5/2] bg-gray-800 cursor-pointer" onClick={() => coverInputRef.current?.click()}>
        <NextImage src={currentCover} alt="cover" fill className="object-cover" unoptimized />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60">
            <Image path="icons/image.svg" alt="" w={22} h={22} />
          </span>
        </div>
        <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
      </div>

      {/* Avatar */}
      <div className="relative -mt-14 mb-4 px-4">
        <div
          className="relative h-28 w-28 cursor-pointer overflow-hidden rounded-full border-4 border-black bg-black"
          onClick={() => avatarInputRef.current?.click()}
        >
          <NextImage src={currentAvatar} alt="avatar" fill className="object-cover" unoptimized />
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60">
              <Image path="icons/image.svg" alt="" w={22} h={22} />
            </span>
          </div>
        </div>
        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
      </div>

      {/* Fields */}
      <div className="flex flex-col gap-4 px-4 pb-6">
        {mutation.isError && (
          <p className="text-body text-red-500">{(mutation.error as Error).message}</p>
        )}

        <Field label="Name" value={displayName} onChange={setDisplayName} maxLength={50} />
        <Field label="Bio" value={bio} onChange={setBio} maxLength={160} multiline />
        <Field label="Location" value={location} onChange={setLocation} maxLength={30} />
        <Field label="Job" value={job} onChange={setJob} maxLength={60} />
        <Field label="Website" value={website} onChange={setWebsite} maxLength={100} />
      </div>
    </Window>
  );
}
