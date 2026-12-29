import { redirect } from "next/navigation";
import { getSession, serverFetch } from "@/lib/session";
import SavedFeed from "@/components/SavedFeed";

export default async function BookmarksPage() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");

  const res = await serverFetch("/api/users/me/saved?cursor=1");
  const data = res.ok ? await res.json() : undefined;

  return (
    <div>
      <div className="sticky top-0 bg-black/80 backdrop-blur-sm z-10 px-4 py-3 border-b border-borderGray">
        <h1 className="font-bold text-xl">Bookmarks</h1>
      </div>
      <SavedFeed initialData={data} />
    </div>
  );
}
