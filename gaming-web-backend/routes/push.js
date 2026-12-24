import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { pushPublicKey, subscribe, unsubscribe } from '../services/push.js';
import { pushEndpointSchema, pushSubscriptionSchema } from '../validation/schemas.js';

const router = Router();

// GET /push — the key a browser needs to subscribe; '' when phone notifications are off on this server.
router.get('/', (req, res) => {
  res.json({ publicKey: pushPublicKey() });
});

// PUT /push/subscription { endpoint, keys: { p256dh, auth } } — this phone gets phone notifications.
router.put('/subscription', requireAuth, validate({ body: pushSubscriptionSchema }), async (req, res) => {
  if (!pushPublicKey()) return res.status(503).json({ message: 'Phone notifications are not switched on for this site yet' });
  await subscribe(req.user._id, req.valid.body);
  res.status(204).end();
});

// DELETE /push/subscription { endpoint } — this phone stops getting them.
router.delete('/subscription', requireAuth, validate({ body: pushEndpointSchema }), async (req, res) => {
  await unsubscribe(req.user._id, req.valid.body.endpoint);
  res.status(204).end();
});

export default router;
