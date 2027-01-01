// Shared helpers. No dependencies: this must run on a bare Node 18+ install.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** The checkout this copy of the CLI lives in (a worktree has its own copy). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function git(args, cwd = ROOT) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  return { ok: r.status === 0, out: (r.stdout || '').replace(/\r?\n$/, ''), err: (r.stderr || '').trim() };
}

/**
 * The checkout that owns shared state. Linked worktrees resolve to the main
 * checkout, so parallel agents update one TASKS.md instead of forking it.
 */
const roots = new Map(); // each lookup starts a Git process, so ask once per run
export function mainRoot(root = ROOT) {
  if (!roots.has(root)) roots.set(root, findMainRoot(root));
  return roots.get(root);
}
function findMainRoot(root) {
  const r = git(['rev-parse', '--path-format=absolute', '--git-common-dir'], root);
  if (r.ok && path.basename(r.out) === '.git') {
    const candidate = path.dirname(r.out);
    if (fs.existsSync(path.join(candidate, '.weeping-angel', 'wa.mjs'))) return path.resolve(candidate);
  }
  return root;
}

export const intelDir = (root = mainRoot()) => path.join(root, 'intel');
export const stateDir = (root = mainRoot()) => path.join(root, 'intel', '.state');

export const readText = (file, fallback = null) => {
  try { return fs.readFileSync(file, 'utf8'); } catch { return fallback; }
};

export function readJson(file, fallback = null) {
  const text = readText(file);
  if (text === null) return fallback;
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

/** Write-then-rename, so a reader never sees half a file. */
export function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  for (let attempt = 0; ; attempt++) {
    try { fs.renameSync(tmp, file); return; } catch (e) {
      // Windows refuses a rename while a scanner or OneDrive holds the target.
      if (attempt >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; }
      sleep(25);
    }
  }
}

export const writeJson = (file, value) => writeText(file, JSON.stringify(value, null, 2) + '\n');

export const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Cross-process lock built on mkdir, which is atomic on every platform. */
export function withLock(name, fn, { waitMs = 8000, staleMs = 15000 } = {}) {
  const dir = path.join(stateDir(), `${name}.lock`);
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const deadline = Date.now() + waitMs;
  for (;;) {
    try { fs.mkdirSync(dir); break; } catch (e) {
      if (!['EEXIST', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      try { if (Date.now() - fs.statSync(dir).mtimeMs > staleMs) { fs.rmSync(dir, { recursive: true, force: true }); continue; } } catch { /* released meanwhile */ }
      if (Date.now() > deadline) throw new UserError(`Could not lock ${name} after ${waitMs} ms. If no other wa command is running, delete ${dir}`);
      sleep(20 + Math.random() * 30);
    }
  }
  try { return fn(); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** An error whose message is meant for the user, printed without a stack. */
export class UserError extends Error {}

const DEFAULTS = {
  hours: 48,
  teamSize: 4,
  focusFactor: 0.6,
  phases: [
    { name: 'Research and idea selection', until: 3, mode: 'wa-oracle, then wa-genesis' },
    { name: 'MVP planning and architecture', until: 6, mode: 'wa-blueprint' },
    { name: 'Parallel implementation', until: 28, mode: 'wa-forge' },
    { name: 'Integration, testing, deployment', until: 36, mode: 'wa-sentinel' },
    { name: 'Product refinement', until: 42, mode: 'wa-sentinel, wa-judgement' },
    { name: 'Feature freeze, demo, pitch, submission', until: 48, mode: 'wa-showtime, then wa-submit' },
  ],
  hooks: { sessionStart: true, secretGuard: true, compactSnapshot: true, progressNudgeMinutes: 60 },
  preCommit: ['secrets'],
  checks: {},
};

export function loadConfig(root = mainRoot()) {
  const user = readJson(path.join(root, '.weeping-angel', 'config.json'), {});
  return { ...DEFAULTS, ...user, hooks: { ...DEFAULTS.hooks, ...(user.hooks || {}) } };
}

/** Split argv into positionals and --flags. `--flag value`, `--flag=value` and bare `--flag` work. */
export function parseArgs(argv, booleans = []) {
  const pos = []; const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const eq = a.indexOf('=');
    const key = eq > 0 ? a.slice(2, eq) : a.slice(2);
    if (eq > 0) flags[key] = a.slice(eq + 1);
    else if (booleans.includes(key) || i + 1 >= argv.length || argv[i + 1].startsWith('--')) flags[key] = true;
    else flags[key] = argv[++i];
  }
  return { pos, flags };
}

export function hhmm(hours) {
  const sign = hours < 0 ? '-' : '';
  const m = Math.round(Math.abs(hours) * 60);
  return `${sign}${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`;
}

export const stamp = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
