"use client";

import Link from "next/link";
import { useSearchParams, useSelectedLayoutSegments } from "next/navigation";
import Avatar from "./Avatar";
import Image from "./Image";
import Logout from "./Logout";
import PendingLabel from "./PendingLabel";
import { useUnreadMessages, useUnreadNotifications } from "@/hooks/useUnread";
import { buttonClass } from "@/lib/ui";

// An item is 26 px of icon and 12 px above and below, so items are 50 px apart. In a window lower
// than about 600 px that space shrinks, and only then the list scrolls.
const ITEM =
  "flex items-center gap-5 rounded-full px-3 py-[clamp(4px,calc((100vh_-_412px)/16),12px)] hover:bg-white/10";
// The text of an item. A narrow menu hides it from the eye only, so it still names the link.
const LABEL = "sr-only wide:not-sr-only text-title";

const MENU = [
  { name: "Homepage", icon: "home-outline.svg", fill: "home.svg" },
  { name: "Explore", icon: "explore.svg", fill: "explore-fill.svg" },
  { name: "Notifications", icon: "notification.svg", fill: "notification-fill.svg" },
  { name: "Messages", icon: "message.svg", fill: "message-fill.svg" },
  { name: "Bookmarks", icon: "bookmark.svg", fill: "bookmark-fill.svg" },
  { name: "Communities", icon: "community.svg", fill: "community-fill.svg" },
  { name: "Profile", icon: "profile.svg", fill: "profile-fill.svg" },
] as const;

type Name = (typeof MENU)[number]["name"];

export default function LeftMenu({
  username,
  displayName,
  img,
  isAdmin,
}: {
  username: string | null;
  displayName: string | null;
  img: string | null;
  isAdmin: boolean;
}) {
  // The segments under this layout, not the pathname: Compose changes the URL to /compose/post
  // while the page behind its window stays, and the mark must stay with that page.
  const segments = useSelectedLayoutSegments();
  const feed = useSearchParams().get("feed");
  const unreadNotifications = useUnreadNotifications();
  const unreadMessages = useUnreadMessages();

  const open = openItem(segments, feed, username);
  const href: Record<Name, string> = {
    Homepage: "/",
    Explore: "/?feed=explore",
    Notifications: "/notifications",
    Messages: "/messages",
    Bookmarks: username ? "/bookmarks" : "/sign-in",
    Communities: "/communities",
    Profile: username ? `/${username}` : "/sign-in",
  };
  const unread: Partial<Record<Name, number>> = {
    Notifications: unreadNotifications,
    Messages: unreadMessages,
  };

  return (
    <div className="sticky top-0 flex h-screen flex-col pb-3 pt-1">
      {/* LOGO AND ITEMS: the only part that scrolls, so Admin Console and Post stay visible */}
      <div className="no-scrollbar flex min-h-0 flex-col items-start overflow-y-auto">
        <Link href="/" className="mb-1 flex items-center gap-3 rounded-full p-2.5 hover:bg-white/10">
          <Image path="icons/logo.svg" alt="Breadit" w={30} h={30} />
          <span className="hidden wide:inline text-title font-bold">Breadit</span>
        </Link>
        {MENU.map((item) => {
          const active = open === item.name;
          const count = unread[item.name] ?? 0;
          return (
            <Link key={item.name} href={href[item.name]} aria-current={active ? "page" : undefined} className={ITEM}>
              <PendingLabel className="flex items-center gap-5">
                <span className="relative flex h-[26px] w-[26px] shrink-0">
                  <Image path={`icons/${active ? item.fill : item.icon}`} alt="" w={26} h={26} />
                  {count > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-iconBlue px-1 text-micro">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                <span className={`${LABEL} ${active ? "font-bold" : ""}`}>{item.name}</span>
              </PendingLabel>
            </Link>
          );
        })}
      </div>
      {isAdmin && (
        <Link href="/admin-console" className={`${ITEM} shrink-0 self-start`}>
          <span className="flex h-[26px] w-[26px] items-center justify-center text-title">🛡️</span>
          <span className={`${LABEL} font-bold text-red-400`}>Admin Console</span>
        </Link>
      )}
      <Link
        href="/compose/post"
        scroll={false}
        className={`${buttonClass("white", 52)} mt-2 w-[52px] !px-0 wide:w-[233px]`}
      >
        <Image path="icons/post.svg" alt="" w={24} h={24} className="wide:hidden" />
        <span className="sr-only wide:not-sr-only">Post</span>
      </Link>
      {username && (
        <div className="mt-auto shrink-0 pt-2">
          <Logout
            username={username}
            className="flex w-full items-center gap-3 rounded-full p-1.5 text-left hover:bg-white/10 wide:p-3"
          >
            <Avatar img={img} size={40} />
            <span className="hidden min-w-0 flex-1 wide:block">
              <span className="block truncate font-bold">{displayName || username}</span>
              <span className="block truncate text-textGray">@{username}</span>
            </span>
            <Image path="icons/more.svg" alt="" w={20} h={20} className="hidden wide:block" />
          </Logout>
        </div>
      )}
    </div>
  );
}

// The item of the page that is open. A post page and the pages of other people mark none.
function openItem(segments: string[], feed: string | null, username: string | null): Name | null {
  const [page, second] = segments;
  if (page === undefined) return feed === "explore" ? "Explore" : "Homepage";
  if (page === "search" || page === "hashtag") return "Explore";
  if (page === "notifications") return "Notifications";
  if (page === "messages") return "Messages";
  if (page === "bookmarks") return "Bookmarks";
  if (page === "communities" || page === "c") return "Communities";
  if (page === username && second !== "status") return "Profile";
  return null;
}
