import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import postRoutes from './routes/posts.js';
import streamRoutes from './routes/streams.js';
import matchRoutes from './routes/matches.js';
import userRoutes from './routes/users.js';
import { UPLOAD_DIR } from './middleware/upload.js';

const MINUTE = 60 * 1000;

// Used when CORS_ORIGINS is not set: any port on this machine, so the Vite dev
// server works even when it moves from 5173 to 5174. Set CORS_ORIGINS in production.
const isLocalOrigin = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

// Requests allowed per IP. Override in createApp({ limits }) (tests use small numbers).
export const DEFAULT_LIMITS = {
  api: { windowMs: MINUTE, limit: 300 }, // everything
  login: { windowMs: 15 * MINUTE, limit: 10 }, // failed logins only
  signup: { windowMs: 60 * MINUTE, limit: 5 }
};

const limiter = ({ windowMs, limit }, message, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message },
    ...extra
  });

// "https://a.com, https://b.com/" -> ['https://a.com', 'https://b.com']; unset -> null (local dev)
export const parseOrigins = (value) =>
  value ? value.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean) : null;

// corsOrigins: list of allowed origins, or null to allow only localhost (development).
export function createApp({ corsOrigins = null, limits = {}, trustProxy = false } = {}) {
  const app = express();
  const rate = { ...DEFAULT_LIMITS, ...limits };
  const originAllowed = (origin) => (corsOrigins ? corsOrigins.includes(origin) : isLocalOrigin(origin));

  // Behind a proxy (Render, Railway, nginx…) this makes req.ip the real client address,
  // which the rate limits depend on. Set TRUST_PROXY=1 there.
  app.set('trust proxy', trustProxy);

  app.use(
    helmet({
      // The frontend runs on another origin and must be able to show /uploads images.
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  // Browsers on other sites can't call the API. Requests without an Origin header
  // (curl, server-to-server) are not affected by CORS.
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || originAllowed(origin)) }));

  app.use(limiter(rate.api, 'Too many requests, please slow down'));
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.send('Welcome to the Gaming Web Backend!');
  });

  // Uploaded post images. Files get random names, so they are safe to serve as-is.
  app.use('/uploads', express.static(UPLOAD_DIR, { fallthrough: false }));

  app.use(
    '/',
    authRoutes({
      login: limiter(rate.login, 'Too many failed logins, please try again in a few minutes', {
        skipSuccessfulRequests: true
      }),
      signup: limiter(rate.signup, 'Too many accounts created from this network, please try again later')
    })
  );
  app.use('/posts', postRoutes);
  app.use('/streams', streamRoutes);
  app.use('/matches', matchRoutes);
  app.use('/users', userRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: 'Not found' });
  });

  // Express 5 forwards errors from async routes here.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status === 404) return res.status(404).json({ message: 'Not found' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body is too large' });
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  });

  return app;
}
