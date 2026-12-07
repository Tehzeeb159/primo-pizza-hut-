import { addDays, todayPK } from '../format.js';
import Icon from './Icon.jsx';

const PERIODS = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

/** Date selector with previous / next day buttons. Optional Daily/Weekly/Monthly switch. */
export default function DatePicker({ date, onDate, period, onPeriod }) {
  const today = todayPK();
  const step = period === 'monthly' ? 'month' : period === 'weekly' ? 7 : 1;
  const move = (dir) => {
    if (step === 'month') {
      const [y, m] = date.split('-').map(Number);
      const d = new Date(Date.UTC(y, m - 1 + dir, 1));
      const next = d.toISOString().slice(0, 10);
      onDate(next > today ? today : next);
    } else {
      const next = addDays(date, dir * step);
      onDate(next > today ? today : next);
    }
  };

  return (
    <div className="date-picker">
      {onPeriod && (
        <div className="segmented">
          {PERIODS.map((p) => (
            <button key={p.key} className={period === p.key ? 'active' : ''} onClick={() => onPeriod(p.key)}>{p.label}</button>
          ))}
        </div>
      )}
      <div className="date-row">
        <button className="icon-btn bordered" onClick={() => move(-1)} aria-label="Previous"><Icon name="chevronLeft" /></button>
        <input type="date" value={date} max={today} onChange={(e) => e.target.value && onDate(e.target.value)} />
        <button className="icon-btn bordered" onClick={() => move(1)} disabled={date >= today} aria-label="Next"><Icon name="chevronRight" /></button>
        {date !== today && <button className="btn btn-light" onClick={() => onDate(today)}>Today</button>}
      </div>
    </div>
  );
}
