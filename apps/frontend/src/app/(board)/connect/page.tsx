import { redirect } from "next/navigation";
import { getSession, serverFetch } from "@/lib/session";
import PageHeader from "@/components/PageHeader";
import ConnectFeed from "./ConnectFeed";

export default async function ConnectPage() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");

  const res = await serverFetch("/api/users/connect?cursor=1");
  const data = res.ok
    ? await res.json()
    : { users: [], hasMore: false };

  return (
    <div>
      <PageHeader title="Connect" sub="People you might know" back="/" />

      {data.users.length === 0 ? (
        <p className="py-10 text-center text-body text-textGray">No suggestions right now &mdash; check back later</p>
      ) : (
        <ConnectFeed initialUsers={data.users} initialHasMore={data.hasMore} />
      )}
    </div>
  );
}
