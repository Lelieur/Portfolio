import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl } from './database.mjs';
test('database guard never falls back to application data or accepts non-test targets', () => {
  for (const value of ['', 'invalid', 'postgresql://localhost/portfolio', 'postgresql://localhost/portfolio_test?schema=live', 'https://localhost/portfolio_test']) assert.throws(() => testDatabaseUrl(value));
  assert.equal(testDatabaseUrl('postgresql://localhost/portfolio_test'), 'postgresql://localhost/portfolio_test');
});
