import Order from '../models/Order.js';
import Expense from '../models/Expense.js';
import MenuItem from '../models/MenuItem.js';
import Settings from '../models/Settings.js';
import { EXPENSE_CATEGORIES } from './constants.js';
import { daysBetween } from './time.js';

const round = (n) => Math.round(n * 100) / 100;

/**
 * Business report for a date range (inclusive, YYYY-MM-DD, Pakistan time).
 *
 *   Total Sales        = sum of completed order totals (after discount)
 *   Cost of Goods Sold = sum of (cost price x quantity) for every item sold
 *   Gross Profit       = Total Sales - COGS
 *   Net Profit         = Total Sales - COGS - Operating Expenses
 *
 * Cost price comes from the order (saved at the time of sale). If it was not entered
 * then, today's cost from the menu is used. If there is still no cost, the profit
 * is marked incomplete instead of showing a misleading number.
 */
export async function buildReport(from, to) {
  const [orders, expenses, menuItems, settings] = await Promise.all([
    Order.find({ businessDate: { $gte: from, $lte: to } }).sort({ createdAt: -1 }).lean(),
    Expense.find({ date: { $gte: from, $lte: to } }).sort({ createdAt: -1 }).lean(),
    MenuItem.find({}, { variants: 1 }).lean(),
    Settings.get(),
  ]);

  const currentCost = new Map();
  for (const item of menuItems) for (const v of item.variants) currentCost.set(String(v._id), v.cost);

  const completed = orders.filter((o) => o.status === 'completed');
  let sales = 0, grossSales = 0, discounts = 0, cogs = 0, itemsSold = 0;
  const missing = new Map();
  const best = new Map();
  const pay = new Map();
  const isSingleDay = from === to;
  const buckets = new Map(
    isSingleDay
      ? Array.from({ length: 24 }, (_, h) => [h, 0])
      : daysBetween(from, to).map((d) => [d, 0])
  );

  for (const o of completed) {
    sales += o.total;
    grossSales += o.subtotal;
    discounts += o.discount;
    const bucketKey = isSingleDay ? o.hour : o.businessDate;
    buckets.set(bucketKey, (buckets.get(bucketKey) || 0) + o.total);

    const p = pay.get(o.paymentMethod) || { count: 0, amount: 0 };
    p.count += 1;
    p.amount += o.total;
    pay.set(o.paymentMethod, p);

    for (const line of o.items) {
      itemsSold += line.qty;
      const label = line.size && line.size !== 'Regular' ? `${line.name} (${line.size})` : line.name;
      const b = best.get(label) || { name: label, qty: 0, revenue: 0 };
      b.qty += line.qty;
      b.revenue += line.lineTotal;
      best.set(label, b);

      const cost = line.unitCost ?? currentCost.get(String(line.variantId)) ?? null;
      if (cost === null) {
        const m = missing.get(label) || { name: label, qty: 0 };
        m.qty += line.qty;
        missing.set(label, m);
      } else {
        cogs += cost * line.qty;
      }
    }
  }

  const expensesTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const expensesByCategory = EXPENSE_CATEGORIES.map((c) => ({
    key: c.key,
    label: c.label,
    amount: round(expenses.filter((e) => e.category === c.key).reduce((s, e) => s + e.amount, 0)),
  })).filter((c) => c.amount > 0);

  const methodLabel = new Map(settings.paymentMethods.map((m) => [m.key, m.label]));
  const missingCost = [...missing.values()].sort((a, b) => b.qty - a.qty);
  const costComplete = missingCost.length === 0;
  const grossProfit = sales - cogs;
  const netProfit = grossProfit - expensesTotal;

  return {
    range: { from, to },
    totals: {
      orders: completed.length,
      cancelledOrders: orders.length - completed.length,
      itemsSold,
      grossSales: round(grossSales),
      discounts: round(discounts),
      sales: round(sales),
      averageOrder: completed.length ? round(sales / completed.length) : 0,
      cogs: round(cogs),
      expenses: round(expensesTotal),
      costComplete,
      // Profit numbers are only trustworthy when every sold item has a cost price.
      grossProfit: costComplete ? round(grossProfit) : null,
      netProfit: costComplete ? round(netProfit) : null,
      // Without product costs we still know this for sure: sales minus expenses is the best case.
      salesMinusExpenses: round(sales - expensesTotal),
    },
    missingCost,
    chart: {
      type: isSingleDay ? 'hourly' : 'daily',
      points: [...buckets.entries()].map(([k, v]) => ({ key: k, value: round(v) })),
    },
    bestSellers: [...best.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 10),
    payments: settings.paymentMethods
      .map((m) => m.key)
      .concat([...pay.keys()].filter((k) => !methodLabel.has(k)))
      .map((key) => ({ key, label: methodLabel.get(key) || key, count: pay.get(key)?.count || 0, amount: round(pay.get(key)?.amount || 0) })),
    expensesByCategory,
    recentOrders: orders.slice(0, 10).map((o) => ({
      _id: o._id, orderNo: o.orderNo, createdAt: o.createdAt, total: o.total, status: o.status,
      paymentMethod: o.paymentMethod, itemCount: o.items.reduce((s, l) => s + l.qty, 0),
    })),
    recentExpenses: expenses.slice(0, 10).map((e) => ({ _id: e._id, title: e.title, amount: e.amount, createdAt: e.createdAt })),
  };
}
