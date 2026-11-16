import fs from 'node:fs';
import path from 'node:path';
import { read, write, snapshot } from './common.mjs';

export function checkpoint(root, session, id) {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id ?? '')) throw new Error('Invalid block id: use lowercase letters, numbers and hyphens');
  if (session?.status !== 'open') throw new Error('Checkpoint requires an open session');
  const dir = path.join(root, '.orchestration/blocks', id);
  const file = path.join(dir, 'block.json');
  const current = snapshot(root);
  if (fs.existsSync(file)) {
    if (read(file).sessionId !== session.id) throw new Error('Block belongs to another session; use a new id');
  } else {
    const template = read(path.join(import.meta.dirname, '../../docs/agents/block-template.json'));
    write(file, { ...template, id, sessionId: session.id });
    write(path.join(dir, 'initial.json'), current);
  }
  write(path.join(dir, 'current.json'), current);
  return `Checkpoint ${id}: ${current.fingerprint}; update ${file}`;
}

export function reviewBlocks(root, session, current) {
  const directory = path.join(root, '.orchestration/blocks');
  const blocks = fs.existsSync(directory) ? fs.readdirSync(directory).filter(id => /^[a-z0-9][a-z0-9-]{0,79}$/.test(id)).map(id => path.join(directory, id)).filter(dir => fs.existsSync(path.join(dir, 'block.json'))).map(dir => ({ dir, record: read(path.join(dir, 'block.json')) })).filter(({ record }) => record.sessionId === session.id) : [];
  if (!blocks.length) throw new Error('Missing block evidence; create a session:checkpoint and complete block.json');
  const covered = new Set();
  return blocks.map(({ dir, record }) => {
    const initial = read(path.join(dir, 'initial.json'));
    const latest = read(path.join(dir, 'current.json'));
    const changed = [...new Set([...Object.keys(initial.files), ...Object.keys(latest.files)])].filter(name => initial.files[name]?.hash !== latest.files[name]?.hash);
    const source = record.source;
    if (!record.objective?.trim() || !Array.isArray(record.criteria) || !record.criteria.length || record.criteria.some(c => typeof c !== 'string' || !c.trim()) || !(source?.request?.trim() || (source?.issue?.body && Array.isArray(source.issue.comments)))) throw new Error(`Block ${record.id}: missing objective, criteria or requirements`);
    if (record.state !== 'complete-local' || !record.checks?.length || record.checks.some(c => c.result !== 'passed' || c.fingerprint !== latest.fingerprint || !c.command?.trim() || !Number.isFinite(Date.parse(c.date)))) throw new Error(`Block ${record.id}: required verification pending`);
    const review = record.review;
    if (!review?.reviewer?.trim() || review.fingerprint !== latest.fingerprint || !Array.isArray(review.findings) || review.findings.some(f => !f.resolution?.trim())) throw new Error(`Block ${record.id}: review pending`);
    if (review.direct && changed.some(name => !(/\.md$/.test(name) || name === 'docs/agents/block-template.json'))) throw new Error(`Block ${record.id}: functional changes require independent review`);
    for (const name of changed) {
      if (latest.files[name]?.hash !== current.files[name]?.hash) throw new Error(`Block ${record.id}: stale evidence for ${name}`);
      covered.add(name);
    }
    const sessionChanges = [...new Set([...Object.keys(session.base.files), ...Object.keys(current.files)])].filter(name => session.base.files[name]?.hash !== current.files[name]?.hash);
    // Checked after all records below, so later blocks can cover their own changes.
    return { ...record, initialFingerprint: initial.fingerprint, fingerprint: latest.fingerprint, changedFiles: changed, sessionChanges };
  }).map((record, _index, all) => {
    if (record.sessionChanges.some(name => !covered.has(name))) throw new Error('Session has changes outside validated blocks');
    return { ...record, sessionChanges: undefined, blocks: all.length };
  });
}
