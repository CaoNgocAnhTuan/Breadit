import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { ConversationListItem, MessageItem } from "@breadit/shared";
import { api, jsonOrThrow } from "./api";

export type ConversationsPage = { items: ConversationListItem[]; nextCursor: number | null };
export type MessagesPage = { items: MessageItem[]; nextCursor: number | null };
type NewMessage = { conversationId: number; message: MessageItem };

// The list of /messages and the list of the chat drawer. Two entries on purpose: only the first
// one starts with data from the server.
const LIST_KEYS = [["conversations"], ["conversations", "drawer"]];
export const UNREAD_MESSAGES_KEY = ["unread", "messages"];

export async function fetchConversations(cursor?: number) {
  const params = cursor ? `?cursor=${cursor}` : "";
  return jsonOrThrow<ConversationsPage>(await api(`/api/conversations${params}`));
}

export async function fetchMessages(conversationId: number, cursor?: number) {
  const params = cursor ? `?cursor=${cursor}` : "";
  return jsonOrThrow<MessagesPage>(await api(`/api/conversations/${conversationId}/messages${params}`));
}

/** Adds a message to a loaded thread. A thread that was never loaded is fetched when it opens. */
export function appendMessage(qc: QueryClient, conversationId: number, message: MessageItem) {
  const queryKey = ["messages", conversationId];
  const append = () =>
    qc.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
      if (!old || old.pages.some((p) => p.items.some((m) => m.id === message.id))) return old;
      const [newest, ...older] = old.pages;
      return { ...old, pages: [{ ...newest, items: [...newest.items, message] }, ...older] };
    });

  const running = qc.isFetching({ queryKey, exact: true }) > 0;
  append();
  // The answer of a running fetch can be older than the message and would replace the list.
  // So wait for that fetch and add the message again.
  if (running) void qc.refetchQueries({ queryKey, exact: true }, { cancelRefetch: false }).then(append);
}

/**
 * The list with the conversation of `payload` moved to the top, or null when it is not in the list.
 * `isOpen`: the conversation is on screen, so the message is not unread.
 */
export function applyNewMessage(
  old: InfiniteData<ConversationsPage>,
  { conversationId, message }: NewMessage,
  isOpen: boolean,
): InfiniteData<ConversationsPage> | null {
  const conv = old.pages.flatMap((p) => p.items).find((c) => c.id === conversationId);
  if (!conv) return null;
  // Already there, or a newer message is shown.
  if (conv.lastMessage && conv.lastMessage.id >= message.id) return old;

  const pages = old.pages.map((page) => {
    const items = page.items.filter((c) => c.id !== conversationId);
    // The cursor of a page is its last conversation. The moved one is the newest now, so it would
    // give the whole list again as the next page.
    const nextCursor =
      page.nextCursor === conversationId ? (items[items.length - 1]?.id ?? null) : page.nextCursor;
    return { ...page, items, nextCursor };
  });
  const moved = {
    ...conv,
    lastMessage: message,
    updatedAt: message.createdAt,
    unreadCount: isOpen ? 0 : conv.unreadCount + 1,
  };
  pages[0] = { ...pages[0], items: [moved, ...pages[0].items] };
  return { ...old, pages };
}

/** Puts the message into both lists. Returns a function that loads the lists that need the server. */
export function updateConversationLists(qc: QueryClient, payload: NewMessage, isOpen: boolean) {
  const stale = LIST_KEYS.filter((queryKey) => {
    const old = qc.getQueryData<InfiniteData<ConversationsPage>>(queryKey);
    const next = old && applyNewMessage(old, payload, isOpen);
    if (next) qc.setQueryData(queryKey, next);
    // A new conversation, or a running fetch whose answer can be older than the message.
    return !next || qc.isFetching({ queryKey, exact: true }) > 0;
  });
  return () => {
    stale.forEach(async (queryKey) => {
      await qc.cancelQueries({ queryKey, exact: true });
      await qc.invalidateQueries({ queryKey, exact: true });
    });
  };
}

// How many "read" requests are on their way.
let reading = 0;

export function refreshUnreadMessages(qc: QueryClient) {
  // While a read is on its way, the server still counts that conversation. The read asks at its end.
  if (reading === 0) void qc.invalidateQueries({ queryKey: UNREAD_MESSAGES_KEY });
}

export async function markConversationRead(qc: QueryClient, conversationId: number) {
  reading += 1;
  void qc.cancelQueries({ queryKey: UNREAD_MESSAGES_KEY });
  try {
    const res = await api(`/api/conversations/${conversationId}/read`, { method: "PATCH" });
    if (res.ok) {
      for (const queryKey of LIST_KEYS) {
        qc.setQueryData<InfiniteData<ConversationsPage>>(queryKey, (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
            })),
          },
        );
      }
    }
  } catch {
    // No network. The conversation stays unread until it is opened again.
  } finally {
    reading -= 1;
    refreshUnreadMessages(qc);
  }
}
