import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Userdata from '../models/Userdata.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { releaseUploads, saveUploads, uploadProfileImages } from '../middleware/upload.js';
import { check, validate } from '../middleware/validate.js';
import { deleteAccount, duplicateField, exportData, loadProfile, loginsOf, syncAuthor } from '../services/accounts.js';
import { forgetResetLink } from '../services/passwordReset.js';
import { isReservedName } from '../services/official.js';
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  preferencesSchema,
  updateProfileSchema
} from '../validation/schemas.js';

// Saves name, bio, games and pictures of req.account, or of the logged-in person.
// Use after uploadProfileImages.
export const patchProfile = async (req, res) => {
  const { data, error } = check(updateProfileSchema, req.body);
  if (error) return res.status(400).json(error);

  const user = req.account ?? req.user;
  // A game's account keeps the game's name.
  if (user.bot) delete data.username;
  if (data.username && data.username !== user.username && isReservedName(data.username)) {
    return res.status(409).json({ message: 'That username belongs to a game on this site' });
  }
  const taken = data.username && data.username !== user.username && (await Userdata.exists({ username: data.username }));
  if (taken) return res.status(409).json({ message: 'That username is already taken' });

  const before = { username: user.username, avatar: user.profilePictureUrl || '', cover: user.coverPictureUrl || '' };
  const picture = async (field, url, current) => {
    const file = req.files?.[field]?.[0];
    return file ? (await saveUploads([file], user._id))[0] : url ?? current;
  };

  for (const key of ['username', 'userBio', 'favoriteGames']) {
    if (data[key] !== undefined) user[key] = data[key];
  }
  user.profilePictureUrl = await picture('avatar', data.avatarUrl, before.avatar);
  user.coverPictureUrl = await picture('cover', data.coverUrl, before.cover);

  try {
    await user.save();
  } catch (err) {
    await releaseUploads([user.profilePictureUrl, user.coverPictureUrl]);
    // Someone else took the name between the check above and the save.
    if (duplicateField(err)) return res.status(409).json({ message: 'That username is already taken' });
    throw err;
  }
  if (user.username !== before.username || user.profilePictureUrl !== before.avatar) {
    await syncAuthor(user, before.avatar);
  }
  await releaseUploads([before.avatar, before.cover]);
  res.json(await loadProfile(user._id));
};

// Everything a logged-in person can do to their own account.
// limiters: { upload, password } rate-limit middleware, supplied by app.js.
export default function meRoutes({ upload: uploadLimiter, password: passwordLimiter }) {
  const router = Router();
  router.use(requireAuth);

  // Sensitive changes ask for the password again, in case someone left a browser logged in.
  const confirmPassword = async (req, res, next) => {
    const { password } = await Userdata.findById(req.user._id).select('+password');
    if (!(await bcrypt.compare(req.valid.body.currentPassword, password))) {
      return res.status(403).json({ message: 'Current password is wrong' });
    }
    next();
  };
  const sensitive = (schema) => [passwordLimiter, validate({ body: schema }), confirmPassword];

  router.get('/', async (req, res) => {
    res.json(await loadProfile(req.user._id));
  });

  // PATCH /me (multipart: username?, userBio?, favoriteGames? (JSON list), avatar? / cover? files,
  // avatarUrl? / coverUrl? links, '' removes the picture)
  router.patch('/', uploadLimiter, uploadProfileImages, patchProfile);

  // PUT /me/email { email, currentPassword }
  router.put('/email', sensitive(changeEmailSchema), async (req, res) => {
    req.user.email = req.valid.body.email;
    try {
      await req.user.save();
    } catch (err) {
      if (duplicateField(err)) return res.status(409).json({ message: 'That email is already taken' });
      throw err;
    }
    await forgetResetLink(req.user._id); // it went to the old address
    res.json(await loadProfile(req.user._id));
  });

  // Makes every existing token invalid and returns a new one for this device.
  const newSession = async (user) => {
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    await forgetResetLink(user._id);
    return { token: signToken(user) };
  };

  // PUT /me/password { currentPassword, newPassword } — other devices are logged out.
  router.put('/password', sensitive(changePasswordSchema), async (req, res) => {
    req.user.password = await bcrypt.hash(req.valid.body.newPassword, 10);
    res.json(await newSession(req.user));
  });

  // POST /me/logout-others
  router.post('/logout-others', async (req, res) => {
    res.json(await newSession(req.user));
  });

  // GET /me/logins — the last sign-ins: [{ at, device }], newest first.
  router.get('/logins', async (req, res) => {
    res.set('Cache-Control', 'no-store').json({ logins: await loginsOf(req.user._id) });
  });

  // PUT /me/preferences { notify?: { teamStart?, teamResult?, gamePosts?, gameStreams? }, hideScores?, privateProfile? }
  router.put('/preferences', validate({ body: preferencesSchema }), async (req, res) => {
    const { notify, hideScores, privateProfile } = req.valid.body;
    const set = {};
    for (const [key, on] of Object.entries(notify ?? {})) if (on !== undefined) set[`notify.${key}`] = on;
    if (hideScores !== undefined) set.hideScores = hideScores;
    if (privateProfile !== undefined) set.privateProfile = privateProfile;
    await Userdata.updateOne({ _id: req.user._id }, { $set: set });
    res.json(await loadProfile(req.user._id));
  });

  // GET /me/export — everything kept about the account, as a file to download.
  router.get('/export', async (req, res) => {
    const name = req.user.username.replace(/[^\w.-]+/g, '-');
    res
      .set('Cache-Control', 'no-store')
      .set('Content-Disposition', `attachment; filename="gamingweb-${name}.json"`)
      .json(await exportData(req.user._id));
  });

  // DELETE /me { currentPassword }
  router.delete('/', sensitive(deleteAccountSchema), async (req, res) => {
    if (req.user.usertype === 'admin') {
      return res.status(409).json({ message: 'Admin accounts cannot be deleted. Ask another admin to make you a member first.' });
    }
    await deleteAccount(req.user);
    res.status(204).end();
  });

  return router;
}
