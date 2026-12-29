// Shown beside the admin menu while a page loads: a title, a search box and table rows.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="max-w-5xl mx-auto animate-pulse">
      <div className="h-9 w-64 max-w-full mb-8 rounded bg-borderGray" />
      <div className="h-10 mb-6 rounded bg-borderGray/50" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-14 mb-2 rounded bg-borderGray" />
      ))}
    </div>
  );
}
