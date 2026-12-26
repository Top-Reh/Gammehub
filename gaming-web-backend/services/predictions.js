// Pick'em: guessing who wins a match, and the leaderboard of who guesses best.
// A pick earns 1 point when its team won. Matches without a winner (a draw, canceled or
// deleted) don't count either way. Admins can make picks but are not ranked: they can
// enter results.
import mongoose from 'mongoose';
import Match, { VISIBLE } from '../models/Match.js';
import Prediction from '../models/Prediction.js';
import Userdata from '../models/Userdata.js';

export const BOARD_SIZE = 50;

// Picks are open until the match starts.
export const picksOpen = (match) => match.status === 'upcoming' && new Date(match.startTime) > new Date();

// 'a', 'b', or null while there is no winner.
export const winnerOf = (match) => {
  if (!match || match.status !== 'finished' || match.hidden || match.canceled) return null;
  if (match.scoreA == null || match.scoreB == null || match.scoreA === match.scoreB) return null;
  return match.scoreA > match.scoreB ? 'a' : 'b';
};

// 'right', 'wrong', 'open' (no result yet) or 'void' (the match will never have a winner).
export const resultOf = (pick, match) => {
  const winner = winnerOf(match);
  if (winner) return winner === pick ? 'right' : 'wrong';
  if (!match || match.hidden || match.canceled || match.status === 'finished') return 'void';
  return 'open';
};

// { [matchId]: { a, b, mine } }: how many people picked each team, and your own pick.
export async function crowdOf(matchIds, userId) {
  const ids = matchIds.map((id) => new mongoose.Types.ObjectId(id));
  const [counts, mine] = await Promise.all([
    Prediction.aggregate([{ $match: { match: { $in: ids } } }, { $group: { _id: { match: '$match', pick: '$pick' }, n: { $sum: 1 } } }]),
    userId ? Prediction.find({ user: userId, match: { $in: ids } }, 'match pick').lean() : []
  ]);
  const crowd = Object.fromEntries(matchIds.map((id) => [id, { a: 0, b: 0, mine: null }]));
  for (const { _id, n } of counts) crowd[_id.match][_id.pick] = n;
  for (const p of mine) crowd[p.match].mine = p.pick;
  return crowd;
}

// The first moment of this month (UTC): the monthly leaderboard counts matches played since.
export const monthStart = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

// Everyone with at least one counted pick, best first: [{ rank, user, points, picks }].
// Same points and same number of picks share a rank; fewer picks for the same points ranks higher.
async function ranking(from) {
  const decided = {
    ...VISIBLE,
    status: 'finished',
    scoreA: { $type: 'number' },
    scoreB: { $type: 'number' },
    $expr: { $ne: ['$scoreA', '$scoreB'] },
    ...(from && { startTime: { $gte: from } })
  };
  const rows = await Prediction.aggregate([
    {
      $lookup: {
        from: Match.collection.name,
        localField: 'match',
        foreignField: '_id',
        as: 'm',
        pipeline: [{ $match: decided }, { $project: { winner: { $cond: [{ $gt: ['$scoreA', '$scoreB'] }, 'a', 'b'] } } }]
      }
    },
    { $unwind: '$m' },
    { $group: { _id: '$user', picks: { $sum: 1 }, points: { $sum: { $cond: [{ $eq: ['$pick', '$m.winner'] }, 1, 0] } } } },
    {
      $lookup: {
        from: Userdata.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'user',
        pipeline: [
          { $match: { banned: { $ne: true }, bot: { $ne: true }, usertype: { $ne: 'admin' } } },
          { $project: { username: 1, profilePictureUrl: 1 } }
        ]
      }
    },
    { $unwind: '$user' },
    { $sort: { points: -1, picks: 1, 'user.username': 1 } }
  ]);
  let rank = 0;
  return rows.map((row, i) => {
    const before = rows[i - 1];
    if (!before || before.points !== row.points || before.picks !== row.picks) rank = i + 1;
    return { rank, user: row.user, points: row.points, picks: row.picks };
  });
}

// { period, from, people, rows (the top BOARD_SIZE), me (your own row, or null) }
export async function leaderboard({ period = 'month', userId } = {}) {
  const from = period === 'month' ? monthStart() : null;
  const all = await ranking(from);
  const me = userId ? all.find((row) => row.user._id.equals(userId)) ?? null : null;
  return { period, from, people: all.length, rows: all.slice(0, BOARD_SIZE), me };
}

// Someone's own picks, newest matches first, with how each one went, and their totals.
export async function picksOf(userId, limit = 30) {
  const picks = await Prediction.find({ user: userId }).sort({ createdAt: -1 }).limit(200).populate('match');
  const items = picks
    .filter((p) => p.match && !p.match.hidden)
    .map((p) => ({ match: p.match.toJSON(), pick: p.pick, result: resultOf(p.pick, p.match) }))
    .sort((a, b) => new Date(b.match.startTime) - new Date(a.match.startTime));
  const counted = items.filter((p) => p.result === 'right' || p.result === 'wrong');
  return {
    points: counted.filter((p) => p.result === 'right').length,
    picks: counted.length,
    open: items.filter((p) => p.result === 'open').length,
    items: items.slice(0, limit)
  };
}

export const forgetPicks = (filter) => Prediction.deleteMany(filter);
