import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import postRoutes from './routes/posts.js';
import streamRoutes from './routes/streams.js';
import matchRoutes from './routes/matches.js';
import { UPLOAD_DIR } from './middleware/upload.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Welcome to the Gaming Web Backend!');
});

// Uploaded post images. Files get random names, so they are safe to serve as-is.
app.use('/uploads', express.static(UPLOAD_DIR, { fallthrough: false }));

app.use('/', authRoutes); // /signup, /login, /me
app.use('/posts', postRoutes);
app.use('/streams', streamRoutes);
app.use('/matches', matchRoutes);

// Express 5 forwards errors from async routes here.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 404) return res.status(404).json({ message: 'Not found' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  console.error(err);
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
