import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { prepareDatabase, testDatabaseUrl } from './database.mjs';

prepareDatabase();
const result = spawnSync('node_modules/.bin/playwright', ['test', ...process.argv.slice(2)], {
  env: { ...process.env, DATABASE_URL: testDatabaseUrl(), AUTH_SECRET: randomBytes(32).toString('hex'), AUTH_TRUST_HOST: 'true' }, stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
