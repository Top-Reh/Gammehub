import { Router } from 'express';
import Match, { VISIBLE } from '../models/Match.js';
import Post from '../models/Post.js';
import Stream from '../models/Stream.js';
import Userdata from '../models/Userdata.js';
import { currentMatches, endForgottenStreams } from '../services/freshness.js';
import { gameAccounts } from '../services/official.js';

const router = Router();

// One game for the site's game tiles and game pages: its account (logo, wallpaper, bio) and what's on.
async function describe(account) {
  const { game } = account;
  const [followers, posts, live, upcoming, liveStreams] = await Promise.all([
    Userdata.countDocuments({ following: account._id }),
    Post.countDocuments({ author: account._id }),
    Match.countDocuments({ ...VISIBLE, game, status: 'live', ...currentMatches() }),
    Match.countDocuments({ ...VISIBLE, game, status: 'upcoming', ...currentMatches() }),
    Stream.countDocuments({ author: account._id, status: 'live' })
  ]);
  return {
    game,
    account: {
      _id: account._id,
      username: account.username,
      profilePictureUrl: account.profilePictureUrl || '',
      coverPictureUrl: account.coverPictureUrl || '',
      userBio: account.userBio || ''
    },
    followers,
    posts,
    live,
    upcoming,
    liveStreams
  };
}

// GET /games — every game of the site, the main one first.
router.get('/', async (req, res) => {
  await endForgottenStreams();
  res.json(await Promise.all((await gameAccounts()).map(describe)));
});

export default router;
