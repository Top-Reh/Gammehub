import { Link } from 'react-router-dom';

// Hexagon mark with a play notch, plus the wordmark.
export default function Logo({ onClick }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-2.5" aria-label="Gaming Web home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path d="M16 2 28.1 9v14L16 30 3.9 23V9Z" className="fill-brand" />
        <path d="M13 11v10l8-5Z" className="fill-brand-ink" />
      </svg>
      <span className="font-display text-lg font-bold tracking-wider">
        GAMING<span className="text-brand">WEB</span>
      </span>
    </Link>
  );
}
