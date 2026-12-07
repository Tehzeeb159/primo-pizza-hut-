import { Router } from 'express';
import Settings from '../models/Settings.js';
import { badRequest, bool, text } from '../lib/validate.js';

const router = Router();

router.get('/', async (req, res) => res.json({ settings: await Settings.get() }));

router.put('/', async (req, res) => {
  const b = req.body || {};
  const s = await Settings.get();
  s.restaurantName = text(b.restaurantName, 'Restaurant name', { max: 80 });
  s.address = text(b.address, 'Address', { max: 200, required: false });
  s.phone = text(b.phone, 'Phone', { max: 60, required: false });
  s.receiptFooter = text(b.receiptFooter, 'Receipt message', { max: 200, required: false });
  s.membershipEnabled = bool(b.membershipEnabled);

  if (!Array.isArray(b.paymentMethods) || b.paymentMethods.length === 0) throw badRequest('Keep at least one payment method');
  const seen = new Set();
  const methods = b.paymentMethods.map((m, i) => {
    const label = text(m.label, `Payment method ${i + 1}`, { max: 40 });
    const key = (m.key || label).toString().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);
    if (!key || seen.has(key)) throw badRequest(`Payment method "${label}" is listed twice`);
    seen.add(key);
    return { key, label, active: bool(m.active) };
  });
  if (!methods.some((m) => m.active)) throw badRequest('At least one payment method must be active');
  s.paymentMethods = methods;
  await s.save();
  res.json({ settings: s });
});

export default router;
