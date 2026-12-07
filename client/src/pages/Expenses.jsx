import { useState } from 'react';
import { api, notifyDataChanged } from '../api.js';
import { useAutoRefresh } from '../components/useAutoRefresh.js';
import DatePicker from '../components/DatePicker.jsx';
import { fmtDate, fmtTime, pkr, todayPK } from '../format.js';

const emptyForm = (date) => ({ category: 'raw_materials', title: '', amount: '', date, description: '' });

export default function Expenses() {
  const [date, setDate] = useState(todayPK());
  const [form, setForm] = useState(emptyForm(todayPK()));
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, reload } = useAutoRefresh(() => api(`/expenses?date=${date}`), date);
  const categories = data?.categories || [];
  const catLabel = (k) => categories.find((c) => c.key === k)?.label || k;

  const changeDate = (d) => {
    setDate(d);
    if (!editId) setForm((f) => ({ ...f, date: d }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!(Number(form.amount) > 0)) return setError('Enter an amount more than 0');
    setBusy(true);
    setError('');
    try {
      if (editId) await api(`/expenses/${editId}`, { method: 'PUT', body: form });
      else await api('/expenses', { method: 'POST', body: form });
      setForm(emptyForm(date));
      setEditId(null);
      notifyDataChanged();
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const edit = (x) => {
    setEditId(x._id);
    setForm({ category: x.category, title: x.title, amount: String(x.amount), date: x.date, description: x.description || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const del = async (x) => {
    if (!window.confirm(`Delete expense "${x.title}" (${pkr(x.amount)})?`)) return;
    await api(`/expenses/${x._id}`, { method: 'DELETE' }).catch((e) => setError(e.message));
    notifyDataChanged();
    reload();
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Expenses</h1>
          <p className="muted">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <DatePicker date={date} onDate={changeDate} />
      </div>

      <div className="grid-2 expenses-layout">
        <section className="card">
          <div className="card-head"><h2>{editId ? 'Edit expense' : 'Add expense'}</h2></div>
          <form className="form" onSubmit={submit}>
            <label>Expense type
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </label>
            <label>Expense name <span className="muted small">(optional, type name is used if empty)</span>
              <input value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Cheese 10kg" />
            </label>
            <div className="form-grid">
              <label>Amount (Rs)
                <input inputMode="decimal" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^\d.]/g, '') })} placeholder="0" />
              </label>
              <label>Date
                <input type="date" required max={todayPK()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
            </div>
            <label>Description (optional)
              <textarea rows={2} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            {error && <div className="alert error">{error}</div>}
            <div className="btn-row">
              {editId && <button type="button" className="btn btn-light" onClick={() => { setEditId(null); setForm(emptyForm(date)); }}>Cancel</button>}
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editId ? 'Save changes' : 'Add expense'}</button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Expenses for this day</h2>
            <span className="big-number expense">{pkr(data?.total || 0)}</span>
          </div>
          {!data ? <div className="empty">Loading…</div> : data.expenses.length === 0 ? <div className="empty">No expenses entered for this day</div> : (
            <table className="table">
              <thead><tr><th>Expense</th><th className="hide-sm">Type</th><th className="num">Amount</th><th /></tr></thead>
              <tbody>
                {data.expenses.map((x) => (
                  <tr key={x._id}>
                    <td>
                      <b>{x.title}</b>
                      <div className="muted small">{fmtTime(x.createdAt)}{x.description ? ` · ${x.description}` : ''}</div>
                    </td>
                    <td className="hide-sm">{catLabel(x.category)}</td>
                    <td className="num">{pkr(x.amount)}</td>
                    <td className="actions">
                      <button className="link-btn" onClick={() => edit(x)}>Edit</button>
                      <button className="link-btn danger" onClick={() => del(x)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={2}><b>Total</b></td><td className="num"><b>{pkr(data.total)}</b></td><td /></tr></tfoot>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
