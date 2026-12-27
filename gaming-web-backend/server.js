import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { createApp, parseOrigins } from './app.js';
import { startAutoUpdate } from './services/autoUpdate.js';
import { moveOldFollows } from './services/teams.js';
import { moveToGameAccounts } from './services/official.js';
import { dropOldPostIndexes } from './models/Post.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

// TRUST_PROXY: unset/0 = not behind a proxy; 1 = one proxy hop (most hosts).
const trustProxy = Number(process.env.TRUST_PROXY) || false;

const startServer = async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('MONGO_URI and JWT_SECRET must be set in .env (see .env.example)');
    process.exit(1);
  }
  try {
    await connectDB();
    await moveOldFollows();
    await moveToGameAccounts();
    await dropOldPostIndexes();
    const app = createApp({ corsOrigins: parseOrigins(process.env.CORS_ORIGINS), trustProxy });
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
    startAutoUpdate(process.env.PANDASCORE_TOKEN?.trim());
  } catch (error) {
    console.error('Failed to start backend server:', error);
    process.exit(1);
  }
};

startServer();
