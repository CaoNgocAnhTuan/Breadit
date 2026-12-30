"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { POST_LIST_KEYS, removePostFromCaches } from "@/lib/postCache";
import { useSession } from "@/providers/SessionProvider";
import Image from "./Image";
import Menu, { type MenuItem } from "./Menu";
import Window from "./Window";
import Field from "./Field";
import { buttonClass } from "@/lib/ui";

// Loaded at the first click: the editor in it is not part of the feed.
const EditPostModal = dynamic(() => import("./EditPostModal"), { ssr: false });

const PostInfo = ({
  postId,
  postUserId,
  postDesc,
  postMedia,
}: {
  postId: number;
  postUserId: string;
  postDesc: string | null;
  postMedia: { id: number; url: string; type: string }[];
}) => {
  const [reported, setReported] = useState(false);
  const [reportError, setReportError] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const session = useSession();
  const isOwner = session?.user?.id === postUserId;
  const isLoggedIn = !!session?.user;

  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const reportMutation = useMutation({
    mutationFn: async (reason: string) => {
      const res = await api(`/api/posts/${postId}/report`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) throw new Error(String(res.status));
    },
    onSuccess: () => {
      setReported(true);
      setShowReportModal(false);
      setReportReason("");
      // auto-reset feedback after 3s
      setTimeout(() => setReported(false), 3000);
    },
    onError: () => {
      setReportError(true);
      setShowReportModal(false);
      setTimeout(() => setReportError(false), 3000);
    },
  });

  const submitReport = () => {
    if (!reportReason.trim()) return;
    reportMutation.mutate(reportReason);
  };

  const invalidateLists = () => {
    for (const queryKey of POST_LIST_KEYS) void queryClient.invalidateQueries({ queryKey });
  };

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/posts/${postId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
    },
    // Take the post out of every list at once, before the server answers.
    onMutate: () => removePostFromCaches(queryClient, postId),
    onError: () => {
      // Revert by invalidating — refetch will restore the post
      invalidateLists();
      setDeleteError(true);
      setTimeout(() => setDeleteError(false), 3000);
    },
    onSuccess: () => {
      // Confirm the optimistic removal with a real refetch + RSC refresh
      invalidateLists();
      // On the post's own page there is nothing left to show, so the feed takes its place.
      if (/\/status\/\d+$/.test(pathname)) router.replace("/");
      else router.refresh();
    },
  });

  // 24 px to press, in a header line of 20 px.
  const menu = (items: MenuItem[], note?: React.ReactNode) => (
    <Menu
      buttonLabel="Post menu"
      buttonClassName="-my-0.5 -mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
      button={<Image path="icons/infoMore.svg" alt="" w={16} h={16} />}
      items={items}
      note={note}
    />
  );

  if (!isOwner) {
    if (!isLoggedIn) {
      return (
        <div className="-mr-1 flex w-6 shrink-0 justify-center">
          <Image path="icons/infoMore.svg" alt="" w={16} h={16} />
        </div>
      );
    }

    return (
      <div className="relative">
        {menu(
          [
            {
              label: reportMutation.isPending ? "Reporting…" : "Report post",
              disabled: reportMutation.isPending,
              onSelect: () => setShowReportModal(true),
            },
          ],
          reported ? (
            <p className="px-4 py-3 text-body text-green-400 font-semibold">Reported ✓</p>
          ) : reportError ? (
            <p className="px-4 py-3 text-body text-red-400">Failed to report</p>
          ) : undefined,
        )}
        {showReportModal && (
          <Window title="Report post" size="sm" onClose={() => setShowReportModal(false)} closeOnBackdrop>
            <div className="flex flex-col gap-4 px-4 pb-4">
              <p className="text-body text-textGray">Why are you reporting this post?</p>
              <Field
                label="Reason"
                value={reportReason}
                onChange={setReportReason}
                maxLength={500}
                placeholder="Reason (e.g. Spam, Harassment, etc.)"
                multiline
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowReportModal(false)} className={buttonClass("border", 36)}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reportMutation.isPending || !reportReason.trim()}
                  onClick={submitReport}
                  className={buttonClass("white", 36)}
                >
                  {reportMutation.isPending ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </div>
          </Window>
        )}
        {reportError && (
          <p className="absolute right-0 top-10 text-meta text-red-400 bg-black border border-borderGray rounded px-2 py-1 z-20">
            Could not report post
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      {menu([
        { label: "Edit post", onSelect: () => setShowEditModal(true) },
        {
          label: deleteMutation.isPending ? "Deleting…" : "Delete post",
          danger: true,
          disabled: deleteMutation.isPending,
          onSelect: () => deleteMutation.mutate(),
        },
      ])}
      {showEditModal && (
        <EditPostModal
          postId={postId}
          initialDesc={postDesc}
          initialMedia={postMedia}
          onClose={() => setShowEditModal(false)}
        />
      )}
      {deleteError && (
        <p className="absolute right-0 top-10 text-meta text-red-400 bg-black border border-borderGray rounded px-2 py-1 z-20">
          Could not delete post
        </p>
      )}
    </div>
  );
};

export default PostInfo;
