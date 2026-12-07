// Starting menu, loaded automatically the first time the server starts (only when the menu is empty).
// After that, edit the menu from the app: Menu Management.
//
// Format of one item:
//   {
//     category: 'Pizzas',                 // must match a category name exactly
//     name: 'Chicken Tikka',
//     variants: [                         // one line per size
//       { label: 'Small',  price: 0, memberPrice: 0 },   // price = without card, memberPrice = with card
//       { label: 'Medium', price: 0, memberPrice: 0 },
//       { label: 'Large',  price: 0, memberPrice: 0 },
//       { label: 'Family', price: 0, memberPrice: 0 },
//     ],
//   },
//   { category: 'Fries', name: 'Plain Fries', variants: [{ label: 'Regular', price: 0 }] },
//
// Leave memberPrice out when the item has no membership-card price.
// Cost prices are entered later in the app (Menu Management), because they are private.
//
// TODO: fill in from the Primo Pizza Hut menu images.
export const MENU_ITEMS = [];
