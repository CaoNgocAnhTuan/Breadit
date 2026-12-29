"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "./Avatar";
import Window from "./Window";
import { api } from "@/lib/api";

type UserResult = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
};

type Props = {
  onClose: () => void;
};

const NewConversationModal = ({ onClose }: Props) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserResult[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      const res = await api(`/api/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setResults((data.users as UserResult[]) ?? []);
      }
      setLoading(false);
    }, 300);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query]);

  const startConversation = async (targetUserId: string) => {
    const res = await api("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ targetUserId }),
    });
    if (res.ok) {
      const data = await res.json();
      onClose();
      router.push(`/messages/${data.id}`);
    }
  };

  return (
    <Window title="New message" onClose={onClose}>
      {/* A fixed height, so the window does not grow while results come in. */}
      <div className="flex min-h-full flex-col xsm:h-[597px]">
        <div className="px-4 pb-3">
          <input
            data-autofocus
            type="text"
            placeholder="Search people"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-full border border-borderGray bg-transparent px-4 py-2 text-body outline-none focus:border-iconBlue"
          />
        </div>
        {loading && (
          <p className="py-2 text-center text-body text-textGray">Searching…</p>
        )}
        {results.map((u) => (
          <button
            key={u.id}
            onClick={() => startConversation(u.id)}
            className="flex shrink-0 items-center gap-2 px-4 py-3 text-left hover:bg-white/5"
          >
            <Avatar img={u.img} size={40} />
            <div className="min-w-0">
              <p className="truncate text-body font-bold">{u.displayName || u.username}</p>
              <p className="truncate text-body text-textGray">@{u.username}</p>
            </div>
          </button>
        ))}
        {!loading && query.trim() && results.length === 0 && (
          <p className="py-2 text-center text-body text-textGray">No users found</p>
        )}
      </div>
    </Window>
  );
};

export default NewConversationModal;
