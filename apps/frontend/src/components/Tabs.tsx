import Link from "next/link";
import PendingLabel from "./PendingLabel";

type Tab = { label: string; active: boolean; href?: string; onClick?: () => void };

// A row of 53 px with equal columns, and a blue line as wide as the text of the open one.
// When the texts do not fit, the row scrolls sideways, never the page.
export default function Tabs({ items }: { items: Tab[] }) {
  return (
    <div className="no-scrollbar flex h-[53px] overflow-x-auto border-b border-borderGray">
      {items.map((tab) => {
        const className = `flex min-w-max flex-1 items-center justify-center px-0.5 xsm:px-2 text-meta xsm:text-body transition-colors duration-150 hover:bg-white/10 ${
          tab.active ? "font-bold text-textGrayLight" : "font-medium text-textGray"
        }`;
        const label = (
          <>
            {tab.label}
            {tab.active && <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-iconBlue" />}
          </>
        );
        const inner = "relative flex h-full items-center";
        return tab.href ? (
          <Link key={tab.label} href={tab.href} className={className} aria-current={tab.active ? "true" : undefined}>
            <PendingLabel className={inner}>{label}</PendingLabel>
          </Link>
        ) : (
          <button key={tab.label} type="button" onClick={tab.onClick} className={className} aria-pressed={tab.active}>
            <span className={inner}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
