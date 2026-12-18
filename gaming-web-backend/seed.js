// Loads sample posts, streams and matches: npm run seed
// Replaces only earlier sample data (documents without an author) and all matches;
// posts and streams created by admins are kept.
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import { requireLocalDatabase } from './scripts/localOnly.js';
import Post from './models/Post.js';
import Stream from './models/Stream.js';
import Match from './models/Match.js';
import samplePosts from './seed-data/posts.js';
import liveStreams from './seed-data/liveStreams.js';
import upcomingStreams from './seed-data/upcomingStreams.js';
import sampleMatches from './seed-data/matches.js';

dotenv.config();
requireLocalDatabase(process.env.MONGO_URI);

const HOUR = 60 * 60 * 1000;
const now = Date.now();

// The sample files use fixed 2024 dates; spread them out around "now" instead.
const posts = samplePosts.map(({ id, comments, ...post }, i) => ({
  ...post,
  postedTime: new Date(now - (i + 1) * 20 * HOUR),
  comments: comments.map(({ id: commentId, ...comment }) => ({
    ...comment,
    postedTime: new Date(now - (i + 1) * 19 * HOUR)
  }))
}));

const streams = [
  ...liveStreams.map((s, i) => ({
    username: s.username,
    title: s.caption,
    game: s.game,
    thumbnail: s.thumbnail,
    viewers: s.viewers,
    status: 'live',
    startTime: new Date(now - (i + 1) * 0.5 * HOUR)
  })),
  ...upcomingStreams.map((s, i) => ({
    username: s.username,
    title: s.caption,
    game: s.game,
    thumbnail: s.thumbnail,
    status: 'upcoming',
    startTime: new Date(now + (i + 1) * 3 * HOUR)
  }))
];

const matches = sampleMatches.map((m, i) => ({
  teamA: m.Ateam,
  teamB: m.Bteam,
  teamALogo: m.Ateamlogo,
  teamBLogo: m.Bteamlogo,
  game: m.game,
  competition: m.competation,
  thumbnail: m.thumbnail,
  status: 'upcoming',
  startTime: new Date(now + (i + 1) * 9 * HOUR)
}));

try {
  await mongoose.connect(process.env.MONGO_URI);

  await Post.deleteMany({ author: { $exists: false } });
  await Stream.deleteMany({ author: { $exists: false } });
  await Match.deleteMany({});

  await Post.insertMany(posts);
  await Stream.insertMany(streams);
  await Match.insertMany(matches);

  console.log(`Seeded ${posts.length} posts, ${streams.length} streams, ${matches.length} matches`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
