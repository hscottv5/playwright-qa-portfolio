import { Locator, Page } from '@playwright/test';

export class CheckoutPage {
  readonly name: Locator;
  readonly zip: Locator;
  readonly placeOrder: Locator;
  readonly error: Locator;
  readonly confirmationHeading: Locator;
  readonly orderId: Locator;
  readonly orderTotal: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByLabel('Full name');
    this.zip = page.getByLabel('Zip code');
    this.placeOrder = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByRole('alert');
    this.confirmationHeading = page.getByRole('heading', { name: 'Thank you for your order!' });
    this.orderId = page.getByTestId('order-id');
    this.orderTotal = page.getByTestId('order-total');
  }

  async submit(shipping: { name: string; zip: string }) {
    await this.name.fill(shipping.name);
    await this.zip.fill(shipping.zip);
    await this.placeOrder.click();
  }
}
