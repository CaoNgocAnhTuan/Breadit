"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "./Image";
import { api } from "@/lib/api";
import { buttonClass } from "@/lib/ui";

export type Community = {
  id: number;
  name: string;
  slug: string;
  img: string | null;
  description: string | null;
  // null when the user is not a member.
  role: "OWNER" | "MOD" | "MEMBER" | null;
  membersCount: number;
};

/** One community of the list, with Join, Leave or the role of the user. */
export default function CommunityRow({ community }: { community: Community }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // What the server answered. The list can be out of date, and the call is a switch.
  const [answer, setAnswer] = useState<boolean>();
  const [refreshing, startRefresh] = useTransition();
  const { role } = community;
  const joined = answer ?? role !== null;

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/communities/${community.id}/join`, { method: "POST" });
      if (res.status === 401) router.push("/sign-in");
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      return (await res.json()) as { joined: boolean };
    },
    onSuccess: (data) => {
      setAnswer(data.joined);
      // The posts of the other tab are not the same any more.
      queryClient.removeQueries({ queryKey: ["posts", "", "communities"] });
      startRefresh(() => router.refresh());
    },
  });

  return (
    <div className="relative flex gap-3 border-b border-borderGray px-4 py-3 transition hover:bg-white/5">
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-iconBlue/20">
        <Image path={community.img || "general/event.png"} alt="" w={100} h={100} className="h-full w-full object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-body font-bold">
              {/* The link covers the whole row. The button lies above it. */}
              <Link href={`/c/${community.slug}`} className="after:absolute after:inset-0">
                {community.name}
              </Link>
            </h3>
            <p className="truncate text-meta text-textGray">
              c/{community.slug} · {community.membersCount} members
            </p>
          </div>
          <div className="relative z-10 shrink-0">
            {role === "OWNER" || role === "MOD" ? (
              <span
                className={`rounded-full border px-3 py-1 text-meta font-bold ${
                  role === "OWNER" ? "border-yellow-500 text-yellow-400" : "border-blue-500 text-blue-400"
                }`}
              >
                {role}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending || refreshing}
                className={`${buttonClass(joined ? "border" : "white", 32)} min-w-[72px]`}
              >
                {joined ? "Leave" : "Join"}
              </button>
            )}
          </div>
        </div>
        {community.description && <p className="line-clamp-2 break-words text-body">{community.description}</p>}
        {mutation.isError && <p className="text-meta text-red-400">Something went wrong. Try again.</p>}
      </div>
    </div>
  );
}
