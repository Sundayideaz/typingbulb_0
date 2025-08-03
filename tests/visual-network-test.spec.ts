import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView V2 Visual Test', () => {
  test('should show network visualization', async ({ page }) => {
    // Navigate to the auth-ready component
    await page.goto('/test-modular-v2-auth');
    
    // Wait for the component to load
    await page.waitForTimeout(3000);
    
    // Take a screenshot of the entire page
    await page.screenshot({ 
      path: 'network-visualization-screenshot.png',
      fullPage: true 
    });
    
    // Check if we can see the network canvas
    const networkCanvas = page.locator('canvas, svg, .network-canvas, [data-testid="network-canvas"]');
    const isVisible = await networkCanvas.isVisible();
    
    console.log('Network canvas visible:', isVisible);
    
    // Check if we have any network data
    const hasNetworkData = await page.evaluate(() => {
      // Look for any network-related elements
      const elements = document.querySelectorAll('[class*="node"], [class*="network"], canvas, svg');
      console.log('Found network elements:', elements.length);
      return elements.length > 0;
    });
    
    console.log('Has network elements:', hasNetworkData);
    
    // Check console for any network loading messages
    const logs: string[] = [];
    page.on('console', msg => logs.push(msg.text()));
    
    // Wait a bit more to capture any console messages
    await page.waitForTimeout(2000);
    
    console.log('Console logs:', logs.filter(log => 
      log.includes('network') || 
      log.includes('node') || 
      log.includes('canvas') ||
      log.includes('User:')
    ));
    
    // Verify the page loaded
    await expect(page.locator('text=Network View').first()).toBeVisible();
  });
});
