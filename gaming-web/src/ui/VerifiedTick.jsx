import { VerifiedIcon } from './Icons';
import { VERIFIED_LABEL } from './verified';

// The tick next to a game's account. These accounts are run by the GamingWeb team: the tick
// shows a post really comes from here, not from someone copying the name.
export default function VerifiedTick({ className = 'size-4' }) {
  return (
    <span title={VERIFIED_LABEL} className="shrink-0 text-brand">
      <VerifiedIcon className={className} />
      <span className="sr-only">{VERIFIED_LABEL}</span>
    </span>
  );
}
