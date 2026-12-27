import { Router } from 'express';
import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadProfileImages } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { listNotifications, markRead, unreadCount } from '../services/notifications.js';
import { gameAccount, isGameName, MAIN_GAME, requireOwner } from '../services/official.js';
import { readNotificationsSchema } from '../validation/schemas.js';
import { patchProfile } from './me.js';

// The owner's dashboard for one game's account, at /admin/games/:game (and /admin/official for the
// main game, as before). Posting as a game's account is POST /posts with that game.
export default function officialRoutes({ upload: uploadLimiter }) {
  const router = Router({ mergeParams: true });
  router.use(requireAuth, requireOwner, async (req, res, next) => {
    const game = req.params.game ?? MAIN_GAME;
    if (!isGameName(game)) return res.status(404).json({ message: 'Game not found' });
    req.account = await gameAccount(game);
    next();
  });

  // GET /admin/official
  router.get('/', async (req, res) => {
    const { _id, username, game, profilePictureUrl = '', coverPictureUrl = '', userBio = '', favoriteGames } = req.account;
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
      account: { _id, username, game, profilePictureUrl, coverPictureUrl, userBio, favoriteGames },
      followers,
      posts,
      likes: totals?.likes ?? 0,
      comments: totals?.comments ?? 0,
      unread
    });
  });

  // PATCH /admin/official — the same fields as PATCH /me.
  router.patch('/', uploadLimiter, uploadProfileImages, patchProfile);

  // Likes, comments and new followers of this account.
  router.get('/notifications', async (req, res) => {
    res.json(await listNotifications(req.account._id));
  });
  router.post('/notifications/read', validate({ body: readNotificationsSchema }), async (req, res) => {
    await markRead(req.account._id, req.valid.body.upTo);
    res.json({ unread: await unreadCount(req.account._id) });
  });

  return router;
}
