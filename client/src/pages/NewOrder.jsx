import { useEffect, useMemo, useRef, useState } from 'react';
import { api, notifyDataChanged } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import Receipt, { ORDER_TYPES } from '../components/Receipt.jsx';
import Icon from '../components/Icon.jsx';
import FoodImage, { PHOTO_CREDITS_URL } from '../components/FoodImage.jsx';
import { newRequestId, pkr } from '../format.js';

const unitPrice = (variant, pricing) =>
  pricing === 'member' && variant.memberPrice !== null && variant.memberPrice !== undefined ? variant.memberPrice : variant.price;

export default function NewOrder() {
  const { settings } = useAuth();
  const [menu, setMenu] = useState(null);
  const [catId, setCatId] = useState('');
  const [search, setSearch] = useState('');
  const [pricing, setPricing] = useState('regular');
  const [cart, setCart] = useState([]);
  const [discountType, setDiscountType] = useState('amount');
  const [discountValue, setDiscountValue] = useState('');
  const activeMethods = settings.paymentMethods.filter((m) => m.active);
  const [paymentMethod, setPaymentMethod] = useState(activeMethods[0]?.key || '');
  const [orderType, setOrderType] = useState('service');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const requestId = useRef(newRequestId());
  const cartRef = useRef(null);

  useEffect(() => {
    api('/menu').then((m) => {
      const items = m.items.filter((i) => i.active);
      const categories = m.categories.filter((c) => c.active && items.some((i) => i.category === c._id));
      setMenu({ categories, items });
      setCatId(categories[0]?._id || '');
    }).catch((e) => setError(e.message));
  }, []);

  const visibleItems = useMemo(() => {
    if (!menu) return [];
    const q = search.trim().toLowerCase();
    return menu.items.filter((i) => (q ? i.name.toLowerCase().includes(q) : i.category === catId));
  }, [menu, catId, search]);

  const add = (item, variant) => {
    setError('');
    setCart((c) => {
      const key = `${item._id}:${variant._id}`;
      const found = c.find((l) => l.key === key);
      if (found) return c.map((l) => (l.key === key ? { ...l, qty: Math.min(l.qty + 1, 999) } : l));
      return [...c, { key, item, variant, qty: 1 }];
    });
  };
  const setQty = (key, qty) => setCart((c) => c.map((l) => (l.key === key ? { ...l, qty } : l)));
  const remove = (key) => setCart((c) => c.filter((l) => l.key !== key));

  const subtotal = cart.reduce((s, l) => s + unitPrice(l.variant, pricing) * (Number(l.qty) || 0), 0);
  const dv = Number(discountValue) || 0;
  const discount = Math.round(discountType === 'percent' ? (subtotal * Math.min(dv, 100)) / 100 : dv);
  const total = subtotal - discount;
  const itemCount = cart.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const invalidQty = cart.some((l) => !Number.isInteger(Number(l.qty)) || Number(l.qty) < 1 || Number(l.qty) > 999);
  const isDelivery = orderType === 'delivery';
  const phoneDigits = phone.replace(/[\s-]/g, '');
  const phoneError = isDelivery && phoneDigits && !/^\+?\d{10,13}$/.test(phoneDigits) ? 'Enter a valid number, e.g. 0300 1234567' : '';
  const discountError = dv < 0 ? 'Discount cannot be negative' : discountType === 'percent' && dv > 100 ? 'Max 100%' : discount > subtotal ? 'Discount is more than the bill' : '';

  const submit = async () => {
    if (submitting) return; // blocks double clicks
    if (!cart.length) return setError('Add at least one item');
    if (invalidQty) return setError('Each quantity must be between 1 and 999');
    if (discountError) return setError(discountError);
    if (!paymentMethod) return setError('Choose a payment method');
    if (isDelivery && !phoneDigits) return setError('Enter the customer phone number for delivery');
    if (phoneError) return setError(phoneError);
    setSubmitting(true);
    setError('');
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: {
          clientRequestId: requestId.current,
          pricing,
          paymentMethod,
          orderType,
          customerPhone: isDelivery ? phone : '',
          deliveryAddress: isDelivery ? address : '',
          discountType,
          discountValue: dv,
          items: cart.map((l) => ({ menuItemId: l.item._id, variantId: l.variant._id, qty: Number(l.qty) })),
        },
      });
      requestId.current = newRequestId(); // next order gets a new id
      setDone(order);
      setCart([]);
      setDiscountValue('');
      setPricing('regular');
      setPaymentMethod(activeMethods[0]?.key || '');
      setOrderType('service');
      setPhone('');
      setAddress('');
      notifyDataChanged();
    } catch (e) {
      // Keep the same request id: if the order was in fact saved, retrying will not save it twice.
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!menu) return <div className="page">{error ? <div className="alert error">{error}</div> : <div className="empty">Loading menu…</div>}</div>;

  return (
    <div className="page pos">
      <div className="pos-products">
        <div className="page-head compact">
          <h1>New Order</h1>
          {settings.membershipEnabled && (
            <div className="segmented">
              <button className={pricing === 'regular' ? 'active' : ''} onClick={() => setPricing('regular')}>Without Card</button>
              <button className={pricing === 'member' ? 'active yellow' : ''} onClick={() => setPricing('member')}>Membership Card</button>
            </div>
          )}
        </div>

        <input className="search" placeholder="Search menu…" value={search} onChange={(e) => setSearch(e.target.value)} />

        {!search && (
          <div className="chips">
            {menu.categories.map((c) => (
              <button key={c._id} className={`chip ${catId === c._id ? 'active' : ''}`} onClick={() => setCatId(c._id)}>{c.name}</button>
            ))}
          </div>
        )}

        {menu.items.length === 0 ? (
          <div className="empty">The menu is empty. An admin can add items in <b>Menu Management</b>.</div>
        ) : visibleItems.length === 0 ? (
          <div className="empty">No items found</div>
        ) : (
          <div className="product-grid">
            {visibleItems.map((item) =>
              item.variants.length === 1 ? (
                <button key={item._id} className={`product ${item.image ? 'has-img' : ''}`} onClick={() => add(item, item.variants[0])}>
                  <FoodImage image={item.image} />
                  <span className="product-name">{item.name}</span>
                  {item.description && <span className="product-desc">{item.description}</span>}
                  <PriceTag variant={item.variants[0]} pricing={pricing} />
                </button>
              ) : (
                <div key={item._id} className={`product multi ${item.image ? 'has-img' : ''}`}>
                  <FoodImage image={item.image} />
                  <span className="product-name">{item.name}</span>
                  {item.description && <span className="product-desc">{item.description}</span>}
                  <div className="sizes">
                    {item.variants.map((v) => (
                      <button key={v._id} className="size-btn" onClick={() => add(item, v)}>
                        <span>{v.label}</span>
                        <PriceTag variant={v} pricing={pricing} />
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        )}
        {menu.items.some((i) => i.image) && <a className="photo-credits" href={PHOTO_CREDITS_URL} target="_blank" rel="noreferrer">Photo credits</a>}
      </div>

      <aside className="pos-cart card" ref={cartRef}>
        <div className="card-head">
          <h2>Current Order</h2>
          {cart.length > 0 && <button className="link-btn" onClick={() => setCart([])}>Clear</button>}
        </div>
        {pricing === 'member' && <div className="tag yellow block">Membership card prices applied</div>}

        {cart.length === 0 ? <div className="empty small">Tap items to add them</div> : (
          <ul className="cart-lines">
            {cart.map((l) => (
              <li key={l.key}>
                <div className="cart-line-top">
                  <span className="cart-name">{l.item.name}{l.variant.label !== 'Regular' && <small> · {l.variant.label}</small>}</span>
                  <button className="icon-btn small" onClick={() => remove(l.key)} aria-label={`Remove ${l.item.name}`}><Icon name="trash" size={16} /></button>
                </div>
                <div className="cart-line-bottom">
                  <div className="qty">
                    <button onClick={() => setQty(l.key, Math.max(1, (Number(l.qty) || 1) - 1))} aria-label="Less">−</button>
                    <input inputMode="numeric" value={l.qty} onChange={(e) => setQty(l.key, e.target.value.replace(/\D/g, '').slice(0, 3))} aria-label="Quantity" />
                    <button onClick={() => setQty(l.key, Math.min(999, (Number(l.qty) || 0) + 1))} aria-label="More">+</button>
                  </div>
                  <span className="muted small">× {pkr(unitPrice(l.variant, pricing))}</span>
                  <b>{pkr(unitPrice(l.variant, pricing) * (Number(l.qty) || 0))}</b>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="cart-section">
          <label className="label">Order type</label>
          <div className="pay-buttons order-type">
            {ORDER_TYPES.map((t) => (
              <button key={t.key} className={orderType === t.key ? 'active' : ''} onClick={() => setOrderType(t.key)}>{t.label}</button>
            ))}
          </div>
          {isDelivery && (
            <div className="delivery-fields">
              <label className="label" htmlFor="customer-phone">Customer phone number *</label>
              <input id="customer-phone" type="tel" inputMode="tel" autoComplete="off" placeholder="0300 1234567" maxLength={20}
                value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))} />
              {phoneError && <div className="field-error">{phoneError}</div>}
              <label className="label" htmlFor="delivery-address">Delivery address (optional)</label>
              <input id="delivery-address" autoComplete="off" placeholder="House, street, area" maxLength={200}
                value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          )}
        </div>

        <div className="cart-section">
          <label className="label">Discount</label>
          <div className="discount-row">
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
              <option value="amount">Rs</option>
              <option value="percent">%</option>
            </select>
            <input inputMode="decimal" placeholder="0" value={discountValue} onChange={(e) => setDiscountValue(e.target.value.replace(/[^\d.]/g, ''))} />
          </div>
          {discountError && <div className="field-error">{discountError}</div>}
        </div>

        <div className="cart-section">
          <label className="label">Payment method</label>
          <div className="pay-buttons">
            {activeMethods.map((m) => (
              <button key={m.key} className={paymentMethod === m.key ? 'active' : ''} onClick={() => setPaymentMethod(m.key)}>{m.label}</button>
            ))}
          </div>
        </div>

        <dl className="totals">
          <dt>Subtotal ({itemCount} items)</dt><dd>{pkr(subtotal)}</dd>
          {discount > 0 && <><dt>Discount</dt><dd>-{pkr(discount)}</dd></>}
          <dt className="grand">Total</dt><dd className="grand">{pkr(Math.max(total, 0))}</dd>
        </dl>

        {error && <div className="alert error">{error}</div>}
        <button className="btn btn-primary btn-block btn-lg" onClick={submit} disabled={submitting || !cart.length}>
          {submitting ? 'Saving…' : `Complete Order · ${pkr(Math.max(total, 0))}`}
        </button>
      </aside>

      {cart.length > 0 && (
        <button className="cart-fab" onClick={() => cartRef.current?.scrollIntoView({ behavior: 'smooth' })}>
          View order ({itemCount}) · {pkr(Math.max(total, 0))}
        </button>
      )}

      {done && (
        <Modal title="Order saved" onClose={() => setDone(null)}>
          <div className="alert success">Order <b>{done.orderNo}</b> completed.</div>
          <Receipt order={done} />
          <div className="modal-actions">
            <button className="btn btn-light" onClick={() => window.print()}><Icon name="printer" size={18} /> Print receipt</button>
            <button className="btn btn-primary" onClick={() => setDone(null)}>New order</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PriceTag({ variant, pricing }) {
  const member = pricing === 'member' && variant.memberPrice !== null && variant.memberPrice !== undefined;
  return (
    <span className={`price ${member ? 'member' : ''}`}>
      {pkr(member ? variant.memberPrice : variant.price)}
      {member && variant.memberPrice < variant.price && <s>{pkr(variant.price)}</s>}
    </span>
  );
}
