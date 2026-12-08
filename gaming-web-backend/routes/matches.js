import { Router } from 'express';
import Match from '../models/Match.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { isNonEmptyString, isOptionalUrl, isValidDate } from '../utils/validate.js';

const router = Router();

// GET /matches — upcoming and live matches, soonest first.
router.get('/', async (req, res) => {
  res.json(await Match.find({ status: { $ne: 'finished' } }).sort({ startTime: 1 }).limit(50));
});

// POST /matches — admins only. No UI yet; use it from an API client.
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const {
    teamA, teamB, teamALogo = '', teamBLogo = '', game = '', competition = '', thumbnail = '', startTime
  } = req.body ?? {};

  if (!isNonEmptyString(teamA) || !isNonEmptyString(teamB)) {
    return res.status(400).json({ message: 'Both team names are required' });
  }
  if (!isValidDate(startTime)) return res.status(400).json({ message: 'A valid start time is required' });
  if (![teamALogo, teamBLogo, thumbnail].every(isOptionalUrl)) {
    return res.status(400).json({ message: 'Logos and thumbnail must be http(s) URLs' });
  }
  if (typeof game !== 'string' || typeof competition !== 'string') {
    return res.status(400).json({ message: 'Invalid game or competition' });
  }

  const match = await Match.create({
    teamA: teamA.trim(),
    teamB: teamB.trim(),
    teamALogo,
    teamBLogo,
    game: game.trim(),
    competition: competition.trim(),
    thumbnail,
    startTime: new Date(startTime)
  });
  res.status(201).json(match);
});

export default router;
