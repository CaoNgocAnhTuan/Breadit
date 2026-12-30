"use client";

import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "./InfiniteList";
import Post from "./Post";
import RichText from "./RichText";
import Link from "next/link";
import Avatar from "./Avatar";
import { shortTime } from "@/lib/format";
import { plainText } from "@/lib/postText";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

type ProfileTabPage = {
  posts: unknown[];
  hasMore: boolean;
  nextCursor?: number | string | null;
  forbidden?: boolean;
};
type ProfileTabData = InfiniteData<ProfileTabPage, number | string>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ReplyThread({ comment }: { comment: any }) {
  const post = comment.post;

  return (
    <div className="border-b border-borderGray text-body">
      {/* Parent post context */}
      {post && (
        <div className="flex gap-2 px-4 pb-0 pt-3">
          <div className="flex w-10 shrink-0 flex-col items-center">
            <Link href={`/${post.user.username}`}>
              <Avatar img={post.user.img} size={32} alt={post.user.username} />
            </Link>
            <div className="mt-1 min-h-[16px] w-0.5 flex-1 bg-borderGray" />
          </div>

          <Link href={`/${post.user.username}/status/${post.id}`} className="min-w-0 flex-1 break-words pb-2">
            <div className="flex items-center gap-1">
              <span className="truncate font-bold">{post.user.displayName || post.user.username}</span>
              <span className="truncate text-textGray">@{post.user.username}</span>
              <span className="shrink-0 text-textGray" suppressHydrationWarning>· {shortTime(post.createdAt)}</span>
            </div>
            {post.desc && (
              <p className="line-clamp-2 text-textGray">
                <RichText text={plainText(post.desc)} mentions={post.mentions} />
              </p>
            )}
          </Link>
        </div>
      )}

      {/* Comment reply row */}
      <div className="flex gap-2 px-4 pb-3 pt-1">
        <Link href={`/${comment.user.username}`} className="h-10 shrink-0">
          <Avatar img={comment.user.img} size={40} alt={comment.user.username} />
        </Link>

        <div className="min-w-0 flex-1 break-words">
          <div className="flex flex-wrap items-center gap-1">
            <Link href={`/${comment.user.username}`} className="font-bold hover:underline">
              {comment.user.displayName || comment.user.username}
            </Link>
            <span className="text-textGray">@{comment.user.username}</span>
            <span className="text-textGray" suppressHydrationWarning>· {shortTime(comment.createdAt)}</span>
          </div>
          <Link href={post ? `/${post.user.username}/status/${post.id}` : "#"}>
            {comment.body && (
              <p className="mt-0.5">
                <RichText text={comment.body} mentions={comment.mentions} />
              </p>
            )}
          </Link>
          <div className="flex items-center gap-6 pt-2 text-meta text-textGray">
            <span>{comment._count?.replies ?? 0} replies</span>
            <span>{comment._count?.likes ?? 0} likes</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const ProfileTabFeed = ({
  username,
  tab,
  query,
}: {
  username: string;
  tab: string;
  query: string;
}) => {
  const { data, error, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } = useInfiniteQuery<
    ProfileTabPage,
    Error,
    ProfileTabData,
    string[],
    number | string
  >({
    queryKey: ["profile-posts", username, tab, query],
    queryFn: async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        tab,
        cursor: String(pageParam),
      });
      if (tab === "posts" && query.trim()) params.set("q", query.trim());
      const res = await fetch(
        `${BACKEND_URL}/api/users/${username}/posts?${params.toString()}`,
        { credentials: "include" }
      );
      if (res.status === 403) {
        return { posts: [], hasMore: false, forbidden: true };
      }
      if (!res.ok) throw new Error("Failed to load profile posts");
      return res.json();
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ?? undefined,
  });

  // A failed request keeps the posts that are on screen; only an empty tab shows the error.
  if (!data) {
    return (
      <p className="p-8 text-center text-body text-textGray">
        {error ? "Something went wrong." : "Loading..."}
      </p>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const forbidden = data.pages.some((page: any) => page.forbidden);
  if (forbidden) {
    return (
      <p className="p-8 text-center text-body text-textGray">
        Profile content isn&apos;t available.
      </p>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allPosts = data.pages.flatMap((page: any) => page.posts);

  if (allPosts.length === 0) {
    return <p className="p-8 text-center text-body text-textGray">No posts yet.</p>;
  }

  return (
    <InfiniteList
      hasMore={!!hasNextPage}
      isLoading={isFetching}
      isError={isFetchNextPageError}
      onLoadMore={() => fetchNextPage()}
      end={<p className="p-4 text-center text-body text-textGray">All posts loaded.</p>}
    >
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {allPosts.map((item: any) =>
        tab === "replies" ? (
          <ReplyThread key={item.id} comment={item} />
        ) : (
          <Post key={item.id} post={item} />
        )
      )}
    </InfiniteList>
  );
};

export default ProfileTabFeed;
