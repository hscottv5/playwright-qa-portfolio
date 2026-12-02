// SQLite setup for the demo shop. Uses Node's built-in node:sqlite (Node 22+).
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'shop.db');

const PRODUCTS = [
  ['Trail Running Shoes', 8999, 50],
  ['Heart Rate Monitor', 4999, 50],
  ['Resistance Bands (Set of 5)', 1999, 50],
  ['Foam Roller', 2499, 50],
  ['Insulated Water Bottle', 1499, 50],
  ['Training Log Notebook', 999, 50],
];

const USERS = [
  ['demo_user', 'Passw0rd!', 0],
  ['locked_user', 'Passw0rd!', 1],
];

function open() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  return db;
}

function reset(db) {
  db.exec(`
    DROP TABLE IF EXISTS order_items;
    DROP TABLE IF EXISTS orders;
    DROP TABLE IF EXISTS products;
    DROP TABLE IF EXISTS users;
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      locked INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents > 0),
      stock INTEGER NOT NULL CHECK (stock >= 0)
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      status TEXT NOT NULL CHECK (status IN ('placed', 'cancelled')),
      total_cents INTEGER NOT NULL,
      shipping_name TEXT NOT NULL,
      shipping_zip TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE order_items (
      id INTEGER PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      qty INTEGER NOT NULL CHECK (qty > 0),
      unit_price_cents INTEGER NOT NULL
    );
  `);
  const addUser = db.prepare('INSERT INTO users (username, password, locked) VALUES (?, ?, ?)');
  for (const u of USERS) addUser.run(...u);
  const addProduct = db.prepare('INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)');
  for (const p of PRODUCTS) addProduct.run(...p);
}

module.exports = { open, reset, DB_PATH };
