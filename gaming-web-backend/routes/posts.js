import { Router } from 'express';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Userdata from '../models/Userdata.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { MAX_IMAGES, releaseUploads, saveUploads, uploadImages } from '../middleware/upload.js';
import { check, validate } from '../middleware/validate.js';
import { notifyComment, notifyLike, notifyPost, removeNotifications } from '../services/notifications.js';
import { accountForGame } from '../services/official.js';
import { after } from '../services/paging.js';
import { commentSchema, createPostSchema, postQuerySchema, updatePostSchema } from '../validation/schemas.js';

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

// In lists, a post carries only its latest comments and how many there are; its own page has them all.
const LIST_COMMENTS = 2;
const listed = (post, user) => {
  const full = serializePost(post, user);
  return { ...full, comments: full.comments.slice(-LIST_COMMENTS), commentCount: full.comments.length };
};

// GET /posts?author=<userId>&game=&cursor=&limit= — newest first, `limit` (10) at a time. For the next page, send
// the cursor of the last post (services/paging.js); fewer than `limit` posts means there are no more.
router.get('/', validate({ query: postQuerySchema }), optionalAuth, async (req, res) => {
  const { author, game, cursor, limit } = req.valid.query;
  const filter = { ...(author && { author }), ...(game && { game }), ...after(cursor, 'postedTime') };
  const posts = await Post.find(filter).sort({ postedTime: -1, _id: -1 }).limit(limit);
  res.json(posts.map((post) => listed(post, req.user)));
});

// GET /posts/:id — one post, for its own page.
router.get('/:id', optionalAuth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  res.json(serializePost(post, req.user));
});

// POST /posts (multipart: caption, body, game, images[]) — admins only. The post comes from the
// account of its game (Mobile Legends when none is given). requireAdmin runs before the upload so
// other users can't put files on the server.
router.post('/', requireAuth, requireAdmin, uploadImages, async (req, res) => {
  // Validated after the upload because multipart fields only exist once multer has run.
  const { data, error } = check(createPostSchema, req.body);
  if (error) return res.status(400).json(error);

  const author = await accountForGame(data.game);
  if (!author) return res.status(400).json({ message: 'Choose which game this post is about' });

  const post = await Post.create({
    author: author._id,
    username: author.username,
    thumbnail: author.profilePictureUrl,
    caption: data.caption,
    body: data.body,
    game: author.game,
    images: await saveUploads(req.files ?? [], author._id)
  });

  await notifyPost(post);
  res.status(201).json(serializePost(post, req.user));
});

// PATCH /posts/:id (multipart: caption?, body?, game?, keepImages? (JSON list), images[]) — admins only.
router.patch('/:id', requireAuth, requireAdmin, uploadImages, async (req, res) => {
  const { data, error } = check(updatePostSchema, req.body);
  if (error) return res.status(400).json(error);

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const files = req.files ?? [];
  const before = [...post.images];
  // Only photos the post already has can be "kept".
  const kept = data.keepImages ? data.keepImages.filter((src) => before.includes(src)) : before;
  if (kept.length + files.length > MAX_IMAGES) {
    return res.status(400).json({ message: `You can attach up to ${MAX_IMAGES} images` });
  }

  const changes = { images: [...kept, ...(await saveUploads(files, req.user._id))] };
  for (const key of ['caption', 'body']) {
    if (data[key] !== undefined) changes[key] = data[key];
  }
  // Another game: the post moves to that game's account.
  if (data.game !== undefined && data.game !== post.game) {
    const author = await accountForGame(data.game);
    if (!author) return res.status(400).json({ message: 'Choose which game this post is about' });
    Object.assign(changes, { game: author.game, author: author._id, username: author.username, thumbnail: author.profilePictureUrl || '' });
  }
  if (post.auto) changes['auto.edited'] = true; // the site stops updating a post an admin changed
  // $set only these fields, so likes and comments arriving meanwhile are not overwritten.
  const updated = await Post.findByIdAndUpdate(post._id, { $set: changes }, AFTER);
  await releaseUploads([...before, ...changes.images]);
  if (!updated) return res.status(404).json({ message: 'Post not found' });
  res.json(serializePost(updated, req.user));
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
  await notifyLike(post, uid, liked);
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

// POST /posts/:id/share — counts a share. Open to everyone (sharing a link needs no
// account); the API rate limit keeps the counter from being spammed.
router.post('/:id/share', async (req, res) => {
  const post = await Post.findByIdAndUpdate(req.params.id, { $inc: { shares: 1 } }, { ...AFTER, projection: { shares: 1 } });
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  res.json({ shares: post.shares });
});

// POST /posts/:id/comments { comment }
router.post('/:id/comments', requireAuth, validate({ body: commentSchema }), async (req, res) => {
  const comment = {
    _id: new mongoose.Types.ObjectId(),
    author: req.user._id,
    username: req.user.username,
    thumbnail: req.user.profilePictureUrl,
    comment: req.valid.body.comment
  };

  const post = await Post.findByIdAndUpdate(req.params.id, { $push: { comments: comment } }, AFTER);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  await notifyComment(post, comment);
  res.status(201).json(serializePost(post, req.user));
});

// DELETE /posts/:id/comments/:commentId — the comment's author, or an admin.
router.delete('/:id/comments/:commentId', requireAuth, async (req, res) => {
  const { commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) {
    return res.status(400).json({ message: 'Invalid comment id' });
  }
  const post = await Post.findById(req.params.id);
  const comment = post?.comments.id(commentId);
  if (!comment) {
    return res.status(404).json({ message: 'Comment not found' });
  }
  const isOwner = comment.author?.equals(req.user._id);
  if (!isOwner && req.user.usertype !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own comments' });
  }
  const updated = await Post.findByIdAndUpdate(post._id, { $pull: { comments: { _id: comment._id } } }, AFTER);
  await removeNotifications({ post: post._id, key: `comment:${comment._id}` });
  res.json(serializePost(updated, req.user));
});

// DELETE /posts/:id — admins only.
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  await releaseUploads(post.images);
  await Userdata.updateMany({}, { $pull: { savedPosts: post._id, likedPosts: post._id } });
  await removeNotifications({ post: post._id });
  res.status(204).end();
});

export default router;
