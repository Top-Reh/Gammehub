import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Userdata from '../models/Userdata.js';
import { signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { duplicateField, loadProfile, recordLogin } from '../services/accounts.js';
import { isReservedName } from '../services/official.js';
import { loginSchema, signupSchema } from '../validation/schemas.js';

// limiters: { login, signup } rate-limit middleware, supplied by app.js.
export default function authRoutes({ login: loginLimiter, signup: signupLimiter }) {
  const router = Router();

  router.post('/signup', signupLimiter, validate({ body: signupSchema }), async (req, res) => {
    const { username, email, password, profilePictureUrl } = req.valid.body;

    if (isReservedName(username)) return res.status(409).json({ message: 'That username belongs to a game on this site' });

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
      const field = duplicateField(error);
      if (field) return res.status(409).json({ message: `That ${field} is already taken` });
      throw error;
    }

    await recordLogin(newUser._id, req.get('user-agent'));
    res.status(201).json({ token: signToken(newUser), user: newUser });
  });

  router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
    const { username, password } = req.valid.body;

    const user = await Userdata.findOne({ username }).select('+password');
    // Same message for "no such user" and "wrong password" so usernames can't be probed.
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Wrong username or password' });
    }

    if (user.banned) {
      return res.status(403).json({ message: 'This account has been suspended' });
    }

    await recordLogin(user._id, req.get('user-agent'));
    res.json({ token: signToken(user), user: await loadProfile(user._id) });
  });

  return router;
}
