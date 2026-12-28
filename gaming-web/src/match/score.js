// Score helpers shared by match rows and the match page.

export const hasScore = (match) => match.scoreA != null && match.scoreB != null;

// 'a', 'b', or null (no score yet, a draw, or the match is still being played).
export function winnerOf(match) {
  if (match.status !== 'finished' || !hasScore(match) || match.scoreA === match.scoreB) return null;
  return match.scoreA > match.scoreB ? 'a' : 'b';
}

// What one game of a series is called: Valorant and Counter-Strike play maps, the others games.
export const mapWord = (game) => (/valorant|counter-strike|cs2/i.test(game ?? '') ? 'Map' : 'Game');

// False when the games don't add up to the score (an admin corrected the score by hand), so they aren't shown.
export function mapsAgree(match) {
  if (!hasScore(match)) return true;
  const won = (team) => match.maps.filter((m) => m.winner === team).length;
  return won('a') <= match.scoreA && won('b') <= match.scoreB && (match.status !== 'finished' || (won('a') === match.scoreA && won('b') === match.scoreB));
}
