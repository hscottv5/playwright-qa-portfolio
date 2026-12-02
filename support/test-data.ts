import path from 'node:path';

export const USERS = {
  standard: { username: 'demo_user', password: 'Passw0rd!' },
  locked: { username: 'locked_user', password: 'Passw0rd!' },
} as const;

export const PRODUCTS = {
  shoes: { id: 1, name: 'Trail Running Shoes', priceCents: 8999 },
  monitor: { id: 2, name: 'Heart Rate Monitor', priceCents: 4999 },
  bands: { id: 3, name: 'Resistance Bands (Set of 5)', priceCents: 1999 },
} as const;

export const SHIPPING = { name: 'Jordan Rivera', zip: '10001' };

export const AUTH_FILE = path.join(__dirname, '..', '.auth', 'demo_user.json');
export const DB_PATH = path.join(__dirname, '..', 'data', 'shop.db');

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
