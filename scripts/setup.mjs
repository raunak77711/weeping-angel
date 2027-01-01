#!/usr/bin/env node
// Installs Weeping Angel into a project. Called by setup.sh and setup.ps1.
// Promise: never lose a user's file. Anything they changed is kept and
// reported; anything we edit in place is backed up first; re-running is safe.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FRAMEWORK, MARK, dropBlock, hash, hashFile, hasBlock, isLink, manifest, setBlock, walk } from './lib.mjs';
import { git, parseArgs, UserError } from '../.weeping-angel/lib/util.mjs';
import { codexTable, hasCodexServer, registry } from '../.weeping-angel/lib/mcp.mjs';

const HELP = `Usage: setup [--target <project folder>] [options]

Without --target: checks this copy of the framework.
With --target:    installs into that project, or updates it.

  --dry-run          show what would change, write nothing
  --git-init         run "git init" in the target if it is not its own repository
  --manual           no-AI mode: templates and the wa command only
  --with a,b         also install optional skills (${Object.entries(manifest().thirdParty).filter(([, s]) => !s.installByDefault).map(([n]) => n).join(', ')})
  --start            start the clock now (with --hours <n>, default 48)
  --force            replace files you edited (a backup is kept)
  --uninstall        remove what setup added, keep intel/ and your edits`;

const GITIGNORE = 'intel/.state/\n.worktrees/\n.weeping-angel/backups/\n.env\n.env.*\n!.env.example';
const GITATTRIBUTES = 'intel/PROGRESS.md merge=union\nintel/DECISIONS.md merge=union\nintel/BLOCKERS.md merge=union';
const HOOK = `#!/bin/sh\n# Installed by Weeping Angel (.weeping-angel)\ncd "$(git rev-parse --show-toplevel)" || exit 1\n[ -f .weeping-angel/wa.mjs ] || exit 0\nexec node .weeping-angel/wa.mjs pre-commit\n`;
const MANUAL_SKIP = /^\.weeping-angel\/(platform|INSTRUCTIONS\.md|mcp\.json|dbhub\.toml|env\.example)/;

const cache = new Map();
const source = (rel) => { if (!cache.has(rel)) cache.set(rel, fs.readFileSync(path.join(FRAMEWORK, rel))); return cache.get(rel); };

/** Files copied as they are, keyed by path inside the project. */
function payload({ manual, skills }) {
  const files = new Map();
  const add = (rel) => files.set(rel, source(rel));
  for (const f of walk(path.join(FRAMEWORK, '.weeping-angel'))) {
    const rel = `.weeping-angel/${f}`;
    if (/^\.weeping-angel\/(install\.json|backups\/)/.test(rel) || (manual && MANUAL_SKIP.test(rel))) continue;
    add(rel);
  }
  if (manual) return files;
  for (const base of ['.agents/skills', '.claude/skills']) for (const n of skills) for (const f of walk(path.join(FRAMEWORK, base, n))) add(`${base}/${n}/${f}`);
  for (const dir of ['.claude/agents', '.codex/agents']) for (const f of fs.readdirSync(path.join(FRAMEWORK, dir)).filter((x) => x.startsWith('wa-'))) add(`${dir}/${f}`);
  add('.codex/rules/weeping-angel.rules');
  return files;
}

const ours = (group) => JSON.stringify(group).includes('.weeping-angel/wa.mjs');

/** Our hook groups replace older copies of ours; everyone else's stay. */
function mergeHooks(theirs = {}, add = {}) {
  const out = { ...theirs };
  for (const [event, groups] of Object.entries(add)) out[event] = [...(theirs[event] || []).filter((g) => !ours(g)), ...groups];
  return out;
}
function removeHooks(hooks = {}) {
  const out = Object.fromEntries(Object.entries(hooks).map(([k, v]) => [k, v.filter((g) => !ours(g))]).filter(([, v]) => v.length));
  return Object.keys(out).length ? out : undefined;
}
const union = (a = [], b = []) => [...new Set([...a, ...b])];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(v && typeof v === 'object' && !Object.keys(v).length)));

