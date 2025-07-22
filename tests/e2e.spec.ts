import { test, expect } from '@playwright/test';

test.describe('End-to-End User Journey', () => {
  test('should allow a user to create a project and interact with the visualization', async ({ page }) => {
    // The user is already logged in thanks to the auth setup.
    await page.goto('/app');

    // Step 2: Create a new project
    const uniqueProjectName = `My E2E Project ${Date.now()}`;

    // Wait for the projects view to load by checking for its heading.
    await expect(page.getByRole('heading', { name: 'Your Projects' })).toBeVisible();

    // Click the button to show the create project form.
    await page.getByRole('button', { name: 'New Project' }).click();

    // The form for creating a new project should now be visible.
    await expect(page.getByPlaceholder('Enter project name...')).toBeVisible();

    // Fill in the project details.
    await page.getByPlaceholder('Enter project name...').fill(uniqueProjectName);
    await page.getByPlaceholder('Enter project description...').fill('This is a test project created by an E2E test.');

    // Click the button to finalize creation.
    await page.getByRole('button', { name: 'Create Project' }).click();

    // After creation, the user should see the new project in their list.
    await expect(page.getByText(uniqueProjectName)).toBeVisible();

    // Step 3: Navigate to the project and test the visualization
    await page.getByText(uniqueProjectName).click();
    await expect(page.locator('svg.network-visualization')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zoom In' })).toBeVisible();

    const initialTransform = await page.locator('svg.network-visualization > g').getAttribute('transform');
    await page.getByRole('button', { name: 'Zoom In' }).click();
    const newTransform = await page.locator('svg.network-visualization > g').getAttribute('transform');
    expect(newTransform).not.toEqual(initialTransform);
  });
});
