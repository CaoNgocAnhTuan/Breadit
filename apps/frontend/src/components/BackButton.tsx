"use client";

import { useRouter } from "next/navigation";
import Image from "./Image";

// After a direct load, router.back() would leave the app. The Navigation API knows whether a page of
// ours is behind this one. If it does not, or the browser has no such API, go to `to`.
export default function BackButton({ to }: { to: string }) {
  const router = useRouter();
  const goBack = () => {
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack) router.back();
    else router.push(to);
  };

  return (
    <button
      type="button"
      aria-label="Back"
      onClick={goBack}
      className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
    >
      <Image path="icons/back.svg" alt="" w={20} h={20} />
    </button>
  );
}
