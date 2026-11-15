import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { guard, snapshot, read, write, account, run, selectModel } from './common.mjs';
import { session, normalizeLinks } from './session.mjs';
import { worker } from './worker.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-orchestration-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
  git('init'); git('config', 'user.email', 'test@example.com'); git('config', 'user.name', 'Test');
  fs.writeFileSync(path.join(root, '.gitignore'), '.orchestration/\n.env*\n');
  fs.writeFileSync(path.join(root, 'code.ts'), 'original\n');
  git('add', '.'); git('commit', '-m', 'fixture');
  return { root, git };
}
function verified(root) {
  write(path.join(root, '.orchestration/accounts.json'), Object.fromEntries(['google', 'copilot', 'cursor'].map(p => [p, { authenticated: true, includedQuotaAvailable: true, additionalSpendDisabled: true, model: p === 'copilot' ? 'auto' : 'included-test', checkedAt: new Date().toISOString() }])));
}

test('blocks inference env/config without leaking values; permits ordinary GitHub OAuth', t => {
  const { root } = fixture(t);
  guard({ GH_TOKEN: 'oauth' }, root, root);
  for (const key of ['OPENAI_API_KEY', 'CURSOR_API_ENDPOINT', 'COPILOT_PROVIDER_BASE_URL', 'GOOGLE_APPLICATION_CREDENTIALS']) assert.throws(() => guard({ [key]: 'secret-value' }, root, root), error => !error.message.includes('secret-value'));
  write(path.join(root, '.copilot/providers.json'), { custom: {} });
  assert.throws(() => guard({}, root, root), /Custom inference/);
});
test('snapshot excludes credentials, ignored files and symlinks', t => {
  const { root } = fixture(t);
  fs.writeFileSync(path.join(root, '.env.local'), 'secret');
  fs.writeFileSync(path.join(root, 'private.pem'), 'secret');
  fs.symlinkSync('/etc/passwd', path.join(root, 'link'));
  assert.deepEqual(Object.keys(snapshot(root).files), ['.gitignore', 'code.ts']);
});
test('missing baseline, preserved dirty baseline, commits/additions/deletions and duplicates', async t => {
  const { root, git } = fixture(t);
  await assert.rejects(session('end', root), /No session base/);
  fs.writeFileSync(path.join(root, 'code.ts'), 'pre-existing dirty');
  await session('start', root);
  const base = read(path.join(root, '.orchestration/session.json'));
  await session('start', root);
  assert.deepEqual(read(path.join(root, '.orchestration/session.json')), base);
  const unchanged = await session('end', root, () => assert.fail('must not call Google'));
  assert.match(unchanged, /no-changes/);
  assert.match(await session('status', root), /Coverage: current/);
  assert.match(await session('end', root), /Already closed/);
  await session('start', root); verified(root);
  fs.unlinkSync(path.join(root, 'code.ts'));
  fs.writeFileSync(path.join(root, 'new.ts'), 'new source');
  assert.match(await session('status', root), /Coverage: stale/);
  git('add', '.'); git('commit', '-m', 'changes during session');
  let changes;
  await session('end', root, async (cmd, args, options) => {
    changes = read(path.join(options.cwd, 'changes.json'));
    assert.ok(args.includes('--settings'));
    return { code: 0, stdout: JSON.stringify({ status: 'SUCCESS', response: 'No findings; tests not run.' }), stderr: '' };
  });
  assert.deepEqual(changes.map(c => c.path), ['code.ts', 'new.ts']);
  assert.equal(changes[0].before.text, 'pre-existing dirty');
  assert.equal(changes[0].after, null);
});
test('failures, denied permissions, stale review and worker locks preserve pending session', async t => {
  const { root } = fixture(t);
  await session('start', root); verified(root);
  fs.writeFileSync(path.join(root, 'code.ts'), 'changed');
  for (const result of [{ code: 1, stdout: '', stderr: 'quota' }, { code: 0, stdout: 'bad json', stderr: '' }, { code: 0, stdout: '{"status":"SUCCESS","response":"partial"}', stderr: 'permission denied' }]) {
    await assert.rejects(session('end', root, async () => result), /incomplete/);
    assert.equal(read(path.join(root, '.orchestration/session.json')).status, 'open');
  }
  await assert.rejects(session('end', root, async () => {
    fs.writeFileSync(path.join(root, 'code.ts'), 'concurrent change');
    return { code: 0, stdout: '{"status":"SUCCESS","response":"findings"}', stderr: '' };
  }), /stale/);
  const brief = path.join(root, 'brief.md'); fs.writeFileSync(brief, 'Read only');
  let release;
  const running = worker('copilot', brief, root, () => new Promise(resolve => { release = resolve; }));
  await assert.rejects(session('end', root), /worker is active/);
  assert.match(await session('status', root), /Coverage:/);
  release({ code: 0, stdout: 'done', stderr: '' });
  await running;
});
test('account gating and failed worker retain evidence without relaunch', async t => {
  const { root } = fixture(t);
  assert.throws(() => account('copilot', root), /Missing local/);
  verified(root);
  const brief = path.join(root, 'brief.md'); fs.writeFileSync(brief, 'Read code.ts');
  let calls = 0;
  await assert.rejects(worker('copilot', brief, root, async () => { calls++; return { code: 1, stdout: '', stderr: 'auth failed' }; }), /Worker failed/);
  assert.equal(calls, 1);
  assert.equal(fs.existsSync(path.join(root, '.orchestration/worker.lock')), false);
  const entries = read(path.join(root, '.orchestration/accounts.json')); entries.google.checkedAt = 'invalid';
  write(path.join(root, '.orchestration/accounts.json'), entries);
  assert.throws(() => account('google', root), /verify login/);
  await assert.rejects(worker('google', brief, root), /Only Copilot/);
});

