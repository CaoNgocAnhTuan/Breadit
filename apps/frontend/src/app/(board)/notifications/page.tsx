import { redirect } from "next/navigation";
import { getSession, serverFetch } from "@/lib/session";
import NotificationsFeed from "@/components/NotificationsFeed";

export const metadata = { title: "Notifications / Breadit" };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const res = await serverFetch("/api/notifications?cursor=1");
  const data = res.ok ? await res.json() : undefined;

  return (
    <div>
      <NotificationsFeed initialData={data} />
    </div>
  );
}
