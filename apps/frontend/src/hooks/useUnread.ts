import { useQuery } from "@tanstack/react-query";
import { api, jsonOrThrow } from "@/lib/api";
import { UNREAD_MESSAGES_KEY } from "@/lib/messageCache";
import { useSession } from "@/providers/SessionProvider";

export const UNREAD_NOTIFICATIONS_KEY = ["unread", "notifications"];

/** The number of conversations with unread messages, as the server counts it. */
export function useUnreadMessages(): number {
  const signedIn = !!useSession()?.user;
  const { data } = useQuery({
    queryKey: UNREAD_MESSAGES_KEY,
    queryFn: async () =>
      (await jsonOrThrow<{ count: number }>(await api("/api/conversations/unread-count"))).count,
    enabled: signedIn,
  });
  return data ?? 0;
}

export function useUnreadNotifications(): number {
  const signedIn = !!useSession()?.user;
  const { data } = useQuery({
    queryKey: UNREAD_NOTIFICATIONS_KEY,
    queryFn: async () =>
      (await jsonOrThrow<{ total: number }>(await api("/api/notifications?unread=true&cursor=1"))).total,
    enabled: signedIn,
  });
  return data ?? 0;
}
