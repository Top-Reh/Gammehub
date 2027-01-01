import { Router } from 'express';
import Post from '../models/Post.js';
import Report from '../models/Report.js';
import Userdata from '../models/Userdata.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reportSchema } from '../validation/schemas.js';

const THANKS = 'Thank you. The GamingWeb team will look at it.';

// Reporting a comment or a person (a scam, spam, being rude), or a problem with the site. The team sees
// reports on the dashboard (routes/admin.js). limiter: rate-limit middleware, supplied by app.js.
export default function reportRoutes({ limiter }) {
  const router = Router();

  // POST /reports { kind: 'comment', post, comment, reason, message? } | { kind: 'user', user, reason, message? }
  //              | { kind: 'problem', message, page? }
  router.post('/', requireAuth, limiter, validate({ body: reportSchema }), async (req, res) => {
    const body = req.valid.body;
    const report = { reporter: req.user._id, kind: body.kind, reason: body.reason, message: body.message ?? '' };

    if (body.kind === 'comment') {
      const post = await Post.findById(body.post, 'comments');
      const comment = post?.comments.id(body.comment);
      if (!comment) return res.status(404).json({ message: 'Comment not found' });
      if (comment.author?.equals(req.user._id)) return res.status(400).json({ message: "You can't report your own comment" });
      Object.assign(report, { post: post._id, comment: comment._id, user: comment.author, text: comment.comment });
    } else if (body.kind === 'user') {
      const user = await Userdata.findById(body.user, 'username bot');
      if (!user) return res.status(404).json({ message: 'User not found' });
      if (user._id.equals(req.user._id)) return res.status(400).json({ message: "You can't report yourself" });
      if (user.bot) return res.status(400).json({ message: 'Game pages are run by the GamingWeb team. Use "Report a problem" in Settings instead.' });
      Object.assign(report, { user: user._id, text: user.username });
    } else {
      report.page = body.page;
    }

    // Reporting the same thing twice updates the first report instead of adding another.
    if (body.kind !== 'problem') {
      const same = { reporter: req.user._id, kind: body.kind, status: 'open', ...(body.kind === 'comment' ? { comment: report.comment } : { user: report.user }) };
      const { matchedCount } = await Report.updateOne(same, { $set: { reason: report.reason, message: report.message } });
      if (matchedCount) return res.json({ message: THANKS });
    }
    await Report.create(report);
    res.status(201).json({ message: THANKS });
  });

  return router;
}
