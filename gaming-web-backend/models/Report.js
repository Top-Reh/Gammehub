import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// Someone telling the GamingWeb team about a comment or a person (a scam, spam, being rude), or about a
// problem with the site. The team sees them on the dashboard (GET /admin/reports).
const reportSchema = new mongoose.Schema(
  {
    reporter: { type: ObjectId, ref: 'Userdata', required: true },
    kind: { type: String, enum: ['comment', 'user', 'problem'], required: true },
    reason: { type: String, enum: ['scam', 'spam', 'rude', 'other'] },
    message: { type: String, default: '' },
    // What was reported. `text` keeps the comment (or the person's name) as it was, in case it changes or goes.
    post: { type: ObjectId, ref: 'Post' },
    comment: ObjectId,
    user: { type: ObjectId, ref: 'Userdata' },
    text: String,
    page: String, // a problem: the page they were on
    status: { type: String, enum: ['open', 'done'], default: 'open' }
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
