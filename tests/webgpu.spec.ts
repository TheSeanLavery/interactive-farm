import { test, expect } from '@playwright/test';

test('Verify WebGPU canvas renders without errors', async ({ page }) => {
  const errors: string[] = [];

  // Capture all JavaScript exceptions
  page.on('pageerror', error => {
    errors.push(`Page Error: ${error.message}`);
  });

  // Capture any console errors 
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(`Console Error: ${msg.text()}`);
    }
  });

  console.log('Navigating to local development server...');
  await page.goto('http://localhost:5555/');
  
  // Wait to ensure the WebGPU engine has time to initialize
  await page.waitForTimeout(1000);

  // Leave it open for 15 solid seconds so the user can literally watch the wheat blow in the wind!
  console.log('Leaving the headed browser open for 15 seconds to observe the canvas...');
  await page.waitForTimeout(15000);

  // Fail the test if we caught any errors on the page
  if (errors.length > 0) {
    console.error('Errors found on page:', errors);
  }
  expect(errors.length).toBe(0);
});
