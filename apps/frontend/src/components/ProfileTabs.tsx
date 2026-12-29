"use client";

import { useState } from "react";
import ProfileTabFeed from "./ProfileTabFeed";
import Tabs from "./Tabs";

const TABS = [
  { value: "posts", label: "Posts" },
  { value: "replies", label: "Replies" },
  { value: "media", label: "Media" },
  { value: "likes", label: "Likes" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const ProfileTabs = ({ username, query }: { username: string; query?: string }) => {
  const [activeTab, setActiveTab] = useState<Tab>("posts");

  return (
    <div>
      <Tabs
        items={TABS.map((t) => ({
          label: t.label,
          active: activeTab === t.value,
          onClick: () => setActiveTab(t.value),
        }))}
      />
      <ProfileTabFeed username={username} tab={activeTab} query={query ?? ""} />
    </div>
  );
};

export default ProfileTabs;
