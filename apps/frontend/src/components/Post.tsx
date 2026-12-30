"use client";

import Avatar from "./Avatar";
import Image from "./Image";
import PostInfo from "./PostInfo";
import PostInteractions from "./PostInteractions";
import PostMediaGrid from "./PostMediaGrid";
import RichText from "./RichText";
import MediaViewer from "./MediaViewer";
import LocalTime from "./LocalTime";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Post as PostType, MentionEntity } from "@breadit/shared";
import { shortTime } from "@/lib/format";

type UserSummary = {
  displayName: string | null;
  username: string;
  img: string | null;
};

type CommunitySummary = {
  name: string;
  slug: string;
} | null;

type Engagement = {
  _count: { likes: number; rePosts: number; comments: number };
  likes: { id: number }[];
  rePosts: { id: number }[];
  saves: { id: number }[];
};

export type PostWithDetails = PostType &
  Engagement & {
    user: UserSummary;
    mentions?: MentionEntity[];
    community?: CommunitySummary;
    rePost?: (PostType & Engagement & { user: UserSummary; mentions?: MentionEntity[]; community?: CommunitySummary }) | null;
  };

// The line above the name: who reposted it, or the community of the post. The icon ends where
// the avatar ends, so the text starts where the name starts.
const ContextLine = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="mb-1 flex items-center gap-2 text-meta font-bold text-textGray">
    <span className="flex w-10 shrink-0 justify-end">{icon}</span>
    <span className="min-w-0 truncate">{children}</span>
  </div>
);

