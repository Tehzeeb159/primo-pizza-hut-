// All business dates use Pakistan time (Asia/Karachi, UTC+5, no daylight saving).
export const TZ = 'Asia/Karachi';

const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' });

/** "YYYY-MM-DD" in Pakistan time */
export const karachiDate = (d = new Date()) => dateFmt.format(d);
/** 0-23 hour in Pakistan time */
export const karachiHour = (d = new Date()) => Number(hourFmt.format(d));

export function isDateString(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(s, n) {
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Date range for a report period ending on / containing `date`. */
export function rangeFor(period, date) {
  if (period === 'weekly') return { from: addDays(date, -6), to: date };
  if (period === 'monthly') {
    const [y, m] = date.split('-').map(Number);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const mm = String(m).padStart(2, '0');
    return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
  }
  return { from: date, to: date };
}

export function daysBetween(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
