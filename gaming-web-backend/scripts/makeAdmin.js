// Promote an existing account to admin: npm run make-admin -- <username>
// Signup always creates normal users, so this is the only way to create an admin.
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Userdata from '../models/Userdata.js';

dotenv.config();

const username = process.argv[2];
if (!username) {
  console.error('Usage: npm run make-admin -- <username>');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await Userdata.findOne({ username });
  if (!user) {
    console.error(`No user named "${username}"`);
    process.exitCode = 1;
  } else {
    user.usertype = 'admin';
    await user.save();
    console.log(`"${user.username}" is now an admin`);
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