const Post = ({
  type,
  post,
  inViewer = false,
  inCommunity = false,
}: {
  type?: "status" | "comment";
  post: PostWithDetails;
  // In the panel of the picture viewer the picture is beside the post already.
  inViewer?: boolean;
  // On the page of its community: the name of the community is at the top already.
  inCommunity?: boolean;
}) => {
  // The file of the post that the viewer opens on.
  const [opened, setOpened] = useState<{ index: number; second?: number } | null>(null);
  const originalPost = post.rePost || post;
  const router = useRouter();
  const statusHref = `/${originalPost.user.username}/status/${originalPost.id}`;
  const hasText = !!originalPost.desc;
  const isStatus = type === "status";
  const { username, displayName, img } = originalPost.user;
  const name = displayName || username;
  const edited =
    new Date(originalPost.updatedAt).getTime() - new Date(originalPost.createdAt).getTime() > 1000
      ? " (edited)"
      : "";

  // N5: the post text opens the post, but it holds links (@mention, #tag), and an <a> inside an <a> is
  // invalid HTML (hydration error). So the text is a div with role="link", not a Link.
  const openPost = (inNewTab: boolean) => {
    if (inNewTab) window.open(statusHref, "_blank", "noopener");
    else router.push(statusHref);
  };
  const fromInnerLink = (e: React.SyntheticEvent) =>
    (e.target as HTMLElement).closest("a") !== null;

  const info = (
    <PostInfo
      postId={originalPost.id}
      postUserId={originalPost.userId}
      postDesc={originalPost.desc}
      postMedia={originalPost.media}
    />
  );

  const body = (
    <>
      {/* TEXT & MEDIA */}
      {hasText && (
        <div
          role="link"
          tabIndex={0}
          className={`cursor-pointer ${isStatus ? "mt-3 text-read" : "mt-0.5"}`}
          onClick={(e) => {
            if (fromInnerLink(e)) return;
            // A click that ends a text selection is not a click on the post.
            if (window.getSelection()?.toString()) return;
            openPost(e.ctrlKey || e.metaKey);
          }}
          onAuxClick={(e) => {
            // Middle click opens the post in a new tab.
            if (e.button !== 1 || fromInnerLink(e)) return;
            e.preventDefault();
            openPost(true);
          }}
          onKeyDown={(e) => {
            // Enter on the text itself (not on a link inside it) does what a click does.
            if (e.key !== "Enter" || e.target !== e.currentTarget) return;
            e.preventDefault();
            openPost(e.ctrlKey || e.metaKey);
          }}
        >
          <p>
            <RichText text={originalPost.desc!} mentions={originalPost.mentions} />
          </p>
        </div>
      )}
      {!inViewer && originalPost.media && originalPost.media.length > 0 && (
        <div className="mt-3">
          <PostMediaGrid
            media={originalPost.media}
            blur={originalPost.isSensitive}
            onOpen={(index, second) => setOpened({ index, second })}
          />
        </div>
      )}
      {isStatus && (
        <div className="mt-4 text-textGray">
          <LocalTime date={String(originalPost.createdAt)} full />
          {edited}
        </div>
      )}
      <div className="mt-3">
        <PostInteractions
          username={username}
          postId={originalPost.id}
          count={originalPost._count}
          isLiked={!!(originalPost.likes?.length)}
          isRePosted={!!(originalPost.rePosts?.length)}
          isSaved={!!(originalPost.saves?.length)}
        />
      </div>
    </>
  );

  return (
    // `data-post` is the id of the row, which InfiniteFeed notes when the post is on the screen.
    <div data-post={post.id} className="break-words border-b border-borderGray px-4 py-3 text-body">
      {post.rePost && (
        <ContextLine
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
              <path
                fill="#71767b"
                d="M4.75 3.79l4.603 4.3-1.706 1.82L6 8.38v7.37c0 .97.784 1.75 1.75 1.75H13V20H7.75c-2.347 0-4.25-1.9-4.25-4.25V8.38L1.853 9.91.147 8.09l4.603-4.3zm11.5 2.71H11V4h5.25c2.347 0 4.25 1.9 4.25 4.25v7.37l1.647-1.53 1.706 1.82-4.603 4.3-4.603-4.3 1.706-1.82L18 15.62V8.25c0-.97-.784-1.75-1.75-1.75z"
              />
            </svg>
          }
        >
          {post.user.displayName || post.user.username} reposted
        </ContextLine>
      )}
      {originalPost.community && !inCommunity && (
        <ContextLine
          icon={<Image path="icons/community.svg" alt="" w={16} h={16} className="opacity-50" />}
        >
          <Link href={`/c/${originalPost.community.slug}`} className="hover:underline">
            {originalPost.community.name}
          </Link>
        </ContextLine>
      )}
      {/* POST CONTENT */}
      {isStatus ? (
        <>
          <div className="flex items-start justify-between gap-2">
            <Link href={`/${username}`} className="flex min-w-0 items-center gap-2">
              <Avatar img={img} size={40} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-bold hover:underline">{name}</span>
                <span className="truncate text-textGray">@{username}</span>
              </span>
            </Link>
            {info}
          </div>
          {body}
        </>
      ) : (
        <div className="flex gap-2">
          <Avatar img={img} size={40} />
          <div className="min-w-0 flex-1">
            {/* TOP: the user name is cut first, and the name only when it alone is too long. */}
            <div className="flex h-5 items-center justify-between gap-2">
              <Link href={`/${username}`} className="flex min-w-0 items-center gap-1">
                <span className="flex min-w-0 gap-1">
                  <span className="max-w-full shrink-0 truncate font-bold hover:underline">{name}</span>
                  <span className="min-w-0 truncate text-textGray">@{username}</span>
                </span>
                <span className="shrink-0 text-textGray" aria-hidden>
                  ·
                </span>
                <span className="shrink-0 text-textGray" suppressHydrationWarning>
                  {shortTime(originalPost.createdAt) + edited}
                </span>
              </Link>
              {info}
            </div>
            {body}
          </div>
        </div>
      )}
      {opened && (
        <MediaViewer
          items={originalPost.media}
          start={opened.index}
          second={opened.second}
          post={originalPost as PostWithDetails}
          onClose={() => {
            setOpened(null);
            // The page of a post is drawn on the server: a like or a reply in the viewer is not in it yet.
            if (isStatus) router.refresh();
          }}
        />
      )}
    </div>
  );
};

export default Post;
