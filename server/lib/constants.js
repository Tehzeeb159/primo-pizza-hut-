export const ROLES = ['admin', 'cashier'];

export const ORDER_TYPES = ['service', 'takeaway', 'delivery'];

export const EXPENSE_CATEGORIES = [
  { key: 'salaries', label: 'Staff Salaries' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'gas', label: 'Gas' },
  { key: 'rent', label: 'Rent' },
  { key: 'delivery', label: 'Delivery Expenses' },
  { key: 'raw_materials', label: 'Raw Materials' },
  { key: 'other', label: 'Other Expenses' },
];

export const DEFAULT_PAYMENT_METHODS = [
  { key: 'cash', label: 'Cash', active: true },
  { key: 'jazzcash', label: 'JazzCash', active: true },
  { key: 'easypaisa', label: 'EasyPaisa', active: true },
  { key: 'bank', label: 'Bank Transfer', active: true },
];

export const DEFAULT_CATEGORIES = [
  'Pizzas',
  'Special Flavour Pizzas',
  'Burgers',
  'Paratha Rolls',
  'Spin Rolls',
  'Deals / Jumbo Offers',
  'Primo Deals',
  'Mega Deals',
  'Crispy Chicken',
  'Shawarmas',
  'Fries',
  'Pastas',
  'Birthday Deals',
  'Golden Deal',
];

export const PIZZA_SIZES = ['Small 8"', 'Medium 11"', 'Large 14"', 'Family 16"'];

// Food photos in client/public/food/<key>.jpg (credits in client/public/food/CREDITS.txt)
export const FOOD_IMAGES = [
  { key: 'pizza', label: 'Pizza' },
  { key: 'pizza-special', label: 'Pizza (special)' },
  { key: 'burger', label: 'Burger' },
  { key: 'roll', label: 'Paratha / Roll' },
  { key: 'shawarma', label: 'Shawarma' },
  { key: 'wings', label: 'Hot Wings' },
  { key: 'crispy', label: 'Crispy Chicken' },
  { key: 'oven-wings', label: 'Oven Baked Wings' },
  { key: 'nuggets', label: 'Nuggets' },
  { key: 'fries', label: 'Fries' },
  { key: 'pasta', label: 'Pasta' },
  { key: 'cake', label: 'Cake' },
];
