"use client";

import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/providers/SessionProvider";
import { buttonClass } from "@/lib/ui";

const FollowButton = ({
  userId,
  isFollowed,
  size = 32,
}: {
  userId: string;
  isFollowed: boolean;
  username: string;
  // 36 on the profile, 32 in rows.
  size?: 32 | 36;
}) => {
  const [following, setFollowing] = useState(isFollowed);

  const session = useSession();
  const user = session?.user;
  const router = useRouter();
  const queryClient = useQueryClient();

  const followMutation = useMutation({
    mutationFn: async () => {
      const res = await api(`/api/users/${userId}/follow`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<{ following: boolean }>;
    },
    onMutate: () => {
      setFollowing((prev) => !prev);
    },
    onSuccess: (data) => {
      setFollowing(data.following);
      // A feed that was left open is kept as it was. It loads again the next time it is shown.
      void queryClient.invalidateQueries({ queryKey: ["posts"], refetchType: "none" });
      router.refresh();
    },
    onError: () => {
      setFollowing((prev) => !prev);
    },
  });

  if (!user) {
    return (
      <button
        onClick={() => router.push("/sign-in")}
        className={buttonClass("white", size)}
      >
        Follow
      </button>
    );
  }

  return (
    <button
      onClick={() => followMutation.mutate()}
      disabled={followMutation.isPending}
      className={buttonClass(following ? "border" : "white", size)}
    >
      {following ? "Unfollow" : "Follow"}
    </button>
  );
};

export default FollowButton;