test('real process adapter handles success and absent executable', async () => {
  const result = await run(process.execPath, ['-e', 'console.log("ok")']);
  assert.equal(result.code, 0);
  assert.equal(result.stdout.trim(), 'ok');
  await assert.rejects(run('/nonexistent/portfolio-client', []), /ENOENT/);
});

test('Google rotates quota groups, retires temporary models, Cursor requires verified selection', () => {
  const verified = {model: 'gemini-3.8-flash-high', models: ['gemini-3.8-flash-high', 'claude-sonnet-4-6', 'gpt-oss-120b-medium', 'claude-opus-4-6-thinking']};
  const before = Date.parse('2026-11-15T00:00:00Z');
  assert.equal(selectModel('google', verified, 1, undefined, before).model, 'claude-sonnet-4-6');
  assert.equal(selectModel('google', verified, 2, undefined, before).pool, 'Gemini Models');
  assert.equal(selectModel('google', verified, 3, undefined, before).model, 'gpt-oss-120b-medium');
  assert.equal(selectModel('google', verified, 1, undefined, Date.parse('2026-11-18T00:00:00Z')).model, verified.model);
  const cursor = {model: 'composer-2.5', models: ['composer-2.5', 'included-other']};
  assert.equal(selectModel('cursor', cursor).pool, 'Cursor Models');
  assert.equal(selectModel('cursor', cursor, 0, 'included-other').pool, 'Other models');
  assert.throws(() => selectModel('cursor', cursor, 0, 'unverified'), /not verified/);
});

test('report normalization preserves external source anchors and JSON errors redact contents', t => {
  assert.equal(normalizeLinks('[local](file:///tmp/review/source/code.ts#L12-L14) [external](https://github.com/org/repo/blob/main/code.ts#L42)', '/tmp/review', '/repo'), '[local](/repo/code.ts:12) [external](https://github.com/org/repo/blob/main/code.ts#L42)');
  const { root } = fixture(t);
  const file = path.join(root, 'invalid.json');
  fs.writeFileSync(file, 'secret-value-invalid-json');
  assert.throws(() => read(file), error => /Invalid JSON/.test(error.message) && !error.message.includes('secret-value'));
});
