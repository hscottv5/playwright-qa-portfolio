import { test, expect } from '../../support/fixtures';
import { DatabaseSync } from 'node:sqlite';
import { DB_PATH, PRODUCTS, SHIPPING } from '../../support/test-data';
import { ShopApi } from '../../support/api-client';

// Data-quality checks that go straight to the database with SQL, the way you would
// validate a pipeline or a migration. Each query returns the rows that break a rule,
// so an empty result means the rule holds, and a failure prints the offending rows.

let db: DatabaseSync;
test.beforeAll(() => {
  db = new DatabaseSync(DB_PATH, { readOnly: true });
});
test.afterAll(() => db.close());

const rules: { rule: string; sql: string }[] = [
  {
    rule: 'every order total equals the sum of its line items',
    sql: `SELECT o.id, o.total_cents, SUM(i.qty * i.unit_price_cents) AS items_total
          FROM orders o JOIN order_items i ON i.order_id = o.id
          GROUP BY o.id HAVING o.total_cents <> items_total`,
  },
  {
    rule: 'every order has at least one line item',
    sql: `SELECT o.id FROM orders o LEFT JOIN order_items i ON i.order_id = o.id WHERE i.id IS NULL`,
  },
  {
    rule: 'no line item points at a missing order or product',
    sql: `SELECT i.id FROM order_items i
          LEFT JOIN orders o ON o.id = i.order_id
          LEFT JOIN products p ON p.id = i.product_id
          WHERE o.id IS NULL OR p.id IS NULL`,
  },
  {
    rule: 'no product has negative stock',
    sql: `SELECT id, name, stock FROM products WHERE stock < 0`,
  },
  {
    rule: 'line item prices match the catalog price',
    sql: `SELECT i.id, i.unit_price_cents, p.price_cents FROM order_items i
          JOIN products p ON p.id = i.product_id WHERE i.unit_price_cents <> p.price_cents`,
  },
  {
    rule: 'usernames are unique regardless of case',
    sql: `SELECT LOWER(username) AS u, COUNT(*) AS n FROM users GROUP BY u HAVING n > 1`,
  },
];

test.describe('Database integrity', () => {
  // Create some real traffic first so the rules run against fresh data, not just the seed.
  test.beforeAll(async ({ playwright }, testInfo) => {
    const request = await playwright.request.newContext({ baseURL: testInfo.project.use.baseURL });
    const api = await new ShopApi(request).authenticate();
    await api.createOrder([{ productId: PRODUCTS.shoes.id, qty: 1 }, { productId: PRODUCTS.bands.id, qty: 3 }], SHIPPING);
    const cancelled = await (await api.createOrder([{ productId: PRODUCTS.monitor.id, qty: 1 }], SHIPPING)).json();
    await api.cancelOrder(cancelled.id);
    await request.dispose();
  });

  for (const { rule, sql } of rules) {
    test(rule, () => {
      const violations = db.prepare(sql).all();
      expect(violations, `rows breaking the rule:\n${JSON.stringify(violations, null, 2)}`).toEqual([]);
    });
  }

  test('an order placed through the API is stored exactly as returned', async ({ api }) => {
    const order = await (await api.createOrder([{ productId: PRODUCTS.bands.id, qty: 2 }], SHIPPING)).json();
    const row = db.prepare('SELECT status, total_cents, shipping_name, shipping_zip FROM orders WHERE id = ?').get(order.id);
    expect(row).toEqual({
      status: 'placed',
      total_cents: PRODUCTS.bands.priceCents * 2,
      shipping_name: SHIPPING.name,
      shipping_zip: SHIPPING.zip,
    });
  });
});
