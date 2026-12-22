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

test('theme dropdown uses keyboard, persists theme, and input has neutral focus', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /Color theme/ });
  await toggle.click();
  await page.getByRole('option', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const field = page.getByPlaceholder('Your everyday essentials');
  await field.focus();
  await expect(field).toHaveCSS('border-top-color', 'rgb(255, 255, 255)');
  await expect(field).toHaveCSS('outline-style', 'none');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toggle.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(page.locator('.navbar')).toHaveCSS('border-top-left-radius', '18px');
});
