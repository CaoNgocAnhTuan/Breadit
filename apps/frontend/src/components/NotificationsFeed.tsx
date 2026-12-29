"use client";

import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { format } from "timeago.js";
import Image from "./Image";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import { api, jsonOrThrow } from "@/lib/api";
import { UNREAD_NOTIFICATIONS_KEY } from "@/hooks/useUnread";
import type { NotificationItem } from "@breadit/shared";

type NotifPage = { items: NotificationItem[]; nextCursor: number | null; total: number };

const fetchNotifications = async (cursor: number): Promise<NotifPage> => {
  const res = await api(`/api/notifications?cursor=${cursor}`);
  return jsonOrThrow<NotifPage>(res);
};

function notifText(type: NotificationItem["type"]): string {
  switch (type) {
    case "LIKE": return "liked your post";
    case "REPLY": return "replied to your post";
    case "REPOST": return "reposted your post";
    case "FOLLOW": return "followed you";
    case "MENTION": return "mentioned you in a post";
    case "COMMUNITY_POST": return "submitted a post pending your approval";
    case "COMMUNITY_NEW_POST": return "posted in a community you're in";
    case "REPORT": return "reported a post for review";
    default: return "sent you a notification";
  }
}

function notifLink(n: NotificationItem): string {
  if (n.type === "FOLLOW") return `/${n.actor.username}`;
  if (n.type === "REPORT") return "/admin-console/reports";
  if (n.post) return `/${n.post.user.username}/status/${n.post.id}`;
  return "/notifications";
}

// `initialData` is missing when the server could not load the list: then the browser loads it.
const NotificationsFeed = ({ initialData }: { initialData?: NotifPage }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetching, isFetchNextPageError } = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => fetchNotifications(pageParam as number),
    initialPageParam: 1,
    initialData: initialData && { pages: [initialData], pageParams: [1] },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  // Marks one row, or all rows, as read in the loaded list without waiting for the server.
  const setRead = (id?: number) => {
    const readAt = new Date().toISOString();
    queryClient.setQueryData<InfiniteData<NotifPage>>(["notifications"], (old) =>
      old && {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((n) =>
            !n.readAt && (id === undefined || n.id === id) ? { ...n, readAt } : n,
          ),
        })),
      },
    );
  };

  const markRead = useMutation({
    mutationFn: async (id: number) => {
      const res = await api(`/api/notifications/${id}/read`, { method: "PATCH" });
      if (!res.ok) throw new Error(String(res.status));
    },
    onMutate: (id) => {
      setRead(id);
      queryClient.setQueryData<number>(UNREAD_NOTIFICATIONS_KEY, (n) => n && n - 1);
    },
    // The row and the badge were changed early: ask the server what is true.
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: UNREAD_NOTIFICATIONS_KEY });
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const res = await api("/api/notifications/read-all", { method: "PATCH" });
      if (!res.ok) throw new Error(String(res.status));
    },
    onSuccess: () => {
      setRead();
      queryClient.setQueryData<number>(UNREAD_NOTIFICATIONS_KEY, 0);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const handleClick = (n: NotificationItem) => {
    if (!n.readAt) markRead.mutate(n.id);
    router.push(notifLink(n));
  };

  if (!data) {
    return isError ? (
      <LoadError onRetry={() => refetch()} />
    ) : (
      <p className="text-center text-textGray py-10">Loading…</p>
    );
  }

  // A live notification pushes the rows down, so one can come again on the next page.
  const allItems = [...new Map(data.pages.flatMap((p) => p.items).map((n) => [n.id, n])).values()];

  return (
    <div>
      <div className="flex justify-end px-4 py-2 border-b border-borderGray">
        <button
          onClick={() => markAllRead.mutate()}
          className="text-sm text-iconBlue hover:underline"
        >
          Mark all as read
        </button>
      </div>
      {allItems.length === 0 && (
        <p className="text-center text-textGray py-10">No notifications yet</p>
      )}
      <InfiniteList
        hasMore={!!hasNextPage}
        isLoading={isFetching}
        isError={isFetchNextPageError}
        onLoadMore={() => fetchNextPage()}
        end={
          allItems.length > 0 ? (
            <p className="text-center text-textGray py-4">All caught up</p>
          ) : null
        }
      >
        {allItems.map((n) => (
          <div
            key={n.id}
            onClick={() => handleClick(n)}
            className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-[#181818] border-b border-borderGray ${
              !n.readAt ? "bg-[#0d1926]" : ""
            }`}
          >
            <div className="w-10 h-10 relative rounded-full overflow-hidden flex-shrink-0">
              <Image
                path={n.actor.img || "general/noAvatar.png"}
                alt={n.actor.username}
                fill
                className="object-cover object-center"
                tr={true}
              />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="text-sm">
                <span className="font-bold">{n.actor.displayName ?? n.actor.username}</span>{" "}
                <span className="text-textGray">{notifText(n.type)}</span>
              </p>
              <span className="text-xs text-textGray" suppressHydrationWarning>{format(n.createdAt)}</span>
            </div>
            {!n.readAt && (
              <div className="w-2 h-2 bg-iconBlue rounded-full flex-shrink-0 mt-1 ml-auto" />
            )}
          </div>
        ))}
      </InfiniteList>
    </div>
  );
};

export default NotificationsFeed;