export function install(opts) {
  const target = path.resolve(opts.target);
  const at = (rel) => path.join(target, rel);
  const log = []; const note = (kind, rel, why = '') => log.push({ kind, rel, why });
  const write = (rel, data) => { if (!opts.dryRun) { fs.mkdirSync(path.dirname(at(rel)), { recursive: true }); fs.writeFileSync(at(rel), data); } };
  const backupDir = path.join('.weeping-angel', 'backups', new Date().toISOString().replace(/[:.]/g, '-'));
  const backup = (rel) => { if (!opts.dryRun && fs.existsSync(at(rel))) { fs.mkdirSync(path.dirname(at(path.join(backupDir, rel))), { recursive: true }); fs.copyFileSync(at(rel), at(path.join(backupDir, rel))); } };
  const read = (rel) => { try { return fs.readFileSync(at(rel), 'utf8'); } catch { return null; } };

  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) throw new UserError(`Target folder does not exist: ${target}`);
  const real = (p) => { const r = fs.realpathSync.native(p); return process.platform === 'win32' ? r.toLowerCase() : r; };
  if (real(target) === real(FRAMEWORK)) throw new UserError('The target is the framework itself. Choose your application folder.');

  const previous = JSON.parse(read('.weeping-angel/install.json') || 'null');
  const top = git(['rev-parse', '--show-toplevel'], target);
  let ownRepo = top.ok && real(top.out) === real(target);
  if (!ownRepo && opts.gitInit) { if (!opts.dryRun) { const r = git(['init', '-q'], target); if (!r.ok) throw new UserError(r.err); ownRepo = true; } note('create', '.git', 'git init'); }
  else if (!ownRepo) note('warn', '.git', top.ok ? `Git root is ${top.out}, not this folder. Agents would treat all of it as the project. Use --git-init` : 'not a Git repository. Use --git-init (worktrees and hooks need it)');

  const catalogue = manifest().thirdParty;
  const manual = opts.manual ?? previous?.mode === 'manual';
  const extra = union(previous?.with, opts.with);
  const unknown = extra.filter((n) => !catalogue[n]);
  if (unknown.length) throw new UserError(`Unknown skill: ${unknown.join(', ')}`);
  const skills = fs.readdirSync(path.join(FRAMEWORK, '.agents/skills')).filter((n) => !catalogue[n] || catalogue[n].installByDefault || extra.includes(n));

  // 1. Whole files
  const files = payload({ manual, skills });
  const recorded = { ...(previous?.files || {}) };
  for (const [rel, data] of files) {
    const now = hashFile(at(rel)); const next = hash(data);
    // A linked skill folder belongs to someone's own setup: never write through it.
    const linked = rel.split('/').some((_, i, a) => i > 0 && isLink(at(a.slice(0, i).join('/'))));
    if (linked) { note('keep', rel, 'inside a linked folder'); continue; }
    if (now === next) { recorded[rel] = next; continue; }
    if (now === null) { write(rel, data); recorded[rel] = next; note('create', rel); continue; }
    if (now === recorded[rel]) { write(rel, data); recorded[rel] = next; note('update', rel); continue; }
    if (opts.force) { backup(rel); write(rel, data); recorded[rel] = next; note('replace', rel, 'your version is in backups'); continue; }
    note('keep', rel, 'you changed it (use --force to replace)');
  }
  for (const rel of Object.keys(recorded)) {
    if (files.has(rel)) continue;
    if (hashFile(at(rel)) === recorded[rel]) { if (!opts.dryRun) fs.rmSync(at(rel)); note('remove', rel, 'no longer part of Weeping Angel'); }
    delete recorded[rel];
  }

  // 2. Files we share with the user
  const text = (rel, fn) => {
    const old = read(rel); const next = fn(old ?? '');
    if (next === null || next === old) return;
    if (old !== null) backup(rel);
    write(rel, next); note(old === null ? 'create' : 'merge', rel);
  };
  const json = (rel, fn) => {
    const old = read(rel); let obj;
    try { obj = old === null ? {} : JSON.parse(old.replace(/^\uFEFF/, '')); } catch (e) { note('conflict', rel, `not valid JSON, left alone: ${e.message}`); return; }
    const next = fn(structuredClone(obj));
    if (JSON.stringify(next) === JSON.stringify(obj)) return;
    if (old !== null) backup(rel);
    write(rel, `${JSON.stringify(next, null, 2)}\n`); note(old === null ? 'create' : 'merge', rel);
  };
  const template = (f) => JSON.parse(fs.readFileSync(path.join(FRAMEWORK, '.weeping-angel/platform', f), 'utf8'));
  const added = { ...(previous?.added || {}) };

  text('.gitignore', (t) => setBlock(t, GITIGNORE, MARK.hash));
  text('.gitattributes', (t) => setBlock(t, GITATTRIBUTES, MARK.hash));
  if (!manual) {
    const rules = fs.readFileSync(path.join(FRAMEWORK, '.weeping-angel/INSTRUCTIONS.md'), 'utf8');
    const hadClaude = read('CLAUDE.md') !== null;
    text('AGENTS.md', (t) => setBlock(t, rules, MARK.md));
    text('CLAUDE.md', (t) => {
      if (!hadClaude) return setBlock('', '@AGENTS.md', MARK.md); // AGENTS.md may hold the user's own rules: keep them loading
      if (!hasBlock(t, MARK.md) && /^@(\.\/)?AGENTS\.md\s*$/m.test(t)) return null;
      return setBlock(t, hasBlock(t, MARK.md) && /weeping-angel:start -->\s*@AGENTS\.md/.test(t) ? '@AGENTS.md' : '@.weeping-angel/INSTRUCTIONS.md', MARK.md);
    });
    json('.claude/settings.json', (s) => {
      const w = template('claude-settings.json');
      const perms = { ...(s.permissions || {}) };
      for (const k of ['ask', 'deny']) {
        added[k] = union(added[k], w.permissions[k].filter((r) => !(perms[k] || []).includes(r)));
        perms[k] = union(perms[k], w.permissions[k]);
      }
      if (!s.worktree?.baseRef) added.baseRef = true;
      return { ...s, permissions: perms, worktree: { ...w.worktree, ...(s.worktree || {}) }, hooks: mergeHooks(s.hooks, w.hooks) };
    });
    json('.codex/hooks.json', (s) => { const w = template('codex-hooks.json'); return { description: w.description, ...s, hooks: mergeHooks(s.hooks, w.hooks) }; });
    const servers = Object.entries(registry(FRAMEWORK)).filter(([, s]) => s.default);
    const wanted = JSON.parse(fs.readFileSync(path.join(FRAMEWORK, '.mcp.json'), 'utf8')).mcpServers;
    // Only on first install, so a server the team disabled stays disabled.
    if (!previous || previous.mode === 'manual') {
      json('.mcp.json', (s) => { added.mcp = Object.keys(wanted).filter((n) => !s.mcpServers?.[n]); return { ...s, mcpServers: { ...wanted, ...(s.mcpServers || {}) } }; });
      text('.codex/config.toml', (t) => { const missing = servers.filter(([n]) => !hasCodexServer(t, n)); added.codexMcp = missing.map(([n]) => n); return missing.length ? `${t.trim() ? `${t.trimEnd()}\n\n` : ''}${missing.map(([n, s]) => codexTable(n, s)).join('\n\n')}\n` : null; });
    }
  }

  // 3. Shared project files and the pre-commit hook
  for (const f of fs.readdirSync(path.join(FRAMEWORK, '.weeping-angel/templates'))) {
    if (fs.existsSync(at(`intel/${f}`))) continue;
    write(`intel/${f}`, fs.readFileSync(path.join(FRAMEWORK, '.weeping-angel/templates', f))); note('create', `intel/${f}`);
  }
  if (ownRepo) installGitHook(target, opts, note);

  if (!opts.dryRun) write('.weeping-angel/install.json', `${JSON.stringify({ version: JSON.parse(fs.readFileSync(path.join(FRAMEWORK, 'package.json'))).version, mode: manual ? 'manual' : 'full', with: extra, added, files: recorded }, null, 2)}\n`);
  return log;
}

