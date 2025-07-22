import { test, expect } from '@playwright/test';

test('should navigate to the app page when clicking get started', async ({ page }) => {
  // Start from the index page (the baseURL is set in the config)
  await page.goto('/');

  // Find an element with the text 'Get Started' and click it
  await page.getByRole('link', { name: 'Get Started' }).click();

  // The new URL should be "/app"
  await expect(page).toHaveURL(/.*app/);

  // The new page should contain a "Sign In" button
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
});
