import assert from 'node:assert/strict';
import { test } from './runner.mjs';
import { intendedRoute, authHref } from '../src/lib/auth-destination.ts';

test('intended routes preserve local dashboard destinations', () => {
  const path = '/dashboard?view=my-orders';
  assert.equal(intendedRoute(path), path);
  assert.equal(authHref('/login', path), '/login?next=' + encodeURIComponent(path));
});

test('intended routes reject external and ambiguous destinations', () => {
  for (const path of [
    'https://example.com',
    '//example.com',
    '/\\example.com',
    '/\texample.com',
    'dashboard',
    undefined,
  ]) {
    assert.equal(intendedRoute(path), '/dashboard');
  }
});
