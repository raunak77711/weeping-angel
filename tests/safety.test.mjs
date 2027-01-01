import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { FRAMEWORK, project, wa, put, get, has, git, FAKE_KEY } from './helpers.mjs';
import { scanText } from '../.weeping-angel/lib/secrets.mjs';
import { detect } from '../.weeping-angel/lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';

const hook = (d, name, ev, opts) => wa(['hook', name], d, { input: typeof ev === 'string' ? ev : JSON.stringify(ev), ...opts });

test('the scanner catches real key shapes and ignores placeholders', () => {
  const j = (...p) => p.join('');
  const bad = [FAKE_KEY, j('sk-', 'ant-api03-', 'a1B2'.repeat(8)), j('sk-', 'proj-', 'Ab12'.repeat(8)), j('ghp', '_', 'a1B2'.repeat(9)), j('sk_', 'live_', 'a1B2'.repeat(6)), j('-----BEGIN ', 'PRIVATE KEY-----'), j('postgres://app:', 'Tr0ub4dor9x', '@db.prod.net/x'), j('api_key = "', 'q8Zr2LmX0vTn5KpYw3Hs7Bd', '"')];
  for (const b of bad) assert.equal(scanText(b).length, 1, b.slice(0, 12));
  const fine = ['API_KEY=', 'apiKey: process.env.API_KEY', 'password = "your-password-goes-here-123"', 'postgres://user:password@localhost:5432/db', 'const token = "${TOKEN_FROM_ENVIRONMENT_1}"', 'skeleton-loading-animation-for-cards', `${FAKE_KEY} // wa:allow-secret`];
  for (const f of fine) assert.equal(scanText(f).length, 0, f);
});

test('the pre-commit check blocks keys and .env files, and never prints the key', (t) => {
  const d = project(t);
  put(d, 'a.js', `const k = "${FAKE_KEY}"`); git(['add', 'a.js'], d);
  const r = wa(['pre-commit'], d);
  assert.equal(r.code, 1); assert.match(r.err, /a\.js:1/); assert.ok(!r.all.includes(FAKE_KEY));
  put(d, 'a.js', 'const k = process.env.K'); git(['add', 'a.js'], d); assert.equal(wa(['pre-commit'], d).code, 0);
  put(d, '.env.production', 'X=1'); git(['add', '-f', '.env.production'], d); assert.equal(wa(['pre-commit'], d).code, 1);
});

test('the write guard covers Write, Edit and apply_patch but allows .env', (t) => {
  const d = project(t);
  const denied = (i) => /"permissionDecision":"deny"/.test(hook(d, 'pre-write', { tool_input: i }).out);
  assert.ok(denied({ file_path: 'a.ts', content: FAKE_KEY }));
  assert.ok(denied({ file_path: 'a.ts', old_string: 'x', new_string: FAKE_KEY }));
  assert.ok(denied({ command: `*** Begin Patch\n*** Add File: a.ts\n+${FAKE_KEY}\n*** End Patch` }));
  assert.ok(!denied({ command: `*** Begin Patch\n*** Update File: a.ts\n-${FAKE_KEY}\n+ok\n*** End Patch` }), 'removing a key is fine');
  assert.ok(!denied({ command: `*** Begin Patch\n*** Add File: .env\n+K=${FAKE_KEY}\n*** End Patch` }));
  assert.ok(!denied({ file_path: '/x/.env', content: FAKE_KEY }));
  assert.ok(!denied({ file_path: 'a.ts', content: 'hello' }));
});

test('hooks fail open, can be switched off and never block a stop', (t) => {
  const d = project(t);
  for (const n of ['session-start', 'pre-write', 'pre-compact', 'stop', 'nope']) assert.equal(hook(d, n, 'not json').code, 0, n);
  put(d, 'intel/clock.json', '{broken'); assert.equal(hook(d, 'session-start', {}).code, 0);
  assert.equal(hook(d, 'session-start', {}, { env: { WA_HOOKS: 'off' } }).out, '');
  put(d, 'intel/clock.json', JSON.stringify({ start: new Date().toISOString(), hours: 48 }));
  const old = new Date(Date.now() - 3 * 3600e3); fs.utimesSync(path.join(d, 'intel/PROGRESS.md'), old, old);
  const first = hook(d, 'stop', {}).out;
  assert.match(first, /systemMessage/); assert.doesNotMatch(first, /decision|continue/);
  assert.equal(hook(d, 'stop', {}).out, '', 'only one reminder per interval');
});

test('session start is short and carries the state', (t) => {
  const d = project(t);
  for (let i = 0; i < 30; i++) put(d, 'intel/BLOCKERS.md', `- [ ] ${'long '.repeat(200)}\n`.repeat(5));
  wa(['clock', 'start'], d); wa(['task', 'add', 'Ship it', '--pri', 'P0'], d);
  const ctx = JSON.parse(hook(d, 'session-start', { source: 'compact' }).out).hookSpecificOutput.additionalContext;
  assert.match(ctx, /T1 Ship it/); assert.match(ctx, /48h00m left/); assert.match(ctx, /HANDOFF\.md/); assert.ok(ctx.length <= 2400);
  hook(d, 'pre-compact', {}); assert.ok(has(d, 'intel/.state/snapshot.md'));
});

test('the Codex hook command works from a subfolder in every shell here', (t) => {
  const d = project(t); const sub = path.join(d, 'src', 'deep dir'); fs.mkdirSync(sub, { recursive: true });
  const cmd = JSON.parse(fs.readFileSync(path.join(FRAMEWORK, '.weeping-angel/platform/codex-hooks.json'))).hooks.SessionStart[0].hooks[0].command;
  const shells = process.platform === 'win32' ? [['cmd.exe', ['/d', '/s', '/c', `"${cmd}"`], true], ['powershell.exe', ['-NoProfile', '-Command', cmd]]] : [['sh', ['-c', cmd]]];
  for (const [bin, args, verbatim] of shells) {
    const r = spawnSync(bin, args, { cwd: sub, input: '{}', encoding: 'utf8', windowsVerbatimArguments: !!verbatim });
    assert.match(r.stdout, /SessionStart/, `${bin}: ${r.stderr}`);
  }
});

test('check never reports a missing step as passing', (t) => {
  const d = project(t);
  put(d, 'package.json', JSON.stringify({ scripts: { test: 'echo "Error: no test specified" && exit 1', lint: 'node -e "process.exit(1)"' } }));
  const r = wa(['check'], d);
  assert.equal(r.code, 1); assert.match(r.out, /FAIL +lint/); assert.match(r.out, /skip +test/); assert.match(r.out, /skip +build/);
  assert.match(wa(['status'], d).out, /FAILED lint/);
  put(d, 'pnpm-lock.yaml', ''); put(d, 'package.json', '{"scripts":{"build":"x"}}');
  assert.equal(detect(d).build, 'pnpm run build');
});

test('mcp servers switch on and off for both platforms', (t) => {
  const d = project(t);
  put(d, '.codex/config.toml', 'model = "x"\n\n[other]\na = 1\n');
  assert.equal(wa(['mcp', 'enable', 'github'], d).code, 0);
  assert.match(get(d, '.mcp.json'), /Bearer \$\{GITHUB_PAT\}/); assert.match(get(d, '.codex/config.toml'), /bearer_token_env_var = "GITHUB_PAT"/);
  wa(['mcp', 'disable', 'github'], d);
  assert.doesNotMatch(get(d, '.mcp.json') + get(d, '.codex/config.toml'), /github/i);
  assert.match(get(d, '.codex/config.toml'), /model = "x"[\s\S]*\[other\]\na = 1/);
});
