import { Router } from 'express';
import mongoose from 'mongoose';
import Stream from '../models/Stream.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { accountForGame } from '../services/official.js';
import { releaseUploads } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { endForgottenStreams, notOverdue } from '../services/freshness.js';
import { notifyScheduled, notifyStreamStatus, removeNotifications } from '../services/notifications.js';
import { createStreamSchema, streamQuerySchema, updateStreamSchema } from '../validation/schemas.js';
import { detectPlatform } from '../validation/platform.js';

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
// status=upcoming leaves out streams that should have started hours ago; without a status everything is listed.
router.get('/', validate({ query: streamQuerySchema }), async (req, res) => {
  const { status, author } = req.valid.query;
  await endForgottenStreams();
  const filter = status === 'upcoming' ? notOverdue() : {};
  if (status) filter.status = status;
  if (author) filter.author = author;

  // Live: most watched first, then newest. Upcoming: soonest first. Anything else: newest first.
  const sort = status === 'live' ? { viewers: -1, startTime: -1 } : status === 'upcoming' ? { startTime: 1 } : { startTime: -1 };
  res.json(await Stream.find(filter).sort(sort).limit(50));
});

// GET /streams/:id — one stream, for its detail page.
router.get('/:id', async (req, res) => {
  await endForgottenStreams();
  const stream = await Stream.findById(req.params.id);
  if (!stream) {
    return res.status(404).json({ message: 'Stream not found' });
  }
  res.json(stream);
});

// POST /streams { title, startTime, game?, platform?, thumbnail?, url?, description? } — admins only.
// The platform is filled in from the link when it's left empty.
router.post('/', requireAuth, requireAdmin, validate({ body: createStreamSchema }), async (req, res) => {
  const { thumbnail, ...fields } = req.valid.body;
  // Streams come from the account of their game, like posts.
  const author = await accountForGame(fields.game);
  if (!author) return res.status(400).json({ message: 'Choose which game this stream is about' });
  const stream = await Stream.create({
    ...fields,
    game: author.game,
    platform: fields.platform || detectPlatform(fields.url),
    author: author._id,
    username: author.username,
    thumbnail: thumbnail || author.profilePictureUrl || ''
  });
  await notifyScheduled(stream);
  res.status(201).json(stream);
});

// PATCH /streams/:id { status?, title?, game?, platform?, startTime?, thumbnail?, url?, description? }
// Go live / end / cancel, and/or edit the details. Admins only.
router.patch('/:id', requireAuth, requireAdmin, validate({ body: updateStreamSchema }), async (req, res) => {
  const { status, ...details } = req.valid.body;

  const stream = await Stream.findById(req.params.id);
  if (!stream) return res.status(404).json({ message: 'Stream not found' });
  if (status && status !== stream.status && !NEXT_STATUS[stream.status].includes(status)) {
    return res.status(409).json({ message: `A ${stream.status} stream cannot become ${status}` });
  }

  const oldThumbnail = stream.thumbnail;
  if (details.game !== undefined && details.game !== stream.game) {
    const author = await accountForGame(details.game);
    if (!author) return res.status(400).json({ message: 'Choose which game this stream is about' });
    Object.assign(stream, { author: author._id, username: author.username });
    details.game = author.game;
  }
  for (const [key, value] of Object.entries(details)) {
    if (value !== undefined) stream[key] = value;
  }
  if (!stream.url && (status ?? stream.status) === 'live') {
    return res.status(400).json({ message: 'Add the stream link first, so people can watch it' });
  }
  if (details.url && !details.platform && !stream.platform) stream.platform = detectPlatform(details.url);
  const statusChanged = Boolean(status) && status !== stream.status;
  if (statusChanged) {
    stream.status = status;
    if (status === 'live') stream.startTime = new Date();
  }
  await stream.save();
  if (stream.thumbnail !== oldThumbnail) await releaseUploads([oldThumbnail]);
  if (statusChanged) await notifyStreamStatus(stream);
  res.json(stream);
});

// DELETE /streams/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const stream = await Stream.findByIdAndDelete(req.params.id);
  if (!stream) return res.status(404).json({ message: 'Stream not found' });
  await releaseUploads([stream.thumbnail]);
  await removeNotifications({ stream: stream._id });
  res.status(204).end();
});

export default router;
