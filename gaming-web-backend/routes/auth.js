import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Userdata from '../models/Userdata.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, signupSchema } from '../validation/schemas.js';

// limiters: { login, signup } rate-limit middleware, supplied by app.js.
export default function authRoutes({ login: loginLimiter, signup: signupLimiter }) {
  const router = Router();

  // Loads the user with the relations the profile page needs.
  const loadProfile = (id) =>
    Userdata.findById(id).populate('savedPosts').populate('likedPosts').populate('following');

  router.post('/signup', signupLimiter, validate({ body: signupSchema }), async (req, res) => {
    const { username, email, password, profilePictureUrl } = req.valid.body;

    const existingUser = await Userdata.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'username';
      return res.status(409).json({ message: `That ${field} is already taken` });
    }

    let newUser;
    try {
      newUser = await Userdata.create({
        username,
        email,
        password: await bcrypt.hash(password, 10),
        profilePictureUrl,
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

  router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
    const { username, password } = req.valid.body;

    const user = await Userdata.findOne({ username }).select('+password');
    // Same message for "no such user" and "wrong password" so usernames can't be probed.
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Wrong username or password' });
    }

    res.json({ token: signToken(user), user: await loadProfile(user._id) });
  });

  router.get('/me', requireAuth, async (req, res) => {
    res.json(await loadProfile(req.user._id));
  });

  return router;
}
