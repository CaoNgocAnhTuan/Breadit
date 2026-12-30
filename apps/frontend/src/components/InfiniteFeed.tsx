"use client";

import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "./InfiniteList";
import Post, { PostWithDetails } from "./Post";
import { jsonOrThrow } from "@/lib/api";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

type PostPage = { posts: PostWithDetails[]; hasMore: boolean; nextCursor?: number | string | null };
type PostFeedData = InfiniteData<PostPage, number | string>;

const fetchPosts = async (
  pageParam: number | string,
  userProfileId?: string,
  feed?: string,
  communityId?: number,
  algo?: string
): Promise<PostPage> => {
  const params = new URLSearchParams({ cursor: String(pageParam) });
  if (userProfileId) params.set("user", userProfileId);
  if (feed) params.set("feed", feed);
  if (communityId) params.set("communityId", String(communityId));
  if (algo) params.set("algo", algo);
  const res = await fetch(`${BACKEND_URL}/api/posts?${params}`, {
    credentials: "include",
  });
  return jsonOrThrow<PostPage>(res);
};

const InfiniteFeed = ({
  userProfileId,
  feed,
  communityId,
  algo,
  initialData,
  empty,
}: {
  userProfileId?: string;
  feed?: string;
  communityId?: number;
  algo?: string;
  initialData?: PostPage;
  empty?: React.ReactNode;
}) => {
  const { data, error, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } = useInfiniteQuery<
    PostPage,
    Error,
    PostFeedData,
    (string | number)[],
    number | string
  >({
    queryKey: ["posts", userProfileId ?? "", feed ?? "", communityId ?? "", algo ?? ""],
    queryFn: ({ pageParam }) =>
      fetchPosts(pageParam as number | string, userProfileId, feed, communityId, algo),
    initialPageParam: 1,
    initialData: initialData
      ? { pages: [initialData], pageParams: [1] }
      : undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  // A failed refetch keeps the posts that are already on screen; only an empty feed shows the error.
  if (!data) {
    return <p className="p-8 text-center text-body text-textGray">{error ? "Something went wrong!" : "Loading..."}</p>;
  }

  const allPosts = data.pages.flatMap((page: PostPage) => page.posts);

  return (
    <InfiniteList
      hasMore={!!hasNextPage}
      isLoading={isFetching}
      isError={isFetchNextPageError}
      onLoadMore={() => fetchNextPage()}
      end={
        allPosts.length === 0 && empty ? (
          empty
        ) : (
          <p className="p-4 text-center text-body text-textGray">All posts loaded!</p>
        )
      }
    >
      {allPosts.map((post: PostWithDetails) => (
        <Post key={post.id} post={post} inCommunity={!!communityId} />
      ))}
    </InfiniteList>
  );
};

export default InfiniteFeed;
