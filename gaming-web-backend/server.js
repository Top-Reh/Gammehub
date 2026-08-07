import express from 'express';
import cors from 'cors';
import users from './user.js';
import liveStreams from './live.js';
import upcomingStreams from './upcoming.js';
import upcomingMatch from './upcomingmatch.js';
import homePosts from './homepost.js';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import Post from './models/Post.js';
import Userdata from './models/Userdata.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start backend server:', error);
  }
};

app.get('/', (req, res) => {
  res.send('Welcome to the Gaming Web Backend!');
});

app.get('/live', (req, res) => {
  res.json(liveStreams)
});

app.get('/upcoming-matches', (req, res) => {
  res.json(upcomingMatch)
});

app.get('/upcoming', (req, res) => {
  res.json(upcomingStreams)
});

app.get('/home-posts', async(req, res) => {
  const posts = await Post.find().sort({ postedTime: -1 });
  res.json(posts);
});

app.get('/users', (req, res) => {
  res.json(users);
});

app.post('/home-posts/:id/like', async (req, res) => {
  const postId = req.params.id;
  const post = await Post.findById(postId);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  post.likes += 1;
  await post.save();
  res.json(post);
});

app.post('/signup', async (req, res) => {
  try {
    const { username, email, password, profilePictureUrl, usertype } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const existingUser = await Userdata.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const newUser = new Userdata({
      username,
      email,
      password,
      profilePictureUrl: profilePictureUrl || '',
      usertype: usertype || 'user'
    });

    await newUser.save();
    res.status(201).json(newUser);
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

app.get('/login', async (req, res) => {
  try {
    const { username,password } = req.query;
    const user = await Userdata.findOne({ username, password }).populate('savedPosts').populate('likedPosts').populate('following');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

startServer();