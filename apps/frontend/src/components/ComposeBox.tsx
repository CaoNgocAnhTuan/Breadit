"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Avatar from "./Avatar";
import Image from "./Image";
import { useSession } from "@/providers/SessionProvider";
import { buttonClass } from "@/lib/ui";

// Loaded at the click: the editor in it is not part of the page.
const ComposeWindow = dynamic(() => import("./ComposeWindow"), { ssr: false });

// The row on Home and on a community page that opens the window "New post". Nothing is typed in the page.
export default function ComposeBox({ community }: { community?: { id: number; name: string } }) {
  const [open, setOpen] = useState(false);
  const user = useSession()?.user;
  const show = () => setOpen(true);

  return (
    <div className="flex gap-2 border-b border-borderGray px-4 pb-2 pt-4">
      <Avatar img={user?.img} size={40} />
      <div className="flex min-w-0 flex-1 flex-col">
        <button type="button" onClick={show} className="h-10 w-full cursor-text text-left text-title text-textGray">
          What is happening?!
        </button>
        <div className="mt-4 flex items-center justify-between gap-4">
          <button
            type="button"
            aria-label="Add a picture or a video"
            onClick={show}
            className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full hover:bg-iconBlue/10"
          >
            <Image path="icons/image.svg" alt="" w={20} h={20} />
          </button>
          <button type="button" onClick={show} className={buttonClass("white", 36)}>
            Post
          </button>
        </div>
      </div>
      {open && <ComposeWindow community={community} onClose={() => setOpen(false)} />}
    </div>
  );
}
