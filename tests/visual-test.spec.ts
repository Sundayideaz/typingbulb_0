import { test, expect } from '@playwright/test';

test.describe('Visual Test for ModularNetworkView', () => {
  test('take screenshot of the component', async ({ page }) => {
    // Navigate to main app first
    await page.goto('/app');
    await page.waitForTimeout(2000);
    
    // Navigate to test component
    await page.goto('/test-playwright-modular');
    
    // Wait for component to load
    await page.waitForTimeout(3000);
    
    // Take a screenshot
    await page.screenshot({ 
      path: 'test-results/modular-network-view-screenshot.png',
      fullPage: true 
    });
    
    // Check if the component container exists
    const container = page.locator('[data-testid="modular-network-view"]');
    await expect(container).toBeVisible();
    
    // Check if we can see the title
    await expect(page.getByText('ModularNetworkView Playwright Test')).toBeVisible();
    
    // Check if stats are visible
    await expect(page.getByText('Nodes:')).toBeVisible();
    await expect(page.getByText('Connections:')).toBeVisible();
    
    console.log('✅ Visual test completed - screenshot saved');
  });
});
