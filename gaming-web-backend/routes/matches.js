import { Router } from 'express';
import mongoose from 'mongoose';
import Match from '../models/Match.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { releaseUploads } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { currentMatches } from '../services/freshness.js';
import { createMatchSchema, matchQuerySchema, resultsQuerySchema, updateMatchSchema } from '../validation/schemas.js';

const router = Router();
const imagesOf = (match) => [match.thumbnail, match.teamALogo, match.teamBLogo];

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid match id' });
  }
  next();
});

// GET /matches?overdue=1 — upcoming and live matches, soonest first. Matches whose time has
// passed without a result are left out, unless overdue=1 (the admin dashboard, to enter scores).
router.get('/', validate({ query: matchQuerySchema }), async (req, res) => {
  const filter = req.valid.query.overdue ? { status: { $ne: 'finished' } } : currentMatches();
  res.json(await Match.find(filter).sort({ startTime: 1 }).limit(50));
});

// GET /matches/results?game=&limit= — finished matches, most recent first.
router.get('/results', validate({ query: resultsQuerySchema }), async (req, res) => {
  const { game, limit } = req.valid.query;
  const filter = { status: 'finished' };
  if (game) filter.game = game;
  res.json(await Match.find(filter).sort({ startTime: -1 }).limit(limit));
});

// GET /matches/:id — one match (finished ones too), for its detail page.
router.get('/:id', async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  res.json(match);
});

// POST /matches — admins only.
router.post('/', requireAuth, requireAdmin, validate({ body: createMatchSchema }), async (req, res) => {
  res.status(201).json(await Match.create(req.valid.body));
});

// PATCH /matches/:id — admins enter the score, change the status or fix details.
router.patch('/:id', requireAuth, requireAdmin, validate({ body: updateMatchSchema }), async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  const oldImages = imagesOf(match);
  for (const [key, value] of Object.entries(req.valid.body)) {
    if (value !== undefined) match[key] = value;
  }
  await match.save();
  await releaseUploads(oldImages.filter((src) => !imagesOf(match).includes(src)));
  res.json(match);
});

// DELETE /matches/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const match = await Match.findByIdAndDelete(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  await releaseUploads(imagesOf(match));
  res.status(204).end();
});

export default router;
