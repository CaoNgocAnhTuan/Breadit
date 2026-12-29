"use client";

import { useState } from "react";
import type { SessionUser } from "@/lib/session";
import EditProfileModal from "./EditProfileModal";
import { buttonClass } from "@/lib/ui";

export default function EditProfileButton({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={buttonClass("border", 36)}
      >
        Edit profile
      </button>
      {open && <EditProfileModal user={user} onClose={() => setOpen(false)} />}
    </>
  );
}
