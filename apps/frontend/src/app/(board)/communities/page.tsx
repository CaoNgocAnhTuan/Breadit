import Link from "next/link";
import Image from "@/components/Image";
import { cookies } from "next/headers";
import PageHeader from "@/components/PageHeader";
import { buttonClass } from "@/lib/ui";

async function getCommunities() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("breadit_session")?.value;
    const res = await fetch(`${process.env.BACKEND_INTERNAL_URL}/api/communities`, {
      headers: sessionToken ? { Cookie: `breadit_session=${sessionToken}` } : {},
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function CommunitiesPage() {
  const communities = await getCommunities();

  return (
    <div>
      <PageHeader title="Communities" back="/">
        <Link href="/communities/new" className={buttonClass("white", 32)}>
          {/* Short below 500px, so the title is not cut. */}
          Create<span className="sr-only xsm:not-sr-only">&nbsp;Community</span>
        </Link>
      </PageHeader>

      {communities.length === 0 ? (
        <p className="px-4 py-8 text-center text-body text-textGray">No communities found. Create one!</p>
      ) : (
        communities.map((c: {
          id: number;
          name: string;
          slug: string;
          img?: string;
          description?: string;
          _count?: { members: number };
        }) => (
          <Link
            key={c.id}
            href={`/c/${c.slug}`}
            className="flex gap-3 border-b border-borderGray px-4 py-3 transition hover:bg-white/5"
          >
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-iconBlue/20">
              <Image
                path={c.img || "general/event.png"}
                alt={c.name}
                w={100}
                h={100}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-body font-bold">{c.name}</h2>
              <p className="truncate text-meta text-textGray">
                c/{c.slug} · {c._count?.members || 0} members
              </p>
              <p className="line-clamp-2 break-words text-body">
                {c.description || "No description provided."}
              </p>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
