import { redirect } from "next/navigation";
import ConversationList from "@/components/ConversationList";
import { getSession, serverFetch } from "@/lib/session";
import MessagesShell from "./MessagesShell";

export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const res = await serverFetch("/api/conversations");
  const initialData = res.ok
    ? await res.json()
    : { items: [], nextCursor: null };

  return (
    <MessagesShell list={<ConversationList initialData={initialData} />}>
      {children}
    </MessagesShell>
  );
}
