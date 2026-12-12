import { Router } from 'express';
import mongoose from 'mongoose';
import Match from '../models/Match.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createMatchSchema } from '../validation/schemas.js';

const router = Router();

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid match id' });
  }
  next();
});

// GET /matches — upcoming and live matches, soonest first.
router.get('/', async (req, res) => {
  res.json(await Match.find({ status: { $ne: 'finished' } }).sort({ startTime: 1 }).limit(50));
});

// GET /matches/:id — one match (finished ones too), for its detail page.
router.get('/:id', async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) {
    return res.status(404).json({ message: 'Match not found' });
  }
  res.json(match);
});

// POST /matches — admins only. No UI yet; use it from an API client.
router.post('/', requireAuth, requireAdmin, validate({ body: createMatchSchema }), async (req, res) => {
  res.status(201).json(await Match.create(req.valid.body));
});

export default router;
