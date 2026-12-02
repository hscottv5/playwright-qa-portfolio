import { test, expect } from '@playwright/test';
import { ShopApi } from '../../support/api-client';
import { PRODUCTS } from '../../support/test-data';

test.describe('Products API', () => {
  test('GET /api/products returns well-formed products', { tag: '@smoke' }, async ({ request }) => {
    const res = await new ShopApi(request).products();
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');

    const products = await res.json();
    expect(products.length).toBeGreaterThan(0);
    for (const p of products) {
      expect(p).toEqual({
        id: expect.any(Number),
        name: expect.any(String),
        price_cents: expect.any(Number),
        stock: expect.any(Number),
      });
      expect(p.price_cents).toBeGreaterThan(0);
      expect(p.stock).toBeGreaterThanOrEqual(0);
    }
    const ids = products.map((p: { id: number }) => p.id);
    expect(new Set(ids).size, 'ids should be unique').toBe(ids.length);
  });

  test('GET /api/products/:id returns one product', async ({ request }) => {
    const res = await new ShopApi(request).product(PRODUCTS.monitor.id);
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ name: PRODUCTS.monitor.name, price_cents: PRODUCTS.monitor.priceCents });
  });

  for (const id of [0, 9999, -1]) {
    test(`GET /api/products/${id} is a 404`, async ({ request }) => {
      const res = await new ShopApi(request).product(id);
      expect(res.status()).toBe(404);
    });
  }
});
