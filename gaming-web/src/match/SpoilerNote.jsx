import { EyeOffIcon } from '../ui/Icons';
import { showScores, useScoresHidden } from './spoilers';

// "Scores are hidden · Show scores", above results for people who turned on Hide scores.
export default function SpoilerNote({ className = '' }) {
  if (!useScoresHidden()) return null;
  return (
    <p role="note" className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-surface/90 px-3 py-2 text-sm text-muted ${className}`}>
      <span className="inline-flex items-center gap-2">
        <EyeOffIcon className="size-4 text-brand" /> Scores are hidden, so nothing gets spoiled.
      </span>
      <button type="button" onClick={showScores} className="font-semibold text-brand hover:underline">Show scores</button>
    </p>
  );
}