export function installGitHook(target, opts, note) {
  const p = git(['rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-commit'], target);
  if (!p.ok) return;
  let current = null; try { current = fs.readFileSync(p.out, 'utf8'); } catch { /* none yet */ }
  if (current === HOOK) return;
  if (current !== null && !current.includes('Installed by Weeping Angel')) {
    if (!current.includes('wa.mjs pre-commit')) note('conflict', 'pre-commit hook', `kept yours (${p.out}). Add this line to it: node .weeping-angel/wa.mjs pre-commit`);
    return;
  }
  if (!opts.dryRun) { fs.mkdirSync(path.dirname(p.out), { recursive: true }); fs.writeFileSync(p.out, HOOK, { mode: 0o755 }); }
  note(current === null ? 'create' : 'update', 'pre-commit hook');
}

export function uninstall(opts) {
  const target = path.resolve(opts.target); const at = (rel) => path.join(target, rel);
  const log = []; const note = (kind, rel, why = '') => log.push({ kind, rel, why });
  let state; try { state = JSON.parse(fs.readFileSync(at('.weeping-angel/install.json'), 'utf8')); } catch { throw new UserError(`Weeping Angel is not installed in ${target}`); }
  const act = (fn) => { if (!opts.dryRun) fn(); };
  for (const [rel, h] of Object.entries(state.files)) {
    const now = hashFile(at(rel));
    if (now === null) continue;
    if (now !== h) { note('keep', rel, 'you changed it'); continue; }
    act(() => fs.rmSync(at(rel))); note('remove', rel);
  }
  const shared = (rel, fn) => {
    let old; try { old = fs.readFileSync(at(rel), 'utf8'); } catch { return; }
    let next; try { next = fn(old); } catch { note('conflict', rel, 'could not read it, left alone'); return; }
    if (next === old) return;
    act(() => (next === '' ? fs.rmSync(at(rel)) : fs.writeFileSync(at(rel), next))); note(next === '' ? 'remove' : 'merge', rel);
  };
  for (const f of ['AGENTS.md', 'CLAUDE.md']) shared(f, (t) => dropBlock(t, MARK.md));
  for (const f of ['.gitignore', '.gitattributes']) shared(f, (t) => dropBlock(t, MARK.hash));
  const json = (fn) => (t) => { const o = clean(fn(JSON.parse(t))); return Object.keys(o).length ? `${JSON.stringify(o, null, 2)}\n` : ''; };
  const a = state.added || {};
  shared('.claude/settings.json', json((s) => {
    const p = { ...(s.permissions || {}) };
    for (const k of ['ask', 'deny']) { p[k] = (p[k] || []).filter((r) => !(a[k] || []).includes(r)); if (!p[k].length) delete p[k]; }
    const wt = { ...(s.worktree || {}) }; if (a.baseRef && wt.baseRef === 'head') delete wt.baseRef;
    return { ...s, permissions: p, worktree: wt, hooks: removeHooks(s.hooks) };
  }));
  shared('.codex/hooks.json', json((s) => { const hooks = removeHooks(s.hooks); return { ...s, hooks, description: hooks || !/^Weeping Angel/.test(s.description || '') ? s.description : undefined }; }));
  shared('.mcp.json', json((s) => { const m = { ...(s.mcpServers || {}) }; for (const n of a.mcp || []) delete m[n]; return { ...s, mcpServers: m }; }));
  shared('.codex/config.toml', (t) => { let o = t; for (const n of a.codexMcp || []) o = o.replace(new RegExp(`^\\[mcp_servers\\.${n}\\][^\\n]*\\n(?:(?!\\[)[^\\n]*(?:\\n|$))*`, 'm'), ''); return o.trim() ? (o === t ? t : `${o.trim()}\n`) : ''; });
  const hook = git(['rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-commit'], target);
  if (hook.ok) { try { if (fs.readFileSync(hook.out, 'utf8') === HOOK) { act(() => fs.rmSync(hook.out)); note('remove', 'pre-commit hook'); } } catch { /* none */ } }
  act(() => {
    fs.rmSync(at('.weeping-angel/install.json'), { force: true });
    const prune = (d) => { if (!fs.existsSync(d) || isLink(d)) return; for (const n of fs.readdirSync(d)) if (!isLink(path.join(d, n)) && fs.statSync(path.join(d, n)).isDirectory()) prune(path.join(d, n)); if (!fs.readdirSync(d).length) fs.rmdirSync(d); };
    for (const d of ['.weeping-angel', '.agents', '.claude', '.codex']) prune(at(d));
  });
  return log;
}

