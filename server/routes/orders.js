import { Router } from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import Category from '../models/Category.js';
import Settings from '../models/Settings.js';
import { nextSeq } from '../models/Counter.js';
import { adminOnly } from '../middleware/auth.js';
import { badRequest, HttpError, integer, money, oneOf, text } from '../lib/validate.js';
import { isDateString, karachiDate, karachiHour } from '../lib/time.js';
import { ORDER_TYPES } from '../lib/constants.js';

// Accepts numbers like 0300 1234567, 0300-1234567 or +92 300 1234567. Stored without spaces or dashes.
function phoneNumber(value) {
  const raw = text(value, 'Customer phone number', { max: 20 });
  const cleaned = raw.replace(/[\s-]/g, '');
  if (!/^\+?\d{10,13}$/.test(cleaned)) throw badRequest('Enter a valid customer phone number, e.g. 0300 1234567');
  return cleaned;
}

const router = Router();

router.post('/', async (req, res) => {
  const b = req.body || {};
  const clientRequestId = text(b.clientRequestId, 'Request id', { max: 64 });
  if (clientRequestId.length < 8) throw badRequest('Invalid request id');

  // Same request sent twice (double click, slow network retry)? Return the order already saved.
  const existing = await Order.findOne({ clientRequestId });
  if (existing) return res.json({ order: existing, duplicate: true });

  const settings = await Settings.get();
  const pricing = oneOf(b.pricing || 'regular', 'Pricing', ['regular', 'member']);
  if (pricing === 'member' && !settings.membershipEnabled) throw badRequest('Membership pricing is turned off');
  const activeMethods = settings.paymentMethods.filter((m) => m.active).map((m) => m.key);
  const paymentMethod = oneOf(b.paymentMethod, 'Payment method', activeMethods);
  const orderType = oneOf(b.orderType || 'service', 'Order type', ORDER_TYPES);
  const isDelivery = orderType === 'delivery';
  const customerPhone = isDelivery ? phoneNumber(b.customerPhone) : '';
  const deliveryAddress = isDelivery ? text(b.deliveryAddress, 'Delivery address', { max: 200, required: false }) : '';

  if (!Array.isArray(b.items) || b.items.length === 0) throw badRequest('Add at least one item to the order');
  if (b.items.length > 100) throw badRequest('Too many lines in one order');

  const ids = b.items.map((l) => l.menuItemId);
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw badRequest('Invalid item in order');
  const menuItems = await MenuItem.find({ _id: { $in: ids }, active: true }).lean();
  const byId = new Map(menuItems.map((m) => [String(m._id), m]));
  const categories = new Map((await Category.find().lean()).map((c) => [String(c._id), c.name]));

  // Prices always come from the database, never from the browser.
  const items = b.items.map((line) => {
    const item = byId.get(String(line.menuItemId));
    if (!item) throw badRequest('An item in this order is no longer on the menu. Please refresh.');
    const variant = item.variants.find((v) => String(v._id) === String(line.variantId));
    if (!variant) throw badRequest(`Choose a size for ${item.name}`);
    const qty = integer(line.qty, `Quantity of ${item.name}`, { min: 1, max: 999 });
    // Items without a membership price always use their normal menu price.
    const useMember = pricing === 'member' && variant.memberPrice !== null && variant.memberPrice !== undefined;
    const unitPrice = useMember ? variant.memberPrice : variant.price;
    return {
      menuItem: item._id,
      variantId: variant._id,
      name: item.name,
      categoryName: categories.get(String(item.category)) || '',
      size: variant.label,
      pricing: useMember ? 'member' : 'regular',
      unitPrice,
      unitCost: variant.cost ?? null,
      qty,
      lineTotal: Math.round(unitPrice * qty * 100) / 100,
    };
  });

  const subtotal = items.reduce((s, l) => s + l.lineTotal, 0);
  const discountType = oneOf(b.discountType || 'amount', 'Discount type', ['amount', 'percent']);
  const discountValue = money(b.discountValue || 0, 'Discount');
  if (discountType === 'percent' && discountValue > 100) throw badRequest('Discount cannot be more than 100%');
  const discount = Math.round(discountType === 'percent' ? (subtotal * discountValue) / 100 : discountValue);
  if (discount > subtotal) throw badRequest('Discount cannot be more than the bill');

  const now = new Date();
  const businessDate = karachiDate(now);
  const seq = await nextSeq(`order-${businessDate}`);
  const orderNo = `PPH-${businessDate.replaceAll('-', '').slice(2)}-${String(seq).padStart(3, '0')}`;

  try {
    const order = await Order.create({
      orderNo, clientRequestId, businessDate, hour: karachiHour(now), items, pricing,
      subtotal, discountType, discountValue, discount, total: subtotal - discount, paymentMethod,
      orderType, customerPhone, deliveryAddress,
      note: text(b.note, 'Note', { max: 200, required: false }),
      cashier: req.user._id, cashierName: req.user.name,
    });
    res.status(201).json({ order });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.clientRequestId) {
      return res.json({ order: await Order.findOne({ clientRequestId }), duplicate: true });
    }
    throw err;
  }
});

router.get('/', async (req, res) => {
  const date = req.query.date || karachiDate();
  if (!isDateString(date)) throw badRequest('Invalid date');
  const filter = { businessDate: date };
  if (req.query.status) filter.status = oneOf(req.query.status, 'Status', ['completed', 'cancelled']);
  if (req.query.type) filter.orderType = oneOf(req.query.type, 'Order type', ORDER_TYPES);
  if (req.query.q) {
    // Search by order number, or by the customer's phone number (spaces and dashes ignored).
    const q = String(req.query.q).replace(/[^A-Za-z0-9-]/g, '');
    const digits = q.replace(/\D/g, '');
    filter.$or = [{ orderNo: { $regex: q, $options: 'i' } }];
    if (digits.length >= 3) filter.$or.push({ customerPhone: { $regex: digits } });
  }
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  res.json({ orders });
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid id');
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json({ order });
});

router.post('/:id/cancel', adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid id');
  const reason = text(req.body?.reason, 'Reason', { max: 200 });
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: 'completed' },
    { status: 'cancelled', cancelReason: reason, cancelledAt: new Date() },
    { new: true }
  );
  if (!order) throw badRequest('Order not found or already cancelled');
  res.json({ order });
});

export default router;
