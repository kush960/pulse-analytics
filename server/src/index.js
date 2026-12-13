import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, Order, Customer } from './models.js';

const app = express();
app.use(cors());
app.use(express.json());

const DAY = 864e5;
const rangeDays = (q) => Math.min(Math.max(Number(q) || 30, 1), 365);

const auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
};

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash)))
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, name: user.name });
});

const totals = async (from, to) => {
  const [r] = await Order.aggregate([
    { $match: { createdAt: { $gte: from, $lt: to } } },
    { $group: { _id: null, revenue: { $sum: '$amount' }, orders: { $sum: 1 } } },
  ]);
  return r || { revenue: 0, orders: 0 };
};
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : 0);

app.get('/api/metrics/summary', auth, async (req, res) => {
  const days = rangeDays(req.query.days);
  const now = new Date(), since = new Date(+now - days * DAY), before = new Date(+since - days * DAY);
  const [cur, prev, newCustomers] = await Promise.all([
    totals(since, now), totals(before, since), Customer.countDocuments({ createdAt: { $gte: since } }),
  ]);
  res.json({ ...cur, newCustomers, revenueChange: pct(cur.revenue, prev.revenue), ordersChange: pct(cur.orders, prev.orders) });
});

app.get('/api/metrics/revenue', auth, async (req, res) => {
  const since = new Date(Date.now() - rangeDays(req.query.days) * DAY);
  const rows = await Order.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$amount' } } },
    { $sort: { _id: 1 } },
  ]);
  res.json(rows.map((r) => ({ date: r._id, revenue: r.revenue })));
});

app.get('/api/metrics/plans', auth, async (_req, res) => {
  const rows = await Customer.aggregate([{ $group: { _id: '$plan', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json(rows.map((r) => ({ plan: r._id, count: r.count })));
});

app.get('/api/customers', auth, async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1), size = 8;
  const q = String(req.query.q || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = q ? { $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] } : {};
  const [items, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(),
    Customer.countDocuments(filter),
  ]);
  res.json({ items, total, pages: Math.ceil(total / size) });
});

await mongoose.connect(process.env.MONGO_URI);
app.listen(process.env.PORT || 4000, () => console.log('API ready'));
