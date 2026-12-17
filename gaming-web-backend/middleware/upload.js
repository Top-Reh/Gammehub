import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import Image from '../models/Image.js';
import Match from '../models/Match.js';
import Post from '../models/Post.js';
import Stream from '../models/Stream.js';
import Userdata from '../models/Userdata.js';

// Images uploaded before they moved into the database are still served from here.
export const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const MAX_IMAGES = 4;

// Extension comes from the checked MIME type, never from the uploaded file name.
const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
};

// The first bytes must match the claimed type, so other files can't be stored as "images".
const SIGNATURES = {
  'image/jpeg': (b) => b.subarray(0, 3).toString('hex') === 'ffd8ff',
  'image/png': (b) => b.subarray(0, 4).toString('hex') === '89504e47',
  'image/gif': (b) => b.subarray(0, 4).toString('latin1') === 'GIF8',
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
};
const WRONG_TYPE = 'Only JPG, PNG, GIF or WEBP images are allowed';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) return cb(null, true);
    const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname);
    error.message = WRONG_TYPE;
    cb(error);
  }
});

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'Each image must be 5 MB or smaller',
  LIMIT_FILE_COUNT: `You can attach up to ${MAX_IMAGES} images`
};

// Runs a multer handler and turns upload errors into 400s.
const accept = (handler) => (req, res, next) => {
  handler(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: MULTER_MESSAGES[err.code] || err.message });
    }
    if (err) return next(err);
    const files = Array.isArray(req.files) ? req.files : Object.values(req.files ?? {}).flat();
    if (req.file) files.push(req.file);
    if (files.some((f) => !SIGNATURES[f.mimetype](f.buffer))) {
      return res.status(400).json({ message: WRONG_TYPE });
    }
    next();
  });
};

export const uploadImages = accept(upload.array('images', MAX_IMAGES)); // post photos -> req.files
export const uploadImage = accept(upload.single('image')); // one image -> req.file
export const uploadProfileImages = accept(
  upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'cover', maxCount: 1 }]) // -> req.files.avatar[0]
);

// Stores accepted files and returns their public paths, e.g. ["/uploads/3f2a….jpg"].
export const saveUploads = async (files, owner) => {
  const images = await Image.insertMany(
    files.map((file) => ({
      name: crypto.randomBytes(16).toString('hex') + EXTENSIONS[file.mimetype],
      type: file.mimetype,
      data: file.buffer,
      owner
    }))
  );
  return images.map((image) => `/uploads/${image.name}`);
};

const isUpload = (p) => typeof p === 'string' && p.startsWith('/uploads/');

const inUse = async (p) =>
  (await Userdata.exists({ $or: [{ profilePictureUrl: p }, { coverPictureUrl: p }] })) ||
  (await Post.exists({ images: p })) ||
  (await Stream.exists({ thumbnail: p })) ||
  (await Match.exists({ $or: [{ thumbnail: p }, { teamALogo: p }, { teamBLogo: p }] }));

// Deletes stored images that nothing points to any more. Call it after the document that
// used them was changed or deleted. External URLs are ignored.
export const releaseUploads = async (paths) => {
  for (const p of new Set(paths.filter(isUpload))) {
    if (await inUse(p)) continue;
    const name = path.basename(p);
    await Image.deleteOne({ name });
    await fs.promises.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
  }
};

// GET /uploads/:name. Names are random and never reused, so browsers may keep them forever.
// Anything not in the database falls through to the old upload folder.
export const serveUpload = async (req, res, next) => {
  const image = await Image.findOne({ name: String(req.params.name) });
  if (!image) return next();
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type(image.type).send(image.data);
};
