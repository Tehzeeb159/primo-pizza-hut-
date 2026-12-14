import { useState } from 'react';
import { api, notifyDataChanged } from '../api.js';
import { useAuth } from '../App.jsx';
import { useAutoRefresh } from '../components/useAutoRefresh.js';
import DatePicker from '../components/DatePicker.jsx';
import Modal from '../components/Modal.jsx';
import Receipt, { ORDER_TYPES, orderTypeLabel, paymentLabel } from '../components/Receipt.jsx';
import Icon from '../components/Icon.jsx';
import { fmtTime, pkr, todayPK } from '../format.js';

export default function Orders() {
  const { settings, isAdmin } = useAuth();
  const [date, setDate] = useState(todayPK());
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [msg, setMsg] = useState('');

  const query = `/orders?date=${date}${status ? `&status=${status}` : ''}${type ? `&type=${type}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const { data, error, reload } = useAutoRefresh(() => api(query), query);
  const orders = data?.orders || [];
  const completed = orders.filter((o) => o.status === 'completed');
  const total = completed.reduce((s, o) => s + o.total, 0);

  const cancel = async () => {
    try {
      const { order } = await api(`/orders/${open._id}/cancel`, { method: 'POST', body: { reason: cancelReason } });
      setOpen(order);
      setCancelReason('');
      setMsg('');
      notifyDataChanged();
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>All Orders</h1>
          <p className="muted">{completed.length} completed · {pkr(total)}</p>
        </div>
        <DatePicker date={date} onDate={setDate} />
      </div>

      <div className="toolbar">
        <input className="search" placeholder="Search order number or phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {ORDER_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>

      {error && <div className="alert error">{error}</div>}
      <section className="card flush">
        {!data ? <div className="empty">Loading…</div> : orders.length === 0 ? <div className="empty">No orders for this day</div> : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Order ID</th><th>Time</th><th>Type</th><th>Items</th><th className="num">Total</th><th>Payment</th><th>Status</th><th className="hide-sm">Cashier</th><th /></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id} className={`clickable ${o.status === 'cancelled' ? 'cancelled' : ''}`} onClick={() => { setOpen(o); setMsg(''); }}>
                    <td><b>{o.orderNo}</b></td>
                    <td>{fmtTime(o.createdAt)}</td>
                    <td>
                      {orderTypeLabel(o.orderType) || '—'}
                      {o.customerPhone && <div className="muted small">{o.customerPhone}</div>}
                    </td>
                    <td className="items-cell">{o.items.map((l) => `${l.qty}× ${l.name}${l.size !== 'Regular' ? ` (${l.size})` : ''}`).join(', ')}</td>
                    <td className="num">{pkr(o.total)}</td>
                    <td>{paymentLabel(settings, o.paymentMethod)}</td>
                    <td><span className={`tag ${o.status === 'completed' ? 'green' : 'red'}`}>{o.status === 'completed' ? 'Completed' : 'Cancelled'}</span></td>
                    <td className="hide-sm">{o.cashierName}</td>
                    <td><button className="link-btn">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open && (
        <Modal title={`Order ${open.orderNo}`} onClose={() => setOpen(null)}>
          <Receipt order={open} />
          {open.status === 'cancelled' && open.cancelReason && <p className="muted">Cancel reason: {open.cancelReason}</p>}
          <div className="modal-actions">
            <button className="btn btn-light" onClick={() => window.print()}><Icon name="printer" size={18} /> Print receipt</button>
          </div>
          {isAdmin && open.status === 'completed' && (
            <div className="danger-zone">
              <label className="label">Cancel this order (it will be removed from sales)</label>
              <div className="inline-form">
                <input placeholder="Reason, e.g. customer left" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                <button className="btn btn-danger" disabled={!cancelReason.trim()} onClick={cancel}>Cancel order</button>
              </div>
              {msg && <div className="alert error">{msg}</div>}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
