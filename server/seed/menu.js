// Starting menu, loaded automatically the first time the server starts (only when the menu is empty).
// After that, edit the menu from the app: Menu Management.
//
// Format of one item:
//   { category: 'Pizzas', name: 'Chicken Tikka', image: 'pizza',
//     variants: [{ label: 'Small', price: 670, memberPrice: 500 }, ...] }
//
//   price       = price WITHOUT membership card
//   memberPrice = price WITH membership card (leave out when the item has no card price)
//   image       = a photo in client/public/food (see FOOD_IMAGES in server/lib/constants.js)
//
// Cost prices are entered later in the app (Menu Management), because they are private.
// Source: Primo Pizza Hut printed menu.

// Pizza sizes: Small 8", Medium 11", Large 14", Family 16".
// card = [S, M, L, F] with membership card, normal = [S, M, L, F] without card.
const SIZES = ['Small 8"', 'Medium 11"', 'Large 14"', 'Family 16"'];
const pizza = (category, name, card, normal, image = 'pizza') => ({
  category,
  name,
  image,
  variants: SIZES.map((label, i) => ({ label, price: normal[i], memberPrice: card[i] })).filter((v) => v.price != null),
});

// One fixed price. The printed menu lists deal prices "on membership card" only,
// so the same price is used with and without the card. Change it in Menu Management if needed.
const one = (category, name, price, image, description = '', memberPrice) => ({
  category,
  name,
  image,
  description,
  variants: [{ label: 'Regular', price, ...(memberPrice != null ? { memberPrice } : {}) }],
});

const P = 'Pizzas';
const SP = 'Special Flavour Pizzas';

