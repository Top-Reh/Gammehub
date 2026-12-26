import { Link } from 'react-router-dom';
import { absoluteUrl, matchPath } from '../paths';
import { winnerOf } from '../match/score';
import ShareCardButton from '../share/ShareCardButton';
import { cardFileName, matchCard } from '../share/cards';
import PickButtons from './PickButtons';
import usePicks, { picksOpen } from './usePicks';

// What the sharer says about the match, next to the picture.
function shareText(match, pick) {
  const winner = winnerOf(match);
  const name = (team) => (team === 'a' ? match.teamA : match.teamB);
  if (winner) return `${name(winner)} beat ${name(winner === 'a' ? 'b' : 'a')} ${Math.max(match.scoreA, match.scoreB)}–${Math.min(match.scoreA, match.scoreB)}${pick ? `. My pick: ${name(pick)} ${pick === winner ? '✓' : '✗'}` : ''}`;
  if (pick) return `${match.teamA} vs ${match.teamB}: I pick ${name(pick)}. Who's your pick?`;
  return `${match.teamA} vs ${match.teamB}: who wins?`;
}

// On a match page: "Who wins?" with everyone's picks, and a picture of the match to share.
export default function MatchPicks({ match }) {
  const { crowd, busy, errors, pick } = usePicks([match]);
  const mine = crowd[match._id]?.mine;
  const open = picksOpen(match);

  return (
    <section aria-label="Who wins?" className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">{open ? 'Who wins?' : 'Pick\u2019em'}</h2>
          <p className="text-xs text-muted">1 point for every right pick. <Link to="/pickem?tab=leaderboard" className="text-brand hover:underline">Leaderboard</Link></p>
        </div>
        <ShareCardButton
          label="Share"
          title="Share this match"
          make={() => matchCard(match, { pick: mine })}
          fileName={cardFileName(match.teamA, 'vs', match.teamB)}
          url={absoluteUrl(matchPath(match._id))}
          text={shareText(match, mine)}
        />
      </div>
      <PickButtons match={match} crowd={crowd[match._id]} busy={busy === match._id} error={errors[match._id]} onPick={pick} />
    </section>
  );
}
