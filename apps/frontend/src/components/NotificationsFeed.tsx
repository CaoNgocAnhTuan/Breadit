"use client";

import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { shortTime } from "@/lib/format";
import Avatar from "./Avatar";
import InfiniteList from "./InfiniteList";
import LoadError from "./LoadError";
import PageHeader from "./PageHeader";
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

  // A live notification pushes the rows down, so one can come again on the next page.
  const allItems = data
    ? [...new Map(data.pages.flatMap((p) => p.items).map((n) => [n.id, n])).values()]
    : [];

  return (
    <div>
      <PageHeader title="Notifications" back="/">
        {/* Under 500 px the title and these words do not both fit, so an icon stands for them. */}
        {data && (
          <button
            onClick={() => markAllRead.mutate()}
            title="Mark all as read"
            className="flex h-9 min-w-9 items-center justify-center rounded-full text-body text-iconBlue hover:underline"
          >
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="xsm:hidden">
              <path d="M2 13l5 5L18 7M12 17l1 1L23 7" />
            </svg>
            <span className="sr-only xsm:not-sr-only">Mark all as read</span>
          </button>
        )}
      </PageHeader>
      {!data ? (
        isError ? (
          <LoadError onRetry={() => refetch()} />
        ) : (
          <p className="py-10 text-center text-body text-textGray">Loading…</p>
        )
      ) : (
        <>
          {allItems.length === 0 && (
            <p className="py-10 text-center text-body text-textGray">No notifications yet</p>
          )}
          <InfiniteList
            hasMore={!!hasNextPage}
            isLoading={isFetching}
            isError={isFetchNextPageError}
            onLoadMore={() => fetchNextPage()}
            end={
              allItems.length > 0 ? (
                <p className="py-4 text-center text-body text-textGray">All caught up</p>
              ) : null
            }
          >
            {allItems.map((n) => (
              <div
                key={n.id}
                onClick={() => handleClick(n)}
                className={`flex cursor-pointer items-start gap-2 border-b border-borderGray px-4 py-3 hover:bg-white/5 ${
                  !n.readAt ? "bg-[#0d1926]" : ""
                }`}
              >
                <Avatar img={n.actor.img} size={40} alt={n.actor.username} />
                <div className="min-w-0 break-words">
                  <p className="text-body">
                    <span className="font-bold">{n.actor.displayName ?? n.actor.username}</span>{" "}
                    <span className="text-textGray">{notifText(n.type)}</span>
                  </p>
                  <span className="text-meta text-textGray" suppressHydrationWarning>{shortTime(n.createdAt)}</span>
                </div>
                {!n.readAt && (
                  <div className="ml-auto mt-1 h-2 w-2 shrink-0 rounded-full bg-iconBlue" />
                )}
              </div>
            ))}
          </InfiniteList>
        </>
      )}
    </div>
  );
};

export default NotificationsFeed;
