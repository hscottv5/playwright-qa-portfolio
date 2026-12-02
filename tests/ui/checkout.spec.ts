import { test, expect } from '../../support/fixtures';
import { PRODUCTS, SHIPPING, money } from '../../support/test-data';

test.describe('Checkout', () => {
  test.beforeEach(async ({ productsPage, cartPage }) => {
    await productsPage.goto();
    await productsPage.add(PRODUCTS.shoes.name);
    await productsPage.add(PRODUCTS.bands.name);
    await productsPage.openCart();
    await cartPage.checkout();
  });

  test('places an order end to end and the API agrees', { tag: '@smoke' }, async ({ checkoutPage, productsPage, api }) => {
    const expectedTotal = PRODUCTS.shoes.priceCents + PRODUCTS.bands.priceCents;

    await checkoutPage.submit(SHIPPING);

    await expect(checkoutPage.confirmationHeading).toBeVisible();
    await expect(checkoutPage.orderTotal).toHaveText(money(expectedTotal));
    await expect(productsPage.cartBadge).toBeHidden();

    // Cross-check the UI against the backend: the order really exists with the right contents.
    const orderId = Number(await checkoutPage.orderId.textContent());
    const res = await api.getOrder(orderId);
    await expect(res).toBeOK();
    const order = await res.json();
    expect(order).toMatchObject({ status: 'placed', total_cents: expectedTotal, shipping_zip: SHIPPING.zip });
    expect(order.items.map((i: { product_id: number }) => i.product_id).sort()).toEqual([PRODUCTS.shoes.id, PRODUCTS.bands.id]);
  });

  const invalidForms = [
    { name: '', zip: '10001', error: 'Full name is required' },
    { name: SHIPPING.name, zip: '', error: 'Zip code must be 5 digits' },
    { name: SHIPPING.name, zip: '1000', error: 'Zip code must be 5 digits' },
    { name: SHIPPING.name, zip: 'ABCDE', error: 'Zip code must be 5 digits' },
  ];
  for (const form of invalidForms) {
    test(`rejects name="${form.name}" zip="${form.zip}"`, async ({ page, checkoutPage }) => {
      await checkoutPage.submit(form);
      await expect(checkoutPage.error).toHaveText(form.error);
      await expect(page).toHaveURL(/checkout\.html/);
    });
  }

  test('shows the server error when the API rejects the order', async ({ page, checkoutPage }) => {
    // Simulate a stock problem the UI can't know about ahead of time.
    await page.route('**/api/orders', (route) =>
      route.fulfill({ status: 409, json: { error: 'Not enough stock for Trail Running Shoes' } }),
    );
    await checkoutPage.submit(SHIPPING);
    await expect(checkoutPage.error).toHaveText('Not enough stock for Trail Running Shoes');
  });
});
