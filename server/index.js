import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import orderRoutes from './routes/orders.js';
import expenseRoutes from './routes/expenses.js';
import reportRoutes from './routes/reports.js';
import settingsRoutes from './routes/settings.js';
import userRoutes from './routes/users.js';
import { requireAuth, adminOnly } from './middleware/auth.js';
import { bootstrap } from './lib/bootstrap.js';

process.env.TZ = 'Asia/Karachi';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;

for (const key of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`${key} is missing. Add it to your .env file (local) or Render > Environment.`);
    process.exit(1);
  }
}

const app = express();
app.set('trust proxy', 1); // Render runs behind a proxy
app.use(helmet());
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use('/api/auth', authRoutes);
app.use('/api/menu', requireAuth, menuRoutes);
app.use('/api/orders', requireAuth, orderRoutes);
app.use('/api/expenses', requireAuth, adminOnly, expenseRoutes);
app.use('/api/reports', requireAuth, adminOnly, reportRoutes);
app.use('/api/settings', requireAuth, adminOnly, settingsRoutes);
app.use('/api/users', requireAuth, adminOnly, userRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built React app
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get(/.*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Errors -> JSON with a readable message
app.use((err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors)[0]?.message || 'Invalid data'; }
  if (err.name === 'CastError') { status = 400; message = 'Invalid value'; }
  if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid request'; }
  if (status >= 500) { console.error(err); message = 'Something went wrong on the server'; }
  res.status(status).json({ error: message });
});

// Open the port right away so the host (Render) detects the service,
// then connect to the database. /api/health reports db: false until connected.
app.listen(PORT, '0.0.0.0', () => console.log(`Primo Pizza Hut running on port ${PORT}`));

console.log('Connecting to MongoDB...');
mongoose
  .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 })
  .then(async () => {
    console.log('Connected to MongoDB');
    await bootstrap();
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
