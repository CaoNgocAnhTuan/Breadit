import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchMessages, type MessagesPage } from "@/lib/messageCache";

/** One conversation, for the thread (with data from the server) and for the popup (without). */
export function useMessages(
  conversationId: number,
  { initialData, enabled = true }: { initialData?: MessagesPage; enabled?: boolean } = {},
) {
  return useInfiniteQuery({
    queryKey: ["messages", conversationId],
    queryFn: ({ pageParam }) => fetchMessages(conversationId, pageParam),
    initialPageParam: undefined as number | undefined,
    initialData: initialData && { pages: [initialData], pageParams: [undefined] },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // A message can arrive while the user is away from the thread. So it is always checked again.
    staleTime: 0,
    enabled,
  });
}
