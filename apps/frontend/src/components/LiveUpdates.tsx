"use client";

import { useEffect } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { MessageItem, NotificationItem } from "@breadit/shared";
import { socket } from "@/socket";
import { useSession } from "@/providers/SessionProvider";
import {
  appendMessage,
  markConversationRead,
  refreshUnreadMessages,
  updateConversationLists,
} from "@/lib/messageCache";
import { isOpen } from "@/lib/openConversations";
import { UNREAD_NOTIFICATIONS_KEY } from "@/hooks/useUnread";

export type IncomingMessage = {
  conversationId: number;
  message: MessageItem;
  sender?: { id: string; username: string; displayName: string | null; img: string | null };
};

type NotifPages = InfiniteData<{ items: NotificationItem[] }>;

// The only listener for live messages and notifications. It writes them into the query cache,
// and the badges, the lists, the thread and the popups read from there.
export default function LiveUpdates() {
  const queryClient = useQueryClient();
  const myId = useSession()?.user.id;

  useEffect(() => {
    if (!myId) return;

    const onMessage = async (payload: IncomingMessage) => {
      const { conversationId, message } = payload;
      const mine = message.senderId === myId;
      const open = isOpen(conversationId);

      appendMessage(queryClient, conversationId, message);
      const loadLists = updateConversationLists(queryClient, payload, open || mine);

      if (open && !mine) {
        // Read first, then ask for the lists and the count. Else the badge shows 1 for a moment.
        await markConversationRead(queryClient, conversationId);
      } else {
        refreshUnreadMessages(queryClient);
        // ChatPopupManager opens a popup, or counts on a minimized one.
        if (!mine) window.dispatchEvent(new CustomEvent("chat:incoming", { detail: payload }));
      }
      loadLists();
    };

    const onNotification = (notification: NotificationItem) => {
      // The server keeps its count for 10 s and a new event does not clear that, so add 1 here.
      queryClient.setQueryData<number>(UNREAD_NOTIFICATIONS_KEY, (n) => (n === undefined ? n : n + 1));
      queryClient.setQueryData<NotifPages>(["notifications"], (old) => {
        if (!old || old.pages.some((p) => p.items.some((n) => n.id === notification.id))) return old;
        const [newest, ...older] = old.pages;
        return { ...old, pages: [{ ...newest, items: [notification, ...newest.items] }, ...older] };
      });
    };

    // What was sent while the socket was down did not arrive. The first connect is not a reconnect.
    const onReconnect = async () => {
      // Join a request that is running, so a bad network does not pile them up.
      const reload = (queryKey: string[]) =>
        queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
      // Messages first: the server marks a thread read when it sends it, so the count asked after is right.
      await reload(["messages"]);
      void reload(["conversations"]);
      void reload(["unread"]);
    };

    socket.on("newMessage", onMessage);
    socket.on("getNotification", onNotification);
    socket.io.on("reconnect", onReconnect);
    return () => {
      socket.off("newMessage", onMessage);
      socket.off("getNotification", onNotification);
      socket.io.off("reconnect", onReconnect);
    };
  }, [queryClient, myId]);

  return null;
}
