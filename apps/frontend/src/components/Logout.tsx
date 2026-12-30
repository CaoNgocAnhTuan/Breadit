"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { clear as forgetSeen } from "@/lib/seenPosts";
import Image from "./Image";

const ROW = "px-4 py-3 hover:bg-white/10";

// The account menu. `children` is what opens it: the account row of the left bar, or else three dots.
const Logout = ({
  username,
  children,
  className = "flex items-center justify-center rounded-full p-2 hover:bg-white/10",
}: {
  username: string;
  children?: React.ReactNode;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const handleLogout = async () => {
    setOpen(false);
    await api("/api/auth/logout", { method: "POST" });
    forgetSeen();
    // Full page load: the socket logs in once with the cookie, and the query cache belongs to the old user.
    window.location.assign("/sign-in");
  };

  return (
    <div ref={containerRef} className="relative flex-shrink-0">
      <button
        type="button"
        className={className}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        {children ?? <Image path="icons/more.svg" alt="" w={20} h={20} />}
      </button>
      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 flex w-max min-w-[220px] flex-col overflow-hidden rounded-2xl border border-borderGray bg-black py-2 text-body font-bold shadow-[0_0_15px_rgba(255,255,255,0.2)]">
          <Link
            href={`/${username}`}
            className={ROW}
            onClick={() => setOpen(false)}
          >
            User Profile Page
          </Link>
          <Link
            href="/bookmarks"
            className={ROW}
            onClick={() => setOpen(false)}
          >
            Saved Posts
          </Link>
          <Link
            href="/settings"
            className={ROW}
            onClick={() => setOpen(false)}
          >
            Settings
          </Link>
          <hr className="my-2 border-borderGray" />
          <button
            type="button"
            className={`${ROW} text-left`}
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default Logout;
