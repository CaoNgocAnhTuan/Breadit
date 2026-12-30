"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import FollowButton from "./FollowButton";
import Image from "./Image";
import Menu from "./Menu";
import { api } from "@/lib/api";

const UserActions = ({
  userId,
  isFollowed,
  youBlockedThem,
  theyBlockedYou,
  username,
}: {
  userId: string;
  isFollowed: boolean;
  youBlockedThem: boolean;
  theyBlockedYou: boolean;
  username: string;
}) => {
  const [youBlocked, setYouBlocked] = useState(youBlockedThem);
  const queryClient = useQueryClient();
  const router = useRouter();

  const blockMutation = useMutation({
    mutationFn: () =>
      api(`/api/users/${userId}/block`, { method: "POST" }),
    onMutate: () => setYouBlocked((b) => !b),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["profile-posts"] });
      router.refresh();
    },
    onError: () => setYouBlocked((b) => !b),
  });

  if (theyBlockedYou && !youBlocked) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <Menu
        buttonLabel="More"
        buttonClassName="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 hover:bg-white/10"
        button={<Image path="icons/more.svg" alt="" w={20} h={20} />}
        width="min-w-[180px]"
        items={[
          {
            label: youBlocked ? `Unblock @${username}` : `Block @${username}`,
            danger: true,
            disabled: blockMutation.isPending,
            onSelect: () => blockMutation.mutate(),
          },
        ]}
      />
      {!youBlocked && (
        <FollowButton
          userId={userId}
          isFollowed={isFollowed}
          username={username}
          size={36}
        />
      )}
    </div>
  );
};

export default UserActions;
