import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listNotifications, markRead, unreadCount } from '../services/notifications.js';
import { readNotificationsSchema } from '../validation/schemas.js';

// The logged-in person's own notifications.
const router = Router();
router.use(requireAuth);

// GET /notifications — the newest 50, with the unread count.
router.get('/', async (req, res) => {
  res.json(await listNotifications(req.user._id));
});

// GET /notifications/unread — just the number, for the bell in the menu.
router.get('/unread', async (req, res) => {
  res.json({ unread: await unreadCount(req.user._id) });
});

// POST /notifications/read { upTo } — upTo is `newest` from GET /notifications.
router.post('/read', validate({ body: readNotificationsSchema }), async (req, res) => {
  await markRead(req.user._id, req.valid.body.upTo);
  res.json({ unread: await unreadCount(req.user._id) });
});

export default router;
