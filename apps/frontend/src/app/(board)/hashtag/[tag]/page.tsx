"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "@/components/InfiniteList";
import PageHeader from "@/components/PageHeader";
import Post from "@/components/Post";
import { use } from "react";
import { jsonOrThrow } from "@/lib/api";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PostPage = { posts: any[]; hasMore: boolean; tag: string; nextCursor?: number | string | null };

const HashtagPage = ({ params }: { params: Promise<{ tag: string }> }) => {
  const { tag } = use(params);

  const { data, error, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } =
    useInfiniteQuery<PostPage>({
      queryKey: ["hashtag", tag],
      queryFn: async ({ pageParam = 1 }) => {
        const res = await fetch(
          `${BACKEND_URL}/api/hashtags/${tag}/posts?cursor=${encodeURIComponent(String(pageParam))}`,
          { credentials: "include" }
        );
        return jsonOrThrow<PostPage>(res);
      },
      initialPageParam: 1,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });

  const allPosts = data?.pages.flatMap((p) => p.posts) ?? [];

  return (
    <div>
      <PageHeader title={`#${tag}`} back="/" />
      {!data ? (
        <p className="p-8 text-center text-body text-textGray">
          {error ? "Something went wrong." : "Loading…"}
        </p>
      ) : (
        <InfiniteList
          hasMore={!!hasNextPage}
          isLoading={isFetching}
          isError={isFetchNextPageError}
          onLoadMore={() => fetchNextPage()}
          end={
            allPosts.length === 0 ? (
              <p className="p-8 text-center text-body text-textGray">
                No posts for #{tag} yet.
              </p>
            ) : (
              <p className="p-4 text-center text-body text-textGray">All posts loaded.</p>
            )
          }
        >
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {allPosts.map((post: any) => (
            <Post key={post.id} post={post} />
          ))}
        </InfiniteList>
      )}
    </div>
  );
};

export default HashtagPage;
