import { passwordStrength, STRENGTH } from './strength';

const COLORS = ['bg-danger', 'bg-danger', 'bg-amber-400', 'bg-brand/80', 'bg-brand'];

// A bar under a new password: how strong it is, and one tip to make it stronger.
export default function StrengthMeter({ password, username, email, id }) {
  if (!password) return null;
  const { score, tips } = passwordStrength(password, { username, email });
  return (
    <div id={id} className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, score) ? COLORS[score] : 'bg-surface-2'}`} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Password strength: <span className={`font-semibold ${score >= 3 ? 'text-brand' : score === 2 ? 'text-amber-300' : 'text-danger'}`}>{STRENGTH[score]}</span>
        {tips[0] && <span className="text-subtle"> · {tips[0]}</span>}
      </p>
    </div>
  );
}
