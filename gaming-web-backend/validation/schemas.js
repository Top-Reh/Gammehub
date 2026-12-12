// Request schemas for every route that takes input. Strings are trimmed here,
// so route handlers receive clean values in req.valid.
import mongoose from 'mongoose';
import { z } from 'zod';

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

const optionalUrl = (label) =>
  str(label)
    .trim()
    .max(2000, `${label} is too long`)
    .refine((v) => v === '' || isHttpUrl(v), `${label} must be an http(s) URL`)
    .optional()
    .default('');

const dateString = (label) =>
  str(label)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} must be a valid date`)
    .transform((v) => new Date(v));

export const objectId = (label) =>
  str(label).refine((v) => mongoose.isValidObjectId(v), `Invalid ${label.toLowerCase()}`);

// --- auth
export const signupSchema = z.object({
  username: str('Username')
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or fewer')
    .regex(/^[A-Za-z0-9_.-]+$/, 'Username can only use letters, numbers, dots, dashes and underscores'),
  email: str('Email').trim().toLowerCase().max(254, 'Email is too long').regex(EMAIL_RE, 'Please enter a valid email address'),
  password: str('Password')
    .min(8, 'Password must be at least 8 characters')
    // bcrypt ignores everything after 72 bytes, so longer passwords would not be fully checked.
    .refine((v) => Buffer.byteLength(v) <= 72, 'Password must be 72 bytes or fewer'),
  profilePictureUrl: optionalUrl('Profile picture URL')
});

export const loginSchema = z.object({
  username: requiredText('Username', 100),
  password: str('Password').min(1, 'Password is required').max(200, 'Password is too long')
});

// --- posts
export const postQuerySchema = z.object({
  author: objectId('Author id').optional()
});

export const createPostSchema = z.object({
  caption: requiredText('Title', 200),
  body: optionalText('Post text', 2000)
});

export const commentSchema = z.object({
  comment: requiredText('Comment', 500)
});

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
  thumbnail: optionalUrl('Thumbnail')
});

export const streamStatusSchema = z.object({
  status: z.enum(STREAM_STATUSES, { error: 'Invalid status' })
});

// --- matches
export const createMatchSchema = z.object({
  teamA: requiredText('Team A', 100),
  teamB: requiredText('Team B', 100),
  teamALogo: optionalUrl('Team A logo'),
  teamBLogo: optionalUrl('Team B logo'),
  game: optionalText('Game', 100),
  competition: optionalText('Competition', 100),
  thumbnail: optionalUrl('Thumbnail'),
  startTime: dateString('Start time')
});
