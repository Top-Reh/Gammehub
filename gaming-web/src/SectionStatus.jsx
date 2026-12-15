// Shared "loading / failed / empty" message for sections that load data.
// Renders nothing once there is data to show.
export default function SectionStatus({ loading, error, isEmpty, emptyText, loadingText = 'Loading…', onRetry }) {
  if (error) {
    return (
      <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 border-danger/30 px-4 py-3 text-sm text-danger">
        <span>{error}</span>
        {onRetry && (
          <button onClick={onRetry} className="btn btn-ghost btn-sm">
            Try again
          </button>
        )}
      </div>
    );
  }
  if (loading && isEmpty) {
    return <p className="animate-pulse text-sm text-muted">{loadingText}</p>;
  }
  if (isEmpty) {
    return <p className="card border-dashed px-4 py-8 text-center text-sm text-muted">{emptyText}</p>;
  }
  return null;
}
