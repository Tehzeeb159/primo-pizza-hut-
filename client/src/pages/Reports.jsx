import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { useAutoRefresh } from '../components/useAutoRefresh.js';
import DatePicker from '../components/DatePicker.jsx';
import BarChart from '../components/BarChart.jsx';
import Icon from '../components/Icon.jsx';
import { chartPoints, periodLabel } from '../components/periodLabel.js';
import { pkr, todayPK } from '../format.js';

export default function Reports() {
  const { settings } = useAuth();
  const [period, setPeriod] = useState('daily');
  const [date, setDate] = useState(todayPK());
  const key = `${period}:${date}`;
  const { data: r, error } = useAutoRefresh(() => api(`/reports/summary?period=${period}&date=${date}`), key);
  const t = r?.totals;
  const title = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' }[period];

  return (
    <div className="page report-page">
      <div className="page-head">
        <div>
          <h1>{title} Business Report</h1>
          <p className="muted">{r ? periodLabel(r) : ' '}</p>
        </div>
        <div className="btn-row no-print">
          <DatePicker date={date} onDate={setDate} period={period} onPeriod={setPeriod} />
          <button className="btn btn-light" onClick={() => window.print()}><Icon name="printer" size={18} /> Print</button>
        </div>
      </div>
      <div className="print-only print-title">{settings.restaurantName} · {title} Report · {r && periodLabel(r)}</div>
      {error && <div className="alert error">{error}</div>}
      {!r ? <div className="empty">Loading…</div> : (
        <>
          <div className="grid-2">
            <section className="card">
              <div className="card-head"><h2>Summary</h2></div>
              <table className="statement">
                <tbody>
                  <tr><td>Total Orders</td><td className="num">{t.orders}</td></tr>
                  <tr><td>Total Sales</td><td className="num">{pkr(t.sales)}</td></tr>
                  <tr><td>Total Product Costs {!t.costComplete && <span className="tag yellow">Incomplete</span>}</td><td className="num">{pkr(t.cogs)}</td></tr>
                  <tr><td>Total Expenses</td><td className="num">{pkr(t.expenses)}</td></tr>
                  <tr className="subtotal"><td>Gross Profit</td><td className="num">{t.costComplete ? pkr(t.grossProfit) : 'Incomplete'}</td></tr>
                  <tr className={`total ${t.costComplete ? (t.netProfit >= 0 ? 'good' : 'bad') : ''}`}>
                    <td>{!t.costComplete ? 'Net Profit / Loss' : t.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}</td>
                    <td className="num">{t.costComplete ? pkr(Math.abs(t.netProfit)) : 'Incomplete'}</td>
                  </tr>
                </tbody>
              </table>
              {!t.costComplete && <p className="muted small">Some sold items have no cost price, so profit is incomplete. Add costs in Menu Management.</p>}
            </section>

            <section className="card">
              <div className="card-head"><h2>{period === 'daily' ? 'Hourly Sales' : 'Sales per Day'}</h2></div>
              <BarChart points={chartPoints(r)} />
            </section>

            <section className="card">
              <div className="card-head"><h2>Best-Selling Items</h2></div>
              {r.bestSellers.length === 0 ? <div className="empty">No items sold</div> : (
                <table className="table">
                  <thead><tr><th>#</th><th>Item</th><th className="num">Qty</th><th className="num">Sales</th></tr></thead>
                  <tbody>{r.bestSellers.map((b, i) => <tr key={b.name}><td>{i + 1}</td><td>{b.name}</td><td className="num">{b.qty}</td><td className="num">{pkr(b.revenue)}</td></tr>)}</tbody>
                </table>
              )}
            </section>

            <section className="card">
              <div className="card-head"><h2>Payment Methods</h2></div>
              <table className="table">
                <thead><tr><th>Method</th><th className="num">Orders</th><th className="num">Amount</th></tr></thead>
                <tbody>{r.payments.map((p) => <tr key={p.key}><td>{p.label}</td><td className="num">{p.count}</td><td className="num">{pkr(p.amount)}</td></tr>)}</tbody>
              </table>
              <h3 className="section-title">Expenses by type</h3>
              {r.expensesByCategory.length === 0 ? <div className="empty small">No expenses</div> : (
                <table className="table">
                  <tbody>{r.expensesByCategory.map((e) => <tr key={e.key}><td>{e.label}</td><td className="num">{pkr(e.amount)}</td></tr>)}</tbody>
                </table>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
