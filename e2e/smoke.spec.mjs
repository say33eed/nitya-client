import { expect, test } from '@playwright/test';

test('the temporary App Router page renders', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'nitya' })).toBeVisible();
  await expect(page.getByText('Frontend smoke test')).toBeVisible();
});

test('the production rewrite forwards health requests', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ data: { service: 'nitya-server', status: 'ok' } });
});
