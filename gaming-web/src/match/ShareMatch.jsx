import { absoluteUrl, matchPath } from '../paths';
import ShareCardButton from '../share/ShareCardButton';
import { cardFileName, matchCard } from '../share/cards';
import { winnerOf } from './score';

// What the sharer says about the match, next to the picture.
function shareText(match) {
  const winner = winnerOf(match);
  const name = (team) => (team === 'a' ? match.teamA : match.teamB);
  if (winner) return `${name(winner)} beat ${name(winner === 'a' ? 'b' : 'a')} ${Math.max(match.scoreA, match.scoreB)}–${Math.min(match.scoreA, match.scoreB)}`;
  if (match.status === 'live') return `${match.teamA} vs ${match.teamB} is live now`;
  return `${match.teamA} vs ${match.teamB}: who will win?`;
}

// "Share": a picture of the match for Instagram, TikTok, WhatsApp..., and its link.
export default function ShareMatch({ match, className }) {
  return (
    <ShareCardButton
      label="Share"
      title="Share this match"
      make={() => matchCard(match)}
      fileName={cardFileName(match.teamA, 'vs', match.teamB)}
      url={absoluteUrl(matchPath(match._id))}
      text={shareText(match)}
      className={className}
    />
  );
}
