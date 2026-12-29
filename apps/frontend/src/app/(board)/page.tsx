import Feed from "@/components/Feed";
import Share from "@/components/Share";
import PendingLabel from "@/components/PendingLabel";
import Search from "@/components/Search";
import Tabs from "@/components/Tabs";
import Link from "next/link";

const Homepage = async ({
  searchParams,
}: {
  searchParams: Promise<{ feed?: string; algo?: string }>;
}) => {
  const params = await searchParams;
  const validFeeds = ["explore", "following", "communities"] as const;
  const feed = validFeeds.includes((params.feed ?? "") as (typeof validFeeds)[number])
    ? (params.feed as (typeof validFeeds)[number])
    : undefined;
  // The ranking of For You. It is used only when no other feed is chosen (the backend refuses algo with feed).
  const algos = [
    { value: "chrono", label: "Chronological" },
    { value: "engagement", label: "Engagement" },
    { value: "social", label: "Social" },
  ] as const;
  const algo = feed
    ? undefined
    : algos.find((a) => a.value === params.algo)?.value;

  const tabs = [
    { label: "For you", href: "/", active: !feed },
    { label: "Explore", href: "/?feed=explore", active: feed === "explore" },
    { label: "Following", href: "/?feed=following", active: feed === "following" },
    { label: "Communities", href: "/?feed=communities", active: feed === "communities" },
  ];

  return (
    <div>
      <div className="sticky top-0 z-10 bg-black/80 backdrop-blur-md">
        <Tabs items={tabs} />
      </div>
      {!feed && (
        // A narrow column scrolls this row sideways, so the page never does.
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-borderGray px-2 xsm:px-4 py-2 text-meta text-textGray">
          {algos.map((a) => (
            <Link
              key={a.value}
              className={`shrink-0 rounded-full px-3 py-1 transition-colors duration-150 hover:bg-white/10 ${
                algo === a.value ? "bg-white/10 font-bold text-textGrayLight" : ""
              }`}
              href={`/?algo=${a.value}`}
              aria-current={algo === a.value ? "true" : undefined}
            >
              <PendingLabel>{a.label}</PendingLabel>
            </Link>
          ))}
        </div>
      )}
      {/* The right bar holds the search box from 988 px. */}
      {feed === "explore" && (
        <div className="border-b border-borderGray px-4 py-2 lg:hidden">
          <Search />
        </div>
      )}
      <Share />
      <Feed feed={feed} algo={algo} />
    </div>
  );
};

export default Homepage;
