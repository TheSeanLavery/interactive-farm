import { test, expect } from '@playwright/test';

test('Take screenshot', async ({ page }) => {
  await page.goto('http://localhost:5555/');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'artifacts/grass.png' });
});
