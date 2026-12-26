import { Router } from 'express';
import mongoose from 'mongoose';
import Match, { VISIBLE } from '../models/Match.js';
import Prediction from '../models/Prediction.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { crowdOf, leaderboard, picksOf, picksOpen } from '../services/predictions.js';
import { crowdQuerySchema, leaderboardQuerySchema, pickSchema } from '../validation/schemas.js';

const router = Router();

router.param('matchId', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid match id' });
  next();
});

// The match, if picks for it can still be made or changed.
const openMatch = async (req, res, next) => {
  const match = await Match.findOne({ ...VISIBLE, _id: req.params.matchId });
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!picksOpen(match)) return res.status(409).json({ message: 'Picks are closed: this match has started' });
  req.match = match;
  next();
};

const crowdOne = async (match, user) => (await crowdOf([match._id.toString()], user._id))[match._id];

// GET /predictions?matches=id,id — how many picked each team, and (logged in) your own pick.
router.get('/', optionalAuth, validate({ query: crowdQuerySchema }), async (req, res) => {
  res.json(await crowdOf(req.valid.query.matches, req.user?._id));
});

// GET /predictions/leaderboard?period=month|all
router.get('/leaderboard', optionalAuth, validate({ query: leaderboardQuerySchema }), async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await leaderboard({ period: req.valid.query.period, userId: req.user?._id }));
});

// GET /predictions/mine — your picks and how they went.
router.get('/mine', requireAuth, async (req, res) => {
  res.json(await picksOf(req.user._id));
});

// PUT /predictions/:matchId { pick: 'a' | 'b' } — make or change your pick, until the match starts.
router.put('/:matchId', requireAuth, validate({ body: pickSchema }), openMatch, async (req, res) => {
  await Prediction.updateOne(
    { match: req.match._id, user: req.user._id },
    { $set: { pick: req.valid.body.pick } },
    { upsert: true }
  ).catch((error) => {
    if (error.code !== 11000) throw error; // two clicks at once: the other one saved it
  });
  res.json(await crowdOne(req.match, req.user));
});

// DELETE /predictions/:matchId — take your pick back, until the match starts.
router.delete('/:matchId', requireAuth, openMatch, async (req, res) => {
  await Prediction.deleteOne({ match: req.match._id, user: req.user._id });
  res.json(await crowdOne(req.match, req.user));
});

export default router;
