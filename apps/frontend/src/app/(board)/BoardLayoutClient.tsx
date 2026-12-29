"use client";

import { useSelectedLayoutSegment } from "next/navigation";

export default function BoardLayoutClient({
  leftBar,
  rightBar,
  children,
}: {
  leftBar: React.ReactNode;
  rightBar: React.ReactNode;
  children: React.ReactNode;
}) {
  // The page segment under this layout, not the pathname: Compose changes the URL to /compose/post
  // while the page behind its window stays, and the layout must stay with that page.
  const isMessages = useSelectedLayoutSegment() === "messages";

  // The columns. From 1265 px: menu 275, middle 600, gap 30, right column 350, and 10 px free.
  // data-nav="narrow" keeps the menu at 68 px (see `wide:`), and Messages takes the right column too.
  return (
    <div
      data-nav={isMessages ? "narrow" : "wide"}
      className="mx-auto flex text-body md:max-w-[668px] lg:max-w-none xl:max-w-[1048px] xxl:max-w-[1265px] xxl:pr-[10px]"
    >
      <div className="relative z-50 w-[68px] shrink-0 px-2 wide:w-[275px]">{leftBar}</div>
      <div className="min-w-0 flex-1 border-x-[1px] border-borderGray">{children}</div>
      {!isMessages && <div className="ml-[30px] hidden w-[350px] shrink-0 lg:block">{rightBar}</div>}
    </div>
  );
}
