"use client";

import Tabs from "./Tabs";
import { FEED_AGAIN, type FeedName } from "@/lib/seenPosts";

type FeedTab = { label: string; href: string; active: boolean; feed?: FeedName };

// The tabs of Home and of Communities. A click on the open one does not open the page again:
// it tells the feed under it to load again (InfiniteFeed).
export default function FeedTabs({ items }: { items: FeedTab[] }) {
  return (
    <Tabs
      items={items.map(({ feed, ...tab }) => ({
        ...tab,
        onClick:
          tab.active && feed
            ? (e: React.MouseEvent) => {
                // These clicks ask the browser for a new tab or window.
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                window.dispatchEvent(new CustomEvent<FeedName>(FEED_AGAIN, { detail: feed }));
              }
            : undefined,
      }))}
    />
  );
}
