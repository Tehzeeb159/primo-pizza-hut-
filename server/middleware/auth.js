import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../lib/validate.js';

export const COOKIE = 'pph_token';

export function issueToken(res, user) {
  const token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 12 * 60 * 60 * 1000,
  });
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return next(new HttpError(401, 'Please log in'));
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user || !user.active) return next(new HttpError(401, 'Please log in'));
    req.user = user;
    next();
  } catch {
    next(new HttpError(401, 'Session expired, please log in again'));
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have permission for this'));

export const adminOnly = requireRole('admin');
