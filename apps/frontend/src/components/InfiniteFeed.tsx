"use client";

import { type InfiniteData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import Post, { PostWithDetails } from "./Post";
import { jsonOrThrow } from "@/lib/api";
import { FEED_AGAIN, add as noteSeen, feedName, list as seenIds, type FeedName } from "@/lib/seenPosts";
import { useSession } from "@/providers/SessionProvider";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

type PostPage = { posts: PostWithDetails[]; hasMore: boolean; nextCursor?: number | string | null };
// One list: first the posts that are not in `hidden`, then ("seen") the ones that are. `hidden` is
// fixed when the list starts, so all its pages leave out the same posts.
type PageParam = { cursor: number | string; phase: "fresh" | "seen"; hidden: number[] };
type PostFeedData = InfiniteData<PostPage, PageParam>;

const fetchPosts = async (
  { cursor, phase, hidden }: PageParam,
  userProfileId?: string,
  feed?: string,
  communityId?: number,
  algo?: string
): Promise<PostPage> => {
  const params = new URLSearchParams({ cursor: String(cursor) });
  if (userProfileId) params.set("user", userProfileId);
  if (feed) params.set("feed", feed);
  if (communityId) params.set("communityId", String(communityId));
  if (algo) params.set("algo", algo);
  if (phase === "fresh" && hidden.length > 0) params.set("seen", hidden.join(","));
  const res = await fetch(`${BACKEND_URL}/api/posts?${params}`, {
    credentials: "include",
  });
  return jsonOrThrow<PostPage>(res);
};

// The posts of the pages, each one once: the ones of the list, and under them the seen ones.
function split(data: PostFeedData | undefined) {
  const fresh: PostWithDetails[] = [];
  const old: PostWithDetails[] = [];
  const shown = new Set<number>();
  data?.pages.forEach((page, i) => {
    const { phase, hidden } = data.pageParams[i];
    for (const post of page.posts) {
      if (shown.has(post.id)) continue;
      // The part under the line holds seen posts only.
      if (phase === "seen" && !hidden.includes(post.id)) continue;
      shown.add(post.id);
      (phase === "seen" ? old : fresh).push(post);
    }
  });
  return { fresh, old };
}

function nextParam(last: PostPage, pages: PostPage[], param: PageParam, params: PageParam[]): PageParam | undefined {
  const { hidden, phase } = param;
  // All seen posts are under the line: the rest of the normal list is on the page already.
  if (phase === "seen" && split({ pages, pageParams: params }).old.length >= hidden.length) return undefined;
  if (last.nextCursor != null) return { ...param, cursor: last.nextCursor };
  return phase === "fresh" && hidden.length > 0 ? { cursor: 1, phase: "seen", hidden } : undefined;
}

// Notes the posts of the box that are on the screen: half of the post, or for a post that is higher
// than the screen, so much of it that it fills half of the screen.
function useNoteSeen(box: React.RefObject<HTMLDivElement | null>, userId?: string, name?: FeedName, rows?: string) {
  useEffect(() => {
    if (!userId || !name || !box.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const ids = entries
          .filter(
            (e) =>
              e.isIntersecting &&
              (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= (e.rootBounds?.height ?? innerHeight) / 2),
          )
          .map((e) => Number((e.target as HTMLElement).dataset.post));
        if (ids.length > 0) noteSeen(userId, name, ids);
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    box.current.querySelectorAll("[data-post]").forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [box, userId, name, rows]);
}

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
  const userId = useSession()?.user.id;
  // Home and the posts of Communities have a memory of seen posts. A profile and a community do not.
  const name = userId && !userProfileId && !communityId ? feedName(feed, algo) : undefined;
  const queryClient = useQueryClient();
  const queryKey = ["posts", userProfileId ?? "", feed ?? "", communityId ?? "", algo ?? ""];

  // The first page of a new query: after a reload it leaves out what the memory holds. A page that the
  // server drew leaves nothing out.
  const [start] = useState<PageParam>(() => ({
    cursor: 1,
    phase: "fresh",
    hidden: name && userId && !initialData ? seenIds(userId, name) : [],
  }));

  const { data, error, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError, refetch } = useInfiniteQuery<
    PostPage,
    Error,
    PostFeedData,
    (string | number)[],
    PageParam
  >({
    queryKey,
    queryFn: ({ pageParam }) => fetchPosts(pageParam, userProfileId, feed, communityId, algo),
    initialPageParam: start,
    initialData: initialData
      ? { pages: [initialData], pageParams: [start] }
      : undefined,
    getNextPageParam: nextParam,
    // Another tab and back shows such a list as it was left. A new one is a click on its tab.
    ...(name ? { staleTime: Infinity, gcTime: Infinity } : {}),
  });

  const [again, setAgain] = useState<"loading" | "failed">();
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // A click on the open tab: to the top, and a new list without the posts that were on the screen.
  const loadAgain = useCallback(async () => {
    if (!userId || !name || busy.current) return;
    if (!queryClient.getQueryData(queryKey)) {
      void refetch({ cancelRefetch: false });
      return;
    }
    busy.current = true;
    setAgain("loading");
    const param: PageParam = { cursor: 1, phase: "fresh", hidden: seenIds(userId, name) };
    window.scrollTo(0, 0);
    try {
      const page = await fetchPosts(param, userProfileId, feed, communityId, algo);
      // A next page of the old list that is on its way must not come back after this.
      await queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.setQueryData<PostFeedData>(queryKey, { pages: [page], pageParams: [param] });
      if (mounted.current) window.scrollTo(0, 0);
      setAgain(undefined);
    } catch {
      setAgain("failed");
    } finally {
      busy.current = false;
    }
    // The key is made of these values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, name, userProfileId, feed, communityId, algo, queryClient, refetch]);

  useEffect(() => {
    if (!name) return;
    const onAgain = (e: Event) => {
      if ((e as CustomEvent<FeedName>).detail === name) void loadAgain();
    };
    window.addEventListener(FEED_AGAIN, onAgain);
    return () => window.removeEventListener(FEED_AGAIN, onAgain);
  }, [name, loadAgain]);

  const { fresh, old } = split(data);
  const box = useRef<HTMLDivElement>(null);
  useNoteSeen(box, userId, name, [...fresh, ...old].map((p) => p.id).join());

  // A failed refetch keeps the posts that are already on screen; only an empty feed shows the error.
  if (!data) {
    return <p className="p-8 text-center text-body text-textGray">{error ? "Something went wrong!" : "Loading..."}</p>;
  }

  const rows = (posts: PostWithDetails[]) =>
    posts.map((post) => (
      <div key={post.id} data-post={post.id}>
        <Post post={post} inCommunity={!!communityId} />
      </div>
    ));

  return (
    <div ref={box}>
      {again === "loading" && <p className="p-4 text-center text-body text-textGray">Loading…</p>}
      {again === "failed" && <LoadError text="Could not load new posts." onRetry={loadAgain} />}
      <InfiniteList
        hasMore={!!hasNextPage}
        isLoading={isFetching || again === "loading"}
        isError={isFetchNextPageError}
        onLoadMore={() => fetchNextPage()}
        end={
          fresh.length === 0 && old.length === 0 && empty ? (
            empty
          ) : (
            <p className="p-4 text-center text-body text-textGray">All posts loaded!</p>
          )
        }
      >
        {rows(fresh)}
        {old.length > 0 && (
          <p className="border-b border-borderGray px-4 py-3 text-center text-meta text-textGray">
            You have seen the posts below
          </p>
        )}
        {rows(old)}
      </InfiniteList>
    </div>
  );
};

export default InfiniteFeed;
