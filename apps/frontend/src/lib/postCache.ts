import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";
import type { PostWithDetails } from "@/components/Post";

// The lists of posts in the cache: feeds, profile tabs, hashtag pages and Bookmarks.
export const POST_LIST_KEYS = [["posts"], ["profile-posts"], ["hashtag"], ["saved-posts"]];

type PostList = InfiniteData<{ posts: PostWithDetails[] }>;
type Patchable = Pick<
  PostWithDetails,
  "_count" | "likes" | "rePosts" | "saves" | "desc" | "media" | "mentions" | "updatedAt"
>;

type Cached = { queryKey: QueryKey; state: { data?: unknown } };

// The replies tab of a profile holds comments, and they have their own ids.
const isReplies = (query: Cached) =>
  query.queryKey[0] === "profile-posts" && query.queryKey[2] === "replies";

const holds = (list: PostList | undefined, postId: number) =>
  !!list?.pages.some((page) => page.posts.some((p) => p.id === postId || p.rePost?.id === postId));

async function changeLists(
  qc: QueryClient,
  postId: number,
  // eslint-disable-next-line no-unused-vars -- a name in a type, not a variable
  change: (posts: PostWithDetails[]) => PostWithDetails[],
) {
  for (const queryKey of POST_LIST_KEYS) {
    const filters = {
      queryKey,
      predicate: (query: Cached) =>
        !isReplies(query) && holds(query.state.data as PostList | undefined, postId),
    };
    // A request that is on its way would bring the old state back. Wait for the cancel:
    // it puts the old data back, and that must not come after our change.
    await qc.cancelQueries(filters);
    qc.setQueriesData<PostList>(
      filters,
      (old) => old && { ...old, pages: old.pages.map((page) => ({ ...page, posts: change(page.posts) })) },
    );
  }
}

/** Changes one post wherever it is in the lists, also inside a repost. */
export function updatePostInCaches(
  qc: QueryClient,
  postId: number,
  // eslint-disable-next-line no-unused-vars -- a name in a type, not a variable
  patch: (post: Patchable) => Partial<Patchable>,
) {
  return changeLists(qc, postId, (posts) =>
    posts.map((p) => {
      // A repost row shows the numbers of the post inside it.
      if (p.rePost?.id === postId) return { ...p, rePost: { ...p.rePost, ...patch(p.rePost) } };
      return p.id === postId ? { ...p, ...patch(p) } : p;
    }),
  );
}

/** Takes a deleted post out of the lists, with the reposts of it. */
export function removePostFromCaches(qc: QueryClient, postId: number) {
  return changeLists(qc, postId, (posts) =>
    posts.filter((p) => p.id !== postId && p.rePost?.id !== postId),
  );
}
