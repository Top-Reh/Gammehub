import { Router } from 'express';
import mongoose from 'mongoose';
import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';
import { requireAuth } from '../middleware/auth.js';
import { notifyFollow, removeNotifications } from '../services/notifications.js';

const router = Router();

// Same characters signup allows; anything else can't be a username.
// Game accounts are named after their game, which may have spaces ("Mobile Legends").
const USERNAME_RE = /^[A-Za-z0-9_. -]{1,40}$/;

// GET /users/:username — a public profile. Only fields that anyone may see:
// no email, saved or liked posts, and only counts for followers / following.
router.get('/:username', async (req, res) => {
  const { username } = req.params;
  if (!USERNAME_RE.test(username)) {
    return res.status(404).json({ message: 'User not found' });
  }

  const user = await Userdata.findOne({ username }, 'username profilePictureUrl coverPictureUrl userBio favoriteGames following createdAt bot game privateProfile');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  // A private profile (Settings > Privacy & data): only the name and picture.
  if (user.privateProfile && !user.bot) {
    return res.json({ _id: user._id, username: user.username, usertype: 'user', official: false, private: true, profilePictureUrl: user.profilePictureUrl || '' });
  }

  const [followers, posts] = await Promise.all([
    Userdata.countDocuments({ following: user._id }),
    Post.countDocuments({ author: user._id })
  ]);

  res.json({
    _id: user._id,
    username: user.username,
    // Visitors never see who runs the site: an account is a game's account or a member.
    usertype: user.bot ? 'game' : 'user',
    official: Boolean(user.bot),
    game: user.bot ? user.game : undefined,
    profilePictureUrl: user.profilePictureUrl || '',
    coverPictureUrl: user.coverPictureUrl || '',
    userBio: user.userBio || '',
    favoriteGames: user.favoriteGames,
    joined: user.createdAt,
    followers,
    following: user.following.length,
    posts
  });
});

const validId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }
  next();
};

const followState = async (id, following) => ({ following, followers: await Userdata.countDocuments({ following: id }) });

// PUT /users/:id/follow — only game accounts post and stream, so only they can be followed.
router.put('/:id/follow', requireAuth, validId, async (req, res) => {
  const { id } = req.params;
  if (req.user._id.equals(id)) {
    return res.status(400).json({ message: "You can't follow yourself" });
  }
  const target = await Userdata.findById(id, 'bot');
  if (!target) return res.status(404).json({ message: 'User not found' });
  if (!target.bot) {
    return res.status(403).json({ message: 'Only game accounts can be followed' });
  }
  const { modifiedCount } = await Userdata.updateOne({ _id: req.user._id }, { $addToSet: { following: target._id } });
  if (modifiedCount) await notifyFollow(target._id, req.user._id);
  res.json(await followState(target._id, true));
});

// DELETE /users/:id/follow — always allowed, also for an account that can no longer be followed.
router.delete('/:id/follow', requireAuth, validId, async (req, res) => {
  const { id } = req.params;
  await Userdata.updateOne({ _id: req.user._id }, { $pull: { following: id } });
  await removeNotifications({ recipient: id, key: `follow:${req.user._id}` });
  res.json(await followState(id, false));
});

export default router;
