import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmp, put, get, has, git, node, wa, SETUP, FAKE_KEY } from './helpers.mjs';
import { install, uninstall } from '../scripts/setup.mjs';

const go = (d, o = {}) => install({ target: d, gitInit: true, with: [], ...o });
const kinds = (log, k) => log.filter((l) => l.kind === k).map((l) => l.rel);
const tree = (d) => fs.readdirSync(d, { recursive: true }).filter((f) => !f.startsWith('.git' + path.sep) && f !== '.git' && fs.statSync(path.join(d, f)).isFile()).sort();

test('an existing AGENTS.md keeps loading in Claude Code', (t) => {
  const d = tmp(t); put(d, 'AGENTS.md', '# Team rules\n'); go(d);
  assert.match(get(d, 'CLAUDE.md'), /@AGENTS\.md/);
  assert.deepEqual(go(d), []);
});

test('installing never adds an allow rule', (t) => {
  const d = tmp(t); go(d); assert.equal(JSON.parse(get(d, '.claude/settings.json')).permissions.allow, undefined);
});

test('a project nested in another repository is flagged', (t) => {
  const outer = tmp(t); git(['init', '-q'], outer); const d = path.join(outer, 'app'); fs.mkdirSync(d);
  assert.match(go(d, { gitInit: false }).find((l) => l.kind === 'warn').why, /Git root is/);
  assert.match(wa(['doctor'], d).out, /FAIL\] Git repository/);
});

test('manual mode installs no AI parts', (t) => {
  const d = tmp(t); go(d, { manual: true });
  for (const f of ['.claude', '.agents', '.codex', '.mcp.json', 'AGENTS.md', 'CLAUDE.md']) assert.ok(!has(d, f), f);
  assert.equal(wa(['clock', 'start'], d).code, 0); assert.equal(wa(['doctor'], d).code, 0);
  assert.deepEqual(go(d), [], 'stays manual on update');
});

test('the real Git hook blocks a commit that contains a key', (t) => {
  const d = tmp(t); go(d, { manual: true });
  git(['add', '-A'], d); const ok = git(['commit', '-qm', 'install'], d); assert.equal(ok.code, 0, ok.all);
  put(d, 'k.js', FAKE_KEY); git(['add', 'k.js'], d); const r = git(['commit', '-qm', 'oops'], d);
  assert.notEqual(r.code, 0); assert.match(r.all, /blocked this commit/);
});

test('optional skills and bad input', (t) => {
  const d = tmp(t); go(d); assert.ok(!has(d, '.claude/skills/find-skills')); go(d, { with: ['find-skills'] }); assert.ok(has(d, '.claude/skills/find-skills/SKILL.md'));
  assert.equal(node([SETUP, '--target', path.join(d, 'missing')], d).code, 1);
  assert.match(node([SETUP, '--targe', d], d).err, /Not understood: --targe/);
});
