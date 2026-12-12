import { Router } from 'express';
import mongoose from 'mongoose';
import Stream from '../models/Stream.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createStreamSchema, streamQuerySchema, streamStatusSchema } from '../validation/schemas.js';

const router = Router();

// Which status changes are allowed from each status.
const NEXT_STATUS = { upcoming: ['live', 'ended'], live: ['ended'], ended: [] };

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid stream id' });
  }
  next();
});

// GET /streams?status=live|upcoming|ended&author=<userId>
router.get('/', validate({ query: streamQuerySchema }), async (req, res) => {
  const { status, author } = req.valid.query;
  const filter = {};
  if (status) filter.status = status;
  if (author) filter.author = author;

  // Live: most watched first. Upcoming: soonest first. Anything else: newest first.
  const sort = status === 'live' ? { viewers: -1 } : status === 'upcoming' ? { startTime: 1 } : { startTime: -1 };
  res.json(await Stream.find(filter).sort(sort).limit(50));
});

// GET /streams/:id — one stream, for its detail page.
router.get('/:id', async (req, res) => {
  const stream = await Stream.findById(req.params.id);
  if (!stream) {
    return res.status(404).json({ message: 'Stream not found' });
  }
  res.json(stream);
});

// POST /streams { title, game?, platform?, startTime, thumbnail? } — admins only.
router.post('/', requireAuth, requireAdmin, validate({ body: createStreamSchema }), async (req, res) => {
  const { thumbnail, ...fields } = req.valid.body;
  const stream = await Stream.create({
    ...fields,
    author: req.user._id,
    username: req.user.username,
    thumbnail: thumbnail || req.user.profilePictureUrl || ''
  });
  res.status(201).json(stream);
});

// PATCH /streams/:id { status } — go live, end, or cancel. Admins only.
router.patch('/:id', requireAuth, requireAdmin, validate({ body: streamStatusSchema }), async (req, res) => {
  const { status } = req.valid.body;

  const stream = await Stream.findById(req.params.id);
  if (!stream) return res.status(404).json({ message: 'Stream not found' });
  if (!NEXT_STATUS[stream.status].includes(status)) {
    return res.status(409).json({ message: `A ${stream.status} stream cannot become ${status}` });
  }

  stream.status = status;
  if (status === 'live') stream.startTime = new Date();
  await stream.save();
  res.json(stream);
});

// DELETE /streams/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const stream = await Stream.findByIdAndDelete(req.params.id);
  if (!stream) return res.status(404).json({ message: 'Stream not found' });
  res.status(204).end();
});

export default router;
