import { Link } from 'react-router-dom';
import { ArrowRightIcon } from './Icons';

// Section title with an optional count and "see all" link on the right.
export default function SectionHeader({ title, count, link, linkText = 'View all', as = 'h2' }) {
  const Heading = as;
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <Heading className="flex items-center gap-3 font-display text-xl font-semibold tracking-wide sm:text-2xl">
        {title}
        {count > 0 && <span className="chip font-sans">{count}</span>}
      </Heading>
      {link && (
        <Link to={link} className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand">
          {linkText}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
