import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

// UPLOAD_DIR env var lets tests (or a mounted disk) use another folder.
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

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXTENSIONS[file.mimetype])
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) return cb(null, true);
    const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname);
    error.message = 'Only JPG, PNG, GIF or WEBP images are allowed';
    cb(error);
  }
});

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'Each image must be 5 MB or smaller',
  LIMIT_FILE_COUNT: `You can attach up to ${MAX_IMAGES} images`
};

// Accepts up to MAX_IMAGES files in the "images" field and turns upload errors into 400s.
export const uploadImages = (req, res, next) => {
  upload.array('images', MAX_IMAGES)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: MULTER_MESSAGES[err.code] || err.message });
    }
    next(err);
  });
};

// Public path for a stored upload, e.g. /uploads/3f2a...jpg
export const uploadPath = (file) => `/uploads/${file.filename}`;

// Deletes files that belong to this server's upload folder; ignores external URLs.
export const removeUploads = (paths) => {
  for (const p of paths) {
    if (typeof p !== 'string' || !p.startsWith('/uploads/')) continue;
    fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(p))).catch(() => {});
  }
};
