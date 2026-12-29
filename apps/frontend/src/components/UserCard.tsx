import Avatar from "./Avatar";
import Link from "next/link";

type UserSummary = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
  bio: string | null;
};

const UserCard = ({ user }: { user: UserSummary }) => {
  return (
    <div className="flex items-start gap-2 border-b border-borderGray px-4 py-3 text-body transition-colors hover:bg-white/5">
      <Link href={`/${user.username}`} className="shrink-0">
        <Avatar img={user.img} size={40} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/${user.username}`}>
          <p className="truncate font-bold hover:underline">{user.displayName || user.username}</p>
          <p className="truncate text-textGray">@{user.username}</p>
        </Link>
        {user.bio && <p className="mt-1 line-clamp-2 break-words text-textGrayLight">{user.bio}</p>}
      </div>
    </div>
  );
};

export default UserCard;
