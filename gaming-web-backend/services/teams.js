// Teams are the names in the matches; there is no separate list of them. A team belongs to a game:
// Team Liquid in Valorant and Team Liquid in League of Legends are two teams here.
import Match, { VISIBLE } from '../models/Match.js';
import Userdata from '../models/Userdata.js';
import { currentMatches } from './freshness.js';

const RECENT_DAYS = 90;
// Before there were other games, people followed team names only. All of those were Mobile Legends teams.
const FIRST_GAME = 'Mobile Legends';

const sides = (m) => [
  { name: m.teamA, logo: m.teamALogo, opponent: m.teamB },
  { name: m.teamB, logo: m.teamBLogo, opponent: m.teamA }
];

// A match without a game (added by hand long ago) has game ''.
export const playedBy = ({ game, name }) => ({ ...VISIBLE, game, $or: [{ teamA: name }, { teamB: name }] });

// { game, name, logo } of a team that has a match on the site, otherwise null.
export async function findTeam({ game, name }) {
  const match = await Match.findOne(playedBy({ game, name })).sort({ startTime: -1 }).lean();
  return match && { game, name, logo: sides(match).find((s) => s.name === name).logo };
}

// What is coming up for a team, and its latest results.
export const matchesOf = async (team) => {
  const [upcoming, results] = await Promise.all([
    Match.find({ $and: [playedBy(team), currentMatches()] }).sort({ startTime: 1 }).limit(20),
    Match.find({ ...playedBy(team), status: 'finished' }).sort({ startTime: -1 }).limit(20)
  ]);
  return { upcoming, results };
};

// Filter for the people who follow a team.
export const fansOf = ({ game, name }) => ({ teams: { $elemMatch: { game, name } } });

// Teams with a match in the last 90 days or on the schedule, the busiest first.
export async function listTeams() {
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
  const [recent, current] = await Promise.all([
    Match.find({ ...VISIBLE, startTime: { $gte: since } }).sort({ startTime: -1 }).limit(3000).lean(),
    Match.find({ ...VISIBLE, ...currentMatches() }).sort({ startTime: 1 }).limit(600).lean()
  ]);
  const teams = new Map();
  const key = (game, name) => `${game}\n${name}`;
  for (const m of recent) {
    for (const { name, logo } of sides(m)) {
      const team = teams.get(key(m.game, name)) ?? { game: m.game, name, logo: '', source: m.source, matches: 0, next: null };
      team.logo ||= logo;
      team.matches++;
      teams.set(key(m.game, name), team);
    }
  }
  for (const { _id, startTime, status, ...m } of current) {
    for (const { name, opponent } of sides(m)) {
      const team = teams.get(key(m.game, name));
      if (team) team.next ??= { _id, startTime, status, opponent };
    }
  }
  return [...teams.values()].sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name));
}

// Turns the old list of names into teams of the first game. Safe to run on every start.
export const moveOldFollows = () =>
  Userdata.collection.updateMany({ followedTeams: { $exists: true } }, [
    {
      $set: {
        teams: {
          $concatArrays: [
            { $ifNull: ['$teams', []] },
            { $map: { input: { $ifNull: ['$followedTeams', []] }, in: { game: FIRST_GAME, name: '$$this' } } }
          ]
        }
      }
    },
    { $unset: 'followedTeams' }
  ]);
