import assert from 'node:assert/strict';
import { test } from './runner.mjs';
import { apiOrigin } from '../src/config/env.mjs';

test('health forwarding defaults to the local API', () => {
  assert.equal(apiOrigin(), 'http://127.0.0.1:4000');
  assert.equal(apiOrigin('https://api.example.com'), 'https://api.example.com');
});

test('reject invalid origins, credentials, paths and query strings', () => {
  for (const value of [
    '',
    'ftp://example.com',
    'https://user@example.com',
    'https://a/b',
    'https://a?q',
  ]) {
    assert.throws(() => apiOrigin(value), /API_ORIGIN/);
  }
});
