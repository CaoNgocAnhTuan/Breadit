import Feed from "@/components/Feed";
import Share from "@/components/Share";
import PendingLabel from "@/components/PendingLabel";
import Search from "@/components/Search";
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

  return (
    <div className="">
      {/* Small text when narrow, so all four fit at 375 px. Below that the row scrolls, never the page. */}
      <div className="px-2 xsm:px-4 pt-4 flex justify-between text-textGray font-bold text-[13px] xsm:text-base border-b-[1px] border-borderGray overflow-x-auto no-scrollbar">
        <Link
          className={`shrink-0 pb-3 px-1 xsm:px-2 flex items-center transition-colors duration-150 hover:bg-white/10 ${
            !feed ? "border-b-4 border-iconBlue text-white" : ""
          }`}
          href="/"
        >
          <PendingLabel>For you</PendingLabel>
        </Link>
        <Link
          className={`shrink-0 pb-3 px-1 xsm:px-2 flex items-center transition-colors duration-150 hover:bg-white/10 ${
            feed === "explore" ? "border-b-4 border-iconBlue text-white" : ""
          }`}
          href="/?feed=explore"
        >
          <PendingLabel>Explore</PendingLabel>
        </Link>
        <Link
          className={`shrink-0 pb-3 px-1 xsm:px-2 flex items-center transition-colors duration-150 hover:bg-white/10 ${
            feed === "following" ? "border-b-4 border-iconBlue text-white" : ""
          }`}
          href="/?feed=following"
        >
          <PendingLabel>Following</PendingLabel>
        </Link>
        <Link
          className={`shrink-0 pb-3 px-1 xsm:px-2 flex items-center transition-colors duration-150 hover:bg-white/10 ${
            feed === "communities" ? "border-b-4 border-iconBlue text-white" : ""
          }`}
          href="/?feed=communities"
        >
          <PendingLabel>Communities</PendingLabel>
        </Link>
      </div>
      {!feed && (
        // A narrow column scrolls this row sideways, so the page never does.
        <div className="flex gap-2 px-2 xsm:px-4 py-2 border-b-[1px] border-borderGray text-sm text-textGray overflow-x-auto no-scrollbar">
          {algos.map((a) => (
            <Link
              key={a.value}
              className={`shrink-0 px-3 py-1 rounded-full transition-colors duration-150 hover:bg-white/10 ${
                algo === a.value ? "bg-white/10 text-white font-bold" : ""
              }`}
              href={`/?algo=${a.value}`}
            >
              <PendingLabel>{a.label}</PendingLabel>
            </Link>
          ))}
        </div>
      )}
      {/* The right bar holds the search box from 988 px. */}
      {feed === "explore" && (
        <div className="lg:hidden px-2 xsm:px-4 py-2 border-b-[1px] border-borderGray">
          <Search />
        </div>
      )}
      <Share />
      <Feed feed={feed} algo={algo} />
    </div>
  );
};

export default Homepage;
