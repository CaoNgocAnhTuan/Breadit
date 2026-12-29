// Shown in the middle column while the next page loads. The boxes have the size of a
// page header and of post cards, so the page does not jump much when it arrives.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="h-14 px-4 flex items-center border-b border-borderGray">
        <div className="h-5 w-32 rounded bg-borderGray" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="p-4 flex gap-4 border-y-[1px] border-borderGray">
          <div className="w-10 h-10 shrink-0 rounded-full bg-borderGray" />
          <div className="flex-1 flex flex-col gap-2">
            <div className="h-6 w-48 max-w-full rounded bg-borderGray" />
            <div className="h-6 w-3/4 rounded bg-borderGray" />
            <div className="h-5 my-2 w-full rounded bg-borderGray/50" />
          </div>
        </div>
      ))}
    </div>
  );
}
