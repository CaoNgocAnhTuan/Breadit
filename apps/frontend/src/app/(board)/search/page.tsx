import Link from "next/link";
import { serverFetch } from "@/lib/session";
import Image from "@/components/Image";
import Search from "@/components/Search";
import Avatar from "@/components/Avatar";
import PageHeader from "@/components/PageHeader";
import { plainText } from "@/lib/postText";

type SearchUser = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
};

type SearchHashtag = { id: number; tag: string };

type SearchCommunity = { id: number; name: string; slug: string; img: string | null };

type SearchPost = {
  id: number;
  desc: string | null;
  user: { username: string };
};

type SearchResults = {
  posts: SearchPost[];
  users: SearchUser[];
  hashtags: SearchHashtag[];
  communities: SearchCommunity[];
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  let results: SearchResults = { posts: [], users: [], hashtags: [], communities: [] };

  if (query) {
    const res = await serverFetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (res.ok) results = await res.json();
  }

  const hasResults =
    results.users.length > 0 ||
    results.hashtags.length > 0 ||
    results.communities.length > 0 ||
    results.posts.length > 0;

  return (
    <div>
      <PageHeader title={query ? `Search results for "${query}"` : "Search"} back="/" />
      {/* The right bar holds the search box from 988 px. */}
      <div className="border-b border-borderGray px-4 py-2 lg:hidden">
        <Search />
      </div>

      {!query && <p className="py-10 text-center text-body text-textGray">Enter a query to search.</p>}

      {query && !hasResults && (
        <p className="py-10 text-center text-body text-textGray">No results for &ldquo;{query}&rdquo;</p>
      )}

      {results.users.length > 0 && (
        <section className="border-b border-borderGray">
          <h2 className="px-4 pb-1 pt-3 text-title font-bold">People</h2>
          {results.users.map((u) => (
            <Link key={u.id} href={`/${u.username}`} className="flex items-center gap-2 px-4 py-3 text-body hover:bg-white/5">
              <Avatar img={u.img} size={40} alt={u.username} />
              <div className="min-w-0">
                <p className="truncate font-bold">{u.displayName ?? u.username}</p>
                <p className="truncate text-textGray">@{u.username}</p>
              </div>
            </Link>
          ))}
        </section>
      )}

      {results.hashtags.length > 0 && (
        <section className="border-b border-borderGray">
          <h2 className="px-4 pb-1 pt-3 text-title font-bold">Hashtags</h2>
          {results.hashtags.map((h) => (
            <Link key={h.id} href={`/hashtag/${h.tag}`} className="block break-all px-4 py-3 text-body font-bold hover:bg-white/5">
              #{h.tag}
            </Link>
          ))}
        </section>
      )}

      {results.communities.length > 0 && (
        <section className="border-b border-borderGray">
          <h2 className="px-4 pb-1 pt-3 text-title font-bold">Communities</h2>
          {results.communities.map((c) => (
            <Link key={c.id} href={`/c/${c.slug}`} className="flex items-center gap-2 px-4 py-3 text-body hover:bg-white/5">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-iconBlue/20">
                <Image path={c.img || "general/event.png"} alt={c.name} w={40} h={40} className="h-full w-full object-cover" tr />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold">{c.name}</p>
                <p className="truncate text-textGray">c/{c.slug}</p>
              </div>
            </Link>
          ))}
        </section>
      )}

      {results.posts.length > 0 && (
        <section>
          <h2 className="px-4 pb-1 pt-3 text-title font-bold">Posts</h2>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {results.posts.map((p: any) => (
            <Link
              key={p.id}
              href={`/${p.user.username}/status/${p.id}`}
              className="flex flex-col border-b border-borderGray px-4 py-3 text-body hover:bg-white/5"
            >
              <span className="truncate text-textGray">@{p.user.username}</span>
              <span className="line-clamp-2 break-words">{plainText(p.desc ?? "")}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
