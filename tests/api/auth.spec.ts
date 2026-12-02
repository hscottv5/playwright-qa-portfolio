import { test, expect } from '@playwright/test';
import { ShopApi } from '../../support/api-client';
import { USERS } from '../../support/test-data';

test.describe('POST /api/login', () => {
  test('returns a token for valid credentials', { tag: '@smoke' }, async ({ request }) => {
    const res = await new ShopApi(request).login();
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.username).toBe(USERS.standard.username);
    expect(body.token).toMatch(/^[a-f0-9]{48}$/);
  });

  test('401 for a wrong password, without saying which field was wrong', async ({ request }) => {
    const res = await new ShopApi(request).login(USERS.standard.username, 'nope');
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Username and password do not match' });
  });

  test('401 for an unknown user, same message as a wrong password', async ({ request }) => {
    const res = await new ShopApi(request).login('no_such_user', 'whatever');
    expect(res.status()).toBe(401);
    expect((await res.json()).error).toBe('Username and password do not match');
  });

  test('403 for a locked account', async ({ request }) => {
    const res = await new ShopApi(request).login(USERS.locked.username, USERS.locked.password);
    expect(res.status()).toBe(403);
  });

  test('400 when the body is missing fields', async ({ request }) => {
    const res = await request.post('/api/login', { data: {} });
    expect(res.status()).toBe(400);
  });
});

test.describe('Protected endpoints', () => {
  test('reject requests with no token', async ({ request }) => {
    const res = await request.post('/api/orders', { data: { items: [] } });
    expect(res.status()).toBe(401);
  });

  test('reject requests with a made-up token', async ({ request }) => {
    const res = await request.get('/api/orders/1', { headers: { Authorization: 'Bearer not-a-real-token' } });
    expect(res.status()).toBe(401);
  });
});
