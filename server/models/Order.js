import mongoose from 'mongoose';
import { ORDER_TYPES } from '../lib/constants.js';

// Each line keeps a copy of the name, price and cost at the time of sale,
// so later menu edits never change old orders.
const lineSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
    variantId: { type: mongoose.Schema.Types.ObjectId },
    name: { type: String, required: true },
    categoryName: { type: String, default: '' },
    size: { type: String, default: '' },
    pricing: { type: String, enum: ['regular', 'member'], default: 'regular' },
    unitPrice: { type: Number, required: true },
    unitCost: { type: Number, default: null },
    qty: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    clientRequestId: { type: String, required: true, unique: true }, // prevents duplicate submissions
    businessDate: { type: String, required: true, index: true }, // YYYY-MM-DD, Pakistan time
    hour: { type: Number, required: true }, // 0-23, Pakistan time
    items: { type: [lineSchema], validate: (v) => v.length > 0 },
    pricing: { type: String, enum: ['regular', 'member'], default: 'regular' },
    subtotal: { type: Number, required: true },
    discountType: { type: String, enum: ['amount', 'percent'], default: 'amount' },
    discountValue: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, required: true },
    orderType: { type: String, enum: ORDER_TYPES, default: 'service', index: true }, // service (dine-in), takeaway, delivery
    customerPhone: { type: String, default: '' }, // required for delivery
    deliveryAddress: { type: String, default: '' },
    status: { type: String, enum: ['completed', 'cancelled'], default: 'completed', index: true },
    cancelReason: { type: String, default: '' },
    cancelledAt: { type: Date },
    note: { type: String, default: '' },
    cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cashierName: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
