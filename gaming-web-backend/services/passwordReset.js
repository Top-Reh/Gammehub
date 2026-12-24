// "Forgot password": a link by email that works once, for an hour.
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import Userdata from '../models/Userdata.js';
import { sendMail } from './mail.js';
import { forgetPhones } from './push.js';
import { siteUrl } from './site.js';

const VALID_FOR = 60 * 60 * 1000;
const SEND_AGAIN_AFTER = 5 * 60 * 1000; // so nobody can flood someone's inbox

// The database only holds this, so a copy of it can't be used to open anyone's account.
const hashOf = (secret) => createHash('sha256').update(secret).digest('hex');


// Does nothing when no account uses the address, or when it just got a link.
export async function sendResetLink(email) {
  const secret = randomBytes(32).toString('base64url');
  const hash = hashOf(secret);
  const now = Date.now();
  const user = await Userdata.findOneAndUpdate(
    {
      email,
      bot: { $ne: true },
      banned: { $ne: true },
      $or: [{ 'passwordReset.sentAt': null }, { 'passwordReset.sentAt': { $lte: new Date(now - SEND_AGAIN_AFTER) } }]
    },
    { passwordReset: { hash, expires: new Date(now + VALID_FOR), sentAt: new Date(now) } }
  );
  if (!user) return;
  try {
    await sendMail({
      to: user.email,
      subject: 'Choose a new password for GamingWeb',
      // The secret comes after "#", which browsers never send to a server.
      text: `Hi ${user.username},

Someone asked for a new password for your GamingWeb account. To choose one, open this link:

${siteUrl()}/reset-password#${secret}

It works once, for one hour. If it wasn't you, ignore this email: nothing changes.

GamingWeb`
    });
  } catch (error) {
    await forgetResetLink(user._id); // it never arrived, so they may ask again right away
    throw error;
  }
}

// Sets the password and logs out every device. Returns false when the link is wrong, used or too old.
export async function resetPassword(secret, password) {
  const link = { 'passwordReset.hash': hashOf(secret), 'passwordReset.expires': { $gt: new Date() }, banned: { $ne: true } };
  const found = await Userdata.exists(link);
  if (!found) return false;
  const { modifiedCount } = await Userdata.updateOne(link, {
    $set: { password: await bcrypt.hash(password, 10) },
    $inc: { tokenVersion: 1 },
    $unset: { passwordReset: 1 }
  });
  // Someone else may have had the account: their phones stop getting its notifications.
  if (modifiedCount) await forgetPhones(found._id);
  return modifiedCount > 0;
}

// Call when the password or email changed: an older link must stop working.
export const forgetResetLink = (_id) => Userdata.updateOne({ _id }, { $unset: { passwordReset: 1 } });
