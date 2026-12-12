// Loads a full set of demo content so every part of the design has something to show:
// npm run seed:demo
//
// Creates demo accounts (2 admins, 6 fans), posts with 0–4 images, comments, likes,
// saves, shares and follows, plus live / upcoming / ended streams and a live match.
// Demo accounts all use emails ending in @demo.gamingweb.test; running the script
// again removes everything they own and starts fresh. Other data is left alone.
//
// Every demo account shares one password: DEMO_PASSWORD from .env, or "demo-password".
// Never run this against a production database.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';
import Stream from '../models/Stream.js';
import Match from '../models/Match.js';
import samplePosts from '../seed-data/posts.js';
import liveStreams from '../seed-data/liveStreams.js';
import upcomingStreams from '../seed-data/upcomingStreams.js';
import sampleMatches from '../seed-data/matches.js';

dotenv.config();

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to load demo data with NODE_ENV=production.');
  process.exit(1);
}

const DOMAIN = '@demo.gamingweb.test';
const PASSWORD = process.env.DEMO_PASSWORD || 'demo-password';
const HOUR = 60 * 60 * 1000;
const now = Date.now();
const hoursAgo = (h) => new Date(now - h * HOUR);
const hoursFromNow = (h) => new Date(now + h * HOUR);

// Generated robot avatars (no real people). One fan has none, to show the initial fallback.
const avatar = (seed) => `https://api.dicebear.com/9.x/bottts-neutral/svg?seed=${seed}`;

// Image pool: the artwork the regular sample data already uses.
const postImages = samplePosts.flatMap((p) => p.images);
const streamArt = [...liveStreams, ...upcomingStreams].map((s) => s.thumbnail);
const img = (i) => postImages[i % postImages.length];
const art = (i) => streamArt[i % streamArt.length];

const USERS = [
  { username: 'arena_admin', usertype: 'admin', userBio: 'Running the GamingWeb arena. Schedules, results and big announcements.' },
  { username: 'caster_nova', usertype: 'admin', userBio: 'Shoutcaster and stream host. Catch me live most weekends.' },
  { username: 'mlbb_maniac', userBio: 'Mythic grinder. Fanny main, no regrets.' },
  { username: 'onic_faithful', userBio: 'Yellow army forever 💛' },
  { username: 'valo_vibes', userBio: 'Controller main. Smokes on point.' },
  { username: 'pixel_queen', userBio: 'Cosplay, clips and clutch moments.' },
  { username: 'tactician', userBio: 'Draft nerd. I watch VODs for fun.' },
  { username: 'quiet_lurker', userBio: '', noAvatar: true }
];

// author: index into USERS. likedBy / savedBy / sharedBy: indexes too.
const POSTS = [
  {
    author: 0, hoursAgo: 1,
    caption: 'Grand Final week is here 🏆',
    body: 'Two teams, one trophy. Doors open Saturday at 5 PM and the stream starts an hour before.\n\nDrop your predictions below 👇',
    images: [img(0), img(1), img(2), img(3)],
    likedBy: [2, 3, 4, 5, 6], savedBy: [2, 3, 7], shares: 18,
    comments: [
      [3, 'ONIC in 5. Calling it now.', 0.8],
      [6, 'Their draft has been way too predictable lately, upset incoming 👀', 0.6],
      [2, 'Booked my seat already!!', 0.4],
      [1, "I'll be on the desk for the pre-show, come say hi 👋", 0.2]
    ]
  },
  {
    author: 1, hoursAgo: 4,
    caption: 'Tonight on stream: ranked with viewers',
    body: 'Bring your best picks, we are climbing together. Starting 9 PM.',
    images: [img(4)],
    likedBy: [2, 4, 5], savedBy: [5], shares: 4,
    comments: [
      [5, 'Can I queue with you? 🙏', 3.5],
      [4, 'See you there!', 3.2]
    ]
  },
  {
    author: 0, hoursAgo: 9,
    caption: 'Patch notes are out',
    body: 'Big changes to the jungle and two hero reworks. Full breakdown on the desk tonight.\nWhat change are you most excited (or scared) about?',
    images: [],
    likedBy: [6, 2], savedBy: [6], shares: 9,
    comments: [
      [6, 'The jungle changes are going to shake up the whole meta.', 8]
    ]
  },
  {
    author: 1, hoursAgo: 20,
    caption: 'Best plays of the week',
    body: 'Who had the cleanest clutch? Vote in the comments.',
    images: [img(5), img(6)],
    likedBy: [2, 3, 4, 5, 6, 7], savedBy: [2, 4], shares: 27,
    comments: [
      [2, 'That triple at the end of game 3 though 🔥', 19],
      [5, 'Clip #2 for sure', 18],
      [3, 'All of them, no notes', 17],
      [4, 'Can we get a slow-mo replay of the first one?', 16],
      [7, 'First comment ever, these were sick', 15]
    ]
  },
  {
    author: 0, hoursAgo: 30,
    caption: 'Behind the scenes at the studio',
    body: 'New set, new lights. Here is a sneak peek before Saturday.',
    images: [img(7), img(8), img(9)],
    likedBy: [3, 5], savedBy: [], shares: 2,
    comments: []
  },
  {
    author: 1, hoursAgo: 52,
    caption: 'Community tournament sign-ups are open',
    body: 'Five-stack teams, any rank. Prize pool is small, bragging rights are huge.',
    images: [img(10)],
    likedBy: [2, 3, 4, 6], savedBy: [2, 3, 4, 6], shares: 41,
    comments: [
      [4, 'Need a fifth! Anyone?', 50],
      [6, '@valo_vibes I can flex', 49]
    ]
  }
];

