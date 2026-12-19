import { Link } from 'react-router-dom';
import MatchRow from '../match/MatchRow';
import { postPath } from '../paths';

// The matches a post is about, with their current score. `limit` keeps it short in the feed.
export default function PostMatches({ post, limit }) {
  const matches = post.matches ?? [];
  if (matches.length === 0) return null;
  const shown = limit ? matches.slice(0, limit) : matches;
  return (
    <div className="mt-4 overflow-hidden rounded-md ring-1 ring-line">
      <ul aria-label="Matches in this post" className="divide-y divide-line bg-bg/40">
        {shown.map((m) => <MatchRow key={m._id} match={m} />)}
      </ul>
      {shown.length < matches.length && (
        <Link to={postPath(post._id)} className="block border-t border-line px-4 py-2 text-center text-xs font-medium text-muted hover:text-brand">
          See all {matches.length} matches
        </Link>
      )}
    </div>
  );
}
