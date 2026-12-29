"use client";

import Share from "@/components/Share";
import Window from "@/components/Window";
import { useRouter } from "next/navigation";

const PostModal = () => {
  const router = useRouter();
  const close = () => router.back();

  return (
    <Window title="New post" onClose={close}>
      {/* Room for the @mention list under the text. */}
      <div className="min-h-[280px]">
        <Share onDone={close} />
      </div>
    </Window>
  );
};

export default PostModal;
