// A team's numbers for its page, worked out from its finished matches on the site (in its own game).
import Match from '../models/Match.js';
import { playedBy } from './teams.js';

const FORM = 10;
const TOP = 5;

// Every finished match with a score, newest first, seen from the team's side.
const resultsOf = async (team) =>
  (
    await Match.find({ ...playedBy(team), status: 'finished', scoreA: { $ne: null }, scoreB: { $ne: null } })
      .sort({ startTime: -1, _id: -1 })
      .select('teamA teamB teamALogo teamBLogo scoreA scoreB startTime competition')
      .lean()
  ).map((m) => {
    const home = m.teamA === team.name;
    const [own, other] = home ? [m.scoreA, m.scoreB] : [m.scoreB, m.scoreA];
    return {
      _id: m._id,
      startTime: m.startTime,
      competition: m.competition,
      opponent: home ? m.teamB : m.teamA,
      opponentLogo: home ? m.teamBLogo : m.teamALogo,
      own,
      other,
      result: own > other ? 'W' : own < other ? 'L' : 'D'
    };
  });

const record = (list) => {
  const count = (r) => list.filter((m) => m.result === r).length;
  return { played: list.length, wins: count('W'), losses: count('L'), draws: count('D') };
};

// Groups `list` by `keyOf`, keeps the TOP groups with the most matches (ties: most recent first).
function busiest(list, keyOf, extra) {
  const groups = new Map();
  for (const m of list) {
    const key = keyOf(m);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  return [...groups]
    .sort(([, a], [, b]) => b.length - a.length || b[0].startTime - a[0].startTime)
    .slice(0, TOP)
    .map(([key, ms]) => ({ ...extra(key, ms), ...record(ms), last: ms[0].startTime }));
}

// {
//   record: { played, wins, losses, draws, winRate }, maps: { won, lost },
//   streak: { result, count } | null, form: [last 10 { _id, result, opponent, score }],
//   rivals: [{ name, logo, played, wins, losses, draws, last }], competitions: [{ name, played, wins, ... }],
//   since: date of the first match on the site | null
// }
export async function statsOf(team) {
  const list = await resultsOf(team);
  const total = record(list);
  let streak = null;
  for (const m of list) {
    if (!streak) streak = { result: m.result, count: 0 };
    if (m.result !== streak.result) break;
    streak.count++;
  }
  return {
    record: { ...total, winRate: total.played ? Math.round((total.wins / total.played) * 100) : null },
    maps: { won: list.reduce((n, m) => n + m.own, 0), lost: list.reduce((n, m) => n + m.other, 0) },
    streak,
    form: list.slice(0, FORM).map(({ _id, result, opponent, own, other, startTime }) => ({ _id, result, opponent, score: [own, other], startTime })),
    rivals: busiest(list, (m) => m.opponent, (name, ms) => ({ name, logo: ms.find((m) => m.opponentLogo)?.opponentLogo ?? '' })),
    competitions: busiest(list, (m) => m.competition, (name) => ({ name })),
    since: list.at(-1)?.startTime ?? null
  };
}
