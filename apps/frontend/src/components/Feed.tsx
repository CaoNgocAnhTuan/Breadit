import { cookies } from "next/headers";
import InfiniteFeed from "./InfiniteFeed";
import { SEEN_COOKIE, feedName, inSeenCookie } from "@/lib/seenPosts";
import { serverFetch } from "@/lib/session";

const Feed = async ({
  userProfileId,
  feed,
  algo,
  empty,
}: {
  userProfileId?: string;
  feed?: string;
  algo?: string;
  // Shown in place of the end line when the feed has no post.
  empty?: React.ReactNode;
}) => {
  const params = new URLSearchParams({ cursor: "1" });
  if (userProfileId) params.set("user", userProfileId);
  if (feed) params.set("feed", feed);
  if (algo) params.set("algo", algo);
  // A feed with a memory of seen posts gets no page from here: the server does not know the memory,
  // so the old posts would show for a moment. The browser loads the right list.
  const name = userProfileId ? undefined : feedName(feed, algo);
  const remembered = !!name && inSeenCookie((await cookies()).get(SEEN_COOKIE)?.value, name);
  const res = remembered ? undefined : await serverFetch(`/api/posts?${params}`);
  const initialData = res?.ok ? await res.json() : undefined;

  return (
    <InfiniteFeed
      key={[userProfileId ?? "", feed ?? "", algo ?? "", ""].join("|")}
      userProfileId={userProfileId}
      feed={feed}
      algo={algo}
      initialData={initialData}
      empty={empty}
    />
  );
};

export default Feed;
