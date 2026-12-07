# Primo Pizza Hut – Restaurant Management System

A simple MERN app (MongoDB, Express, React, Node.js) for running the restaurant:
open the **Dashboard** and see today's orders, sales, expenses, profit and loss at a glance.

| Screen | Who | What it does |
|---|---|---|
| Dashboard | Admin | Today's Orders / Sales / Expenses / Profit / Loss, orders list, transactions, best sellers, payment methods. Date selector for past days. |
| New Order | Admin, Cashier | Point-of-sale: category → item → size, card / no-card pricing, quantity, discount, payment method, print receipt. |
| All Orders | Admin, Cashier | Every order of a day. View and reprint receipts. Admin can cancel an order. |
| Menu Management | Admin | Categories, items, sizes, prices, membership-card prices, **cost prices**. |
| Expenses | Admin | Add daily expenses (salaries, electricity, gas, rent, delivery, raw materials, other). |
| Profit & Loss | Admin | Statement: Sales → Cost of Goods → Gross Profit → Expenses → Net Profit / Loss. Daily, weekly, monthly. |
| Reports | Admin | Daily / weekly / monthly report with hourly sales chart. Printable. |
| Settings | Admin | Restaurant name, receipt text, membership pricing on/off, payment methods, staff accounts. |

---

## How profit is calculated

```
Total Sales        = sum of completed orders (after discount; cancelled orders are excluded)
Cost of Goods Sold = cost price × quantity, for every item sold
Gross Profit       = Total Sales − Cost of Goods Sold
Net Profit         = Gross Profit − Operating Expenses
Net Loss           = shown when Net Profit is below zero
```

Each item size has its own **cost price**, which you enter in Menu Management.
If an item that was sold has no cost price yet, the app shows profit as **Incomplete**
instead of a wrong number, and tells you which items need a cost.
If you add the cost later, old orders use it automatically.

All dates and times use **Pakistan time (Asia/Karachi)**. All money is in **PKR**.

---

# Step-by-step setup (for beginners)

You will do 4 things:
**A.** Create the free database on MongoDB Atlas →
**B.** Put the code on GitHub →
**C.** Put the website online with Render →
**D.** Log in and add your menu.

Optional: **E.** Run it on your own computer first.

## A. Create the database (MongoDB Atlas, free)

1. Go to <https://www.mongodb.com/cloud/atlas/register> and sign up (Google sign-in is fine).
2. When asked to deploy a cluster, choose **M0 / Free**, provider **AWS**, a region near you
   (for example *Mumbai* or *Bahrain*), and click **Create Deployment**.
3. **Create a database user.** Atlas shows a box *"Connect to Cluster0"*:
   - Username: `primo`
   - Password: click **Autogenerate** or type one that uses **only letters and numbers**
     (symbols like `@ # / :` break the connection string).
   - **Copy the password** somewhere safe, then click **Create Database User**.
