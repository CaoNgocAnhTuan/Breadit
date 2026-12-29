"use client";

import { useState } from "react";
import NewConversationModal from "./NewConversationModal";
import { buttonClass } from "@/lib/ui";

// The button of the empty page of Messages.
export default function NewMessageButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("white", 36)}>
        New message
      </button>
      {open && <NewConversationModal onClose={() => setOpen(false)} />}
    </>
  );
}
