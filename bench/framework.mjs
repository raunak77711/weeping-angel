#!/usr/bin/env node
// Measures the framework itself: no model calls, about half a minute.
// Results are written to bench/results/framework.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FRAMEWORK } from '../scripts/lib.mjs';
import { frontmatter } from '../.weeping-angel/lib/doctor.mjs';

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-bench-')); const app = path.join(base, 'app'); fs.mkdirSync(app);
const env = { ...process.env, GIT_AUTHOR_NAME: 'b', GIT_AUTHOR_EMAIL: 'b@example.invalid', GIT_COMMITTER_NAME: 'b', GIT_COMMITTER_EMAIL: 'b@example.invalid' };
const run = (args, input) => spawnSync(process.execPath, args, { cwd: app, encoding: 'utf8', input, env });
const wa = (args, input) => run([path.join(app, '.weeping-angel/wa.mjs'), ...args], input);
const git = (...a) => spawnSync('git', a, { cwd: app, encoding: 'utf8', env });
const timed = (fn) => { const t = performance.now(); const r = fn(); return [Math.round(performance.now() - t), r]; };
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const out = { date: new Date().toISOString().slice(0, 10), machine: `${os.type()} ${os.release()}, ${os.cpus()[0].model.trim()}, Node ${process.versions.node}` };

const setup = path.join(FRAMEWORK, 'scripts/setup.mjs');
const [fresh, r1] = timed(() => run([setup, '--target', app, '--git-init'])); const [again] = timed(() => run([setup, '--target', app]));
out.setupMs = { firstInstallWithDoctor: fresh, secondRunWithDoctor: again, exit: r1.status };

// Always-loaded context. Tokens are estimated at 4 characters each.
const tok = (s) => Math.round(s.length / 4);
const list = (dir, ext) => fs.readdirSync(path.join(app, dir)).map((n) => frontmatter(fs.readFileSync(path.join(app, dir, n, ext || ''), 'utf8')));
const skills = list('.claude/skills', 'SKILL.md'); const agents = list('.claude/agents');
const rules = fs.readFileSync(path.join(app, '.weeping-angel/INSTRUCTIONS.md'), 'utf8');
const sl = skills.map((s) => `${s.name}: ${s.description}`).join('\n'); const al = agents.map((a) => `${a.name}: ${a.description}`).join('\n');
const all = fs.readdirSync(path.join(app, '.claude/skills')).filter((n) => n.startsWith('wa-')).map((n) => tok(fs.readFileSync(path.join(app, '.claude/skills', n, 'SKILL.md'), 'utf8')));
out.contextTokensEstimated = { rules: tok(rules), claudeSkillList: tok(sl), claudeAgentList: tok(al), claudeTotal: tok(rules + sl + al), codexSkillNamesOnly: tok(skills.map((s) => s.name).join('\n')), oneWorkflowWhenUsed: `${Math.min(...all)}-${Math.max(...all)}` };

wa(['clock', 'start']); for (let i = 0; i < 20; i++) fs.appendFileSync(path.join(app, 'intel/TASKS.md'), `| T${i + 1} | P${i % 3} | Task number ${i + 1} | web | ${i ? `T${i}` : '-'} | 2 | todo | | |\n`);
git('add', '-A'); git('commit', '-qm', 'base');
out.hookMs = Object.fromEntries(['session-start', 'pre-write', 'stop'].map((h) => [h, median(Array.from({ length: 5 }, () => timed(() => wa(['hook', h], '{"tool_input":{"content":"x"}}'))[0]))]));

// Recovery drills: break something on purpose, and see whether the tooling notices.
const drill = {}; const put = (f, s) => fs.writeFileSync(path.join(app, f), s);
put('package.json', '{"scripts":{"test":"node t.js"}}'); put('t.js', 'process.exit(1)');
drill.failingTestIsReported = wa(['check', 'test']).status === 1;
drill.failingTestCannotCloseTask = wa(['task', 'done', 'T1', '--run', 'npm test']).status === 1 && /\| T1 .*todo/.test(fs.readFileSync(path.join(app, 'intel/TASKS.md'), 'utf8'));
put('t.js', ''); drill.fixedTestClosesTask = wa(['task', 'done', 'T1', '--run', 'npm test']).status === 0;
put('k.js', ['AK', 'IA', 'QWERTYUIOP', 'ASDF12'].join('')); git('add', 'k.js'); drill.leakedKeyCannotBeCommitted = git('commit', '-qm', 'x').status !== 0; git('rm', '-qf', 'k.js');
fs.rmSync(path.join(app, '.claude/agents/wa-judge.md')); drill.doctorFindsMissingAgent = /FAIL\] Agents/.test(wa(['doctor']).stdout);
run([setup, '--target', app]); drill.setupRepairsIt = fs.existsSync(path.join(app, '.claude/agents/wa-judge.md'));
git('add', '-A'); git('commit', '-qm', 'y'); git('checkout', '-qb', 'a'); fs.appendFileSync(path.join(app, 'intel/PROGRESS.md'), '- a\n'); git('commit', '-qam', 'a'); git('checkout', '-q', '-'); fs.appendFileSync(path.join(app, 'intel/PROGRESS.md'), '- b\n'); git('commit', '-qam', 'b');
drill.parallelProgressNotesMergeCleanly = git('merge', '-q', '--no-edit', 'a').status === 0 && /- a[\s\S]*- b|- b[\s\S]*- a/.test(fs.readFileSync(path.join(app, 'intel/PROGRESS.md'), 'utf8'));
out.drills = drill;

fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
fs.mkdirSync(path.join(FRAMEWORK, 'bench/results'), { recursive: true });
fs.writeFileSync(path.join(FRAMEWORK, 'bench/results/framework.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out, null, 2));
if (Object.values(drill).includes(false)) process.exitCode = 1;
