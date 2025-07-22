import { test as setup, expect } from '@playwright/test';

const authFile = 'playwright/.auth/user.json';

setup('authenticate', async ({ page }) => {
  await page.goto('/app');
  await page.getByPlaceholder('Enter your email').fill('sunilrajgopal@yahoo.com');
  await page.getByPlaceholder('Enter your password').fill('Typing@Bulb@123');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('navigation').filter({ has: page.getByRole('button', { name: /sunilrajgopal@yahoo.com/i }) })).toBeVisible();

  await page.context().storageState({ path: authFile });
});
