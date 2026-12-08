import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import liveStreams from './live.js';
import upcomingStreams from './upcoming.js';
import upcomingMatch from './upcomingmatch.js';
import connectDB from './config/db.js';
import Post from './models/Post.js';
import Userdata from './models/Userdata.js';
import { signToken, requireAuth } from './middleware/auth.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Loads the user with the relations the profile page needs.
const loadProfile = (id) =>
  Userdata.findById(id).populate('savedPosts').populate('likedPosts').populate('following');

app.get('/', (req, res) => {
  res.send('Welcome to the Gaming Web Backend!');
});

app.get('/live', (req, res) => {
  res.json(liveStreams);
});

app.get('/upcoming-matches', (req, res) => {
  res.json(upcomingMatch);
});

app.get('/upcoming', (req, res) => {
  res.json(upcomingStreams);
});

app.get('/home-posts', async (req, res) => {
  const posts = await Post.find().sort({ postedTime: -1 });
  res.json(posts);
});

app.post('/home-posts/:id/like', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid post id' });
  }
  const post = await Post.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } }, { returnDocument: 'after' });
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  res.json(post);
});

app.post('/signup', async (req, res) => {
  const { username, email, password, profilePictureUrl } = req.body ?? {};

  // Type checks also block query-operator injection like { "email": { "$gt": "" } }.
  if (!isNonEmptyString(username) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: 'Username, email and password are required' });
  }
  if (!isEmail(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim();

  const existingUser = await Userdata.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
  if (existingUser) {
    const field = existingUser.email === cleanEmail ? 'email' : 'username';
    return res.status(409).json({ message: `That ${field} is already taken` });
  }

  let newUser;
  try {
    newUser = await Userdata.create({
      username: cleanUsername,
      email: cleanEmail,
      password: await bcrypt.hash(password, 10),
      profilePictureUrl: typeof profilePictureUrl === 'string' ? profilePictureUrl.trim() : '',
      usertype: 'user' // never taken from the request: admins are created with `npm run make-admin`
    });
  } catch (error) {
    // Two signups racing past the check above: the unique index rejects the second one.
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'username or email';
      return res.status(409).json({ message: `That ${field} is already taken` });
    }
    throw error;
  }

  res.status(201).json({ token: signToken(newUser), user: newUser });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};

  if (!isNonEmptyString(username) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const user = await Userdata.findOne({ username: username.trim() }).select('+password');
  // Same message for "no such user" and "wrong password" so usernames can't be probed.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Wrong username or password' });
  }

  res.json({ token: signToken(user), user: await loadProfile(user._id) });
});

app.get('/me', requireAuth, async (req, res) => {
  res.json(await loadProfile(req.user._id));
});

// Express 5 forwards errors from async routes here.
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).json({ message: 'Internal server error' });
});

const startServer = async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('MONGO_URI and JWT_SECRET must be set in .env (see .env.example)');
    process.exit(1);
  }
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start backend server:', error);
    process.exit(1);
  }
};

startServer();
