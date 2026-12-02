import { test, expect } from '../../support/fixtures';
import { PRODUCTS, money } from '../../support/test-data';

test.describe('Cart', () => {
  test.beforeEach(async ({ productsPage }) => {
    await productsPage.goto();
  });

  test('catalog lists every product from the API with its price', async ({ productsPage, request }) => {
    const products = await (await request.get('/api/products')).json();
    await expect(productsPage.cards).toHaveCount(products.length);
    for (const p of products) {
      await expect(productsPage.card(p.name).getByTestId('price')).toHaveText(money(p.price_cents));
    }
  });

  test('badge counts items as they are added and removed', async ({ productsPage }) => {
    await expect(productsPage.cartBadge).toBeHidden();
    await productsPage.add(PRODUCTS.shoes.name);
    await productsPage.add(PRODUCTS.bands.name);
    await expect(productsPage.cartBadge).toHaveText('2');
    await productsPage.remove(PRODUCTS.shoes.name);
    await expect(productsPage.cartBadge).toHaveText('1');
  });

  test('cart shows the chosen items and the correct total', async ({ productsPage, cartPage }) => {
    await productsPage.add(PRODUCTS.shoes.name);
    await productsPage.add(PRODUCTS.monitor.name);
    await productsPage.openCart();

    await expect(cartPage.items).toHaveCount(2);
    await expect(cartPage.items.first()).toContainText(PRODUCTS.shoes.name);
    await expect(cartPage.total).toHaveText(`Total: ${money(PRODUCTS.shoes.priceCents + PRODUCTS.monitor.priceCents)}`);
  });

  test('removing the last item empties the cart and disables checkout', async ({ productsPage, cartPage }) => {
    await productsPage.add(PRODUCTS.bands.name);
    await productsPage.openCart();
    await cartPage.remove(PRODUCTS.bands.name);

    await expect(cartPage.emptyMessage).toBeVisible();
    await expect(cartPage.checkoutButton).toBeDisabled();
    await expect(cartPage.total).toHaveText('Total: $0.00');
  });

  test('cart survives a page reload', async ({ page, productsPage }) => {
    await productsPage.add(PRODUCTS.monitor.name);
    await page.reload();
    await expect(productsPage.cartBadge).toHaveText('1');
  });
});
