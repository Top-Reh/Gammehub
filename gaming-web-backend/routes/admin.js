import { Router } from 'express';
import mongoose from 'mongoose';
import Match, { VISIBLE } from '../models/Match.js';
import Post from '../models/Post.js';
import Report from '../models/Report.js';
import Stream from '../models/Stream.js';
import Userdata from '../models/Userdata.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { deleteAccount } from '../services/accounts.js';
import { dailyPostState, switchDailyPost } from '../services/dailyPost.js';
import { endForgottenStreams } from '../services/freshness.js';
import { notifyAdminDecision } from '../services/notifications.js';
import { isOwner, requireOwner } from '../services/official.js';
import { adminUpdateUserSchema, adminUsersQuerySchema, dailyPostSchema, reportsQuerySchema, updateReportSchema } from '../validation/schemas.js';

const router = Router();
const PAGE_SIZE = 20;
const WEEK = 7 * 24 * 60 * 60 * 1000;
// Never includes emails: admins don't need them to moderate.
const USER_FIELDS = 'username usertype profilePictureUrl banned createdAt owner bot';

router.use(requireAuth, requireAdmin);

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }
  next();
});

// GET /admin/stats — numbers for the whole site.
router.get('/stats', async (req, res) => {
  await endForgottenStreams();
  const [members, newMembers, posts, totals, live, upcomingMatches, finishedMatches, openReports] = await Promise.all([
    Userdata.countDocuments({ bot: { $ne: true } }),
    Userdata.countDocuments({ bot: { $ne: true }, createdAt: { $gte: new Date(Date.now() - WEEK) } }),
    Post.countDocuments(),
    Post.aggregate([
      { $group: { _id: null, likes: { $sum: '$likes' }, comments: { $sum: { $size: { $ifNull: ['$comments', []] } } } } }
    ]),
    Stream.countDocuments({ status: 'live' }),
    Match.countDocuments({ ...VISIBLE, status: { $ne: 'finished' } }),
    Match.countDocuments({ ...VISIBLE, status: 'finished' }),
    Report.countDocuments({ status: 'open' })
  ]);
  const { likes = 0, comments = 0 } = totals[0] ?? {};
  res.json({ members, newMembers, posts, likes, comments, live, upcomingMatches, finishedMatches, openReports });
});

// GET /admin/reports?status=open|done — what people reported, newest first (routes/reports.js).
router.get('/reports', validate({ query: reportsQuerySchema }), async (req, res) => {
  const reports = await Report.find({ status: req.valid.query.status })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .populate('reporter', 'username')
    .populate('user', 'username profilePictureUrl banned')
    .populate('post', 'caption')
    .lean();
  res.set('Cache-Control', 'no-store').json(reports);
});

// PATCH /admin/reports/:reportId { status } — done once it is dealt with, or open again.
router.patch('/reports/:reportId', validate({ body: updateReportSchema }), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.reportId)) return res.status(400).json({ message: 'Invalid report id' });
  const report = await Report.findByIdAndUpdate(req.params.reportId, { status: req.valid.body.status }, { returnDocument: 'after' });
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.json(report);
});

// GET /admin/daily-post, PATCH /admin/daily-post { on } — the post each game's account writes every day. Owner only.
router.get('/daily-post', requireOwner, async (req, res) => {
  res.json(await dailyPostState());
});
router.patch('/daily-post', requireOwner, validate({ body: dailyPostSchema }), async (req, res) => {
  res.json(await switchDailyPost(req.valid.body.on));
});

// GET /admin/users?q=&filter=all|admins|suspended&page=
router.get('/users', validate({ query: adminUsersQuerySchema }), async (req, res) => {
  const { q, filter, page } = req.valid.query;
  const where = { bot: { $ne: true } }; // game accounts are managed on their own pages
  if (q) where.username = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (filter === 'admins') where.usertype = 'admin';
  if (filter === 'suspended') where.banned = true;
  const [users, total] = await Promise.all([
    Userdata.find(where, USER_FIELDS).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Userdata.countDocuments(where)
  ]);
  res.json({ users, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
});

// Loads the member being managed. Nobody can act on themselves here, so there is always an admin left.
const loadMember = async (req, res, next) => {
  if (req.user._id.equals(req.params.id)) {
    return res.status(409).json({ message: 'You cannot change your own account here' });
  }
  req.member = await Userdata.findById(req.params.id);
  if (!req.member) return res.status(404).json({ message: 'User not found' });
  if (req.member.bot) return res.status(409).json({ message: 'A game account cannot be changed here' });
  next();
};

// PATCH /admin/users/:id { usertype?, banned? } — only the owner can change who is an admin.
router.patch('/users/:id', loadMember, validate({ body: adminUpdateUserSchema }), async (req, res) => {
  const { member } = req;
  const { usertype = member.usertype, banned = member.banned } = req.valid.body;
  const promoted = usertype === 'admin' && member.usertype !== 'admin';
  if (usertype !== member.usertype && !(await isOwner(req.user))) {
    return res.status(403).json({ message: 'Only the owner can change who is an admin' });
  }
  if (usertype === 'admin' && banned) {
    return res.status(409).json({ message: 'An admin cannot be suspended. Remove their admin role first.' });
  }
  member.usertype = usertype;
  member.banned = banned;
  if (promoted) member.adminRequest = undefined;
  await member.save();
  if (promoted) await notifyAdminDecision(member._id, req.user._id, true);
  res.json(await Userdata.findById(member._id, USER_FIELDS));
});

// DELETE /admin/users/:id
router.delete('/users/:id', loadMember, async (req, res) => {
  if (req.member.usertype === 'admin') {
    return res.status(409).json({ message: 'An admin cannot be deleted. Remove their admin role first.' });
  }
  await deleteAccount(req.member);
  res.status(204).end();
});

// GET /admin/comments — the newest comments on any post, to spot spam. Delete them with
// DELETE /posts/:id/comments/:commentId.
router.get('/comments', async (req, res) => {
  res.json(
    await Post.aggregate([
      { $unwind: '$comments' },
      { $sort: { 'comments.postedTime': -1 } },
      { $limit: 50 },
      {
        $project: {
          _id: '$comments._id',
          author: '$comments.author',
          username: '$comments.username',
          thumbnail: '$comments.thumbnail',
          comment: '$comments.comment',
          postedTime: '$comments.postedTime',
          post: { _id: '$_id', caption: '$caption' }
        }
      }
    ])
  );
});

export default router;
