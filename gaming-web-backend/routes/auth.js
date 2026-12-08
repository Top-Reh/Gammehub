import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Userdata from '../models/Userdata.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { isNonEmptyString, isEmail } from '../utils/validate.js';

const router = Router();

// Loads the user with the relations the profile page needs.
const loadProfile = (id) =>
  Userdata.findById(id).populate('savedPosts').populate('likedPosts').populate('following');

router.post('/signup', async (req, res) => {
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

router.post('/login', async (req, res) => {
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

router.get('/me', requireAuth, async (req, res) => {
  res.json(await loadProfile(req.user._id));
});

export default router;
