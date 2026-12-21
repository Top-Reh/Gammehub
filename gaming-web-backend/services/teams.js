// Teams are the names in the matches; there is no separate list of them.
import Match, { VISIBLE } from '../models/Match.js';
import { currentMatches } from './freshness.js';

const RECENT_DAYS = 90;

const sides = (m) => [
  { name: m.teamA, logo: m.teamALogo, opponent: m.teamB },
  { name: m.teamB, logo: m.teamBLogo, opponent: m.teamA }
];

export const playedBy = (name) => ({ ...VISIBLE, $or: [{ teamA: name }, { teamB: name }] });

// { name, logo } of a team that has a match on the site, otherwise null.
export async function findTeam(name) {
  const match = await Match.findOne(playedBy(name)).sort({ startTime: -1 }).lean();
  return match && { name, logo: sides(match).find((s) => s.name === name).logo };
}

// What is coming up for a team, and its latest results.
export const matchesOf = async (name) => {
  const [upcoming, results] = await Promise.all([
    Match.find({ $and: [playedBy(name), currentMatches()] }).sort({ startTime: 1 }).limit(20),
    Match.find({ ...playedBy(name), status: 'finished' }).sort({ startTime: -1 }).limit(20)
  ]);
  return { upcoming, results };
};

// Teams with a match in the last 90 days or on the schedule, the busiest first.
export async function listTeams() {
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
  const [recent, current] = await Promise.all([
    Match.find({ ...VISIBLE, startTime: { $gte: since } }).sort({ startTime: -1 }).limit(1000).lean(),
    Match.find({ ...VISIBLE, ...currentMatches() }).sort({ startTime: 1 }).limit(200).lean()
  ]);
  const teams = new Map();
  for (const m of recent) {
    for (const { name, logo } of sides(m)) {
      const team = teams.get(name) ?? { name, logo: '', game: m.game, source: m.source, matches: 0, next: null };
      team.logo ||= logo;
      team.matches++;
      teams.set(name, team);
    }
  }
  for (const { _id, startTime, status, ...m } of current) {
    for (const { name, opponent } of sides(m)) {
      const team = teams.get(name);
      if (team) team.next ??= { _id, startTime, status, opponent };
    }
  }
  return [...teams.values()].sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name));
}
