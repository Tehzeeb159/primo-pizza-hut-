import { Router } from 'express';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import MenuItem from '../models/MenuItem.js';
import { adminOnly } from '../middleware/auth.js';
import { badRequest, bool, HttpError, integer, money, text } from '../lib/validate.js';
import { FOOD_IMAGES } from '../lib/constants.js';

const IMAGE_KEYS = new Set(FOOD_IMAGES.map((i) => i.key));

const router = Router();

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw badRequest('Invalid id');
  return id;
};

router.get('/', async (req, res) => {
  const [categories, items] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    MenuItem.find().sort({ sortOrder: 1, name: 1 }).lean(),
  ]);
  res.json({ categories, items, images: FOOD_IMAGES });
});

// ---------- Categories (admin) ----------
function readCategory(body) {
  return {
    name: text(body.name, 'Category name', { max: 60 }),
    sortOrder: body.sortOrder === undefined ? 0 : integer(body.sortOrder, 'Sort order', { min: 0, max: 9999 }),
    active: body.active === undefined ? true : bool(body.active),
  };
}

router.post('/categories', adminOnly, async (req, res) => {
  const data = readCategory(req.body);
  if (await Category.exists({ name: data.name })) throw badRequest('A category with this name already exists');
  res.status(201).json({ category: await Category.create(data) });
});

router.put('/categories/:id', adminOnly, async (req, res) => {
  const data = readCategory(req.body);
  if (await Category.exists({ name: data.name, _id: { $ne: req.params.id } })) throw badRequest('A category with this name already exists');
  const category = await Category.findByIdAndUpdate(checkId(req.params.id), data, { new: true, runValidators: true });
  if (!category) throw new HttpError(404, 'Category not found');
  res.json({ category });
});

router.delete('/categories/:id', adminOnly, async (req, res) => {
  checkId(req.params.id);
  if (await MenuItem.exists({ category: req.params.id })) throw badRequest('Move or delete the items in this category first');
  await Category.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// ---------- Menu items (admin) ----------
function readImage(value) {
  if (value === undefined || value === null || value === '') return '';
  if (!IMAGE_KEYS.has(value)) throw badRequest('Choose a valid picture');
  return value;
}

async function readItem(body) {
  const category = checkId(body.category);
  if (!(await Category.exists({ _id: category }))) throw badRequest('Choose a valid category');
  if (!Array.isArray(body.variants) || body.variants.length === 0) throw badRequest('Add at least one size / price');
  if (body.variants.length > 10) throw badRequest('At most 10 sizes per item');
  const labels = new Set();
  const variants = body.variants.map((v, i) => {
    const label = text(v.label || 'Regular', `Size ${i + 1} name`, { max: 40 });
    if (labels.has(label.toLowerCase())) throw badRequest(`Size "${label}" is listed twice`);
    labels.add(label.toLowerCase());
    const out = {
      label,
      price: money(v.price, `${label} price`),
      memberPrice: money(v.memberPrice, `${label} membership price`, { allowNull: true }),
      cost: money(v.cost, `${label} cost`, { allowNull: true }),
    };
    if (v._id && mongoose.isValidObjectId(v._id)) out._id = v._id; // keep the same id so cost lookups still match
    return out;
  });
  return {
    name: text(body.name, 'Item name', { max: 80 }),
    category,
    description: text(body.description, 'Description', { max: 300, required: false }),
    image: readImage(body.image),
    variants,
    active: body.active === undefined ? true : bool(body.active),
    sortOrder: body.sortOrder === undefined ? 0 : integer(body.sortOrder, 'Sort order', { min: 0, max: 9999 }),
  };
}

router.post('/items', adminOnly, async (req, res) => {
  res.status(201).json({ item: await MenuItem.create(await readItem(req.body)) });
});

router.put('/items/:id', adminOnly, async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(checkId(req.params.id), await readItem(req.body), { new: true, runValidators: true });
  if (!item) throw new HttpError(404, 'Item not found');
  res.json({ item });
});

router.delete('/items/:id', adminOnly, async (req, res) => {
  await MenuItem.findByIdAndDelete(checkId(req.params.id));
  res.json({ ok: true });
});

export default router;