export const MENU_ITEMS = [
  // ---------- Pizzas ----------
  pizza(P, 'Chicken Tikka B.B.Q', [500, 950, 1200, 1750], [670, 1270, 1600, 2340]),
  pizza(P, 'Chicken Fajita', [500, 950, 1200, 1750], [670, 1270, 1600, 2340]),
  pizza(P, 'Tandoori Pizza', [520, 950, 1200, 1750], [700, 1270, 1600, 2340]),
  pizza(P, 'Chicken Supreme', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Hot & Spicy', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Grilled Pizza', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Achari Pizza', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Lahori Pizza', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Chicken Lover', [550, 980, 1250, 1800], [740, 1320, 1680, 2400]),
  pizza(P, 'Vegetable Pizza', [480, 880, 1100, 1680], [640, 1180, 1470, 2250]),
  {
    category: P,
    name: 'Extra Topping',
    image: 'pizza',
    description: 'Price depends on pizza size',
    variants: SIZES.map((label, i) => ({ label, price: [100, 150, 200, 300][i] })),
  },

  // ---------- Special Flavour Pizzas ----------
  pizza(SP, 'Primo Special Pizza', [600, 1000, 1400, 1900], [800, 1340, 1870, 2540], 'pizza-special'),
  pizza(SP, 'Double Cheese Pizza', [600, 1050, 1400, 1900], [800, 1400, 1870, 2540], 'pizza-special'),
  pizza(SP, 'Creamy Special Pizza', [600, 1050, 1350, 1900], [800, 1400, 1800, 2540], 'pizza-special'),
  pizza(SP, 'Kabab Crust Pizza', [650, 1050, 1400, 1950], [870, 1400, 1870, 2600], 'pizza-special'),
  pizza(SP, 'Lazania Special Pizza', [650, 1050, 1400, 1950], [870, 1400, 1870, 2600], 'pizza-special'),
  pizza(SP, 'Malai Botti Pizza', [650, 1100, 1450, 1950], [870, 1470, 1940, 2600], 'pizza-special'),
  pizza(SP, 'Square Lazania', [null, 1200, 1600, 2150], [null, 1600, 2140, 2870], 'pizza-special'), // no Small size
  pizza(SP, 'Behari Kabab Pizza', [680, 1150, 1500, 1950], [900, 1540, 2000, 2540], 'pizza-special'),
  pizza(SP, 'Malai Botti Kabab Pizza', [700, 1150, 1500, 2000], [950, 1540, 2000, 2700], 'pizza-special'),
  pizza(SP, 'Crown Crust Pizza', [650, 1100, 1450, 1950], [870, 1470, 1940, 2600], 'pizza-special'),
  pizza(SP, 'Four Flavour Special', [600, 1050, 1350, 1900], [800, 1400, 1800, 2540], 'pizza-special'),

  // ---------- Burgers (with card / without card) ----------
  one('Burgers', 'Zinger Burger', 460, 'burger', '', 330),
  one('Burgers', 'Zinger Cheese Burger', 500, 'burger', '', 380),
  one('Burgers', 'Chicken Patty Burger', 380, 'burger', '', 280),
  one('Burgers', 'Chicken Cheese Patty Burger', 430, 'burger', '', 320),
  one('Burgers', 'Tower Burger', 800, 'burger', '', 600),
  one('Burgers', 'Grilled Burger', 490, 'burger', 'New item', 370),

  // ---------- Paratha Rolls (with card / without card) ----------
  one('Paratha Rolls', 'Zinger Paratha', 400, 'roll', '', 300),
  one('Paratha Rolls', 'Zinger Cheese Paratha', 470, 'roll', '', 350),
  one('Paratha Rolls', 'Chicken Paratha', 400, 'roll', '', 300),
  one('Paratha Rolls', 'Chicken Cheese Paratha', 470, 'roll', '', 350),
  one('Paratha Rolls', 'Seekh Kabab Paratha', 470, 'roll', '', 350),

  // ---------- Spin Roll ----------
  one('Spin Rolls', 'Spin Roll', 450, 'roll', 'No card required'),

  // ---------- Jumbo Offers (3 different flavours) ----------
  one('Deals / Jumbo Offers', 'Deal 1', 1480, 'pizza', 'Chicken Tikka, Chicken Fajita and Chicken Tandoori Small Pizza (R 8")'),
  one('Deals / Jumbo Offers', 'Deal 2', 2700, 'pizza', 'Chicken Tikka, Chicken Fajita and Chicken Tandoori Medium Pizza (M 11")'),
  one('Deals / Jumbo Offers', 'Deal 3', 3500, 'pizza', 'Chicken Tikka, Chicken Fajita and Chicken Tandoori Large Pizza (L 14")'),
  one('Deals / Jumbo Offers', 'Deal 4', 1650, 'pizza-special', 'Special flavours: Primo Special, Lazania Special and Kabab Crust Small Pizza (R 8")'),
  one('Deals / Jumbo Offers', 'Deal 5', 2950, 'pizza-special', 'Special flavours: Primo Special, Lazania Special and Kabab Crust Medium Pizza (M 11")'),
  one('Deals / Jumbo Offers', 'Deal 6', 4100, 'pizza-special', 'Special flavours: Primo Special, Lazania Special and Kabab Crust Large Pizza (L 14")'),

  // ---------- Primo Deals ----------
  one('Primo Deals', 'PD-1', 1100, 'burger', '3 Zinger Burger + 1 Ltr Drink'),
  one('Primo Deals', 'PD-2', 1700, 'burger', '5 Zinger Burger + 1.5 Ltr Drink'),
  one('Primo Deals', 'PD-3', 1550, 'roll', '5 Zinger Paratha + 1.5 Ltr Drink'),
  one('Primo Deals', 'PD-4', 1050, 'pizza', '1 Medium Tikka Pizza + 1 Ltr Drink'),
  one('Primo Deals', 'PD-5', 1200, 'wings', '1 Small Tikka Pizza + 10 Pc Hot Wings + 1 Ltr Drink'),
  one('Primo Deals', 'PD-6', 1650, 'pizza', '1 Medium Tikka Pizza + 10 Pc Hot Wings + 1 Ltr Drink'),
  one('Primo Deals', 'PD-7', 600, 'burger', '1 Zinger Burger + 1 Regular Fries + 1 Half Ltr Drink'),
  one('Primo Deals', 'PD-8', 650, 'wings', '10 Hot Wings + 1 Half Ltr Drink'),
  one('Primo Deals', 'PD-9', 600, 'crispy', '10 Hot Shots + 1 Half Ltr Drink'),

  // ---------- Mega Deals ----------
  one('Mega Deals', 'MD 1', 880, 'pizza', '1 Chicken Tikka Small Pizza + 1 Zinger Burger + Half Ltr Drink'),
  one('Mega Deals', 'MD 2', 1700, 'pizza', '1 Chicken Tikka Medium Pizza + 2 Zinger Burger + 1 Ltr Drink'),
  one('Mega Deals', 'MD 3', 2200, 'pizza', '1 Chicken Tikka Large Pizza + 3 Zinger Burger + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 4', 1900, 'pizza', '1 Fajita Large Pizza + 10 Pc Hot Wings + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 5', 1100, 'pizza', '2 Chicken Tikka Small Pizza + 1 Ltr Drink'),
  one('Mega Deals', 'MD 6', 1950, 'pizza', '2 Chicken Tikka Medium Pizza + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 7', 2450, 'pizza', '2 Chicken Tikka Large Pizza + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 8', 2200, 'pizza', '1 Chicken Tikka Large Pizza + 1 Chicken Fajita Medium Pizza + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 9', 1550, 'pizza', '1 Chicken Tikka Large Pizza + 5 Nuggets + 1 Ltr Drink'),
  one('Mega Deals', 'MD 10', 1300, 'pizza', '1 Chicken Tikka Large Pizza + 1 Ltr Drink'),
  one('Mega Deals', 'MD 11', 3200, 'burger', '10 Zinger Burger + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 12', 1300, 'pizza', '1 Tandoori Medium Pizza + 5 Pc Hot Wings + 1 Ltr Drink'),
  one('Mega Deals', 'MD 13', 2000, 'shawarma', '10 Shawarma (L) + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 14', 2650, 'shawarma', '5 Shawarma (L) + 5 Zinger Burger + 1.5 Ltr Drink'),
  one('Mega Deals', 'MD 15', 1550, 'shawarma', '5 Zinger Shawarma + 1.5 Ltr Drink'),

  // ---------- Crispy Chicken (no card required) ----------
  one('Crispy Chicken', '10 Pc Hot Wings', 600, 'wings', 'No card required'),
  one('Crispy Chicken', '10 Pc Hot Shots', 550, 'crispy', 'No card required'),
  one('Crispy Chicken', '10 Pc Nuggets', 550, 'nuggets', 'No card required'),
  one('Crispy Chicken', 'Oven Baked Wings', 700, 'oven-wings', 'No card required'),
  one('Crispy Chicken', 'KD-1', 870, 'wings', '10 Pcs Hot Wings + 1 Small Fries + 1 Half Ltr Drink. No card required'),
  one('Crispy Chicken', 'KD-2', 850, 'nuggets', '10 Pcs Nuggets + 1 Small Fries + 1 Half Ltr Drink. No card required'),

  // ---------- Shawarmas (no card required) ----------
  one('Shawarmas', 'Chicken Shawarma', 200, 'shawarma'),
  one('Shawarmas', 'Chicken Cheese Shawarma', 250, 'shawarma'),
  one('Shawarmas', 'Zinger Shawarma', 300, 'shawarma'),
  one('Shawarmas', 'Zinger Cheese Shawarma', 350, 'shawarma'),
  one('Shawarmas', 'Open Shawarma', 400, 'shawarma'),
  one('Shawarmas', 'Open Cheese Shawarma', 450, 'shawarma'),
  one('Shawarmas', 'Seekh Kabab Shawarma', 300, 'shawarma'),

  // ---------- Fries (no card required) ----------
  {
    category: 'Fries',
    name: 'Fries',
    image: 'fries',
    variants: [
      { label: 'Regular', price: 200 },
      { label: 'Medium', price: 280 },
      { label: 'Large', price: 350 },
    ],
  },
  one('Fries', 'Loaded Fries', 500, 'fries'),

  // ---------- Pastas (no card required) ----------
  { category: 'Pastas', name: 'Crunchy Pasta', image: 'pasta', variants: [{ label: 'Medium', price: 500 }, { label: 'Large', price: 650 }] },
  { category: 'Pastas', name: 'Special Pasta', image: 'pasta', variants: [{ label: 'Medium', price: 550 }, { label: 'Large', price: 700 }] },

  // ---------- Birthday Deal ----------
  one('Birthday Deals', 'Birthday Deal', 5500, 'cake',
    '3 Large Pizza (Tikka, Fajita, Tandoori) + 20 Hot Wings + 2 x 1.5 Ltr Drink + 1 Pound Cake + 1 Membership Card free. Sitting free, decoration on demand (extra charges)'),

  // ---------- Golden Deal (on membership card) ----------
  one('Golden Deal', 'Golden Deal', 700, 'burger', '2 Zinger Burger + 2 Regular Drink (on membership card)'),
];
