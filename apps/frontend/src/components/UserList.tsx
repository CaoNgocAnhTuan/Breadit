"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import InfiniteList from "./InfiniteList";
import UserCard from "./UserCard";
import { jsonOrThrow } from "@/lib/api";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

type UserSummary = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
  bio: string | null;
};

const UserList = ({
  username,
  type,
  initialUsers,
  initialHasMore,
}: {
  username: string;
  type: "followers" | "following";
  initialUsers: UserSummary[];
  initialHasMore: boolean;
}) => {
  const { data, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } = useInfiniteQuery({
    queryKey: ["users", username, type],
    queryFn: async ({ pageParam }) => {
      const res = await fetch(
        `${BACKEND_URL}/api/users/${username}/${type}?cursor=${pageParam}`,
        { credentials: "include" }
      );
      return jsonOrThrow<{ users: UserSummary[]; hasMore: boolean }>(res);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length + 1 : undefined,
    initialData: {
      pages: [{ users: initialUsers, hasMore: initialHasMore }],
      pageParams: [1],
    },
  });

  // A user can come twice: a double follow in the database, or a row that moved to the next page.
  const allUsers = [
    ...new Map(data.pages.flatMap((page) => page.users).map((u) => [u.id, u])).values(),
  ];

  if (allUsers.length === 0) {
    return <p className="p-8 text-center text-body text-textGray">No users found.</p>;
  }

  return (
    <InfiniteList
      hasMore={!!hasNextPage}
      isLoading={isFetching}
      isError={isFetchNextPageError}
      onLoadMore={() => fetchNextPage()}
      end={<p className="p-4 text-center text-body text-textGray">All users loaded.</p>}
    >
      {allUsers.map((user) => (
        <UserCard key={user.id} user={user} />
      ))}
    </InfiniteList>
  );
};

export default UserList;
