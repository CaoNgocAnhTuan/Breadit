import Link from "next/link";
import CommunityRow, { type Community } from "@/components/CommunityRow";
import Feed from "@/components/Feed";
import PageHeader from "@/components/PageHeader";
import FeedTabs from "@/components/FeedTabs";
import { serverFetch } from "@/lib/session";
import { buttonClass } from "@/lib/ui";

type Groups = { joined: Community[]; suggested: Community[] };

async function getGroups(): Promise<Groups | null> {
  try {
    const res = await serverFetch("/api/users/me/communities");
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

function Group({ title, empty, items }: { title: string; empty: string; items: Community[] }) {
  return (
    <section>
      <h2 className="px-4 pb-1 pt-3 text-title font-bold">{title}</h2>
      {items.length === 0 ? (
        <p className="border-b border-borderGray px-4 py-3 text-body text-textGray">{empty}</p>
      ) : (
        items.map((c) => <CommunityRow key={c.id} community={c} />)
      )}
    </section>
  );
}

async function List() {
  const groups = await getGroups();
  if (!groups) return <p className="p-8 text-center text-body text-textGray">Something went wrong!</p>;
  return (
    <>
      <Group title="Joined" empty="You have not joined a community yet." items={groups.joined} />
      <Group title="Suggested" empty="There is nothing to suggest now." items={groups.suggested} />
    </>
  );
}

// The posts of the communities that the user joined, and on a second tab the communities themselves.
export default async function CommunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const list = (await searchParams).view === "list";

  return (
    <div>
      <div className="sticky top-0 z-20">
        <PageHeader title="Communities" back="/">
          <Link href="/communities/new" className={buttonClass("white", 32)}>
            {/* Short below 500px, so the title is not cut. */}
            Create<span className="sr-only xsm:not-sr-only">&nbsp;Community</span>
          </Link>
        </PageHeader>
        <div className="bg-black/80 backdrop-blur-md">
          <FeedTabs
            items={[
              { label: "Posts", href: "/communities", active: !list, feed: "communities" },
              { label: "Communities", href: "/communities?view=list", active: list },
            ]}
          />
        </div>
      </div>
      {list ? (
        <List />
      ) : (
        <Feed
          feed="communities"
          empty={
            <div className="px-4 py-8 text-center text-body text-textGray">
              <p>Posts from the communities that you join show here.</p>
              <Link href="/communities?view=list" className="text-iconBlue hover:underline">
                Find communities
              </Link>
            </div>
          }
        />
      )}
    </div>
  );
}
