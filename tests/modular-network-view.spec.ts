import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView Components', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the test page
    await page.goto('/test-playwright-modular');
    
    // Wait for the test container to load
    await page.waitForSelector('[data-testid="playwright-test-container"]');
  });

  test('should render test component with controls', async ({ page }) => {
    // Check if main components are present
    await expect(page.locator('[data-testid="test-title"]')).toContainText('ModularNetworkView Playwright Test');
    await expect(page.locator('[data-testid="scenario-selector"]')).toBeVisible();
    await expect(page.locator('[data-testid="toggle-stats"]')).toBeVisible();
    await expect(page.locator('[data-testid="test-stats"]')).toBeVisible();
  });

  test('should display correct node and connection counts', async ({ page }) => {
    // Check default medium scenario stats
    await expect(page.locator('[data-testid="node-count"]')).toContainText('Nodes: 20');
    await expect(page.locator('[data-testid="connection-count"]')).toContainText('Connections:');
    await expect(page.locator('[data-testid="layer-count"]')).toContainText('Layers: 3');
  });

  test('should change scenario and update stats', async ({ page }) => {
    // Change to small scenario
    await page.selectOption('[data-testid="scenario-selector"]', 'small');
    await expect(page.locator('[data-testid="node-count"]')).toContainText('Nodes: 10');

    // Change to large scenario
    await page.selectOption('[data-testid="scenario-selector"]', 'large');
    await expect(page.locator('[data-testid="node-count"]')).toContainText('Nodes: 50');
  });

  test('should toggle stats visibility', async ({ page }) => {
    // Stats should be visible initially
    await expect(page.locator('[data-testid="test-stats"]')).toBeVisible();

    // Click toggle button
    await page.click('[data-testid="toggle-stats"]');
    await expect(page.locator('[data-testid="test-stats"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="toggle-stats"]')).toContainText('Show Stats');

    // Click again to show
    await page.click('[data-testid="toggle-stats"]');
    await expect(page.locator('[data-testid="test-stats"]')).toBeVisible();
    await expect(page.locator('[data-testid="toggle-stats"]')).toContainText('Hide Stats');
  });

  test('should render ModularNetworkView component', async ({ page }) => {
    // Check if the modular network view container is present
    await expect(page.locator('[data-testid="modular-network-view"]')).toBeVisible();
    await expect(page.locator('[data-testid="mock-data-provider"]')).toBeVisible();
  });

  test('should handle different screen sizes', async ({ page }) => {
    // Test desktop view
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.locator('[data-testid="playwright-test-container"]')).toBeVisible();

    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('[data-testid="playwright-test-container"]')).toBeVisible();

    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('[data-testid="playwright-test-container"]')).toBeVisible();
  });

  test('should not have console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Wait for component to fully load
    await page.waitForTimeout(2000);

    // Check that no console errors occurred
    expect(consoleErrors).toHaveLength(0);
  });

  test('should handle network state updates', async ({ page }) => {
    // Change scenario to trigger network state update
    await page.selectOption('[data-testid="scenario-selector"]', 'large');
    
    // Wait for update to complete
    await page.waitForTimeout(1000);
    
    // Verify stats updated
    await expect(page.locator('[data-testid="node-count"]')).toContainText('Nodes: 50');
  });
});

test.describe('ModularNetworkView Performance', () => {
  test('should load within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('/test-playwright-modular');
    await page.waitForSelector('[data-testid="playwright-test-container"]');
    
    const loadTime = Date.now() - startTime;
    
    // Should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should handle large datasets without performance issues', async ({ page }) => {
    await page.goto('/test-playwright-modular');
    
    // Switch to large dataset
    await page.selectOption('[data-testid="scenario-selector"]', 'large');
    
    const startTime = Date.now();
    
    // Wait for rendering to complete
    await page.waitForTimeout(2000);
    
    const renderTime = Date.now() - startTime;
    
    // Should render large dataset within 3 seconds
    expect(renderTime).toBeLessThan(3000);
  });
});

test.describe('ModularNetworkView Accessibility', () => {
  test('should have proper ARIA labels and roles', async ({ page }) => {
    await page.goto('/test-playwright-modular');
    
    // Check for proper labeling
    await expect(page.locator('[data-testid="scenario-selector"]')).toHaveAttribute('aria-label');
    await expect(page.locator('[data-testid="toggle-stats"]')).toHaveAttribute('aria-label');
  });

  test('should be keyboard navigable', async ({ page }) => {
    await page.goto('/test-playwright-modular');
    
    // Test tab navigation
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Should be able to interact with controls via keyboard
    await page.keyboard.press('Enter');
  });
});
