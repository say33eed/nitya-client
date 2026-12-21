import { expect, test } from '@playwright/test';

test('the temporary App Router page renders', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'nitya' })).toBeVisible();
  await expect(page.getByText('Frontend smoke test')).toBeVisible();
});
