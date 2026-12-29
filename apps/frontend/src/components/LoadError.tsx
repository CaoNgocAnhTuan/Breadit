// Shown when there is nothing on screen to keep. A failed refetch of loaded data shows nothing.
export default function LoadError({
  onRetry,
  text = "Could not load.",
}: {
  onRetry: () => void;
  text?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 py-6 px-4 text-body text-textGray text-center">
      <p>{text}</p>
      <button type="button" onClick={onRetry} className="text-iconBlue hover:underline">
        Try again
      </button>
    </div>
  );
}
