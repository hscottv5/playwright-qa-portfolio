import { test, expect } from '../../support/fixtures';
import { ShopApi } from '../../support/api-client';
import { PRODUCTS, SHIPPING } from '../../support/test-data';

test.describe('Orders API', () => {
  test('creates an order, computes the total and lowers stock', { tag: '@smoke' }, async ({ api }) => {
    const before = await (await api.product(PRODUCTS.monitor.id)).json();

    const res = await api.createOrder([{ productId: PRODUCTS.monitor.id, qty: 2 }], SHIPPING);
    expect(res.status()).toBe(201);
    const order = await res.json();
    expect(order).toMatchObject({
      status: 'placed',
      total_cents: PRODUCTS.monitor.priceCents * 2,
      items: [{ product_id: PRODUCTS.monitor.id, qty: 2, unit_price_cents: PRODUCTS.monitor.priceCents }],
    });

    const after = await (await api.product(PRODUCTS.monitor.id)).json();
    // Other tests run in parallel and may also buy monitors, so check stock went down by at least 2.
    expect(after.stock).toBeLessThanOrEqual(before.stock - 2);
  });

  test('GET returns the order that was just created', async ({ api }) => {
    const created = await (await api.createOrder([{ productId: PRODUCTS.bands.id, qty: 1 }], SHIPPING)).json();
    const res = await api.getOrder(created.id);
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual(created);
  });

  test('DELETE cancels the order and cannot cancel twice', async ({ api }) => {
    const created = await (await api.createOrder([{ productId: PRODUCTS.shoes.id, qty: 1 }], SHIPPING)).json();

    const cancel = await api.cancelOrder(created.id);
    expect(cancel.status()).toBe(200);
    expect((await cancel.json()).status).toBe('cancelled');

    const again = await api.cancelOrder(created.id);
    expect(again.status()).toBe(409);
  });

  test('order lookups need a token and a real order id', async ({ api, request }) => {
    const created = await (await api.createOrder([{ productId: PRODUCTS.bands.id, qty: 1 }], SHIPPING)).json();
    expect((await new ShopApi(request).getOrder(created.id)).status()).toBe(401);
    expect((await api.getOrder(999999)).status()).toBe(404);
  });

  const badOrders = [
    { title: 'no items', items: [], shipping: SHIPPING, status: 400 },
    { title: 'zero quantity', items: [{ productId: 1, qty: 0 }], shipping: SHIPPING, status: 400 },
    { title: 'fractional quantity', items: [{ productId: 1, qty: 1.5 }], shipping: SHIPPING, status: 400 },
    { title: 'unknown product', items: [{ productId: 9999, qty: 1 }], shipping: SHIPPING, status: 400 },
    { title: 'more than in stock', items: [{ productId: 1, qty: 100000 }], shipping: SHIPPING, status: 409 },
    { title: 'bad zip', items: [{ productId: 1, qty: 1 }], shipping: { name: 'A', zip: '12' }, status: 400 },
  ];
  for (const bad of badOrders) {
    test(`rejects an order with ${bad.title} (${bad.status})`, async ({ api }) => {
      const res = await api.createOrder(bad.items, bad.shipping);
      expect(res.status()).toBe(bad.status);
      expect((await res.json()).error).toEqual(expect.any(String));
    });
  }
});
