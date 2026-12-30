import Feed from "@/components/Feed";
import PageHeader from "@/components/PageHeader";
import ComposeBox from "@/components/ComposeBox";
import Search from "@/components/Search";
import FeedTabs from "@/components/FeedTabs";
import { feedName } from "@/lib/seenPosts";
import { redirect } from "next/navigation";

// The tabs of Home. The three in the middle are the rankings of the thesis (BL0, BL2, H).
const TABS = [
  { label: "For you", href: "/" },
  { label: "Chronological", href: "/?algo=chrono", algo: "chrono" },
  { label: "Engagement", href: "/?algo=engagement", algo: "engagement" },
  { label: "Social", href: "/?algo=social", algo: "social" },
  { label: "Following", href: "/?feed=following", feed: "following" },
];

const Homepage = async ({
  searchParams,
}: {
  searchParams: Promise<{ feed?: string; algo?: string }>;
}) => {
  const params = await searchParams;
  // The posts of the joined communities are on the Communities page now.
  if (params.feed === "communities") redirect("/communities");

  const feed = params.feed === "explore" || params.feed === "following" ? params.feed : undefined;
  // The ranking is used only when no other feed is chosen (the backend refuses algo with feed).
  const algo = feed ? undefined : TABS.find((t) => t.algo === params.algo)?.algo;

  return (
    <div>
      {feed === "explore" ? (
        <>
          <PageHeader title="Explore" back="/" />
          {/* The right bar holds the search box from 988 px. */}
          <div className="border-b border-borderGray px-4 py-2 lg:hidden">
            <Search />
          </div>
        </>
      ) : (
        <div className="sticky top-0 z-10 bg-black/80 backdrop-blur-md">
          <FeedTabs
            items={TABS.map((t) => ({
              label: t.label,
              href: t.href,
              active: t.feed === feed && t.algo === algo,
              feed: feedName(t.feed, t.algo),
            }))}
          />
        </div>
      )}
      <ComposeBox />
      <Feed feed={feed} algo={algo} />
    </div>
  );
};

export default Homepage;
