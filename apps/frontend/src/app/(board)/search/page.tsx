import Link from "next/link";
import { serverFetch } from "@/lib/session";
import Image from "@/components/Image";
import Search from "@/components/Search";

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
      <div className="sticky top-0 bg-black/80 backdrop-blur-sm z-10 px-4 py-3 border-b border-borderGray">
        <h1 className="font-bold text-xl break-words">
          {query ? `Search results for "${query}"` : "Search"}
        </h1>
        {/* The right bar holds the search box from 988 px. */}
        <div className="lg:hidden mt-2">
          <Search />
        </div>
      </div>

      {!query && (
        <p className="text-center text-textGray py-10">Enter a query to search.</p>
      )}

      {query && !hasResults && (
        <p className="text-center text-textGray py-10">No results for &ldquo;{query}&rdquo;</p>
      )}

      {results.users.length > 0 && (
        <section className="border-b border-borderGray">
          <p className="px-4 pt-4 pb-2 font-bold text-sm text-textGray uppercase tracking-wide">People</p>
          {results.users.map((u) => (
            <Link
              key={u.id}
              href={`/${u.username}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-white/5"
            >
              <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-iconBlue/20">
                <Image
                  path={u.img || "general/noAvatar.png"}
                  alt={u.username}
                  fill
                  className="object-cover object-center"
                  tr
                />
              </div>
              <div>
                <p className="font-semibold leading-tight">{u.displayName ?? u.username}</p>
                <p className="text-textGray text-sm">@{u.username}</p>
              </div>
            </Link>
          ))}
        </section>
      )}

      {results.hashtags.length > 0 && (
        <section className="border-b border-borderGray">
          <p className="px-4 pt-4 pb-2 font-bold text-sm text-textGray uppercase tracking-wide">Hashtags</p>
          {results.hashtags.map((h) => (
            <Link
              key={h.id}
              href={`/hashtag/${h.tag}`}
              className="block px-4 py-3 hover:bg-white/5 font-semibold"
            >
              #{h.tag}
            </Link>
          ))}
        </section>
      )}

      {results.communities.length > 0 && (
        <section className="border-b border-borderGray">
          <p className="px-4 pt-4 pb-2 font-bold text-sm text-textGray uppercase tracking-wide">Communities</p>
          {results.communities.map((c) => (
            <Link
              key={c.id}
              href={`/c/${c.slug}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-white/5"
            >
              <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-iconBlue/20">
                <Image
                  path={c.img || "general/noAvatar.png"}
                  alt={c.name}
                  fill
                  className="object-cover object-center"
                  tr
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold leading-tight truncate">{c.name}</p>
                <p className="text-textGray text-sm truncate">c/{c.slug}</p>
              </div>
            </Link>
          ))}
        </section>
      )}

      {results.posts.length > 0 && (
        <section>
          <p className="px-4 pt-4 pb-2 font-bold text-sm text-textGray uppercase tracking-wide">Posts</p>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {results.posts.map((p: any) => (
            <Link
              key={p.id}
              href={`/${p.user.username}/status/${p.id}`}
              className="flex flex-col px-4 py-3 hover:bg-white/5 border-b border-borderGray"
            >
              <span className="text-textGray text-sm">@{p.user.username}</span>
              <span className="line-clamp-2">{p.desc}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
