import PageHeader from "@/components/PageHeader";
import UserList from "@/components/UserList";
import { serverFetch } from "@/lib/session";
import { notFound } from "next/navigation";

const FollowersPage = async ({
  params,
}: {
  params: Promise<{ username: string }>;
}) => {
  const { username } = await params;

  const res = await serverFetch(`/api/users/${username}/followers?cursor=1`);
  if (!res.ok) return notFound();
  const { users, hasMore } = await res.json();

  return (
    <div>
      <PageHeader title={`@${username}`} sub="Followers" back={`/${username}`} />
      <UserList
        username={username}
        type="followers"
        initialUsers={users}
        initialHasMore={hasMore}
      />
    </div>
  );
};

export default FollowersPage;
