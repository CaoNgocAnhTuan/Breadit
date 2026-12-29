"use client";

import { useRef } from "react";
import Window from "./Window";
import { buttonClass } from "@/lib/ui";

const QuoteRepostModal = ({
  isReposted,
  isPending,
  onRepost,
  onClose,
}: {
  isReposted: boolean;
  isPending: boolean;
  onRepost: (_desc?: string) => void;
  onClose: () => void;
}) => {
  const descRef = useRef<HTMLInputElement>(null);

  return (
    <Window title="Repost" size="sm" onClose={onClose} closeOnBackdrop>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {/* Enter right after the window opens reposts, as it did before. */}
        <button
          data-autofocus
          type="button"
          disabled={isPending}
          onClick={() => onRepost()}
          className={`${buttonClass("white", 52)} w-full`}
        >
          {isReposted ? "Undo Repost" : "Repost"}
        </button>
        <input
          ref={descRef}
          type="text"
          placeholder="Add a comment…"
          className="rounded border border-borderGray bg-transparent px-3 py-3 text-read outline-none focus:border-iconBlue"
          maxLength={255}
        />
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            const val = descRef.current?.value?.trim();
            if (val) onRepost(val);
          }}
          className={`${buttonClass("white", 52)} w-full`}
        >
          Quote
        </button>
      </div>
    </Window>
  );
};

export default QuoteRepostModal;
