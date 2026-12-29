import PageHeader from "@/components/PageHeader";
import UserList from "@/components/UserList";
import { serverFetch } from "@/lib/session";
import { notFound } from "next/navigation";

const FollowingPage = async ({
  params,
}: {
  params: Promise<{ username: string }>;
}) => {
  const { username } = await params;

  const res = await serverFetch(`/api/users/${username}/following?cursor=1`);
  if (!res.ok) return notFound();
  const { users, hasMore } = await res.json();

  return (
    <div>
      <PageHeader title={`@${username}`} sub="Following" back={`/${username}`} />
      <UserList
        username={username}
        type="following"
        initialUsers={users}
        initialHasMore={hasMore}
      />
    </div>
  );
};

export default FollowingPage;
