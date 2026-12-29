"use client";

import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import FollowButton from "@/components/FollowButton";
import { api } from "@/lib/api";
import { buttonClass } from "@/lib/ui";

type ConnectUser = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
  bio: string | null;
  _count: { followers: number };
};

type Props = {
  initialUsers: ConnectUser[];
  initialHasMore: boolean;
};

export default function ConnectFeed({ initialUsers, initialHasMore }: Props) {
  const [users, setUsers] = useState<ConnectUser[]>(initialUsers);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [cursor, setCursor] = useState(2);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    setLoading(true);
    try {
      const res = await api(`/api/users/connect?cursor=${cursor}`);
      if (res.ok) {
        const data: { users: ConnectUser[]; hasMore: boolean } = await res.json();
        setUsers((prev) => [...prev, ...data.users]);
        setHasMore(data.hasMore);
        setCursor((c) => c + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-1 divide-y divide-borderGray">
        {users.map((person) => (
          <div key={person.id} className="flex items-center justify-between gap-2 px-4 py-3 text-body hover:bg-white/5">
            <Link href={`/${person.username}`} className="flex min-w-0 items-center gap-2">
              <Avatar img={person.img} size={40} alt={person.username} />
              <div className="min-w-0">
                <p className="truncate font-bold">{person.displayName || person.username}</p>
                <p className="truncate text-textGray">@{person.username}</p>
                {person.bio && <p className="line-clamp-1 break-all text-textGray">{person.bio}</p>}
                <p className="text-meta text-textGray">
                  {person._count.followers.toLocaleString()} follower{person._count.followers !== 1 ? "s" : ""}
                </p>
              </div>
            </Link>
            <FollowButton userId={person.id} isFollowed={false} username={person.username} />
          </div>
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center py-6">
          <button onClick={loadMore} disabled={loading} className={buttonClass("white", 36)}>
            {loading ? "Loading…" : "Show more"}
          </button>
        </div>
      )}

      {!hasMore && users.length > 0 && (
        <p className="py-6 text-center text-body text-textGray">You&apos;ve seen everyone</p>
      )}
    </div>
  );
}
