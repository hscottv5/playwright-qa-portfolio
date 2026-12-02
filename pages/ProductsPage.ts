import { Locator, Page } from '@playwright/test';

export class ProductsPage {
  readonly heading: Locator;
  readonly cards: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;
  readonly logoutLink: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Products' });
    this.cards = page.getByTestId('product-card');
    this.cartBadge = page.getByTestId('cart-badge');
    this.cartLink = page.getByRole('link', { name: 'Cart' });
    this.logoutLink = page.getByRole('link', { name: 'Log out' });
  }

  async goto() {
    await this.page.goto('/products.html');
  }

  card(productName: string) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name: productName }) });
  }

  async add(productName: string) {
    await this.page.getByRole('button', { name: `Add ${productName}` }).click();
  }

  async remove(productName: string) {
    await this.page.getByRole('button', { name: `Remove ${productName}` }).click();
  }

  async openCart() {
    await this.cartLink.click();
  }
}
