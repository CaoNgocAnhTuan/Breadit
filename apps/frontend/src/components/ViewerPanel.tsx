"use client";

import Post, { type PostWithDetails } from "./Post";
import Comments from "./Comments";

// What stands beside the picture: the post without its pictures, and its replies.
export default function ViewerPanel({ post }: { post: PostWithDetails }) {
  return (
    <>
      <Post type="status" post={post} inViewer />
      <Comments postId={post.id} />
    </>
  );
}
