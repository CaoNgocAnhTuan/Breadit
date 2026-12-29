"use client";

import { buttonClass } from "@/lib/ui";

export default function BoardError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center p-8">
      <p className="text-body text-textGray">Something went wrong.</p>
      <button
        onClick={reset}
        className={buttonClass("border", 36)}
      >
        Try again
      </button>
    </div>
  );
}
