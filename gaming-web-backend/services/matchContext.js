// What a match page shows around the match itself: each team's recent form and the earlier meetings of the two
// teams. Worked out from the matches on the site, in the match's own game.
import Match, { VISIBLE } from '../models/Match.js';
import { statsOf } from './teamStats.js';
import { playedBy } from './teams.js';

const FORM = 5;
const MEETINGS = 5;

const scored = { status: 'finished', scoreA: { $ne: null }, scoreB: { $ne: null } };

// One finished match from `team`'s side: who they played and how it went.
function fromSide(match, team) {
  const home = match.teamA === team;
  const [own, other] = home ? [match.scoreA, match.scoreB] : [match.scoreB, match.scoreA];
  return {
    _id: match._id,
    startTime: match.startTime,
    competition: match.competition,
    opponent: home ? match.teamB : match.teamA,
    opponentLogo: home ? match.teamBLogo : match.teamALogo,
    score: [own, other],
    result: own > other ? 'W' : own < other ? 'L' : 'D'
  };
}

// The latest finished matches of a team before `before`, leaving out `except`.
async function formOf(game, team, before, except) {
  const list = await Match.find({ ...playedBy({ game, name: team }), ...scored, _id: { $ne: except }, startTime: { $lt: before } })
    .sort({ startTime: -1 })
    .limit(FORM)
    .lean();
  return list.map((m) => fromSide(m, team));
}

// A team's whole record on the site, for the comparison: { played, wins, losses, draws, winRate, maps, streak }.
const recordOf = async (game, name) => {
  const { record, maps, streak } = await statsOf({ game, name });
  return { ...record, maps, streak };
};

// { form: { a, b }, meetings: { list, a, b }, stats: { a, b } }: the last 5 results of each team (newest first),
// the last 5 meetings of the two, seen from team A, with how many each team won, and each team's record.
export async function contextOf(match) {
  const { _id, game, teamA, teamB } = match;
  // A finished match counts what came before it; an upcoming one, everything up to now.
  const before = match.status === 'upcoming' ? new Date() : match.startTime;
  const [a, b, met, statsA, statsB] = await Promise.all([
    formOf(game, teamA, before, _id),
    formOf(game, teamB, before, _id),
    Match.find({ ...VISIBLE, game, $or: [{ teamA, teamB }, { teamA: teamB, teamB: teamA }], ...scored, _id: { $ne: _id }, startTime: { $lt: before } })
      .sort({ startTime: -1 })
      .limit(MEETINGS)
      .lean(),
    recordOf(game, teamA),
    recordOf(game, teamB)
  ]);
  const list = met.map((m) => fromSide(m, teamA));
  return {
    form: { a, b },
    meetings: { list, a: list.filter((m) => m.result === 'W').length, b: list.filter((m) => m.result === 'L').length },
    stats: { a: statsA, b: statsB }
  };
}
