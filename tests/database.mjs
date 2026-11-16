import { execFileSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

export function testDatabaseUrl(value = process.env.TEST_DATABASE_URL) {
  if (!value) throw new Error('TEST_DATABASE_URL is required; use a dedicated PostgreSQL database ending in _test');
  let url;
  try { url = new URL(value); } catch { throw new Error('Invalid TEST_DATABASE_URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !/^\/[a-zA-Z0-9_-]+_test$/.test(url.pathname) || (url.searchParams.has('schema') && url.searchParams.get('schema') !== 'public')) throw new Error('TEST_DATABASE_URL must target a dedicated database ending in _test, using public schema');
  return value;
}
export function testClient() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: testDatabaseUrl(), connectionTimeoutMillis: 5000 }) });
}
export function prepareDatabase() {
  const url = testDatabaseUrl();
  try { execFileSync('node_modules/.bin/prisma', ['db', 'push', '--schema', 'prisma/schema.prisma'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe', timeout: 120_000 }); } catch { throw new Error('Could not prepare the dedicated test database with Prisma; check local PostgreSQL and Prisma CLI. No reset or data-loss approval was used.'); }
}
