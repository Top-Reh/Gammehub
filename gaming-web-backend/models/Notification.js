import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const KEEP_DAYS = 30;

// One line in someone's notification list. Names, titles and live/ended status are
// looked up when the list is read, so they are always current.
const notificationSchema = new mongoose.Schema({
  recipient: { type: ObjectId, ref: 'Userdata', required: true },
  actor: { type: ObjectId, ref: 'Userdata', required() { return this.type !== 'match'; } }, // who did it
  type: { type: String, enum: ['live', 'schedule', 'post', 'comment', 'like', 'follow', 'request', 'approved', 'declined', 'match'], required: true },
  // What it is about, e.g. "live:<stream id>". Unique per person, so nothing is announced twice.
  key: { type: String, required: true },
  post: { type: ObjectId, ref: 'Post' },
  stream: { type: ObjectId, ref: 'Stream' },
  match: { type: ObjectId, ref: 'Match' },
  matchStatus: String, // the last news sent about the match: it was planned, is live or has finished
  comment: String,
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

notificationSchema.index({ recipient: 1, key: 1 }, { unique: true });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ post: 1 });
notificationSchema.index({ stream: 1 });
notificationSchema.index({ match: 1 });
notificationSchema.index({ actor: 1 });
// MongoDB removes old ones by itself.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 60 * 60 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