function report(log, { dryRun }) {
  const groups = { create: 'Created', update: 'Updated', merge: 'Merged into your file', replace: 'Replaced', remove: 'Removed', keep: 'Kept yours', conflict: 'Needs you', warn: 'Warning' };
  for (const [k, title] of Object.entries(groups)) {
    const items = log.filter((l) => l.kind === k);
    if (!items.length) continue;
    console.log(`${dryRun ? '[dry run] ' : ''}${title}: ${items.length}`);
    const quiet = ['create', 'update', 'remove'].includes(k);
    const roots = quiet ? [...new Set(items.map((i) => (i.rel.includes('/') ? i.rel.split('/').slice(0, i.rel.startsWith('intel') || i.rel.startsWith('.weeping') ? 1 : 2).join('/') : i.rel)))] : items.map((i) => `${i.rel}${i.why ? `: ${i.why}` : ''}`);
    for (const r of roots) console.log(`    ${r}`);
  }
  if (!log.length) console.log('Already up to date. Nothing changed.');
}

function main() {
  const { pos, flags } = parseArgs(process.argv.slice(2), ['dry-run', 'git-init', 'manual', 'start', 'force', 'uninstall', 'help']);
  if (flags.help) { console.log(HELP); return 0; }
  const known = ['target', 'dry-run', 'git-init', 'manual', 'with', 'start', 'hours', 'force', 'uninstall'];
  const bad = [...pos, ...Object.keys(flags).filter((f) => !known.includes(f)).map((f) => `--${f}`)];
  if (bad.length) throw new UserError(`Not understood: ${bad.join(' ')}\n\n${HELP}`);
  const opts = { target: flags.target, dryRun: !!flags['dry-run'], gitInit: !!flags['git-init'], manual: flags.manual, with: typeof flags.with === 'string' ? flags.with.split(',').map((s) => s.trim()).filter(Boolean) : [], force: !!flags.force };
  const node = (args, cwd) => spawnSync(process.execPath, args, { cwd, stdio: 'inherit' }).status ?? 1;

  if (!flags.target) {
    if (flags.target === undefined && Object.keys(flags).some((f) => f !== 'dry-run')) throw new UserError(`Those options need --target <project folder>.\n\n${HELP}`);
    const sync = node([path.join(FRAMEWORK, 'scripts/sync.mjs'), ...(opts.dryRun ? ['--check'] : [])], FRAMEWORK);
    if (!opts.dryRun && git(['rev-parse', '--show-toplevel'], FRAMEWORK).ok && fs.existsSync(path.join(FRAMEWORK, '.git'))) installGitHook(FRAMEWORK, opts, (k, r, w) => console.log(`${k}: ${r}${w ? `: ${w}` : ''}`));
    const doc = node([path.join(FRAMEWORK, '.weeping-angel/wa.mjs'), 'doctor'], FRAMEWORK);
    console.log('\nNext, install into your project:\n  sh setup.sh --target ../my-app --git-init        (Windows: .\\setup.ps1 --target ..\\my-app --git-init)');
    return sync || doc;
  }
  if (flags.target === true) throw new UserError('--target needs a folder');
  if (flags.uninstall) { report(uninstall(opts), opts); console.log('\nintel/ and backups were kept. They are yours.'); return 0; }
  const log = install(opts);
  console.log(`Weeping Angel -> ${path.resolve(opts.target)}\n`);
  report(log, opts);
  if (opts.dryRun) return 0;
  const wa = path.join(path.resolve(opts.target), '.weeping-angel/wa.mjs');
  if (flags.start) { console.log(''); node([wa, 'clock', 'start', ...(flags.hours ? ['--hours', String(flags.hours)] : [])], path.resolve(opts.target)); }
  console.log(''); const code = node([wa, 'doctor'], path.resolve(opts.target));
  const manual = JSON.parse(fs.readFileSync(path.join(path.resolve(opts.target), '.weeping-angel/install.json'))).mode === 'manual';
  console.log(manual ? '\nNext: read .weeping-angel/MANUAL.md' : '\nNext:\n  1. Commit these files so teammates get them.\n  2. Open the project in Claude Code and run /wa-oracle, or in Codex run $wa-oracle.\n     Codex: trust the project, then approve the hooks once with /hooks.');
  return code;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(FRAMEWORK, 'scripts', 'setup.mjs')) {
  try { process.exitCode = main(); } catch (e) { console.error(e instanceof UserError ? e.message : e.stack); process.exitCode = 1; }
}
