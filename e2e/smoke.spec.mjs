import { expect, test } from '@playwright/test';

test('the grocery homepage renders', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  const headers = response.headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['x-frame-options']).toBe('DENY');
  await expect(
    page.getByRole('heading', { name: /Freshness starts here|Good food|More time for living/ }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Shop Now' })).toBeVisible();
});

test('the production rewrite forwards health requests', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.headers()['x-nitya-fixture']).toBe('health-4417');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ data: { service: 'nitya-server', status: 'ok' } });
});

test('auth proxy preserves cookies, origin, query and redirects', async ({ request }) => {
  const response = await request.get('/api/auth/get-session?test=1', {
    headers: { cookie: 'session=test', origin: 'http://127.0.0.1:3417' },
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    cookie: 'session=test',
    origin: 'http://127.0.0.1:3417',
  });
  expect(
    response.headersArray().filter(({ name }) => name.toLowerCase() === 'set-cookie'),
  ).toHaveLength(2);
  expect(response.headers()['cache-control']).toBe('no-store');
  const redirect = await request.get('/api/auth/callback/google', { maxRedirects: 0 });
  expect(redirect.status()).toBe(302);
  expect(redirect.headers().location).toBe('https://example.com/complete');
});

test('theme toggle persists theme and input has neutral focus', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.goto('/login');
  const field = page.getByPlaceholder('you@example.com');
  await field.focus();

  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('border-color', 'rgb(255, 255, 255)');
  await expect(field).toHaveCSS('box-shadow', 'none');

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await field.focus();
  await expect(field).toHaveCSS('border-color', 'rgb(8, 8, 8)');
});
