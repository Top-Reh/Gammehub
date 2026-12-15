import { compactNumber } from '../../format';

export default function StatStrip({ stats }) {
  const entries = Object.entries(stats);
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {entries.map(([label, value]) => (
        <div key={label} className="card px-4 py-3">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted">{label}</dt>
          <dd className="mt-1 font-display text-2xl font-semibold text-ink">
            {typeof value === 'number' ? compactNumber(value) : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
