import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { useAutoRefresh } from '../components/useAutoRefresh.js';
import DatePicker from '../components/DatePicker.jsx';
import { paymentLabel } from '../components/Receipt.jsx';
import { fmtDate, fmtTime, pkr, todayPK } from '../format.js';

export function ProfitBanner({ t, label }) {
  if (!t.costComplete) {
    return (
      <div className="banner warn">
        <b>Profit is incomplete.</b> Some items sold {label} have no cost price, so real profit cannot be calculated yet.{' '}
        <Link to="/menu?missingCost=1">Enter cost prices →</Link>
      </div>
    );
  }
  if (t.orders === 0 && t.expenses === 0) return <div className="banner neutral">No orders or expenses {label} yet.</div>;
  if (t.netProfit >= 0) return <div className="banner good">You are in <b>PROFIT</b> of <b>{pkr(t.netProfit)}</b> {label}.</div>;
  return <div className="banner bad">You are in <b>LOSS</b> of <b>{pkr(-t.netProfit)}</b> {label}.</div>;
}

export function StatCard({ title, value, sub, tone }) {
  return (
    <div className={`stat-card ${tone || ''}`}>
      <div className="stat-title">{title}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { settings } = useAuth();
  const [date, setDate] = useState(todayPK());
  const { data: r, error } = useAutoRefresh(() => api(`/reports/summary?period=daily&date=${date}`), date);
  const isToday = date === todayPK();
  const prefix = isToday ? "Today's" : fmtDate(date, { day: 'numeric', month: 'short' });
  const label = isToday ? 'today' : `on ${fmtDate(date)}`;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <DatePicker date={date} onDate={setDate} />
      </div>

      {error && <div className="alert error">{error}</div>}
      {!r ? <div className="empty">Loading…</div> : <DashboardBody r={r} prefix={prefix} label={label} settings={settings} />}
    </div>
  );
}

function DashboardBody({ r, prefix, label, settings }) {
  const t = r.totals;
  const missingQty = r.missingCost.reduce((s, m) => s + m.qty, 0);
  const transactions = [
    ...r.recentOrders.filter((o) => o.status === 'completed').map((o) => ({ id: o._id, time: o.createdAt, text: `Order ${o.orderNo} · ${paymentLabel(settings, o.paymentMethod)}`, amount: o.total })),
    ...r.recentExpenses.map((e) => ({ id: e._id, time: e.createdAt, text: `Expense · ${e.title}`, amount: -e.amount })),
  ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);
  const maxPay = Math.max(...r.payments.map((p) => p.amount), 0);

  return (
    <>
      <ProfitBanner t={t} label={label} />

      <div className="stat-grid">
        <StatCard title={`${prefix} Orders`} value={t.orders} sub={t.cancelledOrders ? `${t.cancelledOrders} cancelled` : `${t.itemsSold} items sold`} />
        <StatCard title={`${prefix} Sales`} value={pkr(t.sales)} sub={t.discounts ? `after ${pkr(t.discounts)} discount` : 'completed orders'} tone="sales" />
        <StatCard title={`${prefix} Expenses`} value={pkr(t.expenses)} sub={<Link to="/expenses">Add / view expenses</Link>} tone="expense" />
        <StatCard
          title={`${prefix} Profit`}
          value={!t.costComplete ? 'Incomplete' : pkr(Math.max(t.netProfit, 0))}
          sub={!t.costComplete ? <Link to="/menu?missingCost=1">{missingQty} sold item(s) missing cost</Link> : `after ${pkr(t.cogs)} product cost`}
          tone={!t.costComplete ? 'muted' : t.netProfit > 0 ? 'profit' : ''}
        />
        <StatCard
          title={`${prefix} Loss`}
          value={!t.costComplete ? (t.salesMinusExpenses < 0 ? pkr(-t.salesMinusExpenses) : 'Incomplete') : pkr(Math.max(-t.netProfit, 0))}
          sub={!t.costComplete ? (t.salesMinusExpenses < 0 ? 'at least (costs missing)' : 'product costs missing') : t.netProfit < 0 ? 'expenses are more than income' : 'no loss'}
          tone={(t.costComplete && t.netProfit < 0) || t.salesMinusExpenses < 0 ? 'loss' : !t.costComplete ? 'muted' : ''}
        />
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>{prefix} Orders</h2><Link to="/orders">View all</Link></div>
          {r.recentOrders.length === 0 ? <div className="empty">No orders yet</div> : (
            <table className="table">
              <thead><tr><th>Order</th><th>Time</th><th>Items</th><th className="num">Total</th></tr></thead>
              <tbody>
                {r.recentOrders.map((o) => (
                  <tr key={o._id} className={o.status === 'cancelled' ? 'cancelled' : ''}>
                    <td>{o.orderNo}{o.status === 'cancelled' && <span className="tag red">Cancelled</span>}</td>
                    <td>{fmtTime(o.createdAt)}</td>
                    <td>{o.itemCount}</td>
                    <td className="num">{pkr(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h2>Recent Transactions</h2></div>
          {transactions.length === 0 ? <div className="empty">Nothing yet</div> : (
            <ul className="tx-list">
              {transactions.map((tx) => (
                <li key={tx.id}>
                  <span className="tx-time">{fmtTime(tx.time)}</span>
                  <span className="tx-text">{tx.text}</span>
                  <span className={`tx-amount ${tx.amount < 0 ? 'money-out' : 'money-in'}`}>{tx.amount < 0 ? '-' : '+'}{pkr(Math.abs(tx.amount))}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h2>{prefix} Sales Summary</h2></div>
          <dl className="summary">
            <dt>Orders completed</dt><dd>{t.orders}</dd>
            <dt>Items sold</dt><dd>{t.itemsSold}</dd>
            <dt>Sales before discount</dt><dd>{pkr(t.grossSales)}</dd>
            <dt>Discounts given</dt><dd>-{pkr(t.discounts)}</dd>
            <dt className="strong">Total sales</dt><dd className="strong">{pkr(t.sales)}</dd>
            <dt>Average order</dt><dd>{pkr(t.averageOrder)}</dd>
            <dt>Cancelled orders</dt><dd>{t.cancelledOrders}</dd>
          </dl>
        </section>

        <section className="card">
          <div className="card-head"><h2>Best-Selling Items</h2></div>
          {r.bestSellers.length === 0 ? <div className="empty">No items sold yet</div> : (
            <table className="table">
              <thead><tr><th>#</th><th>Item</th><th className="num">Qty</th><th className="num">Sales</th></tr></thead>
              <tbody>
                {r.bestSellers.slice(0, 5).map((b, i) => (
                  <tr key={b.name}><td>{i + 1}</td><td>{b.name}</td><td className="num">{b.qty}</td><td className="num">{pkr(b.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card span-2">
          <div className="card-head"><h2>Sales by Payment Method</h2></div>
          <div className="pay-list">
            {r.payments.map((p) => (
              <div className="pay-row" key={p.key}>
                <span className="pay-name">{p.label}</span>
                <div className="pay-bar"><div style={{ width: maxPay ? `${(p.amount / maxPay) * 100}%` : 0 }} /></div>
                <span className="pay-count">{p.count} {p.count === 1 ? 'order' : 'orders'}</span>
                <span className="pay-amount">{pkr(p.amount)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
