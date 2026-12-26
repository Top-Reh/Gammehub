import { useLocation, useNavigate } from 'react-router-dom';
import Avatar from '../Avatar';
import { useAuth } from '../auth/useAuth';
import { winnerOf } from '../match/score';
import { picksOpen, shareOf } from './usePicks';

// One team's button: logo, name and the share of people who picked it.
function TeamButton({ match, team, crowd, open, busy, onPick, won }) {
  const name = team === 'a' ? match.teamA : match.teamB;
  const logo = team === 'a' ? match.teamALogo : match.teamBLogo;
  const mine = crowd?.mine === team;
  const share = shareOf(crowd, team);
  const look = mine
    ? 'border-brand bg-brand/10 text-ink'
    : open
      ? 'border-line bg-bg text-ink hover:border-brand/60 hover:bg-surface-2'
      : 'border-line bg-bg text-muted';
  return (
    <button
      type="button"
      disabled={!open || busy}
      aria-pressed={mine}
      aria-label={`${open ? 'Pick' : 'Picked by'} ${name}${share != null ? `, ${share}% of picks` : ''}`}
      onClick={() => onPick(match, team)}
      className={`relative flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-default ${team === 'b' ? 'flex-row-reverse text-right' : ''} ${look}`}
    >
      <Avatar whole src={logo} name={name} className="size-9 shrink-0 rounded-md bg-white/5 p-0.5 text-sm ring-1 ring-line" />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-sm font-semibold ${won ? 'text-brand' : ''}`}>{name}</span>
        <span className={`block text-xs ${mine ? 'font-semibold text-brand' : 'text-muted'}`}>{[mine && 'Your pick', share != null ? `${share}%` : !mine && (open ? 'Pick' : '—')].filter(Boolean).join(' · ')}</span>
      </span>
    </button>
  );
}

// "Who wins?" for one match: two team buttons and the split of everyone's picks.
// Once the match has started it shows the picks without letting anyone change them.
export default function PickButtons({ match, crowd, busy, error, onPick }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // Logged out, a team button leads to the login page, which comes back here.
  const choose = user ? onPick : () => navigate('/login', { state: { from: location.pathname + location.search, message: 'Log in to make your pick.' } });
  const open = picksOpen(match);
  const winner = winnerOf(match);
  const total = (crowd?.a ?? 0) + (crowd?.b ?? 0);
  const a = shareOf(crowd, 'a');
  const mine = crowd?.mine;

  let note;
  if (!open && mine && winner) note = mine === winner ? 'Your pick was right: +1 point' : 'Your pick was wrong this time';
  else if (!open && mine) note = 'Picks are closed. Your point comes when the result is in.';
  else if (!open) note = total ? 'Picks are closed.' : 'Nobody picked this match.';
  else if (!user) note = total ? `${total} ${total === 1 ? 'person has' : 'people have'} picked. Log in to make your pick.` : 'Log in to be the first to pick the winner.';
  else if (mine) note = 'Saved. You can change your pick until the match starts.';
  else note = total ? `${total} ${total === 1 ? 'person has' : 'people have'} picked. Who wins?` : 'Be the first to pick the winner.';

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <TeamButton match={match} team="a" crowd={crowd} open={open} busy={busy} onPick={choose} won={winner === 'a'} />
        <TeamButton match={match} team="b" crowd={crowd} open={open} busy={busy} onPick={choose} won={winner === 'b'} />
      </div>
      {total > 0 && (
        <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <span className="bg-brand" style={{ width: `${a}%` }} />
          <span className="flex-1 bg-[#7c5cff]" />
        </div>
      )}
      {error ? <p role="alert" className="text-xs text-danger">{error}</p> : <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}
