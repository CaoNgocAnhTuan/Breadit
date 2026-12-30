import InfiniteFeed from "./InfiniteFeed";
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
  const res = await serverFetch(`/api/posts?${params}`);
  const initialData = res.ok ? await res.json() : undefined;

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
