// Score helpers shared by match rows and the match page.

export const hasScore = (match) => match.scoreA != null && match.scoreB != null;

// 'a', 'b', or null (no score yet, a draw, or the match is still being played).
export function winnerOf(match) {
  if (match.status !== 'finished' || !hasScore(match) || match.scoreA === match.scoreB) return null;
  return match.scoreA > match.scoreB ? 'a' : 'b';
}
