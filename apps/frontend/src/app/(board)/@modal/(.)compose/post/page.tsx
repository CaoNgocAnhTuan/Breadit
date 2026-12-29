"use client";

import Modal from "@/components/Modal";
import Share from "@/components/Share";
import { useRouter } from "next/navigation";

const PostModal = () => {
  const router = useRouter();
  const close = () => router.back();

  return (
    <Modal label="New post" onClose={close}>
      <div className="h-full overflow-y-auto bg-[#293139a6] flex justify-center items-start px-2 py-12">
        <div className="py-4 px-3 xsm:px-8 rounded-xl bg-black w-[600px] max-w-full">
          {/* TOP */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" aria-label="Close" onClick={close}>
              X
            </button>
            <div className="text-iconBlue font-bold">Drafts</div>
          </div>
          {/* COMPOSE */}
          <Share onDone={close} />
        </div>
      </div>
    </Modal>
  );
};

export default PostModal;
