export const TZ = 'Asia/Karachi';

export function pkr(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const sign = n < 0 ? '-' : '';
  return `${sign}Rs ${Math.abs(Math.round(n)).toLocaleString('en-PK')}`;
}

export const todayPK = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export const fmtTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-PK', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });

export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-PK', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export function fmtDate(ymd, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-PK', { timeZone: 'UTC', ...opts });
}

export function addDays(ymd, n) {
  const d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function hourLabel(h) {
  const suffix = h < 12 ? 'am' : 'pm';
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`;
}

export function newRequestId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}
