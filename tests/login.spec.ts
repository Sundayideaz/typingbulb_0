import { test, expect } from '@playwright/test';

test('should allow a user to log out', async ({ page }) => {
  // The user is already logged in thanks to the auth setup.
  await page.goto('/app');

  // Wait for the main navigation to ensure the page has loaded.
  await expect(page.getByRole('navigation').filter({ has: page.getByRole('button', { name: /sunilrajgopal@yahoo.com/i }) })).toBeVisible();

  // Click the user menu button to open it. It contains the user's email.
  await page.getByRole('button', { name: /sunilrajgopal@yahoo.com/i }).click();

  // Click the "Sign Out" button.
  await page.getByRole('button', { name: 'Sign Out' }).click();

  // After logging out, verify we are back on the sign-in page.
  await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
});
