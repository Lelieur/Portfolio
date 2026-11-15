import fs from 'node:fs';
import path from 'node:path';
import { account, run, write, selectModel } from './common.mjs';

export async function worker(provider, briefFile, root = process.cwd(), execute = run, requestedModel) {
  if (!['copilot', 'cursor'].includes(provider)) throw new Error('Only Copilot and Cursor workers are supported');
  const verified = account(provider, root);
  const selected = selectModel(provider, verified, 0, requestedModel);
  const dir = path.join(root, '.orchestration');
  const lock = path.join(dir, 'session.lock');
  try { fs.mkdirSync(lock); } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Another session operation or worker is active; do not remove a live lock');
    throw error;
  }
  try {
    const brief = fs.readFileSync(briefFile, 'utf8');
    const prompt = `${brief}\nYou are a delegated worker, not the coordinator. Do not start/end sessions. Only work within the assigned scope. You are not alone in this checkout: preserve others' edits. Do not delegate, create commits, push, access inference APIs or enable paid usage. Return changed files, checks, blockers. Stop on quota/authentication/scope problems.`;
    if (provider === 'copilot' && verified.model !== 'auto') throw new Error('Copilot Student must use auto');
    if (provider === 'cursor') {
      const auth = await execute('agent', ['status', '--format', 'json'], { cwd: root });
      if (auth.code || !JSON.parse(auth.stdout).isAuthenticated) throw new Error('Cursor is not authenticated');
    }
    const args = provider === 'copilot'
      ? ['-p', prompt, '--model', 'auto', '--auto-tier', 'balance', '--context', 'default', '--no-ask-user', '--allow-tool', 'write', '--allow-tool', 'shell(rg:*)', '--allow-tool', 'shell(git diff:*)', '--allow-tool', 'shell(git status:*)', '--allow-tool', 'shell(npm run lint)', '--allow-tool', 'shell(npm run test:content)', '--allow-tool', 'shell(npm run test:orchestration)', '--deny-tool', 'shell(git push)', '--deny-tool', 'shell(git commit)', '--output-format', 'json']
      : ['-p', prompt, '--model', selected.model, '--trust', '--sandbox', 'enabled', '--output-format', 'json'];
    const result = await execute(provider === 'copilot' ? 'copilot' : 'agent', args, { cwd: root });
    const output = path.join(dir, `${provider}-${Date.now()}.json`);
    write(output, { provider, ...selected, ...result });
    if (result.code !== 0 || result.signal) throw new Error(`Worker failed; preserved ${output}`);
    return `Worker exited; coordinator must validate results: ${output}`;
  } finally { fs.rmdirSync(lock); }
}
if (process.argv[1] === import.meta.filename) {
  worker(process.argv[2], process.argv[3], process.cwd(), run, process.argv[4]).then(console.log).catch(error => { console.error(error.message); process.exitCode = 1; });
}
