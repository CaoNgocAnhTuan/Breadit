"use client";

import Link from "next/link";
import Image from "./Image";
import PendingLabel from "./PendingLabel";
import { useUnreadMessages } from "@/hooks/useUnread";

const MessagesBadge = () => {
  const unreadCount = useUnreadMessages();

  return (
    <Link
      href="/messages"
      className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
    >
      <PendingLabel className="flex items-center gap-4">
        <div className="relative">
          <Image path="icons/message.svg" alt="" w={24} h={24} />
          {unreadCount > 0 && (
            <div className="absolute -top-4 -right-3 w-6 h-6 bg-iconBlue p-2 rounded-full flex items-center justify-center text-sm">
              {unreadCount > 99 ? "99+" : unreadCount}
            </div>
          )}
        </div>
        <span className="hidden xxl:inline">Messages</span>
      </PendingLabel>
    </Link>
  );
};

export default MessagesBadge;
