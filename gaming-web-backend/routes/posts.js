import { Router } from 'express';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Userdata from '../models/Userdata.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadImages, uploadPath, removeUploads } from '../middleware/upload.js';
import { isNonEmptyString } from '../utils/validate.js';

const router = Router();
const AFTER = { returnDocument: 'after' };

// 400 for malformed ids so Mongoose never throws a CastError.
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid post id' });
  }
  next();
});

// Adds the per-viewer flags the UI needs; the likedBy list itself is never sent.
const serializePost = (post, user) => ({
  ...post.toJSON(),
  likedByMe: Boolean(user) && post.likedBy.some((id) => id.equals(user._id)),
  savedByMe: Boolean(user) && user.savedPosts.some((id) => id.equals(post._id))
});

// GET /posts?author=<userId>
router.get('/', optionalAuth, async (req, res) => {
  const filter = {};
  if (req.query.author !== undefined) {
    if (!mongoose.isValidObjectId(req.query.author)) {
      return res.status(400).json({ message: 'Invalid author id' });
    }
    filter.author = req.query.author;
  }
  const posts = await Post.find(filter).sort({ postedTime: -1 }).limit(50);
  res.json(posts.map((post) => serializePost(post, req.user)));
});

// POST /posts (multipart: caption, body, images[]) — admins only.
// requireAdmin runs before the upload so other users can't put files on the server.
router.post('/', requireAuth, requireAdmin, uploadImages, async (req, res) => {
  const files = req.files ?? [];
  const { caption, body } = req.body ?? {};

  const reject = (message) => {
    removeUploads(files.map(uploadPath));
    return res.status(400).json({ message });
  };

  if (!isNonEmptyString(caption)) return reject('A title is required');
  if (caption.length > 200) return reject('Title must be 200 characters or fewer');
  if (body !== undefined && typeof body !== 'string') return reject('Invalid post text');
  if (body && body.length > 2000) return reject('Post text must be 2000 characters or fewer');

  const post = await Post.create({
    author: req.user._id,
    username: req.user.username,
    thumbnail: req.user.profilePictureUrl,
    caption: caption.trim(),
    body: body?.trim() ?? '',
    images: files.map(uploadPath)
  });

  res.status(201).json(serializePost(post, req.user));
});

// POST /posts/:id/like — toggles the current user's like.
router.post('/:id/like', requireAuth, async (req, res) => {
  const uid = req.user._id;

  // Each update only matches in the right state, so double clicks can't double count.
  // If a parallel click flips the state between the two tries, neither matches: try again.
  let post = null;
  let liked = false;
  for (let attempt = 0; attempt < 3 && !post; attempt++) {
    post = await Post.findOneAndUpdate(
      { _id: req.params.id, likedBy: { $ne: uid } },
      { $addToSet: { likedBy: uid }, $inc: { likes: 1 } },
      AFTER
    );
    liked = Boolean(post);
    post ??= await Post.findOneAndUpdate(
      { _id: req.params.id, likedBy: uid },
      { $pull: { likedBy: uid }, $inc: { likes: -1 } },
      AFTER
    );
    if (!post && !(await Post.exists({ _id: req.params.id }))) break;
  }
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }

  await Userdata.updateOne({ _id: uid }, liked ? { $addToSet: { likedPosts: post._id } } : { $pull: { likedPosts: post._id } });
  res.json(serializePost(post, req.user));
});

// POST /posts/:id/save — toggles the post in the current user's saved list.
router.post('/:id/save', requireAuth, async (req, res) => {
  if (!(await Post.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Post not found' });
  }
  const user = await Userdata.findOneAndUpdate(
    { _id: req.user._id, savedPosts: { $ne: req.params.id } },
    { $addToSet: { savedPosts: req.params.id } },
    AFTER
  );
  if (user) {
    return res.json({ saved: true });
  }
  await Userdata.updateOne({ _id: req.user._id }, { $pull: { savedPosts: req.params.id } });
  res.json({ saved: false });
});

// POST /posts/:id/comments { comment }
router.post('/:id/comments', requireAuth, async (req, res) => {
  const { comment } = req.body ?? {};
  if (!isNonEmptyString(comment)) {
    return res.status(400).json({ message: 'Comment cannot be empty' });
  }
  if (comment.length > 500) {
    return res.status(400).json({ message: 'Comment must be 500 characters or fewer' });
  }

  const post = await Post.findByIdAndUpdate(
    req.params.id,
    {
      $push: {
        comments: {
          author: req.user._id,
          username: req.user.username,
          thumbnail: req.user.profilePictureUrl,
          comment: comment.trim()
        }
      }
    },
    AFTER
  );
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  res.status(201).json(serializePost(post, req.user));
});

// DELETE /posts/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  removeUploads(post.images);
  await Userdata.updateMany({}, { $pull: { savedPosts: post._id, likedPosts: post._id } });
  res.status(204).end();
});

export default router;
