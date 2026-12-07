import mongoose from 'mongoose';
import { DEFAULT_PAYMENT_METHODS } from '../lib/constants.js';

const paymentMethodSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 40 },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    restaurantName: { type: String, default: 'Primo Pizza Hut', trim: true, maxlength: 80 },
    address: { type: String, default: '', trim: true, maxlength: 200 },
    phone: { type: String, default: '', trim: true, maxlength: 60 },
    receiptFooter: { type: String, default: 'Thank you for choosing Primo Pizza Hut!', trim: true, maxlength: 200 },
    membershipEnabled: { type: Boolean, default: true },
    paymentMethods: { type: [paymentMethodSchema], default: () => DEFAULT_PAYMENT_METHODS },
  },
  { timestamps: true }
);

settingsSchema.statics.get = async function () {
  return (await this.findOne({ key: 'main' })) || this.create({ key: 'main' });
};

export default mongoose.model('Settings', settingsSchema);
