import { Router } from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import { EXPENSE_CATEGORIES } from '../lib/constants.js';
import { badRequest, HttpError, money, oneOf, text } from '../lib/validate.js';
import { isDateString, karachiDate } from '../lib/time.js';

const router = Router();
const keys = EXPENSE_CATEGORIES.map((c) => c.key);

function readExpense(body) {
  const category = oneOf(body.category, 'Expense type', keys);
  const date = body.date || karachiDate();
  if (!isDateString(date)) throw badRequest('Invalid date');
  const amount = money(body.amount, 'Amount', { max: 10000000 });
  if (amount <= 0) throw badRequest('Amount must be more than 0');
  return {
    category,
    title: text(body.title, 'Expense name', { max: 80, required: false }) || EXPENSE_CATEGORIES.find((c) => c.key === category).label,
    amount,
    date,
    description: text(body.description, 'Description', { max: 300, required: false }),
  };
}

router.get('/', async (req, res) => {
  const date = req.query.date || karachiDate();
  if (!isDateString(date)) throw badRequest('Invalid date');
  const expenses = await Expense.find({ date }).sort({ createdAt: -1 }).lean();
  res.json({ expenses, total: expenses.reduce((s, e) => s + e.amount, 0), categories: EXPENSE_CATEGORIES });
});

router.post('/', async (req, res) => {
  const expense = await Expense.create({ ...readExpense(req.body), createdBy: req.user._id });
  res.status(201).json({ expense });
});

router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid id');
  const expense = await Expense.findByIdAndUpdate(req.params.id, readExpense(req.body), { new: true, runValidators: true });
  if (!expense) throw new HttpError(404, 'Expense not found');
  res.json({ expense });
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid id');
  await Expense.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
