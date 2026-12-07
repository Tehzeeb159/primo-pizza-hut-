import { pkr } from '../format.js';

/** Very simple bar chart (no library). points: [{ label, value }] */
export default function BarChart({ points, emptyText = 'No sales yet' }) {
  const max = Math.max(...points.map((p) => p.value), 0);
  if (max === 0) return <div className="empty">{emptyText}</div>;
  const labelEvery = points.length > 16 ? Math.ceil(points.length / 12) : 1;
  return (
    <div className="bar-chart" role="img" aria-label="Sales chart">
      {points.map((p, i) => (
        <div className="bar-col" key={p.label} title={`${p.label}: ${pkr(p.value)}`}>
          <div className="bar-track">
            <div className="bar" style={{ height: `${(p.value / max) * 100}%` }} />
          </div>
          <div className="bar-label">{i % labelEvery === 0 ? p.label : ''}</div>
        </div>
      ))}
    </div>
  );
}
