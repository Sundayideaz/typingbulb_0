import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView Component Tests (No Auth Required)', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to main app first (where user is logged in)
    await page.goto('/app');
    
    // Wait a moment for any auth checks
    await page.waitForTimeout(2000);
    
    // Then navigate to the test component
    await page.goto('/test-playwright-modular');
    
    // Wait for the component to load
    await page.waitForSelector('[data-testid="modular-network-view"]');
  });

  test('should render the test component without errors', async ({ page }) => {
    // Check that the main container is visible
    await expect(page.getByTestId('modular-network-view')).toBeVisible();
    
    // Check that the title is present
    await expect(page.getByText('ModularNetworkView Playwright Test')).toBeVisible();
    
    // Check that stats are displayed
    await expect(page.getByTestId('node-count')).toBeVisible();
    await expect(page.getByTestId('connection-count')).toBeVisible();
  });

  test('should display correct node and connection counts', async ({ page }) => {
    // Check default medium scenario (20 nodes)
    await expect(page.getByTestId('node-count')).toContainText('Nodes: 20');
    await expect(page.getByTestId('connection-count')).toContainText('Connections: 28');
    await expect(page.getByTestId('activated-count')).toContainText('Activated: 5');
    await expect(page.getByTestId('layer-count')).toContainText('Layers: 3');
  });

  test('should allow scenario switching', async ({ page }) => {
    // Switch to small scenario
    await page.selectOption('[data-testid="scenario-selector"]', 'small');
    
    // Wait for update and check new counts
    await expect(page.getByTestId('node-count')).toContainText('Nodes: 10');
    
    // Switch to large scenario
    await page.selectOption('[data-testid="scenario-selector"]', 'large');
    
    // Wait for update and check new counts
    await expect(page.getByTestId('node-count')).toContainText('Nodes: 50');
  });

  test('should toggle stats visibility', async ({ page }) => {
    // Stats should be visible by default
    await expect(page.getByTestId('test-stats')).toBeVisible();
    
    // Click toggle button
    await page.click('[data-testid="toggle-stats"]');
    
    // Stats should be hidden
    await expect(page.getByTestId('test-stats')).not.toBeVisible();
    
    // Click toggle button again
    await page.click('[data-testid="toggle-stats"]');
    
    // Stats should be visible again
    await expect(page.getByTestId('test-stats')).toBeVisible();
  });

  test('should have interactive controls', async ({ page }) => {
    // Check that reset button is present and clickable
    await expect(page.getByText('Reset Network')).toBeVisible();
    
    // Check that keyword input is present
    await expect(page.getByPlaceholder('Start typing keywords...')).toBeVisible();
    
    // Check that quick keywords are displayed
    await expect(page.getByText('Apple')).toBeVisible();
    await expect(page.getByText('Google')).toBeVisible();
    await expect(page.getByText('Microsoft')).toBeVisible();
  });

  test('should handle reset button click', async ({ page }) => {
    // Click reset button
    await page.click('button:has-text("Reset Network")');
    
    // Should not throw any errors (basic functionality test)
    // The actual reset behavior would depend on the implementation
  });

  test('should be responsive on different screen sizes', async ({ page }) => {
    // Test desktop view (default)
    await expect(page.getByTestId('modular-network-view')).toBeVisible();
    
    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByTestId('modular-network-view')).toBeVisible();
    
    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByTestId('modular-network-view')).toBeVisible();
  });

  test('should not have console errors', async ({ page }) => {
    const errors: string[] = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Interact with the component
    await page.click('[data-testid="toggle-stats"]');
    await page.selectOption('[data-testid="scenario-selector"]', 'small');
    
    // Wait a bit for any async operations
    await page.waitForTimeout(1000);
    
    // Check that no errors occurred
    expect(errors).toHaveLength(0);
  });

  test('performance: should load within reasonable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('/test-playwright-modular');
    await page.waitForSelector('[data-testid="modular-network-view"]');
    
    const loadTime = Date.now() - startTime;
    
    // Should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });
});
