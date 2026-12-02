import { APIRequestContext, expect } from '@playwright/test';
import { USERS } from './test-data';

export type OrderItem = { productId: number; qty: number };
export type Shipping = { name: string; zip: string };

/** Thin wrapper around the shop's REST API, so specs read as intent rather than HTTP plumbing. */
export class ShopApi {
  constructor(private readonly request: APIRequestContext, private token?: string) {}

  login(username: string = USERS.standard.username, password: string = USERS.standard.password) {
    return this.request.post('/api/login', { data: { username, password } });
  }

  /** Logs in and remembers the token for later calls. */
  async authenticate(user: { username: string; password: string } = USERS.standard) {
    const res = await this.login(user.username, user.password);
    await expect(res, 'login should succeed').toBeOK();
    this.token = (await res.json()).token;
    return this;
  }

  private get authHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  products() {
    return this.request.get('/api/products');
  }

  product(id: number) {
    return this.request.get(`/api/products/${id}`);
  }

  createOrder(items: OrderItem[], shipping: Shipping) {
    return this.request.post('/api/orders', { data: { items, shipping }, headers: this.authHeaders });
  }

  getOrder(id: number) {
    return this.request.get(`/api/orders/${id}`, { headers: this.authHeaders });
  }

  cancelOrder(id: number) {
    return this.request.delete(`/api/orders/${id}`, { headers: this.authHeaders });
  }
}
