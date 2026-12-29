import BackButton from "./BackButton";

// The top row of a page: 53 px, and it stays on top while the page scrolls.
// `back` shows the back arrow. It is the page to go to when there is nothing behind.
export default function PageHeader({
  title,
  sub,
  back,
  children,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  back?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-20 flex h-[53px] items-center gap-4 border-b border-borderGray bg-black/70 px-4 backdrop-blur-md">
      {back && <BackButton to={back} />}
      <div className={`min-w-0 flex-1 ${back ? "xsm:ml-3" : ""}`}>
        <h1 className="truncate text-title font-bold">{title}</h1>
        {sub && <p className="truncate text-meta text-textGray">{sub}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}
