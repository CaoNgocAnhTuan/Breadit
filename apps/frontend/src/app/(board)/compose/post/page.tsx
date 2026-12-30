"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

// Loaded when the page is shown: the editor in it is not part of any other page.
const ComposeWindow = dynamic(() => import("@/components/ComposeWindow"), { ssr: false });

// N8: the full page for a direct load or a reload of /compose/post. In the app, a click on the Post
// button is intercepted by `@modal/(.)compose/post` and shows the same window over the feed.
const ComposePostPage = () => {
  const router = useRouter();

  // router.back() would leave the site after a direct load, so closing goes home.
  return <ComposeWindow onClose={() => router.push("/")} />;
};

export default ComposePostPage;
