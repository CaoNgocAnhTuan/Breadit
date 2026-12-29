// Shown in the right column while a thread loads: a header, a few bubbles and the text box.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col h-full animate-pulse">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-borderGray shrink-0">
        <div className="w-10 h-10 shrink-0 rounded-full bg-borderGray" />
        <div className="flex flex-col gap-2">
          <div className="h-4 w-32 rounded bg-borderGray" />
          <div className="h-3 w-24 rounded bg-borderGray" />
        </div>
      </div>
      <div className="flex-1 overflow-hidden px-4 py-4 flex flex-col justify-end gap-3">
        {["w-40", "w-56 self-end", "w-48", "w-32 self-end", "w-64"].map((shape) => (
          <div key={shape} className={`h-9 shrink-0 rounded-2xl bg-borderGray ${shape}`} />
        ))}
      </div>
      <div className="px-4 py-3 shrink-0 border-t border-borderGray">
        <div className="h-9 rounded-2xl bg-borderGray" />
      </div>
    </div>
  );
}
