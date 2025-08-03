import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView V2 - Production Ready Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to main app first (where user is logged in)
    await page.goto('/app');
    
    // Wait a moment for any auth checks
    await page.waitForTimeout(2000);
    
    // Then navigate to the V2 test component
    await page.goto('/test-modular-v2');
    
    // Wait for the component to load
    await page.waitForTimeout(3000);
  });

  test('should render ModularNetworkView V2 without errors', async ({ page }) => {
    // Check that the main container is visible
    await expect(page.locator('.h-full.flex.flex-col')).toBeVisible();
    
    // Check that the title is present
    await expect(page.getByText('Network View')).toBeVisible();
    
    // Check that the V2 badge is present
    await expect(page.getByText('Modular V2')).toBeVisible();
  });

  test('should have functional toolbar with all buttons', async ({ page }) => {
    // Check AI button is present and clickable
    const aiButton = page.getByTitle('Toggle AI Response Panel');
    await expect(aiButton).toBeVisible();
    
    // Check Prompt button is present and clickable
    const promptButton = page.getByTitle('Toggle Prompt Generation Panel');
    await expect(promptButton).toBeVisible();
    
    // Check Reset button is present and clickable
    const resetButton = page.getByTitle('Reset Network');
    await expect(resetButton).toBeVisible();
  });

  test('should toggle AI panel on and off', async ({ page }) => {
    // Click AI button to open panel
    await page.getByTitle('Toggle AI Response Panel').click();
    
    // Wait for panel to appear
    await page.waitForTimeout(500);
    
    // Check AI panel is visible
    await expect(page.getByText('AI Assistant')).toBeVisible();
    
    // Click AI button again to close panel
    await page.getByTitle('Toggle AI Response Panel').click();
    
    // Wait for panel to disappear
    await page.waitForTimeout(500);
    
    // Check AI panel is hidden
    await expect(page.getByText('AI Assistant')).not.toBeVisible();
  });

  test('should toggle Prompt panel on and off', async ({ page }) => {
    // Click Prompt button to open panel
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    
    // Wait for panel to appear
    await page.waitForTimeout(500);
    
    // Check Prompt panel is visible
    await expect(page.getByText('Prompt Generator')).toBeVisible();
    
    // Click Prompt button again to close panel
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    
    // Wait for panel to disappear
    await page.waitForTimeout(500);
    
    // Check Prompt panel is hidden
    await expect(page.getByText('Prompt Generator')).not.toBeVisible();
  });

  test('should have network visualization area', async ({ page }) => {
    // Check that the network canvas area exists
    const networkArea = page.locator('.flex-1.relative');
    await expect(networkArea).toBeVisible();
    
    // Check for network stats overlay
    await expect(page.getByText('Nodes:')).toBeVisible();
    await expect(page.getByText('Connections:')).toBeVisible();
  });

  test('should have controls panel on desktop', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 });
    
    // Check that controls panel is visible on desktop
    await expect(page.getByText('Network Controls')).toBeVisible();
    
    // Check for quick stats
    await expect(page.getByText('Nodes')).toBeVisible();
    await expect(page.getByText('Connections')).toBeVisible();
  });

  test('should adapt to mobile layout', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Wait for layout to adapt
    await page.waitForTimeout(1000);
    
    // Check that mobile indicator is present
    await expect(page.getByText('Mobile View - Swipe for controls')).toBeVisible();
  });

  test('should handle AI panel interactions', async ({ page }) => {
    // Open AI panel
    await page.getByTitle('Toggle AI Response Panel').click();
    await page.waitForTimeout(500);
    
    // Check AI panel content
    await expect(page.getByText('AI Assistant')).toBeVisible();
    await expect(page.getByPlaceholder(/Ask me anything about your network/)).toBeVisible();
    
    // Type a question
    await page.getByPlaceholder(/Ask me anything about your network/).fill('What patterns do you see?');
    
    // Click Ask AI button
    await page.getByText('Ask AI').click();
    
    // Wait for response (simulated)
    await page.waitForTimeout(2000);
    
    // Check that a response appears
    await expect(page.getByText('AI Analysis:')).toBeVisible();
  });

  test('should handle prompt generation', async ({ page }) => {
    // Open Prompt panel
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    await page.waitForTimeout(500);
    
    // Check Prompt panel content
    await expect(page.getByText('Prompt Generator')).toBeVisible();
    await expect(page.getByText('Select Template:')).toBeVisible();
    
    // Check that a prompt is generated by default
    await expect(page.getByText('Generated Prompt:')).toBeVisible();
    
    // Try changing template
    await page.selectOption('select', 'optimization');
    await page.waitForTimeout(500);
    
    // Check that prompt content updates
    await expect(page.getByText('optimization opportunities')).toBeVisible();
    
    // Test copy button
    await page.getByText('Copy').click();
    // Note: Clipboard testing would require additional setup
  });

  test('should handle reset functionality', async ({ page }) => {
    // Click reset button
    await page.getByTitle('Reset Network').click();
    
    // Should not throw any errors (basic functionality test)
    // The actual reset behavior would depend on the implementation
    await page.waitForTimeout(1000);
    
    // Component should still be functional after reset
    await expect(page.getByText('Network View')).toBeVisible();
  });

  test('should be responsive across different screen sizes', async ({ page }) => {
    // Test desktop
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.getByText('Network View')).toBeVisible();
    
    // Test tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByText('Network View')).toBeVisible();
    
    // Test mobile
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByText('Network View')).toBeVisible();
    await expect(page.getByText('Mobile View')).toBeVisible();
  });

  test('should not have console errors', async ({ page }) => {
    const errors: string[] = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    // Interact with various components
    await page.getByTitle('Toggle AI Response Panel').click();
    await page.waitForTimeout(500);
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    await page.waitForTimeout(500);
    await page.getByTitle('Reset Network').click();
    await page.waitForTimeout(1000);
    
    // Check that no errors occurred
    expect(errors.filter(error => !error.includes('404'))).toHaveLength(0);
  });

  test('performance: should load within reasonable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('/test-modular-v2');
    await page.waitForSelector('[class*="h-full flex flex-col"]');
    
    const loadTime = Date.now() - startTime;
    
    // Should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should handle both panels open simultaneously', async ({ page }) => {
    // Open both panels
    await page.getByTitle('Toggle AI Response Panel').click();
    await page.waitForTimeout(500);
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    await page.waitForTimeout(500);
    
    // Both panels should be visible
    await expect(page.getByText('AI Assistant')).toBeVisible();
    await expect(page.getByText('Prompt Generator')).toBeVisible();
    
    // Close both panels
    await page.getByTitle('Toggle AI Response Panel').click();
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    await page.waitForTimeout(500);
    
    // Both panels should be hidden
    await expect(page.getByText('AI Assistant')).not.toBeVisible();
    await expect(page.getByText('Prompt Generator')).not.toBeVisible();
  });
});
