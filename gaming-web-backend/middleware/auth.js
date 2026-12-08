import jwt from 'jsonwebtoken';
import Userdata from '../models/Userdata.js';

const TOKEN_TTL = '7d';

export const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), usertype: user.usertype }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_TTL
  });

// Reads "Authorization: Bearer <token>", verifies it and loads the user into req.user.
export const requireAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Not logged in' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await Userdata.findById(payload.id);
    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
};

// Use after requireAuth. Role comes from the database, not from the token or the request.
export const requireAdmin = (req, res, next) => {
  if (req.user?.usertype !== 'admin') {
    return res.status(403).json({ message: 'Admins only' });
  }
  next();
};
