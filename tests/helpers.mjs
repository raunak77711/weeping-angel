import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FRAMEWORK } from '../scripts/lib.mjs';

export { FRAMEWORK };
export const SETUP = path.join(FRAMEWORK, 'scripts', 'setup.mjs');

export function tmp(t, name = 'app') {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'wa test ')); // the space is deliberate
  t.after(() => fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const dir = path.join(base, name); fs.mkdirSync(dir);
  return dir;
}
export function run(cmd, args, cwd, opts = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', windowsHide: true, ...opts, env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', ...(opts.env || {}) } });
  return { code: r.status, out: r.stdout || '', err: r.stderr || '', all: `${r.stdout || ''}${r.stderr || ''}` };
}
export const node = (args, cwd, opts) => run(process.execPath, args, cwd, opts);
export const git = (args, cwd) => run('git', args, cwd);
export const wa = (args, cwd, opts) => node([path.join(cwd, '.weeping-angel', 'wa.mjs'), ...args], cwd, opts);

/** A project with only the runtime in it: much faster than a full install. */
export function project(t) {
  const dir = tmp(t);
  fs.cpSync(path.join(FRAMEWORK, '.weeping-angel'), path.join(dir, '.weeping-angel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.gitignore'), 'intel/.state/\n.worktrees/\n.env\n');
  git(['init', '-q', '-b', 'main'], dir);
  wa(['intel'], dir);
  return dir;
}
export const put = (dir, rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
export const get = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
export const has = (dir, rel) => fs.existsSync(path.join(dir, rel));
/** Built at run time so this repository never contains a key-shaped string. */
export const FAKE_KEY = ['AK', 'IA', 'QWERTYUIOP', 'ASDF12'].join('');
