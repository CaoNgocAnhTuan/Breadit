"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import Post, { type PostWithDetails } from "./Post";
import { api, jsonOrThrow } from "@/lib/api";

type SavedPage = { posts: PostWithDetails[]; hasMore: boolean; nextCursor: number | null };

// The list of Bookmarks. `initialData` is missing when the server could not load page 1.
export default function SavedFeed({ initialData }: { initialData?: SavedPage }) {
  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } =
    useInfiniteQuery({
      queryKey: ["saved-posts"],
      queryFn: async ({ pageParam }) =>
        jsonOrThrow<SavedPage>(await api(`/api/users/me/saved?cursor=${pageParam}`)),
      initialPageParam: 1,
      initialData: initialData && { pages: [initialData], pageParams: [1] },
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });

  if (!data) {
    return isError ? (
      <LoadError onRetry={() => refetch()} />
    ) : (
      <p className="py-10 text-center text-body text-textGray">Loading…</p>
    );
  }

  // A post can come twice: a double save in the database, or a row that moved to the next page.
  const posts = [...new Map(data.pages.flatMap((p) => p.posts).map((p) => [p.id, p])).values()];

  return (
    <InfiniteList
      hasMore={!!hasNextPage}
      isLoading={isFetching}
      isError={isFetchNextPageError}
      onLoadMore={() => fetchNextPage()}
    >
      {posts.length === 0 && <p className="py-10 text-center text-body text-textGray">No bookmarks yet</p>}
      {posts.map((post) => (
        <Post key={post.id} post={post} />
      ))}
    </InfiniteList>
  );
}
