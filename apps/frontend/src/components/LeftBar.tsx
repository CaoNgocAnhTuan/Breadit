import Link from "next/link";
import Image from "./Image";
import Socket from "./Socket";
import Notification from "./Notification";
import MessagesBadge from "./MessagesBadge";
import PendingLabel from "./PendingLabel";
import { getSession } from "@/lib/session";
import Logout from "./Logout";

const menuList = [
  {
    id: 1,
    name: "Homepage",
    link: "/",
    icon: "home.svg",
  },
  {
    id: 2,
    name: "Explore",
    link: "/?feed=explore",
    icon: "explore.svg",
  },
  {
    id: 3,
    name: "Notifications",
    link: "/notifications",
    icon: "notification.svg",
  },
  {
    id: 4,
    name: "Messages",
    link: "/",
    icon: "message.svg",
  },
  {
    id: 5,
    name: "Bookmarks",
    link: "/",
    icon: "bookmark.svg",
  },
  {
    id: 7,
    name: "Communities",
    link: "/communities",
    icon: "community.svg",
  },
  {
    id: 9,
    name: "Profile",
    link: "/",
    icon: "profile.svg",
  },
];

// The space between items: 16px in a tall window, down to 2px in a short one.
const GAP = "gap-[clamp(2px,calc((100vh_-_600px)/12),16px)]";

const LeftBar = async () => {
  const session = await getSession();
  const user = session?.user;

  return (
    // pb-16 keeps the account block above the floating "hide menu" button.
    <div className={`h-screen sticky top-0 flex flex-col pt-2 pb-16 ${GAP}`}>
      {/* LOGO AND MENU: the only part that scrolls, so Admin Console and Post stay visible */}
      <div className={`flex flex-col text-lg items-center xxl:items-start min-h-0 overflow-y-auto no-scrollbar ${GAP}`}>
        {/* LOGO */}
        <Link
          href="/"
          className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-3"
        >
          <Image path="icons/logo.svg" alt="logo" w={30} h={30} />
          <span style={{ color:'#D9A46F.' }} className="hidden xxl:inline font-bold tracking-tight">Breadit</span>
        </Link>
        {/* MENU LIST */}
        <div className={`flex flex-col ${GAP}`}>
          {menuList.map((item) => (
            <div key={item.id}>
              {item.id === 3 ? (
                user ? (
                  <Notification />
                ) : (
                  <Link
                    href={item.link}
                    className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
                  >
                    <Image path={`icons/${item.icon}`} alt={item.name} w={24} h={24} />
                    <span className="hidden xxl:inline">{item.name}</span>
                  </Link>
                )
              ) : item.id === 4 ? (
                user ? (
                  <MessagesBadge />
                ) : (
                  <Link
                    href="/messages"
                    className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
                  >
                    <Image path={`icons/${item.icon}`} alt={item.name} w={24} h={24} />
                    <span className="hidden xxl:inline">{item.name}</span>
                  </Link>
                )
              ) : item.id === 5 ? (
                <Link
                  href={user ? "/bookmarks" : "/sign-in"}
                  className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
                >
                  <PendingLabel className="flex items-center gap-4">
                    <Image path={`icons/${item.icon}`} alt={item.name} w={24} h={24} />
                    <span className="hidden xxl:inline">{item.name}</span>
                  </PendingLabel>
                </Link>
              ) : item.id === 9 ? (
                <Link
                  href={user ? `/${user.username}` : "/sign-in"}
                  className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
                >
                  <PendingLabel className="flex items-center gap-4">
                    <Image path={`icons/${item.icon}`} alt={item.name} w={24} h={24} />
                    <span className="hidden xxl:inline">{item.name}</span>
                  </PendingLabel>
                </Link>
              ) : (
                <Link
                  href={item.link}
                  className="p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
                >
                  <PendingLabel className="flex items-center gap-4">
                    <Image path={`icons/${item.icon}`} alt={item.name} w={24} h={24} />
                    <span className="hidden xxl:inline">{item.name}</span>
                  </PendingLabel>
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
      {user?.role === 'ADMIN' && (
        <Link
          href="/admin-console"
          className="shrink-0 self-center xxl:self-start text-lg p-2 rounded-full hover:bg-[#181818] flex items-center gap-4"
        >
          <span className="text-2xl">🛡️</span>
          <span className="hidden xxl:inline text-red-400 font-bold">Admin Console</span>
        </Link>
      )}
      {/* BUTTON */}
      <Link
        href="/compose/post"
        scroll={false}
        className="shrink-0 self-center bg-white text-black rounded-full w-12 h-12 flex items-center justify-center xxl:hidden"
      >
        <Image path="icons/post.svg" alt="new post" w={24} h={24} />
      </Link>
      <Link
        href="/compose/post"
        scroll={false}
        className="shrink-0 self-start hidden xxl:block bg-white text-black rounded-full text-lg font-bold py-2 px-14 text-center"
      >
        Post
      </Link>
      {user && (
        <div className="mt-auto shrink-0">
          <Socket />
          {/* USER */}
          <div className="flex flex-col xxl:flex-row items-center justify-between gap-1">
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 shrink-0 relative rounded-full overflow-hidden">
                <Image
                  path={user?.img || "general/noAvatar.png"}
                  alt=""
                  fill
                  className="object-cover object-center"
                  tr={true}
                />
              </div>
              <div className="hidden xxl:flex flex-col text-[15px] leading-tight">
                <span className="font-bold">{user?.username}</span>
                <span className="text-[12px] text-textGray">@{user?.username}</span>
              </div>
            </div>
            <Logout username={user.username} />
          </div>
        </div>
      )}
    </div>
  );
};

export default LeftBar;
