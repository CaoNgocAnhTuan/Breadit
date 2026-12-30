"use client";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

// Where the file of a video is: a full address, a file of the frontend, or an upload of the backend.
export const videoSrc = (path: string) =>
  path.startsWith("https://") || path.startsWith("http://")
    ? path
    : path.includes("/")
      ? path.startsWith("/") ? path : `/${path}`
      : `${BACKEND_URL}/uploads/${path}`;

// A video with the controls of the browser. A video in a post is `FeedVideo`.
const Video = ({ path, className }: { path: string; className?: string }) => (
  <video src={videoSrc(path)} controls className={className} />
);

export default Video;
