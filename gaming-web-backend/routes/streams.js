import { Router } from 'express';
import mongoose from 'mongoose';
import Stream from '../models/Stream.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { isNonEmptyString, isOptionalUrl, isValidDate } from '../utils/validate.js';

const router = Router();

const STATUSES = ['upcoming', 'live', 'ended'];
// Which status changes are allowed from each status.
const NEXT_STATUS = { upcoming: ['live', 'ended'], live: ['ended'], ended: [] };

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid stream id' });
  }
  next();
});

// GET /streams?status=live|upcoming|ended&author=<userId>
router.get('/', async (req, res) => {
  const { status, author } = req.query;
  const filter = {};

  if (status !== undefined) {
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    filter.status = status;
  }
  if (author !== undefined) {
    if (!mongoose.isValidObjectId(author)) return res.status(400).json({ message: 'Invalid author id' });
    filter.author = author;
  }

  // Live: most watched first. Upcoming: soonest first. Anything else: newest first.
  const sort = status === 'live' ? { viewers: -1 } : status === 'upcoming' ? { startTime: 1 } : { startTime: -1 };
  res.json(await Stream.find(filter).sort(sort).limit(50));
});

// POST /streams { title, game?, platform?, startTime, thumbnail? } — admins only.
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { title, game = '', platform = '', startTime, thumbnail = '' } = req.body ?? {};

  if (!isNonEmptyString(title)) return res.status(400).json({ message: 'A title is required' });
  if (typeof game !== 'string' || typeof platform !== 'string') {
    return res.status(400).json({ message: 'Invalid game or platform' });
  }
  if (!isValidDate(startTime)) return res.status(400).json({ message: 'A valid start time is required' });
  if (!isOptionalUrl(thumbnail)) return res.status(400).json({ message: 'Thumbnail must be an http(s) URL' });

  const stream = await Stream.create({
    author: req.user._id,
    username: req.user.username,
    title: title.trim(),
    game: game.trim(),
    platform: platform.trim(),
    startTime: new Date(startTime),
    thumbnail: thumbnail || req.user.profilePictureUrl || ''
  });
  res.status(201).json(stream);
});

// PATCH /streams/:id { status } — go live, end, or cancel. Admins only.
router.patch('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body ?? {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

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
