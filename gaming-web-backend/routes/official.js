import { Router } from 'express';
import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadProfileImages } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { listNotifications, markRead, unreadCount } from '../services/notifications.js';
import { officialAccount, requireOwner } from '../services/official.js';
import { readNotificationsSchema } from '../validation/schemas.js';
import { patchProfile } from './me.js';

// The owner's dashboard for the GamingWeb account. Posting as GamingWeb is POST /posts with official=1.
export default function officialRoutes({ upload: uploadLimiter }) {
  const router = Router();
  router.use(requireAuth, requireOwner, async (req, res, next) => {
    req.account = await officialAccount();
    next();
  });

  // GET /admin/official
  router.get('/', async (req, res) => {
    const { _id, username, profilePictureUrl = '', coverPictureUrl = '', userBio = '', favoriteGames } = req.account;
    const [followers, posts, [totals], unread] = await Promise.all([
      Userdata.countDocuments({ following: _id }),
      Post.countDocuments({ author: _id }),
      Post.aggregate([
        { $match: { author: _id } },
        { $group: { _id: null, likes: { $sum: '$likes' }, comments: { $sum: { $size: { $ifNull: ['$comments', []] } } } } }
      ]),
      unreadCount(_id)
    ]);
    res.json({
      account: { _id, username, profilePictureUrl, coverPictureUrl, userBio, favoriteGames },
      followers,
      posts,
      likes: totals?.likes ?? 0,
      comments: totals?.comments ?? 0,
      unread
    });
  });

  // PATCH /admin/official — the same fields as PATCH /me.
  router.patch('/', uploadLimiter, uploadProfileImages, patchProfile);

  // Likes, comments and new followers of GamingWeb.
  router.get('/notifications', async (req, res) => {
    res.json(await listNotifications(req.account._id));
  });
  router.post('/notifications/read', validate({ body: readNotificationsSchema }), async (req, res) => {
    await markRead(req.account._id, req.valid.body.upTo);
    res.json({ unread: await unreadCount(req.account._id) });
  });

  return router;
}
