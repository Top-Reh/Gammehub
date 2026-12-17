import { Router } from 'express';
import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';

const router = Router();

// Same characters signup allows; anything else can't be a username.
const USERNAME_RE = /^[A-Za-z0-9_.-]{1,30}$/;

// GET /users/:username — a public profile. Only fields that anyone may see:
// no email, saved or liked posts, and only counts for followers / following.
router.get('/:username', async (req, res) => {
  const { username } = req.params;
  if (!USERNAME_RE.test(username)) {
    return res.status(404).json({ message: 'User not found' });
  }

  const user = await Userdata.findOne({ username }, 'username usertype profilePictureUrl coverPictureUrl userBio favoriteGames following createdAt');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const [followers, posts] = await Promise.all([
    Userdata.countDocuments({ following: user._id }),
    Post.countDocuments({ author: user._id })
  ]);

  res.json({
    _id: user._id,
    username: user.username,
    usertype: user.usertype,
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

export default router;
