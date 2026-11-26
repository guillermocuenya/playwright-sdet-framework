'use strict';

const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { quote, PricingError } = require('./pricing');

const PORT = Number(process.env.PORT || 3000);
const TEST_MODE = process.env.NODE_ENV === 'test';

const USERS = [
  { id: 'u1', email: 'standard@shoplite.test', password: 'Passw0rd!', name: 'Standard User', locked: false },
  { id: 'u2', email: 'second@shoplite.test', password: 'Passw0rd!', name: 'Second User', locked: false },
  { id: 'u3', email: 'locked@shoplite.test', password: 'Passw0rd!', name: 'Locked User', locked: true },
];

const SEED_PRODUCTS = [
  { id: 'p-100', name: 'Mechanical Keyboard', price: 89.9, stock: 25, category: 'peripherals' },
  { id: 'p-101', name: 'Wireless Mouse', price: 24.5, stock: 40, category: 'peripherals' },
  { id: 'p-102', name: 'USB-C Hub', price: 39.99, stock: 15, category: 'accessories' },
  { id: 'p-103', name: '27" Monitor', price: 279, stock: 6, category: 'displays' },
  { id: 'p-104', name: 'Laptop Stand', price: 19.99, stock: 3, category: 'accessories' },
];

let products;
let orders;
const sessions = new Map();

function reset() {
  products = SEED_PRODUCTS.map((p) => ({ ...p }));
  orders = new Map();
  sessions.clear();
}
reset();

const app = express();
app.use(express.json({ limit: '50kb' }));

app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'MALFORMED_JSON', message: 'request body is not valid JSON' } });
  }
  return next(err);
});

const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });

function auth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = token && sessions.get(token);
  if (!userId) return fail(res, 401, 'UNAUTHORIZED', 'missing or invalid token');
  req.user = USERS.find((u) => u.id === userId);
  return next();
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return fail(res, 400, 'VALIDATION_ERROR', 'email and password are required');
  }
  const user = USERS.find((u) => u.email === email.toLowerCase());
  if (!user || user.password !== password) return fail(res, 401, 'INVALID_CREDENTIALS', 'email or password is incorrect');
  if (user.locked) return fail(res, 423, 'ACCOUNT_LOCKED', 'this account is locked');
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, user.id);
  return res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

app.get('/api/products', (req, res) => {
  const { category } = req.query;
  const list = category ? products.filter((p) => p.category === category) : products;
  res.json({ items: list, count: list.length });
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return fail(res, 404, 'NOT_FOUND', `product ${req.params.id} not found`);
  return res.json(product);
});

function handlePricing(res, fn) {
  try {
    return fn();
  } catch (e) {
    if (e instanceof PricingError) return fail(res, e.status, e.code, e.message);
    throw e;
  }
}

app.post('/api/cart/quote', auth, (req, res) => handlePricing(res, () => res.json(quote(req.body || {}, products))));

app.post('/api/orders', auth, (req, res) => handlePricing(res, () => {
  const q = quote(req.body || {}, products);
  q.lines.forEach((l) => { products.find((p) => p.id === l.productId).stock -= l.qty; });
  const order = { id: `ord_${crypto.randomBytes(6).toString('hex')}`, userId: req.user.id, status: 'CONFIRMED', createdAt: new Date().toISOString(), quote: q };
  orders.set(order.id, order);
  return res.status(201).json(order);
}));

app.get('/api/orders/:id', auth, (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return fail(res, 404, 'NOT_FOUND', 'order not found');
  if (order.userId !== req.user.id) return fail(res, 403, 'FORBIDDEN', 'order belongs to another user');
  return res.json(order);
});

if (TEST_MODE) {
  app.post('/api/test/reset', (_req, res) => { reset(); res.status(204).end(); });
}

app.use(express.static(path.join(__dirname, '..', 'public')));

if (require.main === module) {
  app.listen(PORT, () => console.log(`ShopLite running on http://localhost:${PORT} (test mode: ${TEST_MODE})`));
}

module.exports = { app };
