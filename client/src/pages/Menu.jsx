import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import { pkr } from '../format.js';
import FoodImage, { PHOTO_CREDITS_URL } from '../components/FoodImage.jsx';

const PIZZA_SIZES = ['Small 8"', 'Medium 11"', 'Large 14"', 'Family 16"'];
const blankVariant = (label = 'Regular') => ({ label, price: '', memberPrice: '', cost: '' });
const numOrEmpty = (v) => (v === null || v === undefined ? '' : String(v));
const missingCost = (item) => item.variants.some((v) => v.cost === null || v.cost === undefined);

export default function Menu() {
  const [params, setParams] = useSearchParams();
  const [menu, setMenu] = useState(null);
  const [catFilter, setCatFilter] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [showCats, setShowCats] = useState(false);
  const [error, setError] = useState('');
  const onlyMissing = params.get('missingCost') === '1';

  const load = () => api('/menu').then(setMenu).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const catName = useMemo(() => new Map((menu?.categories || []).map((c) => [c._id, c.name])), [menu]);
  const items = useMemo(() => {
    if (!menu) return [];
    const q = search.trim().toLowerCase();
    return menu.items.filter((i) => (!catFilter || i.category === catFilter) && (!q || i.name.toLowerCase().includes(q)) && (!onlyMissing || missingCost(i)));
  }, [menu, catFilter, search, onlyMissing]);
  const missingCount = menu ? menu.items.filter(missingCost).length : 0;

  if (!menu) return <div className="page">{error ? <div className="alert error">{error}</div> : <div className="empty">Loading…</div>}</div>;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Menu Management</h1>
          <p className="muted">{menu.items.length} items in {menu.categories.length} categories</p>
        </div>
        <div className="btn-row">
          <button className="btn btn-light" onClick={() => setShowCats(true)}>Categories</button>
          <button className="btn btn-primary" onClick={() => setEditing({ name: '', category: catFilter || menu.categories[0]?._id || '', description: '', image: '', active: true, variants: [blankVariant()] })}>+ Add item</button>
        </div>
      </div>

      {missingCount > 0 && (
        <div className="banner warn">
          <b>{missingCount} item(s) have no cost price.</b> Profit cannot be calculated for them.{' '}
          {onlyMissing
            ? <button className="link-btn" onClick={() => setParams({})}>Show all items</button>
            : <button className="link-btn" onClick={() => setParams({ missingCost: '1' })}>Show only these</button>}
        </div>
      )}

      <div className="toolbar">
        <input className="search" placeholder="Search items…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">All categories</option>
          {menu.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </div>

      <section className="card flush">
        {items.length === 0 ? <div className="empty">{menu.items.length ? 'No items match' : 'No menu items yet. Click "+ Add item".'}</div> : (
          <div className="table-wrap">
            <table className="table menu-table">
              <thead><tr><th>Item</th><th>Category</th><th>Size</th><th className="num">Price</th><th className="num">Card price</th><th className="num">Cost</th><th className="num">Margin</th><th /></tr></thead>
              <tbody>
                {items.map((item) =>
                  item.variants.map((v, i) => (
                    <tr key={v._id} className={!item.active ? 'cancelled' : ''}>
                      {i === 0 && (
                        <td rowSpan={item.variants.length}>
                          <div className="menu-item-cell">
                            <FoodImage image={item.image} className="food-thumb" />
                            <div>
                              <b>{item.name}</b>{!item.active && <span className="tag">Hidden</span>}
                              {item.description && <div className="muted small">{item.description}</div>}
                            </div>
                          </div>
                        </td>
                      )}
                      {i === 0 && <td rowSpan={item.variants.length}>{catName.get(item.category)}</td>}
                      <td>{v.label}</td>
                      <td className="num">{pkr(v.price)}</td>
                      <td className="num">{v.memberPrice === null ? <span className="muted">—</span> : pkr(v.memberPrice)}</td>
                      <td className="num">{v.cost === null ? <span className="tag yellow">Missing</span> : pkr(v.cost)}</td>
                      <td className="num">{v.cost === null || !v.price ? '—' : `${Math.round(((v.price - v.cost) / v.price) * 100)}%`}</td>
                      {i === 0 && <td rowSpan={item.variants.length}><button className="link-btn" onClick={() => setEditing(structuredClone(item))}>Edit</button></td>}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="muted small"><a href={PHOTO_CREDITS_URL} target="_blank" rel="noreferrer">Photo credits</a></p>

      {editing && <ItemEditor item={editing} categories={menu.categories} images={menu.images || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {showCats && <CategoryEditor categories={menu.categories} items={menu.items} onClose={() => setShowCats(false)} onChanged={load} />}
    </div>
  );
}

function ItemEditor({ item, categories, images, onClose, onSaved }) {
  const [form, setForm] = useState({
    ...item,
    image: item.image || '',
    variants: item.variants.map((v) => ({ ...v, price: numOrEmpty(v.price), memberPrice: numOrEmpty(v.memberPrice), cost: numOrEmpty(v.cost) })),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setVariant = (i, k, v) => setForm((f) => ({ ...f, variants: f.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  const cleanNum = (v) => v.replace(/[^\d.]/g, '');

  const usePizzaSizes = () => {
    const existing = new Map(form.variants.map((v) => [v.label.toLowerCase(), v]));
    set('variants', PIZZA_SIZES.map((s) => existing.get(s.toLowerCase()) || blankVariant(s)));
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      name: form.name, category: form.category, description: form.description, image: form.image, active: form.active,
      variants: form.variants.map((v) => ({ _id: v._id, label: v.label, price: v.price, memberPrice: v.memberPrice === '' ? null : v.memberPrice, cost: v.cost === '' ? null : v.cost })),
    };
    try {
      if (item._id) await api(`/menu/items/${item._id}`, { method: 'PUT', body });
      else await api('/menu/items', { method: 'POST', body });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const del = async () => {
    if (!window.confirm(`Delete "${item.name}"? Past orders keep their record.`)) return;
    try { await api(`/menu/items/${item._id}`, { method: 'DELETE' }); onSaved(); } catch (err) { setError(err.message); }
  };

  return (
    <Modal title={item._id ? 'Edit item' : 'Add item'} onClose={onClose} wide>
      <form onSubmit={save} className="form">
        <div className="form-grid">
          <label>Item name<input value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={80} /></label>
          <label>Category
            <select value={form.category} onChange={(e) => set('category', e.target.value)} required>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <label>Description (optional)<input value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={300} placeholder="e.g. 2 burgers + fries + 1.5L drink" /></label>
        <div className="image-picker-row">
          <label>Picture
            <select value={form.image} onChange={(e) => set('image', e.target.value)}>
              <option value="">No picture</option>
              {images.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}
            </select>
          </label>
          <FoodImage image={form.image} className="food-preview" />
        </div>

        <div className="variants-head">
          <span className="label">Sizes and prices (PKR)</span>
          <button type="button" className="link-btn" onClick={usePizzaSizes}>Use pizza sizes (Small 8" / Medium 11" / Large 14" / Family 16")</button>
        </div>
        <div className="variants">
          <div className="variant-row head"><span>Size</span><span>Price (without card)</span><span>Card price</span><span>Cost price</span><span /></div>
          {form.variants.map((v, i) => (
            <div className="variant-row" key={i}>
              <input value={v.label} onChange={(e) => setVariant(i, 'label', e.target.value)} placeholder="Regular" required aria-label="Size" />
              <input inputMode="decimal" value={v.price} onChange={(e) => setVariant(i, 'price', cleanNum(e.target.value))} required placeholder="0" aria-label="Price" />
              <input inputMode="decimal" value={v.memberPrice} onChange={(e) => setVariant(i, 'memberPrice', cleanNum(e.target.value))} placeholder="none" aria-label="Card price" />
              <input inputMode="decimal" value={v.cost} onChange={(e) => setVariant(i, 'cost', cleanNum(e.target.value))} placeholder="not set" aria-label="Cost price" className={v.cost === '' ? 'missing' : ''} />
              <button type="button" className="icon-btn small" disabled={form.variants.length === 1} onClick={() => set('variants', form.variants.filter((_, j) => j !== i))} aria-label="Remove size">✕</button>
            </div>
          ))}
        </div>
        <button type="button" className="link-btn" onClick={() => set('variants', [...form.variants, blankVariant('')])}>+ Add size</button>
        <p className="muted small">Leave <b>Card price</b> empty if this item has no membership-card price (the normal price is used). <b>Cost price</b> is what it costs you to make one; it is needed for real profit.</p>

        <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Show on the order screen</label>

        {error && <div className="alert error">{error}</div>}
        <div className="modal-actions">
          {item._id && <button type="button" className="btn btn-danger-light" onClick={del}>Delete</button>}
          <span className="spacer" />
          <button type="button" className="btn btn-light" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

function CategoryEditor({ categories, items, onClose, onChanged }) {
  const [rows, setRows] = useState(categories.map((c) => ({ ...c })));
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  useEffect(() => setRows(categories.map((c) => ({ ...c }))), [categories]);

  const run = async (fn) => {
    setError('');
    try { await fn(); await onChanged(); } catch (e) { setError(e.message); }
  };
  const count = (id) => items.filter((i) => i.category === id).length;

  return (
    <Modal title="Categories" onClose={onClose} wide>
      <div className="cat-list">
        <div className="cat-row head"><span>Order</span><span>Name</span><span>Shown</span><span>Items</span><span /></div>
        {rows.map((c, i) => (
          <div className="cat-row" key={c._id}>
            <input inputMode="numeric" value={c.sortOrder} onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, sortOrder: e.target.value.replace(/\D/g, '') } : r)))} aria-label="Order" />
            <input value={c.name} onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)))} aria-label="Name" />
            <input type="checkbox" checked={c.active} onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, active: e.target.checked } : r)))} aria-label="Shown" />
            <span className="muted">{count(c._id)}</span>
            <span className="btn-row">
              <button className="btn btn-light btn-sm" onClick={() => run(() => api(`/menu/categories/${c._id}`, { method: 'PUT', body: { name: c.name, sortOrder: c.sortOrder || 0, active: c.active } }))}>Save</button>
              <button className="btn btn-danger-light btn-sm" disabled={count(c._id) > 0} title={count(c._id) ? 'Has items' : 'Delete'} onClick={() => window.confirm(`Delete category "${c.name}"?`) && run(() => api(`/menu/categories/${c._id}`, { method: 'DELETE' }))}>Delete</button>
            </span>
          </div>
        ))}
      </div>
      <div className="inline-form">
        <input placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn btn-primary" disabled={!newName.trim()} onClick={() => run(async () => { await api('/menu/categories', { method: 'POST', body: { name: newName, sortOrder: rows.length + 1 } }); setNewName(''); })}>Add</button>
      </div>
      {error && <div className="alert error">{error}</div>}
    </Modal>
  );
}
