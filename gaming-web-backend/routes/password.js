import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { mailIsOn } from '../services/mail.js';
import { resetPassword, sendResetLink } from '../services/passwordReset.js';
import { forgotPasswordSchema, resetPasswordSchema } from '../validation/schemas.js';

// "Forgot password", for people who are not logged in.
// limiters: { forgot, password } rate-limit middleware, supplied by app.js.
export default function passwordRoutes({ forgot: forgotLimiter, password: passwordLimiter }) {
  const router = Router();

  // GET /password — whether the site can send a link, so the login page knows if it can offer it.
  router.get('/', (req, res) => {
    res.json({ byEmail: mailIsOn() });
  });

  // POST /password/forgot { email }
  router.post('/forgot', forgotLimiter, validate({ body: forgotPasswordSchema }), (req, res) => {
    if (!mailIsOn()) return res.status(503).json({ message: 'This site cannot send emails yet' });
    // Not awaited, and the same answer for everyone: neither the text nor the time it takes
    // tells whether an account uses this address.
    sendResetLink(req.valid.body.email).catch((error) => console.error('Could not send a password email:', error.message));
    res.status(202).json({ message: 'If an account uses this address, a link is on its way.' });
  });

  // POST /password/reset { token, password }
  router.post('/reset', passwordLimiter, validate({ body: resetPasswordSchema }), async (req, res) => {
    if (!(await resetPassword(req.valid.body.token, req.valid.body.password))) {
      return res.status(400).json({ message: 'This link no longer works. Please ask for a new one.' });
    }
    res.status(204).end();
  });

  return router;
}
