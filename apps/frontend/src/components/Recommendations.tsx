import Link from "next/link";
import Avatar from "./Avatar";
import FollowButton from "./FollowButton";
import { getSession, serverFetch } from "@/lib/session";

type RecommendedUser = {
  id: string;
  displayName: string | null;
  username: string;
  img: string | null;
};

const Recommendations = async () => {
  const session = await getSession();
  if (!session?.user) return;

  const res = await serverFetch('/api/users/recommendations');
  if (!res.ok) return null;
  const friendRecommendations: RecommendedUser[] = await res.json();

  return (
    <div className="shrink-0 overflow-hidden rounded-2xl border border-borderGray">
      <h2 className="px-4 py-3 text-title font-bold">Who to follow</h2>
      {friendRecommendations.map((person) => (
        <div className="flex items-center justify-between gap-2 px-4 py-3" key={person.id}>
          {/* IMAGE AND USER INFO */}
          <Link href={`/${person.username}`} className="flex items-center gap-2 hover:opacity-80 min-w-0">
            <Avatar img={person.img} size={40} alt={person.username} />
            <div className="min-w-0">
              <p className="truncate font-bold">{person.displayName || person.username}</p>
              <p className="truncate text-textGray">@{person.username}</p>
            </div>
          </Link>
          {/* BUTTON */}
          <FollowButton userId={person.id} isFollowed={false} username={person.username} />
        </div>
      ))}

      <Link href="/connect" className="block px-4 py-3 text-iconBlue hover:bg-white/5">
        Show More
      </Link>
    </div>
  );
};

export default Recommendations;