4. **Allow Render to connect.** Left menu → **Security → Network Access** → **Add IP Address** →
   **Allow Access From Anywhere** (`0.0.0.0/0`) → **Confirm**.
   (Render's addresses change, so this is needed. The password still protects your data.)
5. **Get the connection string.** Left menu → **Database / Clusters** → **Connect** → **Drivers**.
   Copy the string. It looks like:
   ```
   mongodb+srv://primo:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
6. Edit it:
   - Replace `<db_password>` with your real password (remove the `< >`).
   - Add the database name `primo-pizza` after `.net/` and before `?`:
   ```
   mongodb+srv://primo:MyPass123@cluster0.abcde.mongodb.net/primo-pizza?retryWrites=true&w=majority&appName=Cluster0
   ```
   This full line is your **MONGODB_URI**. Keep it private.

You do not need to create any tables. The app creates everything the first time it starts.

## B. Code on GitHub

The code lives in the repository **`Tehzeeb159/primo-pizza-hut-`**, branch `main`.
The files `package.json`, `server/` and `client/` must be at the top level of the repository
(not inside another folder).

## C. Put it online with Render

1. Go to <https://dashboard.render.com> → **New +** → **Web Service**.
2. Choose **Git Provider** → your repository → **Connect**.
3. Fill in the form:

   | Field | Value |
   |---|---|
   | Name | `primo-pizza-hut` |
   | Branch | `main` |
   | **Root Directory** | leave empty |
   | Runtime / Language | Node |
   | Build Command | `npm run build` |
   | Start Command | `npm start` |
   | Instance Type | Free (to start) |

4. Scroll to **Environment Variables** and add these (button **Add Environment Variable**):

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | the full line from step A6 |
   | `JWT_SECRET` | any long random text, e.g. `k3j4h5g6f7d8s9a0p1o2i3u4y5t6r7e8` |
   | `ADMIN_USERNAME` | `admin` (or the name you want) |
   | `ADMIN_PASSWORD` | your admin password (at least 6 characters) |
   | `NODE_ENV` | `production` |
   | `NODE_VERSION` | `22` |

5. Under **Advanced**, set **Health Check Path** to `/api/health`.
6. Click **Create Web Service**. Wait 2–5 minutes. In **Logs** you should see:
   ```
   Connected to MongoDB
   Created 14 menu categories
   Created admin account "admin"
   Primo Pizza Hut running on ...
   ```
7. Open the link at the top (like `https://primo-pizza-hut.onrender.com`).

**If something fails:**
- `Could not connect to MongoDB` → check the password in `MONGODB_URI` and Network Access (step A4).
- `MONGODB_URI is missing` → the variable name is misspelled in Render → Environment.
- `ENOENT ... package.json` → `package.json`, `server/` and `client/` are not at the top level of the repository, or Root Directory is not empty.
- On the **Free** plan the site sleeps after 15 minutes without visitors; the first visit
  then takes about a minute. For daily restaurant use, choose the **Starter** plan.

## D. First use

1. Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
2. **Settings** → check the restaurant name, add address and phone (printed on receipts).
   Under **Staff accounts** create a **Cashier** login for each cashier.
3. **Menu Management** → **+ Add item** for each product:
   - For pizzas click **Use pizza sizes** to get Small / Medium / Large / Family.
   - **Price (without card)** = normal price. **Card price** = membership-card price
     (leave empty if the item has none). **Cost price** = what it costs you to make one.
4. **New Order** → take a test order → **Print receipt**.
5. **Expenses** → add today's expenses.
6. **Dashboard** → see today's result. If you made a test order, cancel it in **All Orders**.

---

## E. (Optional) Run on your own computer

1. Install **Node.js 22 LTS** from <https://nodejs.org> and **Git** from <https://git-scm.com>.
2. Open a terminal (Windows: *Command Prompt* or *PowerShell*) and run each line:
   ```bash
   git clone https://github.com/Tehzeeb159/primo-pizza-hut-.git
   ```
   ```bash
   cd primo-pizza-hut-
   ```
3. Copy `.env.example` to a new file named `.env` and fill in your values
   (same values as the Render table above).
4. Build and start:
   ```bash
   npm run build
   ```
   ```bash
   npm run dev:server
   ```
5. Open <http://localhost:5000> in your browser.

While changing the design, run `npm run dev:client` in a second terminal and open
<http://localhost:5173>; the page reloads on every save.

---

## Project structure

```
primo-pizza-hut/
├── package.json            build / start scripts (used by Render)
├── .env.example            settings template
├── server/                 Node.js + Express API
│   ├── index.js            starts the server, connects MongoDB
│   ├── models/             database tables: User, Category, MenuItem, Order, Expense, Settings
│   ├── routes/             API: auth, menu, orders, expenses, reports, settings, users
│   ├── lib/report.js       sales / cost / profit calculations
│   ├── lib/time.js         Pakistan time helpers
│   ├── lib/bootstrap.js    first-start setup (categories, admin account)
│   └── seed/menu.js        optional starting menu
└── client/                 React app (Vite)
    └── src/
        ├── pages/          Dashboard, NewOrder, Orders, Menu, Expenses, ProfitLoss, Reports, Settings
        └── components/     sidebar layout, receipt, chart, date picker
```

## Safety built in

- Passwords are hashed (bcrypt); login is limited to 20 tries per 15 minutes.
- Cashiers cannot see profit, expenses, menu costs or settings.
- Prices are always taken from the database, never from the browser.
- Each order carries a unique request id, so double-clicking or a slow network can't save it twice.
- Old orders keep the item name, price and cost from the time of sale.
