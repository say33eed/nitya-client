import { expect, test } from '@playwright/test';

test('the temporary App Router page renders', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  const headers = response.headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['x-frame-options']).toBe('DENY');
  await expect(page.getByRole('heading', { name: 'nitya' })).toBeVisible();
  await expect(page.getByText('Frontend smoke test')).toBeVisible();
});

test('the production rewrite forwards health requests', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.headers()['x-nitya-fixture']).toBe('health-4417');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ data: { service: 'nitya-server', status: 'ok' } });
});
