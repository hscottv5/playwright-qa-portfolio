// Demo shop used as the "application under test" for this portfolio.
// Small on purpose: a login, a product catalog, a cart and checkout, a REST API and a SQLite DB.
const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { open, reset } = require('./db');

const db = open();
reset(db);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const sessions = new Map(); // token -> user id

function requireAuth(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer /, '');
  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ error: 'Authentication required' });
  req.userId = userId;
  next();
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || user.password !== password) return res.status(401).json({ error: 'Username and password do not match' });
  if (user.locked) return res.status(403).json({ error: 'This account is locked' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, user.id);
  res.json({ token, username: user.username });
});

app.get('/api/products', (_req, res) => {
  res.json(db.prepare('SELECT id, name, price_cents, stock FROM products ORDER BY id').all());
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT id, name, price_cents, stock FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

function getOrder(id) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return null;
  order.items = db
    .prepare('SELECT product_id, qty, unit_price_cents FROM order_items WHERE order_id = ? ORDER BY id')
    .all(id);
  return order;
}

app.post('/api/orders', requireAuth, (req, res) => {
  const { items, shipping } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Order must contain at least one item' });
  if (!shipping || !shipping.name || !/^\d{5}$/.test(String(shipping.zip || ''))) {
    return res.status(400).json({ error: 'Shipping name and a 5-digit zip are required' });
  }
  const lines = [];
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty < 1) return res.status(400).json({ error: 'Quantity must be a positive whole number' });
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
    if (!product) return res.status(400).json({ error: `Unknown product ${item.productId}` });
    if (product.stock < item.qty) return res.status(409).json({ error: `Not enough stock for ${product.name}` });
    lines.push({ product, qty: item.qty });
  }
  const total = lines.reduce((sum, l) => sum + l.product.price_cents * l.qty, 0);
  db.exec('BEGIN');
  try {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO orders (user_id, status, total_cents, shipping_name, shipping_zip) VALUES (?, ?, ?, ?, ?)')
      .run(req.userId, 'placed', total, shipping.name, String(shipping.zip));
    for (const l of lines) {
      db.prepare('INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) VALUES (?, ?, ?, ?)')
        .run(lastInsertRowid, l.product.id, l.qty, l.product.price_cents);
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(l.qty, l.product.id);
    }
    db.exec('COMMIT');
    res.status(201).json(getOrder(Number(lastInsertRowid)));
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Could not place order' });
  }
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = getOrder(Number(req.params.id));
  // Another user's order is reported as missing, so order ids can't be probed.
  if (!order || order.user_id !== req.userId) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

app.delete('/api/orders/:id', requireAuth, (req, res) => {
  const order = getOrder(Number(req.params.id));
  if (!order || order.user_id !== req.userId) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'cancelled') return res.status(409).json({ error: 'Order is already cancelled' });
  db.exec('BEGIN');
  db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(order.id);
  for (const item of order.items) {
    db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.qty, item.product_id);
  }
  db.exec('COMMIT');
  res.json(getOrder(order.id));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Demo shop running at http://localhost:${port}`));
