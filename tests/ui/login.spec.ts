import { test, expect } from '../../support/fixtures';
import { USERS } from '../../support/test-data';

// These tests start logged out, so they opt out of the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard user lands on the products page', { tag: '@smoke' }, async ({ page, loginPage, productsPage }) => {
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await expect(page).toHaveURL(/products\.html/);
    await expect(productsPage.heading).toBeVisible();
  });

  test('wrong password shows an error and stays on login', async ({ page, loginPage }) => {
    await loginPage.login(USERS.standard.username, 'wrong-password');
    await expect(loginPage.error).toHaveText('Username and password do not match');
    await expect(page).toHaveURL(/login\.html/);
  });

  test('locked user is refused', async ({ loginPage }) => {
    await loginPage.login(USERS.locked.username, USERS.locked.password);
    await expect(loginPage.error).toHaveText('This account is locked');
  });

  const missingFields = [
    { case: 'username', username: '', password: 'Passw0rd!', message: 'Username is required' },
    { case: 'password', username: 'demo_user', password: '', message: 'Password is required' },
  ];
  for (const { case: field, username, password, message } of missingFields) {
    test(`missing ${field} is caught before calling the API`, async ({ page, loginPage }) => {
      let apiCalled = false;
      page.on('request', (req) => {
        if (req.url().includes('/api/login')) apiCalled = true;
      });
      await loginPage.login(username, password);
      await expect(loginPage.error).toHaveText(message);
      expect(apiCalled, 'form should validate on the client first').toBe(false);
    });
  }

  test('protected pages redirect to login when signed out', async ({ page }) => {
    await page.goto('/cart.html');
    await expect(page).toHaveURL(/login\.html/);
  });
});
