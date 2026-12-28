import { Router } from 'express';
import mongoose from 'mongoose';
import Match, { VISIBLE } from '../models/Match.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { releaseUploads } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { currentMatches } from '../services/freshness.js';
import { notifyMatch, removeNotifications } from '../services/notifications.js';
import { SYNCED } from '../services/pandascore.js';
import { contextOf } from '../services/matchContext.js';
import { after } from '../services/paging.js';
import { forgetPicks } from '../services/predictions.js';
import { createMatchSchema, matchQuerySchema, resultsQuerySchema, updateMatchSchema } from '../validation/schemas.js';

const router = Router();
const imagesOf = (match) => [match.thumbnail, match.teamALogo, match.teamBLogo];

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid match id' });
  }
  next();
});

// Up to `limit` matches of each game, by start time (direction 1: soonest first, -1: latest first).
// So a game with many matches can't push the other games off the page.
async function eachGame(filter, direction, limit) {
  const games = await Match.distinct('game', filter);
  const lists = await Promise.all(games.map((game) => Match.find({ ...filter, game }).sort({ startTime: direction, _id: direction }).limit(limit)));
  return lists.flat().sort((a, b) => direction * (a.startTime - b.startTime));
}

// GET /matches?overdue=1 — upcoming and live matches, soonest first, up to 50 per game. Matches whose time has
// passed without a result are left out, unless overdue=1 (the admin dashboard, to enter scores).
router.get('/', validate({ query: matchQuerySchema }), async (req, res) => {
  const filter = req.valid.query.overdue ? { status: { $ne: 'finished' } } : currentMatches();
  res.json(await eachGame({ ...VISIBLE, ...filter }, 1, 50));
});

// GET /matches/results?game=&cursor=&limit= — finished matches, most recent first: `limit` of each game.
// With a game, the cursor of the last match loads the next page (services/paging.js).
router.get('/results', validate({ query: resultsQuerySchema }), async (req, res) => {
  const { game, cursor, limit } = req.valid.query;
  const filter = { ...VISIBLE, status: 'finished', ...after(cursor, 'startTime') };
  if (game) filter.game = game;
  res.json(await eachGame(filter, -1, limit));
});

// GET /matches/:id — one match (finished ones too), for its detail page.
router.get('/:id', async (req, res) => {
  const match = await Match.findOne({ ...VISIBLE, _id: req.params.id });
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  res.json(match);
});

// GET /matches/:id/context — each team's last 5 results and their last 5 meetings (services/matchContext.js).
router.get('/:id/context', async (req, res) => {
  const match = await Match.findOne({ ...VISIBLE, _id: req.params.id }).lean();
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  res.json(await contextOf(match));
});

// POST /matches — admins only.
router.post('/', requireAuth, requireAdmin, validate({ body: createMatchSchema }), async (req, res) => {
  const match = await Match.create(req.valid.body);
  await notifyMatch(match);
  res.status(201).json(match);
});

// PATCH /matches/:id — admins enter the score, change the status or fix details.
router.patch('/:id', requireAuth, requireAdmin, validate({ body: updateMatchSchema }), async (req, res) => {
  const match = await Match.findOne({ ...VISIBLE, _id: req.params.id });
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  const oldImages = imagesOf(match);
  for (const [key, value] of Object.entries(req.valid.body)) {
    if (value !== undefined) match[key] = value;
  }
  // Corrections to an automatic match are kept: those fields are no longer updated.
  if (match.externalId) {
    const corrected = SYNCED.filter((key) => match.isModified(key));
    match.edited = [...new Set([...(match.edited ?? []), ...corrected])];
  }
  const statusChanged = match.isModified('status');
  await match.save();
  if (statusChanged) await notifyMatch(match);
  await releaseUploads(oldImages.filter((src) => !imagesOf(match).includes(src)));
  res.json(match);
});

// DELETE /matches/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  // An automatic match is only hidden, or the next update would add it again.
  const match =
    (await Match.findOneAndUpdate({ ...VISIBLE, _id: id, externalId: { $type: 'string' } }, { hidden: true })) ??
    (await Match.findOneAndDelete({ _id: id, externalId: { $exists: false } }));
  if (!match) return res.status(404).json({ message: 'Match not found' });
  // Picks for a hidden match stay, so they come back if it does; they don't count meanwhile.
  await Promise.all([releaseUploads(imagesOf(match)), removeNotifications({ match: match._id }), match.externalId ? null : forgetPicks({ match: match._id })]);
  res.status(204).end();
});

export default router;
