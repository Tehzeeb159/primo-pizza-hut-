import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import Settings from '../models/Settings.js';
import { COOKIE, issueToken, requireAuth } from '../middleware/auth.js';
import { HttpError, text } from '../lib/validate.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { error: 'Too many login attempts. Try again in 15 minutes.' } });

router.post('/login', loginLimiter, async (req, res) => {
  const username = text(req.body.username, 'Username', { max: 40 }).toLowerCase();
  const password = text(req.body.password, 'Password', { max: 100 });
  const user = await User.findOne({ username });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong username or password');
  }
  issueToken(res, user);
  res.json({ user: user.toSafe() });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const s = await Settings.get();
  res.json({
    user: req.user.toSafe(),
    settings: {
      restaurantName: s.restaurantName, address: s.address, phone: s.phone, receiptFooter: s.receiptFooter,
      membershipEnabled: s.membershipEnabled, paymentMethods: s.paymentMethods,
    },
  });
});

export default router;
