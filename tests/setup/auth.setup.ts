import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { AUTH_FILE, USERS } from '../../support/test-data';

// Runs once before the UI projects. Logging in through the real form here (instead of in
// every test) keeps the suite fast while still covering the login flow end to end.
setup('log in as the standard user', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(USERS.standard.username, USERS.standard.password);
  await expect(page).toHaveURL(/products/);
  await page.context().storageState({ path: AUTH_FILE });
});
