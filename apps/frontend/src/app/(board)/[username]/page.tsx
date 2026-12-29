import type { Metadata } from "next";
import UserActions from "@/components/UserActions";
import EditProfileButton from "@/components/EditProfileButton";
import MessageButton from "@/components/MessageButton";
import Image from "@/components/Image";
import ProfilePostSearch from "@/components/ProfilePostSearch";
import PageHeader from "@/components/PageHeader";
import { DEFAULT_AVATAR } from "@/components/Avatar";
import { getSession, serverFetch } from "@/lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";

const BACKEND_INTERNAL = process.env.BACKEND_INTERNAL_URL ?? "http://localhost:4000";

function resolveImg(p?: string | null): string | undefined {
  if (!p) return undefined;
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  if (!p.includes("/")) return `${BACKEND_INTERNAL}/uploads/${p}`;
  return undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const res = await serverFetch(`/api/users/${username}`);
  if (!res.ok) return {};
  const user = await res.json();
  if (user.profileRestricted) {
    return {
      title: `@${username}`,
      description: undefined,
    };
  }
  const name = user.displayName ?? username;
  const title = `${name} (@${username})`;
  const img = resolveImg(user.img);
  return {
    title,
    description: user.bio ?? undefined,
    openGraph: {
      title,
      description: user.bio ?? undefined,
      ...(img ? { images: [{ url: img }] } : {}),
    },
    twitter: { card: img ? "summary" : "summary", title },
  };
}

const UserPage = async ({
  params,
}: {
  params: Promise<{ username: string }>;
}) => {
  const session = await getSession();
  const userId = session?.user?.id;

  const username = (await params).username;

  const res = await serverFetch(`/api/users/${username}`);
  if (!res.ok) return notFound();
  const user = await res.json();
  const profileRestricted = !!user.profileRestricted;
  const theyBlockedYou = user.blockedYou === true;
  const youBlockedThem = user.blockedByYou === true;
  const followings = Array.isArray(user.followings) ? user.followings : [];

  return (
    <div>
      <PageHeader
        title={profileRestricted ? `@${user.username}` : user.displayName || user.username}
        back="/"
      />

      {profileRestricted ? (
        <div className="flex flex-col gap-4 px-4 py-6 text-body">
          <p className="text-textGray">
            {youBlockedThem && !theyBlockedYou && (
              <>You have blocked <span className="font-bold text-white">@{user.username}</span>.</>
            )}
            {theyBlockedYou && !youBlockedThem && (
              <>You can’t view this profile because <span className="font-bold text-white">@{user.username}</span> has blocked you.</>
            )}
            {youBlockedThem && theyBlockedYou && (
              <>You’ve blocked each other. Unblock from your side to restore some actions.</>
            )}
          </p>
          <p className="text-meta text-textGray">
            Manage everyone you’ve blocked from{" "}
            <Link href="/settings/blocked" className="text-iconBlue hover:underline">
              Settings → Blocked accounts
            </Link>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {userId && userId !== user.id && youBlockedThem && (
              <UserActions
                userId={user.id}
                isFollowed={false}
                youBlockedThem={youBlockedThem}
                theyBlockedYou={theyBlockedYou}
                username={username}
              />
            )}
          </div>
        </div>
      ) : (
        <>
          <div>
            <div className="relative aspect-[5/2] w-full">
              <Image
                path={user.cover || "general/noCover.webp"}
                alt=""
                fill
                className="object-cover"
                tr={true}
              />
            </div>
            {/* The picture hangs half over the cover: its size and its margin are both shares of the row,
                up to 140 px. The buttons stand beside it, so the name starts under both. */}
            <div className="flex items-start justify-between gap-2 px-4">
              <div className="relative -mt-[min(70px,12.5%)] aspect-square w-1/4 max-w-[140px] shrink-0 overflow-hidden rounded-full border-4 border-black bg-black">
                <Image
                  path={user.img || DEFAULT_AVATAR}
                  alt=""
                  fill
                  className="object-cover object-center"
                  tr={true}
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-3">
                {userId && userId !== user.id && (
                  <MessageButton targetUserId={user.id} />
                )}
                {userId && userId === user.id ? (
                  <EditProfileButton user={session!.user} />
                ) : (
                  userId && (
                    <UserActions
                      userId={user.id}
                      isFollowed={followings.length > 0}
                      youBlockedThem={youBlockedThem}
                      theyBlockedYou={theyBlockedYou}
                      username={username}
                    />
                  )
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3 break-words px-4 pb-4 pt-3 text-body">
              <div>
                <h2 className="text-title font-bold">{user.displayName || user.username}</h2>
                <p className="text-textGray">@{user.username}</p>
              </div>
              {user.bio && <p>{user.bio}</p>}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-textGray">
                {user.location && (
                  <div className="flex min-w-0 items-center gap-1">
                    <Image path="icons/userLocation.svg" alt="location" w={18} h={18} />
                    <span className="min-w-0">{user.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Image path="icons/date.svg" alt="date" w={18} h={18} />
                  <span>
                    Joined{" "}
                    {new Date(user.createdAt.toString()).toLocaleDateString(
                      "en-US",
                      { month: "long", year: "numeric" },
                    )}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                <Link href={`/${username}/following`} className="flex gap-1 hover:underline">
                  <span className="font-bold">{user._count.followers}</span>
                  <span className="text-textGray">Following</span>
                </Link>
                <Link href={`/${username}/followers`} className="flex gap-1 hover:underline">
                  <span className="font-bold">{user._count.followings}</span>
                  <span className="text-textGray">Followers</span>
                </Link>
              </div>
            </div>
          </div>
          <ProfilePostSearch username={username} />
        </>
      )}
    </div>
  );
};

export default UserPage;
