"use client";

import Share from "@/components/Share";
import Window from "@/components/Window";
import { useRouter } from "next/navigation";

// N8: the full page for a direct load or a reload of /compose/post. In the app, a click on the Post
// button is intercepted by `@modal/(.)compose/post` and shows the same window over the feed.
const ComposePostPage = () => {
  const router = useRouter();

  return (
    // router.back() would leave the site after a direct load, so the close button goes home.
    <Window title="New post" onClose={() => router.push("/")}>
      <div className="min-h-[280px]">
        <Share onDone={() => router.push("/")} />
      </div>
    </Window>
  );
};

export default ComposePostPage;
