import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

export const hash = value => createHash('sha256').update(value).digest('hex');
export function read(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (error) {
    if (error instanceof SyntaxError) throw new Error(`Invalid JSON configuration: ${file}`);
    throw error;
  }
}
export function write(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(`${file}.tmp`, file);
}
export function guard(env = process.env, home = os.homedir(), root = process.cwd()) {
  const forbidden = Object.keys(env).filter(key => env[key] && (/API_KEY|API_ENDPOINT|BASE_URL|BEARER_TOKEN/.test(key) || /^(COPILOT_PROVIDER|COPILOT_PROVIDERS_CONFIG|COPILOT_MODEL|CURSOR_API|GOOGLE_APPLICATION_CREDENTIALS|GOOGLE_GENAI_USE|GEMINI_API|ANTHROPIC_AUTH_TOKEN|OPENAI_ACCESS_TOKEN)/.test(key)));
  if (forbidden.length) throw new Error(`Inference overrides blocked: ${forbidden.join(', ')}`);
  const files = [path.join(env.COPILOT_HOME || path.join(home, '.copilot'), 'providers.json'), path.join(home, '.cursor', 'cli-config.json'), path.join(home, '.gemini', 'antigravity-cli', 'settings.json'), path.join(root, '.cursor', 'cli.json')];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const config = read(file);
    if ((file.endsWith('providers.json') && Object.keys(config).length) || /"(?:apiKey|api_key|baseURL|baseUrl|endpoint|customModels|apiKeyCommand|bedrock|awsAccessKeyId)"\s*:/i.test(JSON.stringify(config))) throw new Error(`Custom inference configuration blocked: ${file}`);
  }
}
export function account(provider, root = process.cwd()) {
  guard(process.env, os.homedir(), root);
  const file = path.join(root, '.orchestration', 'accounts.json');
  if (!fs.existsSync(file)) throw new Error('Missing local account verification; see docs/agents/orchestration.md');
  const entry = read(file)[provider];
  if (entry?.authenticated !== true || entry?.includedQuotaAvailable !== true || entry?.additionalSpendDisabled !== true || typeof entry?.model !== 'string' || !entry.model.trim() || !(Date.now() - Date.parse(entry.checkedAt) >= 0)) throw new Error(`${provider}: verify login, included quota and disabled extra spending`);
  return entry;
}
export function snapshot(root) {
  const files = {};
  const names = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root }).toString().split('\0').filter(Boolean);
  for (const name of [...new Set(names)].sort()) {
    if (name.startsWith('.orchestration/') || /(^|\/)(\.env(?!\.example$)|credentials|secrets?)(\.|\/|$)|\.(pem|key|p12)$/i.test(name)) continue;
    const file = path.join(root, name);
    if (!fs.existsSync(file) || !fs.lstatSync(file).isFile()) continue;
    const data = fs.readFileSync(file);
    files[name] = { hash: hash(data), text: data.length <= 1048576 && !data.includes(0) ? data.toString('utf8') : null };
  }
  return { head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim(), files, fingerprint: hash(JSON.stringify(Object.entries(files).map(([name, value]) => [name, value.hash]))) };
}
export function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'], shell: false, detached: process.platform !== 'win32' });
    let stdout = '', stderr = '';
    let forceTimer;
    const interrupt = () => {
      const kill = signal => {
        try {
          if (process.platform === 'win32') child.kill(signal);
          else process.kill(-child.pid, signal);
        } catch (error) { if (error.code !== 'ESRCH') reject(error); }
      };
      kill('SIGTERM');
      forceTimer = setTimeout(() => kill('SIGKILL'), 5000);
    };
    const timer = setTimeout(interrupt, 20 * 60 * 1000);
    process.once('SIGINT', interrupt);
    process.once('SIGTERM', interrupt);
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      clearTimeout(forceTimer);
      process.removeListener('SIGINT', interrupt);
      process.removeListener('SIGTERM', interrupt);
      resolve({ code, signal, stdout, stderr });
    });
  });
}

export function selectModel(provider, verified, step = 0, requested, now = Date.now()) {
  const temporaryGoogle = ['claude-sonnet-4-6', 'claude-opus-4-6-thinking', 'gpt-oss-120b-medium'];
  const models = [...new Set(verified.models ?? [verified.model])].filter(model => typeof model === 'string' && (provider !== 'google' || !temporaryGoogle.includes(model) || now < Date.parse('2026-11-18T00:00:00Z')));
  if (requested && !models.includes(requested)) throw new Error('Requested model is not verified or has been retired');
  if (!models.length) throw new Error('No verified included model remains available');
  const groups = provider === 'google' ? [models.filter(m => m.startsWith('gemini-')), models.filter(m => !m.startsWith('gemini-'))].filter(g => g.length) : [models];
  const group = groups[step % groups.length];
  const model = requested ?? (provider === 'google' ? group[Math.floor(step / groups.length) % group.length] : verified.model);
  if (!models.includes(model)) throw new Error('Default model is not verified');
  return { model, pool: provider === 'google' ? (model.startsWith('gemini-') ? 'Gemini Models' : 'Claude and GPT models') : provider === 'cursor' ? (model === 'auto' ? 'Auto (provider routing)' : /^(composer-|cursor-grok-|grok-)/.test(model) ? 'Cursor Models' : 'Other models') : 'Copilot included credits' };
}
