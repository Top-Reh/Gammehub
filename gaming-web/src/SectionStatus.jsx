// Shared "loading / failed / empty" line for sections that load data.
// Renders nothing once there is data to show.
export default function SectionStatus({ loading, error, isEmpty, emptyText, loadingText = 'Loading…', onRetry }) {
  if (error) {
    return (
      <p role="alert" className="flex items-center gap-3 text-sm text-red-300">
        {error}
        {onRetry && (
          <button onClick={onRetry} className="rounded border border-red-300/40 px-2 py-0.5 text-xs hover:bg-red-300/10">
            Try again
          </button>
        )}
      </p>
    );
  }
  if (loading && isEmpty) {
    return <p className="animate-pulse text-sm text-gray-400">{loadingText}</p>;
  }
  if (isEmpty) {
    return <p className="text-sm text-gray-400">{emptyText}</p>;
  }
  return null;
}
