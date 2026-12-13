import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({ name: String, email: { type: String, unique: true }, passwordHash: String }));
export const Customer = model('Customer', new Schema({
  name: String, email: String, country: String,
  plan: { type: String, enum: ['Starter', 'Growth', 'Scale'] },
  createdAt: { type: Date, index: true },
}));
export const Order = model('Order', new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
  amount: Number,
  createdAt: { type: Date, index: true },
}));
