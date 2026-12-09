import mongoose from 'mongoose';

// One menu item can have several sizes (variants), e.g. Small / Medium / Large / Family.
// price       = normal price (without membership card)
// memberPrice = price with membership card (null = no card price, normal price is used)
// cost        = actual cost to make it (null = not entered yet, profit is shown as incomplete)
const variantSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 40, default: 'Regular' },
  price: { type: Number, required: true, min: 0 },
  memberPrice: { type: Number, default: null, min: 0 },
  cost: { type: Number, default: null, min: 0 },
});

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    image: { type: String, trim: true, maxlength: 40, default: '' }, // key from FOOD_IMAGES, '' = no photo
    variants: { type: [variantSchema], validate: (v) => v.length > 0 },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', menuItemSchema);
