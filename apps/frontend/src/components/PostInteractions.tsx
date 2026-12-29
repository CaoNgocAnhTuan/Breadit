"use client";

import { api } from "@/lib/api";
import { updatePostInCaches } from "@/lib/postCache";
import { useSession } from "@/providers/SessionProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QuoteRepostModal from "./QuoteRepostModal";

// What a screen reader says for a button that shows only an icon and a number.
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// A list row tells "mine" by one entry in likes, rePosts or saves.
const MINE = [{ id: 0 }];

// The shown value is the data. A click shows its own value until the data changes.
function useShown<T>(data: T) {
  const [own, setOwn] = useState<T | null>(null);
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setOwn(null);
  }
  return [own ?? data, setOwn] as const;
}

const PostInteractions = ({
  username,
  postId,
  count,
  isLiked,
  isRePosted,
  isSaved,
}: {
  username: string;
  postId: number;
  count: { likes: number; rePosts: number; comments: number };
  isLiked: boolean;
  isRePosted: boolean;
  isSaved: boolean;
}) => {
  const [likes, setLikes] = useShown(count.likes);
  const [liked, setLiked] = useShown(isLiked);
  const [rePosts, setRePosts] = useShown(count.rePosts);
  const [reposted, setReposted] = useShown(isRePosted);
  const [saved, setSaved] = useShown(isSaved);
  const [comments, setComments] = useShown(count.comments);
  const [repostOpen, setRepostOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [interactionError, setInteractionError] = useState<string | null>(null);
  // V2: a comment added or deleted under this post. A newer number from the server replaces it,
  // so one comment is never counted twice.
  useEffect(() => {
    const onCount = (e: Event) => {
      const { detail } = e as CustomEvent<{ postId: number; delta: number }>;
      if (detail.postId === postId) setComments((own) => (own ?? count.comments) + detail.delta);
    };
    window.addEventListener("post:comment-count", onCount);
    return () => window.removeEventListener("post:comment-count", onCount);
  }, [postId, count.comments, setComments]);

  const session = useSession();
  const user = session?.user;
  const router = useRouter();
  const queryClient = useQueryClient();

  const showError = (err: Error) => {
    const msg = err.message === "403" ? "Please verify your email to interact." : "Something went wrong. Please try again.";
    setInteractionError(msg);
    setTimeout(() => setInteractionError(null), 3000);
  };

  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/posts/${postId}/like`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<{ liked: boolean; count: number }>;
    },
    onMutate: () => {
      setLikes(liked ? likes - 1 : likes + 1);
      setLiked(!liked);
      return { likes, liked };
    },
    onSuccess: (data) => {
      setLikes(data.count);
      setLiked(data.liked);
      // The other lists show the same post: without this, a tab change brought the old heart back.
      return updatePostInCaches(queryClient, postId, (p) => ({
        likes: data.liked ? MINE : [],
        _count: { ...p._count, likes: data.count },
      }));
    },
    onError: (err: Error, _vars, before) => {
      if (before) {
        setLikes(before.likes);
        setLiked(before.liked);
      }
      showError(err);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/posts/${postId}/save`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<{ saved: boolean }>;
    },
    onMutate: () => {
      setSaved(!saved);
      return { saved };
    },
    onSuccess: async (data) => {
      setSaved(data.saved);
      await updatePostInCaches(queryClient, postId, () => ({ saves: data.saved ? MINE : [] }));
      // Bookmarks loads again at the next visit, so a new bookmark is there. The open page stays.
      void queryClient.invalidateQueries({ queryKey: ["saved-posts"], refetchType: "none" });
    },
    onError: (err: Error, _vars, before) => {
      if (before) setSaved(before.saved);
      showError(err);
    },
  });

  const repostMutation = useMutation({
    mutationFn: async (desc?: string) => {
      const res = await api(`/api/posts/${postId}/repost`, {
        method: "POST",
        body: JSON.stringify(desc ? { desc } : {}),
      });
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<{ reposted: boolean; count: number }>;
    },
    onMutate: (desc) => {
      if (!desc) {
        setRePosts(reposted ? rePosts - 1 : rePosts + 1);
        setReposted(!reposted);
      }
      return { rePosts, reposted };
    },
    onSuccess: async (data, desc) => {
      setRePosts(data.count);
      if (!desc) setReposted(data.reposted);
      setRepostOpen(false);
      // First the reload, which brings the new row of the repost, then the numbers. The server
      // may still send its page from before the repost (cached 10 s), and that must not stay.
      await queryClient.invalidateQueries({ queryKey: ["posts"] });
      await updatePostInCaches(queryClient, postId, (p) => ({
        ...(desc ? {} : { rePosts: data.reposted ? MINE : [] }),
        _count: { ...p._count, rePosts: data.count },
      }));
    },
    onError: (_err, desc, before) => {
      if (!desc && before) {
        setRePosts(before.rePosts);
        setReposted(before.reposted);
      }
    },
  });

  const handleLike = () => {
    if (!user) { router.push("/sign-in"); return; }
    if (likeMutation.isPending) return;
    likeMutation.mutate();
  };

  const handleSave = () => {
    if (!user) { router.push("/sign-in"); return; }
    saveMutation.mutate();
  };

  const handleRepostOpen = () => {
    if (!user) { router.push("/sign-in"); return; }
    setRepostOpen(true);
  };

  const handleRepost = (desc?: string) => {
    repostMutation.mutate(desc);
  };

  const handleShare = () => {
    const url = `${window.location.origin}/${username}/status/${postId}`;
    if (navigator.share) {
      navigator.share({ url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      });
    }
  };

  return (
    <>
      {repostOpen && (
        <QuoteRepostModal
          isReposted={reposted}
          isPending={repostMutation.isPending}
          onRepost={handleRepost}
          onClose={() => setRepostOpen(false)}
        />
      )}
      {interactionError && <p className="mb-1 text-meta text-red-400">{interactionError}</p>}
      {/* The row is 20 px high. A button is 24 px, so it goes 2 px over at the top and the bottom. */}
      <div className="flex h-5 items-center gap-2 text-textGray">
        {/* Three equal columns, never narrower than the icon and its number. */}
        <div className="grid flex-1 grid-cols-[repeat(3,minmax(max-content,1fr))] justify-items-start">
          {/* COMMENTS */}
          <Link
            href={`/${username}/status/${postId}`}
            aria-label={counted(comments, "reply", "replies")}
            className="group flex h-6 min-w-6 items-center gap-1 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24">
              <path
                className="fill-textGray group-hover:fill-iconBlue"
                d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z"
              />
            </svg>
            {comments > 0 && <span className="text-meta group-hover:text-iconBlue">{comments}</span>}
          </Link>
          {/* REPOST */}
          <button
            onClick={handleRepostOpen}
            aria-label={counted(rePosts, "repost", "reposts")}
            aria-pressed={reposted}
            className="group flex h-6 min-w-6 items-center gap-1 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24">
              <path
                className={`${reposted ? "fill-iconGreen" : "fill-textGray"} group-hover:fill-iconGreen`}
                d="M4.75 3.79l4.603 4.3-1.706 1.82L6 8.38v7.37c0 .97.784 1.75 1.75 1.75H13V20H7.75c-2.347 0-4.25-1.9-4.25-4.25V8.38L1.853 9.91.147 8.09l4.603-4.3zm11.5 2.71H11V4h5.25c2.347 0 4.25 1.9 4.25 4.25v7.37l1.647-1.53 1.706 1.82-4.603 4.3-4.603-4.3 1.706-1.82L18 15.62V8.25c0-.97-.784-1.75-1.75-1.75z"
              />
            </svg>
            {rePosts > 0 && (
              <span className={`${reposted ? "text-iconGreen" : ""} group-hover:text-iconGreen text-meta`}>
                {rePosts}
              </span>
            )}
          </button>
          {/* LIKE */}
          <button
            onClick={handleLike}
            disabled={likeMutation.isPending}
            aria-label={counted(likes, "like", "likes")}
            aria-pressed={liked}
            className="group flex h-6 min-w-6 items-center gap-1 cursor-pointer disabled:opacity-70"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24">
              <path
                className={`${liked ? "fill-iconPink" : "fill-textGray"} group-hover:fill-iconPink`}
                d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z"
              />
            </svg>
            {likes > 0 && (
              <span className={`${liked ? "text-iconPink" : ""} group-hover:text-iconPink text-meta`}>
                {likes}
              </span>
            )}
          </button>
        </div>
        <div className="flex items-center gap-1 xsm:gap-3">
          {/* SAVE */}
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            aria-label="Save"
            aria-pressed={saved}
            className="group flex h-6 min-w-6 items-center justify-center cursor-pointer disabled:opacity-70"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24">
              <path
                className={`${saved ? "fill-iconBlue" : "fill-textGray"} group-hover:fill-iconBlue`}
                d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5zM6.5 4c-.276 0-.5.22-.5.5v14.56l6-4.29 6 4.29V4.5c0-.28-.224-.5-.5-.5h-11z"
              />
            </svg>
          </button>
          {/* SHARE */}
          <button
            onClick={handleShare}
            aria-label="Share"
            className="group flex h-6 min-w-6 items-center justify-center cursor-pointer"
            title={shareCopied ? "Copied!" : "Share"}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24">
              <path
                className={`${shareCopied ? "fill-iconBlue" : "fill-textGray"} group-hover:fill-iconBlue`}
                d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"
              />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
};

export default PostInteractions;
