import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAutoRefresh } from '../components/useAutoRefresh.js';
import DatePicker from '../components/DatePicker.jsx';
import { periodLabel } from '../components/periodLabel.js';
import { ProfitBanner } from './Dashboard.jsx';
import { pkr, todayPK } from '../format.js';

export default function ProfitLoss() {
  const [period, setPeriod] = useState('daily');
  const [date, setDate] = useState(todayPK());
  const key = `${period}:${date}`;
  const { data: r, error } = useAutoRefresh(() => api(`/reports/summary?period=${period}&date=${date}`), key);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Profit &amp; Loss</h1>
          <p className="muted">{r ? periodLabel(r) : ' '}</p>
        </div>
        <DatePicker date={date} onDate={setDate} period={period} onPeriod={setPeriod} />
      </div>
      {error && <div className="alert error">{error}</div>}
      {!r ? <div className="empty">Loading…</div> : <Statement r={r} />}
    </div>
  );
}

function Statement({ r }) {
  const t = r.totals;
  const label = r.period === 'daily' ? (r.date === r.today ? 'today' : 'on this day') : r.period === 'weekly' ? 'this week' : 'this month';
  return (
    <>
      <ProfitBanner t={t} label={label} />
      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Statement</h2></div>
          <table className="statement">
            <tbody>
              <tr><td>Sales before discount</td><td className="num">{pkr(t.grossSales)}</td></tr>
              <tr><td className="indent">Less: discounts</td><td className="num">-{pkr(t.discounts)}</td></tr>
              <tr className="subtotal"><td>Total Sales <span className="muted small">({t.orders} orders)</span></td><td className="num">{pkr(t.sales)}</td></tr>
              <tr>
                <td className="indent">Less: cost of goods sold {!t.costComplete && <span className="tag yellow">Incomplete</span>}</td>
                <td className="num">-{pkr(t.cogs)}{!t.costComplete && '*'}</td>
              </tr>
              <tr className="subtotal"><td>Gross Profit</td><td className="num">{t.costComplete ? pkr(t.grossProfit) : 'Incomplete'}</td></tr>
              {r.expensesByCategory.map((e) => (
                <tr key={e.key}><td className="indent">Less: {e.label}</td><td className="num">-{pkr(e.amount)}</td></tr>
              ))}
              <tr><td className="indent"><b>Total operating expenses</b></td><td className="num"><b>-{pkr(t.expenses)}</b></td></tr>
              <tr className={`total ${t.costComplete ? (t.netProfit >= 0 ? 'good' : 'bad') : ''}`}>
                <td>{!t.costComplete ? 'Net Profit / Loss' : t.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}</td>
                <td className="num">{!t.costComplete ? 'Incomplete' : pkr(Math.abs(t.netProfit))}</td>
              </tr>
            </tbody>
          </table>
          {!t.costComplete && (
            <p className="muted small">* Cost of goods sold only includes items that have a cost price. Sales minus expenses is {pkr(t.salesMinusExpenses)}; the real result is lower once product costs are added.</p>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h2>How it is calculated</h2></div>
          <dl className="summary formulas">
            <dt>Total Sales</dt><dd>sum of completed orders</dd>
            <dt>Cost of Goods Sold</dt><dd>cost price × quantity sold</dd>
            <dt>Gross Profit</dt><dd>Sales − Cost of Goods</dd>
            <dt>Net Profit</dt><dd>Gross Profit − Expenses</dd>
            <dt>Net Loss</dt><dd>shown when Net Profit is below 0</dd>
          </dl>
          {r.missingCost.length > 0 && (
            <>
              <h3 className="section-title">Sold items without a cost price</h3>
              <table className="table">
                <thead><tr><th>Item</th><th className="num">Qty sold</th></tr></thead>
                <tbody>{r.missingCost.map((m) => <tr key={m.name}><td>{m.name}</td><td className="num">{m.qty}</td></tr>)}</tbody>
              </table>
              <Link className="btn btn-primary" to="/menu?missingCost=1">Enter cost prices</Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}
