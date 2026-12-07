import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Settings() {
  return (
    <div className="page">
      <div className="page-head"><h1>Settings</h1></div>
      <div className="grid-2">
        <RestaurantSettings />
        <StaffAccounts />
      </div>
    </div>
  );
}

function RestaurantSettings() {
  const { refresh } = useAuth();
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [newMethod, setNewMethod] = useState('');

  useEffect(() => { api('/settings').then((d) => setS(d.settings)).catch((e) => setMsg({ type: 'error', text: e.message })); }, []);
  if (!s) return <section className="card"><div className="empty">Loading…</div></section>;

  const set = (k, v) => setS({ ...s, [k]: v });
  const setMethod = (i, k, v) => set('paymentMethods', s.paymentMethods.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const save = async (e) => {
    e.preventDefault();
    try {
      const d = await api('/settings', { method: 'PUT', body: s });
      setS(d.settings);
      await refresh();
      setMsg({ type: 'success', text: 'Settings saved' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <section className="card">
      <div className="card-head"><h2>Restaurant</h2></div>
      <form className="form" onSubmit={save}>
        <label>Restaurant name<input value={s.restaurantName} onChange={(e) => set('restaurantName', e.target.value)} required maxLength={80} /></label>
        <label>Address (on receipt)<input value={s.address} onChange={(e) => set('address', e.target.value)} maxLength={200} /></label>
        <label>Phone (on receipt)<input value={s.phone} onChange={(e) => set('phone', e.target.value)} maxLength={60} /></label>
        <label>Receipt message<input value={s.receiptFooter} onChange={(e) => set('receiptFooter', e.target.value)} maxLength={200} /></label>

        <h3 className="section-title">Membership pricing</h3>
        <label className="check">
          <input type="checkbox" checked={s.membershipEnabled} onChange={(e) => set('membershipEnabled', e.target.checked)} />
          Allow membership-card prices on the order screen
        </label>
        <p className="muted small">Card prices for each item and size are set in <Link to="/menu">Menu Management</Link>. Selling prices and cost prices are also edited there.</p>

        <h3 className="section-title">Payment methods</h3>
        <div className="method-list">
          {s.paymentMethods.map((m, i) => (
            <div className="method-row" key={m.key}>
              <input type="checkbox" checked={m.active} onChange={(e) => setMethod(i, 'active', e.target.checked)} aria-label={`${m.label} active`} />
              <input value={m.label} onChange={(e) => setMethod(i, 'label', e.target.value)} maxLength={40} aria-label="Name" />
            </div>
          ))}
        </div>
        <div className="inline-form">
          <input placeholder="Add a payment method, e.g. Card Machine" value={newMethod} onChange={(e) => setNewMethod(e.target.value)} maxLength={40} />
          <button type="button" className="btn btn-light" disabled={!newMethod.trim()} onClick={() => { set('paymentMethods', [...s.paymentMethods, { key: '', label: newMethod.trim(), active: true }]); setNewMethod(''); }}>Add</button>
        </div>

        {msg.text && <div className={`alert ${msg.type}`}>{msg.text}</div>}
        <button className="btn btn-primary">Save settings</button>
      </form>
    </section>
  );
}

function StaffAccounts() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'cashier' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = () => api('/users').then((d) => setUsers(d.users)).catch((e) => setMsg({ type: 'error', text: e.message }));
  useEffect(() => { load(); }, []);

  const run = async (fn, ok) => {
    try { await fn(); await load(); setMsg({ type: 'success', text: ok }); } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const add = (e) => {
    e.preventDefault();
    run(async () => { await api('/users', { method: 'POST', body: form }); setForm({ name: '', username: '', password: '', role: 'cashier' }); }, 'Account created');
  };

  const resetPassword = (u) => {
    const password = window.prompt(`New password for ${u.name} (at least 6 characters):`);
    if (password) run(() => api(`/users/${u.id}`, { method: 'PUT', body: { password } }), 'Password changed');
  };

  return (
    <section className="card">
      <div className="card-head"><h2>Staff accounts</h2></div>
      <p className="muted small"><b>Admin</b>: everything. <b>Cashier</b>: New Order and All Orders only (cannot see profit, expenses or settings).</p>
      <table className="table">
        <thead><tr><th>Name</th><th>Role</th><th>Status</th><th /></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className={!u.active ? 'cancelled' : ''}>
              <td><b>{u.name}</b><div className="muted small">@{u.username}</div></td>
              <td>
                <select value={u.role} disabled={u.id === me.id} onChange={(e) => run(() => api(`/users/${u.id}`, { method: 'PUT', body: { role: e.target.value } }), 'Role changed')}>
                  <option value="admin">Admin</option>
                  <option value="cashier">Cashier</option>
                </select>
              </td>
              <td><span className={`tag ${u.active ? 'green' : ''}`}>{u.active ? 'Active' : 'Disabled'}</span></td>
              <td className="actions">
                <button className="link-btn" onClick={() => resetPassword(u)}>Password</button>
                {u.id !== me.id && (
                  <button className="link-btn" onClick={() => run(() => api(`/users/${u.id}`, { method: 'PUT', body: { active: !u.active } }), u.active ? 'Account disabled' : 'Account enabled')}>
                    {u.active ? 'Disable' : 'Enable'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="section-title">Add staff member</h3>
      <form className="form" onSubmit={add}>
        <div className="form-grid">
          <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={60} /></label>
          <label>Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="cashier">Cashier</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} required pattern="[a-z0-9._\-]{3,40}" title="3-40 letters, numbers, dot, dash or underscore" autoComplete="off" /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} autoComplete="new-password" /></label>
        </div>
        {msg.text && <div className={`alert ${msg.type}`}>{msg.text}</div>}
        <button className="btn btn-primary">Create account</button>
      </form>
    </section>
  );
}
