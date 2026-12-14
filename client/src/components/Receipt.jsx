import { useAuth } from '../App.jsx';
import { fmtDateTime, pkr } from '../format.js';

export function paymentLabel(settings, key) {
  return settings.paymentMethods.find((m) => m.key === key)?.label || key;
}

export const ORDER_TYPES = [
  { key: 'service', label: 'Service' },
  { key: 'takeaway', label: 'Take Away' },
  { key: 'delivery', label: 'Delivery' },
];

/** Label for an order's type. Orders saved before order types existed have none, so they show nothing. */
export function orderTypeLabel(key) {
  return ORDER_TYPES.find((t) => t.key === key)?.label || '';
}

/** Customer receipt. Only this part is printed (see @media print in styles.css). */
export default function Receipt({ order }) {
  const { settings } = useAuth();
  return (
    <div className="receipt">
      <div className="r-center">
        <div className="r-title">{settings.restaurantName}</div>
        {settings.address && <div>{settings.address}</div>}
        {settings.phone && <div>Tel: {settings.phone}</div>}
      </div>
      <div className="r-line" />
      <div className="r-row"><span>Order</span><b>{order.orderNo}</b></div>
      <div className="r-row"><span>Date</span><span>{fmtDateTime(order.createdAt)}</span></div>
      <div className="r-row"><span>Cashier</span><span>{order.cashierName}</span></div>
      {order.orderType && <div className="r-row"><span>Type</span><b>{orderTypeLabel(order.orderType)}</b></div>}
      {order.customerPhone && <div className="r-row"><span>Phone</span><span>{order.customerPhone}</span></div>}
      {order.deliveryAddress && <div className="r-row"><span>Address</span><span className="r-address">{order.deliveryAddress}</span></div>}
      {order.pricing === 'member' && <div className="r-row"><span>Pricing</span><span>Membership Card</span></div>}
      <div className="r-line" />
      {order.items.map((l, i) => (
        <div key={i} className="r-item">
          <div>{l.name}{l.size && l.size !== 'Regular' ? ` (${l.size})` : ''}</div>
          <div className="r-row"><span>{l.qty} x {pkr(l.unitPrice)}</span><span>{pkr(l.lineTotal)}</span></div>
        </div>
      ))}
      <div className="r-line" />
      <div className="r-row"><span>Subtotal</span><span>{pkr(order.subtotal)}</span></div>
      {order.discount > 0 && (
        <div className="r-row"><span>Discount{order.discountType === 'percent' ? ` (${order.discountValue}%)` : ''}</span><span>-{pkr(order.discount)}</span></div>
      )}
      <div className="r-row r-total"><span>TOTAL</span><span>{pkr(order.total)}</span></div>
      <div className="r-row"><span>Paid by</span><span>{paymentLabel(settings, order.paymentMethod)}</span></div>
      {order.status === 'cancelled' && <div className="r-center r-cancelled">CANCELLED</div>}
      <div className="r-line" />
      {settings.receiptFooter && <div className="r-center">{settings.receiptFooter}</div>}
    </div>
  );
}
