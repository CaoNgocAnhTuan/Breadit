"use client";

import Image from "@/components/Image";
import PageHeader from "@/components/PageHeader";
import Tabs from "@/components/Tabs";
import { api } from "@/lib/api";
import { buttonClass } from "@/lib/ui";
import { useSession } from "@/providers/SessionProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CommunityHeader({ community, tab }: { tab: "feed" | "about"; community: {
  id: number;
  name: string;
  slug: string;
  description?: string;
  img?: string;
  cover?: string;
  isBanned?: boolean;
  membership?: {
    id: number;
    role: "MEMBER" | "MOD" | "OWNER";
  } | null;
  _count?: {
    members: number;
    posts: number;
  };
} }) {
  const session = useSession();
  const user = session?.user;
  const router = useRouter();
  const queryClient = useQueryClient();

  const role = community.membership?.role ?? null;
  const isStaff = role === "OWNER" || role === "MOD";
  const isMember = !!community.membership;
  const isBanned = community.isBanned ?? false;

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/communities/${community.id}/join`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to join/leave community");
      return res.json();
    },
    onSuccess: () => {
      // The posts of the Communities page are not the same any more.
      queryClient.removeQueries({ queryKey: ["posts", "", "communities"] });
      router.refresh();
    },
    onError: (err: unknown) => {
      if (err instanceof Error && err.message.includes("401")) router.push("/sign-in");
    },
  });

  const handleJoin = () => {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    mutation.mutate();
  };

  const action = isBanned ? (
    <span className="rounded-full border border-red-500 px-3 py-1 text-meta font-bold text-red-400">
      Banned
    </span>
  ) : isStaff ? (
    <div className="flex items-center gap-2">
      <span className={`rounded-full border px-3 py-1 text-meta font-bold ${
        role === "OWNER"
          ? "border-yellow-500 text-yellow-400"
          : "border-blue-500 text-blue-400"
      }`}>
        {role}
      </span>
      <Link href={`/c/${community.slug}/about`} className={buttonClass("border", 36)}>
        Manage
      </Link>
    </div>
  ) : (
    <button
      onClick={handleJoin}
      disabled={mutation.isPending}
      className={`${buttonClass(isMember ? "border" : "white", 36)} min-w-[88px]`}
    >
      {mutation.isPending ? "..." : isMember ? "Leave" : "Join"}
    </button>
  );

  return (
    <>
      <PageHeader title={community.name} back="/communities" />
      <div className="relative aspect-[5/2] w-full overflow-hidden bg-iconBlue/10">
        {community.cover && (
          <Image path={community.cover} alt="" fill className="object-cover object-center" />
        )}
      </div>
      {/* The gray block under the cover. */}
      <div className="flex flex-col gap-3 bg-[#16181c] px-4 pb-4 pt-3">
        <div className="flex items-start gap-3">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-iconBlue/20">
            <Image path={community.img || "general/event.png"} alt={community.name} fill className="object-cover object-center" />
          </div>
          <div className="min-w-0">
            <h2 className="break-words text-name font-bold">{community.name}</h2>
            <p className="break-words text-body text-textGray">c/{community.slug}</p>
          </div>
        </div>
        {community.description && (
          <p className="break-words text-body">{community.description}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4 text-body text-textGray">
            <span>
              <strong className="text-white">{community._count?.members || 0}</strong>{" "}
              Members
            </span>
            <span>
              <strong className="text-white">{community._count?.posts || 0}</strong>{" "}
              Posts
            </span>
          </div>
          {action}
        </div>
      </div>
      <Tabs
        items={[
          { label: "Feed", href: `/c/${community.slug}`, active: tab === "feed" },
          { label: "About", href: `/c/${community.slug}/about`, active: tab === "about" },
        ]}
      />
    </>
  );
}
