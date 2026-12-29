"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import ChatPopup, { type ChatPopupHandle, type OtherUser } from "./ChatPopup";
import type { IncomingMessage } from "./LiveUpdates";
import { api } from "@/lib/api";
import { markConversationRead } from "@/lib/messageCache";
import { useSession } from "@/providers/SessionProvider";

const MAX_POPUPS = 3;

// 1 popup below 690 px, then 2, and 3 from 1078 px, so none goes past the left edge.
const popupsThatFit = () =>
  window.innerWidth >= 1078 ? MAX_POPUPS : window.innerWidth >= 690 ? 2 : 1;

const onResize = (change: () => void) => {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
};

export default function ChatPopupManager() {
  const session = useSession();
  const queryClient = useQueryClient();

  const [popups, setPopups] = useState<ChatPopupHandle[]>([]);
  const fit = useSyncExternalStore(onResize, popupsThatFit, () => MAX_POPUPS);
  // A thread page has its message box at the bottom, and the popups stand above it.
  const onThread = /^\/messages\/\d+/.test(usePathname());

  // keep popups in a ref so the event handlers always have the fresh value
  const popupsRef = useRef<ChatPopupHandle[]>([]);
  popupsRef.current = popups;

  const fetchConvDetails = useCallback(
    async (conversationId: number): Promise<OtherUser | null> => {
      const res = await api(`/api/conversations/${conversationId}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data.otherMember as OtherUser;
    },
    [],
  );

  const openOrUpdatePopup = useCallback(
    async (conversationId: number, senderHint?: OtherUser, incoming = false) => {
      const existing = popupsRef.current.find(
        (p) => p.conversationId === conversationId,
      );

      if (existing) {
        setPopups((prev) => {
          const at = prev.findIndex((p) => p.conversationId === conversationId);
          if (at < 0) return prev;
          const old = prev[at];
          // A new message in a minimized popup is counted. The popup reads the message itself.
          const next = incoming && old.minimized ? { ...old, unread: old.unread + 1 } : old;
          // One that is hidden for lack of room moves to the end, where it shows.
          if (at < prev.length - popupsThatFit()) return [...prev.filter((p) => p !== old), next];
          return next === old ? prev : prev.map((p) => (p === old ? next : p));
        });
        return;
      }

      // need to open a new popup — resolve otherUser
      const otherUser =
        senderHint ?? (await fetchConvDetails(conversationId));
      if (!otherUser) return;

      const newPopup: ChatPopupHandle = {
        conversationId,
        otherUser,
        minimized: false,
        unread: 0,
      };

      setPopups((prev) => {
        if (prev.some((p) => p.conversationId === conversationId)) return prev;
        const next = [...prev, newPopup];
        // trim to max, removing leftmost (oldest)
        return next.length > MAX_POPUPS ? next.slice(next.length - MAX_POPUPS) : next;
      });
    },
    [fetchConvDetails],
  );

  useEffect(() => {
    // A message from the other side in a conversation that is not on screen (sent by LiveUpdates).
    const onIncoming = (e: Event) => {
      const { conversationId, sender } = (e as CustomEvent<IncomingMessage>).detail;
      openOrUpdatePopup(conversationId, sender, true);
    };
    const onOpenPopup = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      openOrUpdatePopup(detail.conversationId, detail.senderHint);
    };
    window.addEventListener("chat:incoming", onIncoming);
    window.addEventListener("open-chat-popup", onOpenPopup);
    return () => {
      window.removeEventListener("chat:incoming", onIncoming);
      window.removeEventListener("open-chat-popup", onOpenPopup);
    };
  }, [openOrUpdatePopup]);


  const closePopup = (conversationId: number) => {
    setPopups((prev) => prev.filter((p) => p.conversationId !== conversationId));
  };

  const toggleMinimize = (conversationId: number) => {
    setPopups((prev) =>
      prev.map((p) =>
        p.conversationId === conversationId
          ? { ...p, minimized: !p.minimized, unread: p.minimized ? 0 : p.unread }
          : p,
      ),
    );
  };

  const markRead = (conversationId: number) => {
    setPopups((prev) =>
      prev.map((p) =>
        p.conversationId === conversationId ? { ...p, unread: 0 } : p,
      ),
    );
    void markConversationRead(queryClient, conversationId);
  };

  if (!session?.user || popups.length === 0) return null;

  return (
    <div
      className={`fixed right-2 md:right-4 lg:right-20 z-[65] flex items-end gap-3 pointer-events-none ${
        onThread ? "bottom-24" : "bottom-0"
      }`}
    >
      {popups.map((popup, i) => {
        // A popup that does not fit is only hidden, and counts as minimized: what was typed stays.
        const hidden = i < popups.length - fit;
        return (
          <div key={popup.conversationId} hidden={hidden} className="pointer-events-auto">
            <ChatPopup
              popup={hidden ? { ...popup, minimized: true } : popup}
              onClose={() => closePopup(popup.conversationId)}
              onToggleMinimize={() => toggleMinimize(popup.conversationId)}
              onRead={() => markRead(popup.conversationId)}
            />
          </div>
        );
      })}
    </div>
  );
}
