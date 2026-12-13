import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Customer, Order } from './models.js';

const rand = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rand(a.length)];
const first = ['Aarav', 'Mei', 'Liam', 'Sofia', 'Noah', 'Priya', 'Chen', 'Emma', 'Omar', 'Ananya'];
const last = ['Sharma', 'Tan', 'Brown', 'Rossi', 'Khan', 'Wong', 'Smith', 'Iyer', 'Lee', 'Gupta'];
const plans = { Starter: 29, Growth: 99, Scale: 299 };

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Customer.deleteMany(), Order.deleteMany()]);
await User.create({ name: 'Demo Admin', email: 'demo@pulse.dev', passwordHash: await bcrypt.hash('demo1234', 10) });

const now = Date.now();
const customers = await Customer.insertMany(Array.from({ length: 120 }, (_, i) => {
  const name = `${pick(first)} ${pick(last)}`;
  return { name, email: `${name.toLowerCase().replace(' ', '.')}${i}@example.com`, country: pick(['IN', 'SG', 'UK', 'AU', 'US']),
    plan: pick(['Starter', 'Starter', 'Growth', 'Growth', 'Scale']), createdAt: new Date(now - rand(90) * 864e5) };
}));

const orders = [];
for (let d = 89; d >= 0; d--) {
  const perDay = 10 + Math.round((90 - d) / 6) + rand(8); // gentle growth trend
  for (let i = 0; i < perDay; i++) {
    const c = pick(customers);
    orders.push({ customer: c._id, amount: plans[c.plan] + rand(40), createdAt: new Date(now - d * 864e5 - rand(864e5)) });
  }
}
await Order.insertMany(orders);
console.log(`Seeded ${customers.length} customers, ${orders.length} orders`);
await mongoose.disconnect();
