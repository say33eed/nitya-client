import test from 'node:test';
import assert from 'node:assert/strict';
import { failureKind, messageKind, readFailureMessages } from '../src/lib/failure.ts';
import { dashboardView } from '../src/lib/dashboard-view.ts';
import { requestData } from '../src/lib/catalogue.ts';

test('authentication, permission, missing route, limits and service failures are distinct', () => {
  for (const [status, expected] of [
    [401, 'sign-in'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [429, 'rate-limit'],
    [503, 'unavailable'],
    [0, 'unavailable'],
    [400, 'error'],
  ] as const) {
    assert.equal(failureKind(status), expected);
    assert.equal(messageKind(readFailureMessages[expected]), expected);
  }
});

test('reads classify HTML failures and malformed successful responses safely', async (t) => {
  for (const status of [401, 403, 404, 429, 503, 200]) {
    t.mock.method(
      globalThis,
      'fetch',
      async () => new Response('<html>Internal server details</html>', { status }),
    );
    await assert.rejects(requestData('/api/example'), {
      message: readFailureMessages[failureKind(status === 200 ? 502 : status)],
    });
    t.mock.restoreAll();
  }
});

test('cart mutation failure instructs users to check their cart rather than repeat a write', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  await assert.rejects(
    requestData('/api/cart', { method: 'POST' }),
    /Check your cart before trying again/,
  );
});

test('valid server validation messages remain available to mutation forms', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { message: 'Category already exists.' } }, { status: 409 }),
  );
  await assert.rejects(
    requestData('/api/manager/categories', { method: 'POST' }),
    /Category already exists/,
  );
});

test('dashboard view resolution rejects unknown and ambiguous destinations', () => {
  assert.equal(dashboardView(undefined), 'overview');
  assert.equal(dashboardView('categories'), 'categories');
  assert.equal(dashboardView('missing'), null);
  assert.equal(dashboardView(''), null);
  assert.equal(dashboardView(['cart', 'categories']), null);
});
