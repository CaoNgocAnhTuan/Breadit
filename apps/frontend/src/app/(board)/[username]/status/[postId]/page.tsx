import type { Metadata } from "next";
import Comments from "@/components/Comments";
import Post from "@/components/Post";
import PageHeader from "@/components/PageHeader";
import { getSession, serverFetch } from "@/lib/session";
import { plainText } from "@/lib/postText";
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
  params: Promise<{ username: string; postId: string }>;
}): Promise<Metadata> {
  const { postId } = await params;
  const res = await serverFetch(`/api/posts/${postId}`);
  if (!res.ok) return {};
  const post = await res.json();
  const author = post.user?.displayName ?? post.user?.username ?? "";
  const desc = plainText(post.desc ?? "");
  const title = `${author}: "${desc.slice(0, 80)}${desc.length > 80 ? "…" : ""}"`;
  const img = resolveImg(post.img) ?? resolveImg(post.user?.img);
  return {
    title,
    description: desc || undefined,
    openGraph: {
      title,
      description: desc || undefined,
      ...(img ? { images: [{ url: img }] } : {}),
    },
    twitter: { card: img ? "summary_large_image" : "summary", title },
  };
}

const StatusPage = async ({
  params,
}: {
  params: Promise<{ username: string; postId: string }>;
}) => {
  const session = await getSession();
  const userId = session?.user?.id;
  const postId = (await params).postId;

  if (!userId) return;

  const res = await serverFetch(`/api/posts/${postId}`);
  if (!res.ok) return notFound();
  const post = await res.json();

  return (
    <div>
      <PageHeader title="Post" back="/" />
      <Post type="status" post={post} />
      <Comments postId={post.id} />
    </div>
  );
};

export default StatusPage;
