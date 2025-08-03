import { test, expect } from '@playwright/test';

test.describe('ModularNetworkView V2 Auth-Ready Component', () => {
  test('should load with authentication handling', async ({ page }) => {
    // Navigate to the auth-ready component
    await page.goto('/test-modular-v2-auth');
    
    // Wait for the component to initialize
    await page.waitForTimeout(1000);
    
    // Verify the component title is visible
    await expect(page.locator('text=Network View').first()).toBeVisible();
    await expect(page.locator('text=Modular V2').first()).toBeVisible();
    
    // Verify the toolbar is visible
    await expect(page.locator('button:has-text("AI")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Prompts")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Reset")').first()).toBeVisible();
    
    // Verify that either the network is loading or an offline user ID is shown
    const offlineUserVisible = await page.locator('text=/User: as:offline.*/').isVisible();
    const loadingVisible = await page.locator('text=Loading').first().isVisible();
    
    expect(offlineUserVisible || loadingVisible).toBeTruthy();
  });
  
  test('should handle toolbar button clicks', async ({ page }) => {
    // Navigate to the auth-ready component
    await page.goto('/test-modular-v2-auth');
    
    // Wait for the component to initialize
    await page.waitForTimeout(2000);
    
    // Verify toolbar buttons are present first
    await expect(page.locator('button:has-text("AI")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Prompts")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Reset")').first()).toBeVisible();
    
    // Click the Reset button (simplest test)
    await page.locator('button:has-text("Reset")').first().click();
    
    // Verify the component is still visible after reset
    await expect(page.locator('text=Network View').first()).toBeVisible();
  });
  
  test('should handle authentication state properly', async ({ page }) => {
    // Navigate to the auth-ready component
    await page.goto('/test-modular-v2-auth');
    
    // Wait for the component to initialize and handle auth
    await page.waitForTimeout(3000);
    
    // Verify the component renders properly
    await expect(page.locator('text=Network View').first()).toBeVisible();
    
    // Check if we have any user state displayed (authenticated or offline)
    const hasUserInfo = await page.locator('text=/User:/').first().isVisible();
    
    // Should have some user information displayed
    expect(hasUserInfo).toBeTruthy();
  });
});
