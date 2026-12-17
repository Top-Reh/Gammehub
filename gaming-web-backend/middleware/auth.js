import jwt from 'jsonwebtoken';
import Userdata from '../models/Userdata.js';

const TOKEN_TTL = '7d';

export const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), usertype: user.usertype, v: user.tokenVersion ?? 0 }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_TTL
  });

const bearerToken = (req) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

// Returns the user for a valid token, or null for an invalid, expired or revoked one.
const userFromToken = async (token) => {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await Userdata.findById(payload.id);
    if (!user || user.banned || (payload.v ?? 0) !== (user.tokenVersion ?? 0)) return null;
    return user;
  } catch {
    return null;
  }
};

// Reads "Authorization: Bearer <token>", verifies it and loads the user into req.user.
export const requireAuth = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Not logged in' });
  }
  const user = await userFromToken(token);
  if (!user) {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
  req.user = user;
  next();
};

// For public routes that show extra info to logged-in users. Never rejects the request.
export const optionalAuth = async (req, res, next) => {
  const token = bearerToken(req);
  req.user = token ? await userFromToken(token) : null;
  next();
};

// Use after requireAuth. Role comes from the database, not from the token or the request.
export const requireAdmin = (req, res, next) => {
  if (req.user?.usertype !== 'admin') {
    return res.status(403).json({ message: 'Admins only' });
  }
  next();
};
