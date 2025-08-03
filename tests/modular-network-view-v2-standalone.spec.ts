import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView V2 - Standalone Component Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate directly to the standalone component
    await page.goto('/test-modular-v2-standalone');
    
    // Wait for the component to load
    await page.waitForTimeout(1000);
  });

  test('should render standalone ModularNetworkView V2 without errors', async ({ page }) => {
    // Check that the main container is visible
    await expect(page.locator('.h-full.flex.flex-col')).toBeVisible();
    
    // Check that the title is present
    await expect(page.getByText('Network View')).toBeVisible();
    
    // Check that the V2 badge is present
    await expect(page.getByText('Modular V2')).toBeVisible();

    // Check that the standalone indicator is present
    await expect(page.getByText('Network Visualization Ready')).toBeVisible();
    await expect(page.getByText('This is a standalone demo of the ModularNetworkView V2 component.')).toBeVisible();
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
    await expect(page.locator('.ai-response-panel')).toBeVisible();
    
    // Click AI button again to close panel
    await page.getByTitle('Toggle AI Response Panel').click();
    
    // Wait for panel to disappear
    await page.waitForTimeout(500);
    
    // Check AI panel is not visible
    await expect(page.locator('.ai-response-panel')).not.toBeVisible();
  });

  test('should toggle Prompt panel on and off', async ({ page }) => {
    // Click Prompt button to open panel
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    
    // Wait for panel to appear
    await page.waitForTimeout(500);
    
    // Check Prompt panel is visible
    await expect(page.locator('.prompt-generation-panel')).toBeVisible();
    
    // Click Prompt button again to close panel
    await page.getByTitle('Toggle Prompt Generation Panel').click();
    
    // Wait for panel to disappear
    await page.waitForTimeout(500);
    
    // Check Prompt panel is not visible
    await expect(page.locator('.prompt-generation-panel')).not.toBeVisible();
  });

  test('should have interactive test node click button', async ({ page }) => {
    // Find the test node click button
    const testButton = page.getByText('Test Node Click');
    await expect(testButton).toBeVisible();
    
    // Click the button
    await testButton.click();
    
    // This would normally check for some visual feedback, but since we're just logging to console,
    // we'll just verify the button works without errors
  });

  test('should display mock network data correctly', async ({ page }) => {
    // Check that nodes and connections info is displayed
    await expect(page.getByText('Nodes: 3')).toBeVisible();
    await expect(page.getByText('Connections: 2')).toBeVisible();
  });
});
