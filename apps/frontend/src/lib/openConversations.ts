// The conversations that are on screen: a thread, or a popup that is not minimized.
// Counted, because a thread and a popup can show the same conversation at once.
const open = new Map<number, number>();

export function registerOpen(conversationId: number): () => void {
  open.set(conversationId, (open.get(conversationId) ?? 0) + 1);
  return () => {
    const left = (open.get(conversationId) ?? 1) - 1;
    if (left > 0) open.set(conversationId, left);
    else open.delete(conversationId);
  };
}

export const isOpen = (conversationId: number) => open.has(conversationId);
