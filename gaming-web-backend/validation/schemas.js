// Request schemas for every route that takes input. Strings are trimmed here,
// so route handlers receive clean values in req.valid.
import mongoose from 'mongoose';
import { z } from 'zod';
import { isPushEndpoint } from '../services/push.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// "Username is required" when missing, "Username must be text" when it's an object/number
// (which also blocks query-operator injection such as { "$gt": "" }).
const str = (label) =>
  z.string({ error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be text`) });

const requiredText = (label, max) =>
  str(label).trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

const optionalText = (label, max) =>
  str(label).trim().max(max, `${label} must be ${max} characters or fewer`).optional().default('');

const isHttpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// An image is either a link or a file uploaded to this server.
const UPLOAD_RE = /^\/uploads\/[a-f0-9]{32}\.(jpg|png|gif|webp)$/;
const editImage = (label) =>
  str(label)
    .trim()
    .max(2000, `${label} is too long`)
    .refine((v) => v === '' || UPLOAD_RE.test(v) || isHttpUrl(v), `${label} must be an uploaded image or an http(s) URL`)
    .optional();
const optionalImage = (label) => editImage(label).default('');

const optionalUrl = (label) =>
  str(label)
    .trim()
    .max(2000, `${label} is too long`)
    .refine((v) => v === '' || isHttpUrl(v), `${label} must be an http(s) URL`)
    .optional()
    .default('');

// For edits: like the helpers above but without defaults, so fields that are
// left out stay untouched instead of being reset to ''.
const editText = (label, max) => str(label).trim().max(max, `${label} must be ${max} characters or fewer`).optional();
const editUrl = (label) =>
  str(label)
    .trim()
    .max(2000, `${label} is too long`)
    .refine((v) => v === '' || isHttpUrl(v), `${label} must be an http(s) URL`)
    .optional();

const dateString = (label) =>
  str(label)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} must be a valid date`)
    .transform((v) => new Date(v));

export const objectId = (label) =>
  str(label).refine((v) => mongoose.isValidObjectId(v), `Invalid ${label.toLowerCase()}`);

// --- auth
const username = str('Username')
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be 30 characters or fewer')
  .regex(/^[A-Za-z0-9_.-]+$/, 'Username can only use letters, numbers, dots, dashes and underscores');
const email = str('Email').trim().toLowerCase().max(254, 'Email is too long').regex(EMAIL_RE, 'Please enter a valid email address');
const newPassword = str('Password')
  .min(8, 'Password must be at least 8 characters')
  // bcrypt ignores everything after 72 bytes, so longer passwords would not be fully checked.
  .refine((v) => Buffer.byteLength(v) <= 72, 'Password must be 72 bytes or fewer');
const currentPassword = str('Current password').min(1, 'Current password is required').max(200, 'Password is too long');

export const signupSchema = z.object({
  username,
  email,
  password: newPassword,
  profilePictureUrl: optionalUrl('Profile picture URL')
});

export const loginSchema = z.object({
  username: requiredText('Username', 100),
  password: str('Password').min(1, 'Password is required').max(200, 'Password is too long')
});

export const forgotPasswordSchema = z.object({ email });

// --- phone notifications (services/push.js)
const pushEndpoint = str('Endpoint').max(1000, 'Endpoint is too long').refine(isPushEndpoint, 'This is not a push service address');
const pushKey = (label) => str(label).min(1, `${label} is required`).max(200, `${label} is too long`).regex(/^[A-Za-z0-9_=-]+$/, `${label} is not valid`);
export const pushEndpointSchema = z.object({ endpoint: pushEndpoint });
export const pushSubscriptionSchema = z.object({
  endpoint: pushEndpoint,
  keys: z.object({ p256dh: pushKey('p256dh'), auth: pushKey('auth') }, { error: 'Keys are required' })
});
export const resetPasswordSchema = z.object({
  token: str('Link').min(1, 'Link is required').max(200, 'This link no longer works. Please ask for a new one.'),
  password: newPassword
});

// --- your own account
// Multipart fields are always text, so lists arrive as JSON.
const jsonList = (label, item, max) =>
  str(label)
    .transform((v, ctx) => {
      try {
        return JSON.parse(v);
      } catch {
        ctx.addIssue({ code: 'custom', message: `${label} must be a list` });
        return z.NEVER;
      }
    })
    .pipe(z.array(item, { error: `${label} must be a list` }).max(max, `Choose up to ${max} ${label.toLowerCase()}`));

// PATCH /me — new pictures arrive as files; avatarUrl / coverUrl take a link, or '' to remove.
export const updateProfileSchema = z.object({
  username: username.optional(),
  userBio: editText('Bio', 300),
  favoriteGames: jsonList('Favourite games', requiredText('Game', 50), 6).optional(),
  avatarUrl: editUrl('Profile picture'),
  coverUrl: editUrl('Cover photo')
});
export const changeEmailSchema = z.object({ email, currentPassword });
export const changePasswordSchema = z.object({ currentPassword, newPassword });
export const deleteAccountSchema = z.object({ currentPassword });

// --- admin
export const adminUsersQuerySchema = z.object({
  q: editText('Search', 30),
  filter: z.enum(['all', 'admins', 'suspended'], { error: 'Invalid filter' }).optional().default('all'),
  page: z.coerce.number({ error: 'Page must be a number' }).int().min(1).max(10000).optional().default(1)
});
export const adminUpdateUserSchema = z
  .object({
    usertype: z.enum(['user', 'admin'], { error: 'Invalid role' }).optional(),
    banned: z.boolean({ error: 'Suspended must be true or false' }).optional()
  })
  .refine((v) => v.usertype !== undefined || v.banned !== undefined, 'Nothing to update');

// Asking to become an admin, and the owner's answer.

export const dailyPostSchema = z.object({ on: z.boolean({ error: 'on must be true or false' }) });

// --- posts
// A page of a list: `cursor` is "<milliseconds>_<id>" of the last item the client has (services/paging.js).
const cursor = str('Cursor').regex(/^\d{1,15}_[a-f0-9]{24}$/i, 'Invalid cursor').optional();
const pageLimit = (max, fallback) => z.coerce.number({ error: 'Limit must be a number' }).int().min(1).max(max).optional().default(fallback);

export const postQuerySchema = z.object({
  author: objectId('Author id').optional(),
  game: editText('Game', 100),
  cursor,
  limit: pageLimit(50, 10)
});

export const createPostSchema = z.object({
  caption: requiredText('Title', 200),
  body: optionalText('Post text', 2000),
  game: optionalText('Game', 100)
});

// PATCH /posts/:id — keepImages lists the current photos to keep, in order; new files go after them.
export const updatePostSchema = z.object({
  caption: editText('Title', 200).refine((v) => v === undefined || v.length > 0, 'Title is required'),
  body: editText('Post text', 2000),
  game: editText('Game', 100),
  keepImages: jsonList('Images', z.string(), 4).optional()
});

export const commentSchema = z.object({
  comment: requiredText('Comment', 500)
});

// --- notifications
export const readNotificationsSchema = z.object({ upTo: dateString('upTo') });

// --- streams
export const STREAM_STATUSES = ['upcoming', 'live', 'ended'];

export const streamQuerySchema = z.object({
  status: z.enum(STREAM_STATUSES, { error: 'Invalid status' }).optional(),
  author: objectId('Author id').optional()
});

export const createStreamSchema = z.object({
  title: requiredText('Title', 200),
  game: optionalText('Game', 100),
  platform: optionalText('Platform', 100),
  startTime: dateString('Start time'),
  thumbnail: optionalImage('Thumbnail'),
  url: optionalUrl('Stream link'),
  description: optionalText('Description', 2000)
});

// PATCH /streams/:id — change the status and/or edit details. At least one field.
export const updateStreamSchema = z
  .object({
    status: z.enum(STREAM_STATUSES, { error: 'Invalid status' }).optional(),
    title: editText('Title', 200).refine((v) => v === undefined || v.length > 0, 'Title is required'),
    game: editText('Game', 100),
    platform: editText('Platform', 100),
    startTime: dateString('Start time').optional(),
    thumbnail: editImage('Thumbnail'),
    url: editUrl('Stream link'),
    description: editText('Description', 2000)
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Nothing to update');

// --- matches
const MATCH_STATUSES = ['upcoming', 'live', 'finished'];

// A series score: whole number 0-99, or null to clear it.
const score = (label) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} can't be negative`)
    .max(99, `${label} is too high`)
    .nullable()
    .optional();

export const createMatchSchema = z.object({
  teamA: requiredText('Team A', 100),
  teamB: requiredText('Team B', 100),
  teamALogo: optionalImage('Team A logo'),
  teamBLogo: optionalImage('Team B logo'),
  game: optionalText('Game', 100),
  competition: optionalText('Competition', 100),
  thumbnail: optionalImage('Thumbnail'),
  startTime: dateString('Start time'),
  status: z.enum(MATCH_STATUSES, { error: 'Invalid status' }).optional(),
  scoreA: score('Team A score'),
  scoreB: score('Team B score')
});

// PATCH /matches/:id — enter a score, change the status or fix details. At least one field.
export const updateMatchSchema = z
  .object({
    teamA: editText('Team A', 100).refine((v) => v === undefined || v.length > 0, 'Team A is required'),
    teamB: editText('Team B', 100).refine((v) => v === undefined || v.length > 0, 'Team B is required'),
    teamALogo: editImage('Team A logo'),
    teamBLogo: editImage('Team B logo'),
    game: editText('Game', 100),
    competition: editText('Competition', 100),
    thumbnail: editImage('Thumbnail'),
    startTime: dateString('Start time').optional(),
    status: z.enum(MATCH_STATUSES, { error: 'Invalid status' }).optional(),
    scoreA: score('Team A score'),
    scoreB: score('Team B score')
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Nothing to update');

// GET /matches
export const matchQuerySchema = z.object({ overdue: z.literal('1', { error: 'overdue must be 1' }).optional() });

// GET /matches/results
export const resultsQuerySchema = z.object({
  game: editText('Game', 100),
  cursor,
  limit: pageLimit(100, 60)
});

// --- settings
// PUT /me/preferences — only the switches that are sent change.
const onOff = (label) => z.boolean({ error: `${label} must be true or false` }).optional();
export const preferencesSchema = z
  .strictObject(
    {
      // What someone hears about: their teams' matches starting and ending, and the games' posts and streams.
      notify: z
        .strictObject(
          { teamStart: onOff('Match starts'), teamResult: onOff('Results'), gamePosts: onOff('New posts'), gameStreams: onOff('Streams') },
          { error: 'Notify must be a list of switches' }
        )
        .optional(),
      hideScores: onOff('Hide scores'),
      privateProfile: onOff('Private profile')
    },
    { error: 'Unknown setting' }
  )
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Nothing to update');

// --- reports: a comment or a person someone thinks is a scam, or a problem with the site.
export const REPORT_REASONS = ['scam', 'spam', 'rude', 'other'];
const reason = z.enum(REPORT_REASONS, { error: 'Choose why you are reporting this' });
export const reportSchema = z.discriminatedUnion(
  'kind',
  [
    z.object({ kind: z.literal('comment'), post: objectId('Post id'), comment: objectId('Comment id'), reason, message: optionalText('Message', 500) }),
    z.object({ kind: z.literal('user'), user: objectId('User id'), reason, message: optionalText('Message', 500) }),
    z.object({ kind: z.literal('problem'), message: requiredText('Message', 1000), page: optionalText('Page', 300) })
  ],
  { error: 'Choose what you are reporting' }
);
export const reportsQuerySchema = z.object({
  status: z.enum(['open', 'done'], { error: 'Status must be open or done' }).optional().default('open')
});
export const updateReportSchema = z.object({ status: z.enum(['open', 'done'], { error: 'Status must be open or done' }) });
