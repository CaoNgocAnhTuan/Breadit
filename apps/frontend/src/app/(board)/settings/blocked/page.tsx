"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import PageHeader from "@/components/PageHeader";
import { api } from "@/lib/api";
import { buttonClass } from "@/lib/ui";
import { useRouter } from "next/navigation";

type BlockedUser = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
};

export default function BlockedAccountsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isPending, isError } = useQuery({
    queryKey: ["blocked-accounts"],
    queryFn: async () => {
      const res = await api("/api/users/me/blocked");
      if (!res.ok) throw new Error("Failed to load");
      return res.json() as Promise<{ users: BlockedUser[] }>;
    },
  });

  const unblock = useMutation({
    mutationFn: (userId: string) =>
      api(`/api/users/${userId}/block`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blocked-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      router.refresh();
    },
  });

  const users = data?.users ?? [];

  return (
    <div className="min-h-screen">
      <PageHeader title="Blocked accounts" back="/settings" />
      <p className="border-b border-borderGray px-4 py-3 text-body text-textGray">
        People you’ve blocked won’t appear in your feeds or searches and can’t message you.
      </p>
      {isPending && <p className="p-8 text-center text-body text-textGray">Loading…</p>}
      {isError && <p className="p-8 text-center text-body text-red-400">Could not load the list.</p>}
      {!isPending && !isError && users.length === 0 && (
        <p className="p-8 text-center text-body text-textGray">You haven’t blocked anyone.</p>
      )}
      {users.map((u) => (
        <div key={u.id} className="flex items-center justify-between gap-2 border-b border-borderGray px-4 py-3 text-body hover:bg-white/5">
          <Link href={`/${u.username}`} className="flex min-w-0 flex-1 items-center gap-2">
            <Avatar img={u.img} size={40} />
            <div className="min-w-0">
              <p className="truncate font-bold">{u.displayName ?? u.username}</p>
              <p className="truncate text-textGray">@{u.username}</p>
            </div>
          </Link>
          <button type="button" disabled={unblock.isPending} onClick={() => unblock.mutate(u.id)} className={buttonClass("border", 32)}>
            Unblock
          </button>
        </div>
      ))}
    </div>
  );
}
