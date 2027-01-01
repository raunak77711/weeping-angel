import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmp, put, get, has, git, node, wa, SETUP, FAKE_KEY } from './helpers.mjs';
import { install, uninstall } from '../scripts/setup.mjs';

const go = (d, o = {}) => install({ target: d, gitInit: true, with: [], ...o });
const kinds = (log, k) => log.filter((l) => l.kind === k).map((l) => l.rel);
const tree = (d) => fs.readdirSync(d, { recursive: true }).filter((f) => !f.startsWith('.git' + path.sep) && f !== '.git' && fs.statSync(path.join(d, f)).isFile()).sort();

test('install into a project with its own configuration, re-run, then uninstall', (t) => {
  const d = tmp(t);
  const mine = {
    'AGENTS.md': '# Mine\n\nUse tabs.\n', 'CLAUDE.md': '# My rules\n',
    '.claude/settings.json': JSON.stringify({ model: 'x', permissions: { allow: ['Bash(ls)'], deny: ['Read(./.env)'] }, hooks: { Stop: [{ hooks: [{ type: 'command', command: 'mine' }] }] } }, null, 2) + '\n',
    '.mcp.json': JSON.stringify({ mcpServers: { playwright: { command: 'my-own' } } }, null, 2) + '\n',
    '.codex/config.toml': 'model = "y"\n\n[mcp_servers.context7]\nurl = "https://my.example"\n', '.gitignore': 'dist/\n',
  };
  for (const [f, c] of Object.entries(mine)) put(d, f, c);
  go(d);
  assert.match(get(d, 'AGENTS.md'), /Use tabs\.[\s\S]*wa-oracle/); assert.match(get(d, 'CLAUDE.md'), /# My rules[\s\S]*@\.weeping-angel\/INSTRUCTIONS\.md/);
  const s = JSON.parse(get(d, '.claude/settings.json'));
  assert.equal(s.model, 'x'); assert.deepEqual(s.permissions.allow, ['Bash(ls)']); assert.equal(s.hooks.Stop.length, 2);
  assert.equal(JSON.parse(get(d, '.mcp.json')).mcpServers.playwright.command, 'my-own');
  assert.equal(get(d, '.codex/config.toml').match(/mcp_servers\.context7/g).length, 1);
  assert.equal(fs.readdirSync(path.join(d, '.weeping-angel/backups')).length, 1);

  assert.deepEqual(go(d), [], 'a second run changes nothing');

  uninstall({ target: d });
  for (const [f, c] of Object.entries(mine)) assert.equal(f.endsWith('.json') ? JSON.stringify(JSON.parse(get(d, f))) : get(d, f), f.endsWith('.json') ? JSON.stringify(JSON.parse(c)) : c, f);
  assert.deepEqual(tree(d).filter((f) => !mine[f.split(path.sep).join('/')] && !/^(intel|\.weeping-angel.backups)/.test(f)), []);
  assert.ok(has(d, 'intel/PROBLEM.md'));
});

test('files you edit are kept, unless forced, and then backed up', (t) => {
  const d = tmp(t); go(d);
  put(d, '.agents/skills/wa-forge/SKILL.md', 'my version'); put(d, 'intel/PROBLEM.md', 'our problem');
  const again = go(d);
  assert.deepEqual(kinds(again, 'keep'), ['.agents/skills/wa-forge/SKILL.md']); assert.equal(get(d, '.agents/skills/wa-forge/SKILL.md'), 'my version');
  go(d, { force: true });
  assert.notEqual(get(d, '.agents/skills/wa-forge/SKILL.md'), 'my version'); assert.equal(get(d, 'intel/PROBLEM.md'), 'our problem');
  const b = path.join(d, '.weeping-angel/backups'); assert.equal(fs.readFileSync(path.join(b, fs.readdirSync(b)[0], '.agents/skills/wa-forge/SKILL.md'), 'utf8'), 'my version');
});

test('line-ending conversion by Git is not mistaken for an edit', (t) => {
  const d = tmp(t); go(d);
  const f = '.agents/skills/wa-forge/SKILL.md'; put(d, f, get(d, f).replace(/\r?\n/g, '\r\n'));
  assert.deepEqual(go(d), []);
});

test('dry run writes nothing', (t) => {
  const d = tmp(t); assert.ok(go(d, { dryRun: true }).length > 50); assert.deepEqual(fs.readdirSync(d), []);
});

test('broken JSON and foreign pre-commit hooks are left alone and reported', (t) => {
  const d = tmp(t); git(['init', '-q'], d); put(d, '.claude/settings.json', '{ // comment\n}'); put(d, '.git/hooks/pre-commit', '#!/bin/sh\necho mine\n');
  const log = go(d);
  assert.deepEqual(kinds(log, 'conflict').sort(), ['.claude/settings.json', 'pre-commit hook']);
  assert.equal(get(d, '.claude/settings.json'), '{ // comment\n}'); assert.match(get(d, '.git/hooks/pre-commit'), /echo mine/);
});
