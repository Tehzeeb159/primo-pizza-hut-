import { Router } from 'express';
import { buildReport } from '../lib/report.js';
import { badRequest, oneOf } from '../lib/validate.js';
import { isDateString, karachiDate, rangeFor } from '../lib/time.js';

const router = Router();

// GET /api/reports/summary?period=daily|weekly|monthly&date=YYYY-MM-DD
router.get('/summary', async (req, res) => {
  const period = oneOf(req.query.period || 'daily', 'Period', ['daily', 'weekly', 'monthly']);
  const date = req.query.date || karachiDate();
  if (!isDateString(date)) throw badRequest('Invalid date');
  const { from, to } = rangeFor(period, date);
  const report = await buildReport(from, to);
  res.json({ period, date, today: karachiDate(), ...report });
});

export default router;
