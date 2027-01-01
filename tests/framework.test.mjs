import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FRAMEWORK, manifest, walk } from '../scripts/lib.mjs';
import { sync } from '../scripts/sync.mjs';
import { frontmatter } from '../.weeping-angel/lib/doctor.mjs';

const at = (...p) => path.join(FRAMEWORK, ...p);
const read = (...p) => fs.readFileSync(at(...p), 'utf8');
const skills = fs.readdirSync(at('.agents/skills'));
const agents = fs.readdirSync(at('.claude/agents')).map((f) => f.replace('.md', ''));

test('generated files match their sources and vendored skills match their reviewed hash', () => assert.deepEqual(sync({ check: true }), []));

test('every skill follows the open format and our size budget', () => {
  for (const s of skills) {
    const fm = frontmatter(read('.agents/skills', s, 'SKILL.md'));
    assert.equal(fm?.name, s); assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/); assert.ok(fm.description.length > 20 && fm.description.length <= 1024, s);
    if (s.startsWith('wa-')) { assert.ok(fm.description.length <= 260, `${s} description too long`); assert.ok(read('.agents/skills', s, 'SKILL.md').split('\n').length < 90, s); assert.match(fm.description, /Use /, s); }
  }
});

test('every agent states its inputs, permissions, result, finish line and handoff', () => {
  assert.equal(agents.length, 12);
  for (const a of agents) {
    const md = read('.claude/agents', `${a}.md`); assert.equal(frontmatter(md).name, a);
    for (const part of ['**Input:**', '**Permissions:**', '**Done when', '**Hand off to**']) if (!(part === '**Done when' && ['wa-frontend', 'wa-backend', 'wa-ai', 'wa-tester'].includes(a))) assert.ok(md.includes(part), `${a} lacks ${part}`);
    assert.match(md, /\*\*Return/, a);
  }
});

test('instructions route to skills that exist, and every workflow is routed', () => {
  const text = read('.weeping-angel/INSTRUCTIONS.md');
  const routed = [...text.matchAll(/\| (wa-[a-z]+) \|/g)].map((m) => m[1]).sort();
  assert.deepEqual(routed, skills.filter((s) => s.startsWith('wa-')).sort());
  assert.ok(text.length < 4000, 'always-loaded text must stay small');
});

test('relative links and named references resolve', () => {
  const files = [...skills.filter((s) => s.startsWith('wa-')).flatMap((s) => walk(at('.agents/skills', s)).map((f) => `.agents/skills/${s}/${f}`)), ...agents.map((a) => `.claude/agents/${a}.md`), 'README.md', ...walk(at('docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`), 'THIRD_PARTY.md'];
  for (const f of files) {
    const text = read(f);
    for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)) assert.ok(fs.existsSync(path.resolve(path.dirname(at(f)), link)), `${f} -> ${link}`);
    for (const [, src] of text.matchAll(/src="(?!https?:)([^"]+)"/g)) assert.ok(fs.existsSync(path.resolve(path.dirname(at(f)), src)), `${f} -> ${src}`);
    for (const [ref] of text.matchAll(/\.agents\/skills\/wa-[\w/-]+\.md/g)) assert.ok(fs.existsSync(at(ref)), `${f} -> ${ref}`);
    for (const [name] of text.matchAll(/\bwa-[a-z]+\b/g)) assert.ok(skills.includes(name) || agents.includes(name), `${f} names unknown ${name}`);
  }
});

test('every requested context template exists', () => assert.deepEqual(fs.readdirSync(at('.weeping-angel/templates')).sort(), ['API-CONTRACTS', 'ARCHITECTURE', 'BLOCKERS', 'DECISIONS', 'DEMO', 'HANDOFF', 'PITCH', 'PROBLEM', 'PROGRESS', 'REQUIREMENTS', 'RESEARCH', 'TASKS'].map((n) => `${n}.md`)));

test('third-party skills are attributed, pinned and licensed', () => {
  const t = manifest().thirdParty;
  assert.deepEqual(skills.filter((s) => !s.startsWith('wa-')).sort(), Object.keys(t).sort());
  for (const [n, s] of Object.entries(t)) { assert.match(s.commit, /^[0-9a-f]{40}$/, n); assert.ok(s.license && s.source, n); assert.ok(read('THIRD_PARTY.md').includes(n), `${n} missing from THIRD_PARTY.md`); }
});

test('platform files: no allow rules, no pinned-to-latest servers, scripts stay portable', () => {
  assert.equal(JSON.parse(read('.weeping-angel/platform/claude-settings.json')).permissions.allow, undefined);
  assert.doesNotMatch(read('.weeping-angel/mcp.json'), /@latest/);
  for (const f of ['setup.sh', 'doctor.sh']) assert.ok(!read(f).includes('\r'), f);
  for (const f of ['setup.ps1', 'doctor.ps1']) assert.match(read(f), /^[\x00-\x7F]*$/, `${f} must be ASCII for Windows PowerShell`);
});
