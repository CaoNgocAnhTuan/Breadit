"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { formatCount } from "@/lib/format";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

type TrendingTag = { tag: string; postCount: number };

const PopularTags = () => {
  const { data: tags = [] } = useQuery<TrendingTag[]>({
    queryKey: ["trending-hashtags"],
    queryFn: async () => {
      const res = await fetch(`${BACKEND_URL}/api/hashtags/trending`, {
        credentials: "include",
      });
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  if (tags.length === 0) return null;

  return (
    <div className="shrink-0 overflow-hidden rounded-2xl border border-borderGray">
      <h2 className="px-4 py-3 text-title font-bold text-textGrayLight">Trending</h2>
      {tags.slice(0, 3).map((t) => (
        <Link
          key={t.tag}
          href={`/hashtag/${t.tag}`}
          className="block px-4 py-2 transition-colors hover:bg-white/5"
        >
          <p className="truncate font-bold text-textGrayLight">#{t.tag}</p>
          <span className="text-meta text-textGray">
            {formatCount(t.postCount)} posts
          </span>
        </Link>
      ))}
      <Link href="/search" className="block px-4 py-3 text-iconBlue hover:bg-white/5">
        Show More
      </Link>
    </div>
  );
};

export default PopularTags;
