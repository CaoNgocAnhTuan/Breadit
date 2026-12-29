import { redirect } from "next/navigation";
import { getSession, serverFetch } from "@/lib/session";
import PageHeader from "@/components/PageHeader";
import SavedFeed from "@/components/SavedFeed";

export default async function BookmarksPage() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");

  const res = await serverFetch("/api/users/me/saved?cursor=1");
  const data = res.ok ? await res.json() : undefined;

  return (
    <div>
      <PageHeader title="Bookmarks" back="/" />
      <SavedFeed initialData={data} />
    </div>
  );
}
