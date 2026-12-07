import { Router } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { ROLES } from '../lib/constants.js';
import { badRequest, bool, HttpError, oneOf, text } from '../lib/validate.js';

const router = Router();

function password(value) {
  const p = text(value, 'Password', { max: 100 });
  if (p.length < 6) throw badRequest('Password must be at least 6 characters');
  return p;
}

router.get('/', async (req, res) => {
  const users = await User.find().sort({ role: 1, name: 1 });
  res.json({ users: users.map((u) => u.toSafe()) });
});

router.post('/', async (req, res) => {
  const b = req.body || {};
  const username = text(b.username, 'Username', { max: 40 }).toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw badRequest('Username: 3-40 letters, numbers, dot, dash or underscore');
  if (await User.exists({ username })) throw badRequest('This username is already taken');
  const user = await User.create({
    name: text(b.name, 'Name', { max: 60 }),
    username,
    role: oneOf(b.role, 'Role', ROLES),
    passwordHash: await bcrypt.hash(password(b.password), 10),
  });
  res.status(201).json({ user: user.toSafe() });
});

router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid id');
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  const b = req.body || {};
  const isSelf = String(user._id) === String(req.user._id);

  if (b.name !== undefined) user.name = text(b.name, 'Name', { max: 60 });
  if (b.role !== undefined) user.role = oneOf(b.role, 'Role', ROLES);
  if (b.active !== undefined) user.active = bool(b.active);
  if (b.password) user.passwordHash = await bcrypt.hash(password(b.password), 10);

  if (isSelf && (user.role !== 'admin' || !user.active)) throw badRequest('You cannot remove your own admin access');
  if (user.role !== 'admin' || !user.active) {
    const otherAdmins = await User.countDocuments({ role: 'admin', active: true, _id: { $ne: user._id } });
    if (otherAdmins === 0) throw badRequest('There must be at least one active admin');
  }
  await user.save();
  res.json({ user: user.toSafe() });
});

export default router;
