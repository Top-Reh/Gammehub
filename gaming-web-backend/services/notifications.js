import { VISIBLE } from '../models/Match.js';
import Notification from '../models/Notification.js';
import Userdata from '../models/Userdata.js';
import { endForgottenStreams } from './freshness.js';
import { ownerId } from './official.js';

const LIST_SIZE = 50;
const MATCH_NEWS_DAYS = 3;
const ABOUT_PEOPLE = ['follow', 'request', 'approved', 'declined']; // not about a post or stream

// A failed notification must never fail the post, comment or stream it is about.
const quietly = (fn) => async (...args) => {
  try {
    await fn(...args);
  } catch (error) {
    if (error.code !== 11000) console.error('Could not update notifications:', error.message); // 11000: already notified
  }
};

// Creates the notification, or moves an existing one with the same key back to the top as unread.
const put = ({ recipient, key, ...fields }) =>
  Notification.updateOne({ recipient, key }, { $set: { ...fields, read: false, createdAt: new Date() } }, { upsert: true });

const notifyFollowers = async (author, fields) => {
  if (!author) return; // old sample content has no account behind it
  const followers = await Userdata.find({ following: author }, '_id').lean();
  if (followers.length === 0) return;
  await Notification.insertMany(
    followers.map(({ _id }) => ({ ...fields, recipient: _id, actor: author })),
    { ordered: false }
  );
};

// --- to followers
export const notifyPost = quietly((post) =>
  notifyFollowers(post.author, { type: 'post', key: `post:${post._id}`, post: post._id }));

export const notifyScheduled = quietly((stream) =>
  notifyFollowers(stream.author, { type: 'schedule', key: `schedule:${stream._id}`, stream: stream._id }));

// "Is live now" replaces "has scheduled"; a cancelled stream just loses its "has scheduled".
export const notifyStreamStatus = quietly(async (stream) => {
  await Notification.deleteMany({ stream: stream._id, type: 'schedule' });
  if (stream.status === 'live') {
    await notifyFollowers(stream.author, { type: 'live', key: `live:${stream._id}`, stream: stream._id });
  }
});

// --- to people who follow one of the teams. A match has one line, which goes back to the top, unread,
// when the match goes live and when it ends. Call it for a new match and when the status changed.
export const notifyMatch = quietly(async ({ _id, game, teamA, teamB, status, startTime }) => {
  // The result of an old match that is only added now is not news.
  if (Date.now() - new Date(startTime) > MATCH_NEWS_DAYS * 24 * 60 * 60 * 1000) return;
  const fans = await Userdata.find({ teams: { $elemMatch: { game: game ?? '', name: { $in: [teamA, teamB] } } } }, '_id').lean();
  if (fans.length === 0) return;
  await Notification.bulkWrite(
    fans.map((fan) => ({
      updateOne: {
        // Someone who already got this news has a line with this key that doesn't fit the filter,
        // so MongoDB refuses to add a second one.
        filter: { recipient: fan._id, key: `match:${_id}`, matchStatus: { $ne: status } },
        update: { $set: { type: 'match', match: _id, matchStatus: status, read: false, createdAt: new Date() } },
        upsert: true
      }
    })),
    { ordered: false }
  );
});

// --- to the author of a post
export const notifyComment = quietly(async (post, comment) => {
  if (!post.author || post.author.equals(comment.author)) return;
  await put({
    recipient: post.author,
    key: `comment:${comment._id}`,
    type: 'comment',
    actor: comment.author,
    post: post._id,
    comment: comment.comment
  });
});

// One line per post ("x and 4 others liked…"), however many people like it.
export const notifyLike = quietly(async (post, actor, liked) => {
  if (!post.author || post.author.equals(actor)) return;
  const line = { recipient: post.author, key: `like:${post._id}` };
  if (liked) {
    await put({ ...line, type: 'like', actor, post: post._id });
    return;
  }
  const others = post.likedBy.filter((id) => !id.equals(post.author));
  if (others.length === 0) await Notification.deleteOne(line);
  else await Notification.updateOne({ ...line, actor }, { actor: others.at(-1) });
});

// --- to the person followed
export const notifyFollow = quietly((recipient, actor) => put({ recipient, key: `follow:${actor}`, type: 'follow', actor }));

// --- becoming an admin
export const notifyAdminRequest = quietly(async (actor) => {
  const recipient = await ownerId();
  if (recipient) await put({ recipient, key: `request:${actor}`, type: 'request', actor });
});

export const notifyAdminDecision = quietly(async (recipient, actor, approved) => {
  await Notification.deleteMany({ key: `request:${recipient}` });
  await put({ recipient, key: 'admin-request', type: approved ? 'approved' : 'declined', actor });
});

// --- clean-up, when the thing a notification is about goes away. `where` is a MongoDB filter.
export const removeNotifications = quietly((where) => Notification.deleteMany(where));

// --- reading
export const unreadCount = (recipient) => Notification.countDocuments({ recipient, read: false });

export const listNotifications = async (recipient) => {
  await endForgottenStreams();
  const [rows, unread] = await Promise.all([
    Notification.find({ recipient })
      .sort({ createdAt: -1, _id: -1 })
      .limit(LIST_SIZE)
      .populate('actor', 'username profilePictureUrl')
      .populate('post', 'caption likedBy')
      .populate('stream', 'title status startTime')
      .populate({ path: 'match', match: VISIBLE, select: 'game teamA teamB teamALogo teamBLogo status startTime scoreA scoreB source' })
      .lean(),
    unreadCount(recipient)
  ]);

  const items = rows
    .filter((n) => (n.type === 'match' ? n.match : n.actor && (ABOUT_PEOPLE.includes(n.type) || n.post || n.stream)))
    .map(({ _id, type, read, createdAt, actor, post, stream, match, comment }) => ({
      _id,
      type,
      read,
      createdAt,
      actor,
      ...(post && { post: { _id: post._id, caption: post.caption } }),
      ...(stream && { stream }),
      ...(match && { match }),
      ...(comment && { comment }),
      // Who liked what is not public, so only a number is sent.
      ...(type === 'like' && {
        others: (post.likedBy ?? []).filter((id) => !id.equals(recipient) && !id.equals(actor._id)).length
      })
    }));
  return { items, unread, newest: rows[0]?.createdAt ?? null };
};

// Marks everything up to `upTo` as read, so something that arrived since then stays unread.
export const markRead = (recipient, upTo) =>
  Notification.updateMany({ recipient, read: false, createdAt: { $lte: upTo } }, { read: true });