const STREAMS = [
  // live
  { author: 1, status: 'live', title: 'Ranked with viewers — road to Mythic', game: 'Mobile Legends', platform: 'YouTube', viewers: 4820, startedHoursAgo: 1 },
  { author: 0, status: 'live', title: 'Grand Final pre-show: predictions & picks', game: 'Mobile Legends', platform: 'Twitch', viewers: 12350, startedHoursAgo: 0.5 },
  // upcoming
  { author: 0, status: 'upcoming', title: 'Grand Final: ONIC vs Blacklist', game: 'Mobile Legends', platform: 'YouTube', inHours: 26 },
  { author: 1, status: 'upcoming', title: 'Community cup — day 1', game: 'Valorant', platform: 'Twitch', inHours: 50 },
  { author: 1, status: 'upcoming', title: 'Patch breakdown live', game: 'Mobile Legends', platform: 'Facebook', inHours: 2 },
  // ended (shows on the admin dashboard)
  { author: 0, status: 'ended', title: 'Semi-final watch party', game: 'Mobile Legends', platform: 'YouTube', viewers: 9100, startedHoursAgo: 28 },
  { author: 1, status: 'ended', title: 'Late night scrims', game: 'Valorant', platform: 'Twitch', viewers: 760, startedHoursAgo: 40 }
];

try {
  await mongoose.connect(process.env.MONGO_URI);

  // 1. Remove the previous demo run.
  const oldUsers = await Userdata.find({ email: { $regex: `${DOMAIN.replace(/\./g, '\\.')}$` } }, '_id');
  const oldIds = oldUsers.map((u) => u._id);
  const oldPosts = await Post.find({ author: { $in: oldIds } }, '_id');
  const oldPostIds = oldPosts.map((p) => p._id);
  await Post.deleteMany({ _id: { $in: oldPostIds } });
  await Stream.deleteMany({ author: { $in: oldIds } });
  await Match.deleteMany({ competition: 'Demo Invitational' });
  // Real accounts may have liked, saved, followed or commented on demo content.
  await Userdata.updateMany({}, { $pull: { savedPosts: { $in: oldPostIds }, likedPosts: { $in: oldPostIds }, following: { $in: oldIds } } });
  await Post.updateMany({}, { $pull: { comments: { author: { $in: oldIds } }, likedBy: { $in: oldIds } } });
  await Userdata.deleteMany({ _id: { $in: oldIds } });

  // 2. Accounts.
  const hash = await bcrypt.hash(PASSWORD, 10);
  const users = await Userdata.insertMany(
    USERS.map((u) => ({
      username: u.username,
      email: `${u.username}${DOMAIN}`,
      password: hash,
      usertype: u.usertype ?? 'user',
      userBio: u.userBio,
      profilePictureUrl: u.noAvatar ? '' : avatar(u.username)
    }))
  );

  // 3. Posts with comments, likes and shares.
  const posts = await Post.insertMany(
    POSTS.map((p) => {
      const author = users[p.author];
      return {
        author: author._id,
        username: author.username,
        thumbnail: author.profilePictureUrl,
        caption: p.caption,
        body: p.body,
        images: p.images,
        likes: p.likedBy.length,
        likedBy: p.likedBy.map((i) => users[i]._id),
        shares: p.shares,
        postedTime: hoursAgo(p.hoursAgo),
        comments: p.comments.map(([who, comment, h]) => ({
          author: users[who]._id,
          username: users[who].username,
          thumbnail: users[who].profilePictureUrl,
          comment,
          postedTime: hoursAgo(h)
        }))
      };
    })
  );

  // 4. Each fan's liked / saved lists match the posts above; fans follow both admins.
  await Promise.all(
    users.map((user, i) =>
      Userdata.updateOne(
        { _id: user._id },
        {
          likedPosts: posts.filter((_, j) => POSTS[j].likedBy.includes(i)).map((p) => p._id),
          savedPosts: posts.filter((_, j) => POSTS[j].savedBy.includes(i)).map((p) => p._id),
          following: user.usertype === 'admin' ? [] : [users[0]._id, users[1]._id]
        }
      )
    )
  );

  // 5. Streams.
  await Stream.insertMany(
    STREAMS.map((s, i) => ({
      author: users[s.author]._id,
      username: users[s.author].username,
      title: s.title,
      game: s.game,
      platform: s.platform,
      thumbnail: art(i * 3),
      status: s.status,
      viewers: s.viewers ?? 0,
      startTime: s.inHours ? hoursFromNow(s.inHours) : hoursAgo(s.startedHoursAgo)
    }))
  );

  // 6. One live match so the match list shows its LIVE state.
  const m = sampleMatches[0];
  await Match.create({
    teamA: m.Bteam,
    teamB: sampleMatches[1].Ateam,
    teamALogo: m.Bteamlogo,
    teamBLogo: sampleMatches[1].Ateamlogo,
    game: m.game,
    competition: 'Demo Invitational',
    thumbnail: m.thumbnail,
    status: 'live',
    startTime: hoursAgo(0.75)
  });

  console.log(`Demo data loaded: ${users.length} accounts, ${posts.length} posts, ${STREAMS.length} streams, 1 live match.`);
  console.log(`Log in as an admin: arena_admin or caster_nova. As a fan: mlbb_maniac (or any other).`);
  console.log(`Password for every demo account: ${process.env.DEMO_PASSWORD ? '(your DEMO_PASSWORD)' : PASSWORD}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
