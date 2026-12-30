"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

// The Post button of the menu is on every page, and Next loads this route ahead. The editor in the window
// must not come with it, so the window is loaded when it opens.
const ComposeWindow = dynamic(() => import("@/components/ComposeWindow"), { ssr: false });

const PostModal = () => {
  const router = useRouter();

  return <ComposeWindow onClose={() => router.back()} />;
};

export default PostModal;
