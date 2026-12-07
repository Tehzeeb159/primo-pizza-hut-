import { fmtDate, hourLabel } from '../format.js';

export function periodLabel(r) {
  if (r.period === 'daily') return fmtDate(r.range.from, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (r.period === 'monthly') return fmtDate(r.range.from, { month: 'long', year: 'numeric' });
  return `${fmtDate(r.range.from, { day: 'numeric', month: 'short' })} – ${fmtDate(r.range.to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function chartPoints(r) {
  return r.chart.points.map((p) => ({
    label: r.chart.type === 'hourly' ? hourLabel(p.key) : fmtDate(p.key, r.period === 'monthly' ? { day: 'numeric' } : { weekday: 'short', day: 'numeric' }),
    value: p.value,
  }));
}
