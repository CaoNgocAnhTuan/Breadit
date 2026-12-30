"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { shortTime } from "@/lib/format";
import { plainText } from "@/lib/postText";

type PendingPost = {
  id: number;
  desc: string | null;
  createdAt: string;
  user: { username: string; displayName: string | null };
  media: { id: number }[];
};

export default function PendingPostsBanner({ communityId }: { communityId: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [posts, setPosts] = useState<PendingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [moderatingId, setModeratingId] = useState<number | null>(null);

  useEffect(() => {
    api(`/api/communities/${communityId}/posts/pending`)
      .then((r) => r.json())
      .then(setPosts)
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [communityId]);

  const handleModerate = async (postId: number, action: "APPROVE" | "REMOVE") => {
    setModeratingId(postId);
    try {
      await api(`/api/communities/${communityId}/posts/${postId}/moderate`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (action === "APPROVE") {
        // V4: router.refresh() updates the server parts; the client feed query needs its own refetch.
        queryClient.invalidateQueries({ queryKey: ["posts"] });
        router.refresh();
      }
    } catch {
      // ignore
    } finally {
      setModeratingId(null);
    }
  };

  if (loading || posts.length === 0) return null;

  return (
    <div className="border-b border-borderGray bg-yellow-500/5 px-4 py-3">
      <h3 className="mb-3 text-body font-bold text-yellow-400">
        Pending Approval
        <span className="ml-2 rounded-full bg-yellow-500/20 px-2 py-0.5 text-meta">
          {posts.length}
        </span>
      </h3>
      <div className="flex flex-col gap-3">
        {posts.map((p) => (
          <div key={p.id} className="border border-borderGray rounded-lg p-3 bg-black/30">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-body font-bold">@{p.user.username}</span>
              <span className="text-meta text-textGray">{shortTime(p.createdAt)}</span>
              {p.media.length > 0 && (
                <span className="text-meta text-textGray">[{p.media.length} attachment(s)]</span>
              )}
            </div>
            {p.desc && (
              <p className="mb-2 line-clamp-2 break-words text-body text-textGray">{plainText(p.desc)}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => handleModerate(p.id, "APPROVE")}
                disabled={moderatingId === p.id}
                className="rounded-full bg-green-600 px-3 py-1 text-meta font-bold text-white transition hover:bg-green-700 disabled:opacity-50"
              >
                {moderatingId === p.id ? "..." : "Approve"}
              </button>
              <button
                onClick={() => handleModerate(p.id, "REMOVE")}
                disabled={moderatingId === p.id}
                className="rounded-full border border-red-400/40 px-3 py-1 text-meta text-red-400 transition hover:bg-red-400/10 disabled:opacity-50"
              >
                {moderatingId === p.id ? "..." : "Reject"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
