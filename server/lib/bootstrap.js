import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Category from '../models/Category.js';
import MenuItem from '../models/MenuItem.js';
import Settings from '../models/Settings.js';
import { DEFAULT_CATEGORIES } from './constants.js';
import { MENU_ITEMS } from '../seed/menu.js';

/** Runs on every start. Only creates things that do not exist yet, so it is safe to repeat. */
export async function bootstrap() {
  await Settings.get();

  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES.map((name, i) => ({ name, sortOrder: i + 1 })));
    console.log(`Created ${DEFAULT_CATEGORIES.length} menu categories`);
  }

  if ((await MenuItem.countDocuments()) === 0 && MENU_ITEMS.length > 0) {
    const cats = new Map((await Category.find().lean()).map((c) => [c.name, c._id]));
    const docs = MENU_ITEMS.filter((m) => cats.has(m.category)).map((m, i) => ({
      name: m.name,
      category: cats.get(m.category),
      description: m.description || '',
      image: m.image || '',
      sortOrder: i + 1,
      variants: m.variants.map((v) => ({ label: v.label || 'Regular', price: v.price, memberPrice: v.memberPrice ?? null, cost: null })),
    }));
    await MenuItem.insertMany(docs);
    console.log(`Loaded ${docs.length} menu items`);
  }

  if ((await User.countDocuments()) === 0) {
    const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password.length < 6) {
      console.warn('!! No users yet. Set ADMIN_PASSWORD (6+ characters) and restart to create the first admin account.');
      return;
    }
    await User.create({ name: 'Owner', username, role: 'admin', passwordHash: await bcrypt.hash(password, 10) });
    console.log(`Created admin account "${username}"`);
  }
}
