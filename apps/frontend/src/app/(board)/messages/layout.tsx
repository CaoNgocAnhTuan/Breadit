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
  // An empty list here would read as "no conversations". With nothing, the browser loads the list.
  const initialData = res.ok ? await res.json() : undefined;

  return (
    <MessagesShell list={<ConversationList initialData={initialData} />}>
      {children}
    </MessagesShell>
  );
}
