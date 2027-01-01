// TASKS.md is the source of truth. This module edits its table in place so
// people can still read and change the file by hand.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { intelDir, readText, writeText, withLock, UserError, parseArgs, stamp } from './util.mjs';

export const STATUSES = ['todo', 'doing', 'partial', 'unverified', 'blocked', 'done', 'cut'];
const COLS = ['ID', 'Pri', 'Task', 'Lane', 'Deps', 'Est', 'Status', 'Owner', 'Evidence'];
const file = () => path.join(intelDir(), 'TASKS.md');

const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
const cell = (v) => String(v ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
const row = (t) => `| ${COLS.map((c) => cell(t[c])).join(' | ')} |`;

export function parse(text) {
  const lines = text.split(/\r?\n/);
  const head = lines.findIndex((l) => /^\|\s*ID\s*\|/i.test(l));
  if (head < 0) throw new UserError('intel/TASKS.md has no task table (a header row starting with "| ID |").');
  const names = splitRow(lines[head]);
  const missing = COLS.filter((c) => !names.includes(c));
  if (missing.length) throw new UserError(`intel/TASKS.md is missing column(s): ${missing.join(', ')}`);
  let end = head + 2;
  const tasks = [];
  while (end < lines.length && lines[end].trim().startsWith('|')) {
    const cells = splitRow(lines[end]);
    const t = Object.fromEntries(names.map((n, i) => [n, cells[i] ?? '']));
    if (t.ID) tasks.push(t);
    end++;
  }
  return { lines, head, end, tasks };
}

function render(doc) {
  const table = [`| ${COLS.join(' | ')} |`, `|${COLS.map(() => '---').join('|')}|`, ...doc.tasks.map(row)];
  return [...doc.lines.slice(0, doc.head), ...table, ...doc.lines.slice(doc.end)].join('\n');
}

export function loadTasks() {
  const text = readText(file());
  return text === null ? null : parse(text).tasks;
}

function edit(fn) {
  return withLock('tasks', () => {
    const text = readText(file());
    if (text === null) throw new UserError('intel/TASKS.md does not exist. Run: node .weeping-angel/wa.mjs intel');
    const doc = parse(text);
    const result = fn(doc.tasks);
    try { writeText(file(), render(doc)); } catch (e) {
      throw new UserError(`Cannot write ${file()} (${e.code}). A sandboxed worktree cannot reach the main checkout: report the result to the orchestrator and let it run this command.`);
    }
    return result;
  });
}

const deps = (t) => t.Deps.split(/[,\s]+/).filter((d) => d && d !== '-');
const byId = (tasks, id) => {
  const t = tasks.find((x) => x.ID.toLowerCase() === String(id || '').toLowerCase());
  if (!t) throw new UserError(`No task ${id || '(missing id)'} in intel/TASKS.md`);
  return t;
};

/** Problems that would stall a parallel build: unknown deps, cycles, bad status, unproven "done". */
export function lint(tasks) {
  const problems = [];
  const ids = new Set();
  for (const t of tasks) {
    if (ids.has(t.ID)) problems.push(`${t.ID}: duplicate id`);
    ids.add(t.ID);
    if (!STATUSES.includes(t.Status)) problems.push(`${t.ID}: unknown status "${t.Status}"`);
    if (t.Status === 'done' && !t.Evidence) problems.push(`${t.ID}: marked done without evidence`);
    if (!/^P[0-3]$/.test(t.Pri)) problems.push(`${t.ID}: priority must be P0-P3, got "${t.Pri}"`);
  }
  const map = new Map(tasks.map((t) => [t.ID, t]));
  const state = new Map();
  const visit = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { problems.push(`dependency cycle: ${[...trail.slice(trail.indexOf(id)), id].join(' -> ')}`); return; }
    state.set(id, 1);
    for (const d of deps(map.get(id))) {
      if (!map.has(d)) problems.push(`${id}: depends on unknown task ${d}`);
      else visit(d, [...trail, id]);
    }
    state.set(id, 2);
  };
  for (const t of tasks) visit(t.ID, []);
  return problems;
}

export const isReady = (t, tasks) => t.Status === 'todo' && deps(t).every((d) => ['done', 'cut'].includes(tasks.find((x) => x.ID === d)?.Status));

export function ready(tasks, lane) {
  return tasks.filter((t) => isReady(t, tasks) && (!lane || t.Lane === lane)).sort((a, b) => a.Pri.localeCompare(b.Pri));
}

export function summary(tasks) {
  const count = Object.fromEntries(STATUSES.map((s) => [s, tasks.filter((t) => t.Status === s).length]));
  return STATUSES.filter((s) => count[s]).map((s) => `${count[s]} ${s}`).join(', ') || 'none yet';
}

const line = (t) => `${t.ID.padEnd(4)} ${t.Pri} ${t.Status.padEnd(10)} ${(t.Lane || '-').padEnd(9)} ${t.Task}${t.Owner ? `  @${t.Owner}` : ''}${t.Deps && t.Deps !== '-' ? `  (after ${t.Deps})` : ''}`;

export function taskCommand(argv) {
  const { pos: [sub = 'list', ...rest], flags } = parseArgs(argv);
  const need = () => { const t = loadTasks(); if (!t) throw new UserError('No intel/TASKS.md yet. Run: node .weeping-angel/wa.mjs intel'); return t; };
  switch (sub) {
    case 'list': {
      const t = need().filter((x) => (!flags.status || x.Status === flags.status) && (!flags.lane || x.Lane === flags.lane));
      console.log(t.length ? t.map(line).join('\n') : 'No matching tasks.');
      return 0;
    }
    case 'next': {
      const t = ready(need(), flags.lane);
      console.log(t.length ? t.map(line).join('\n') : 'Nothing is ready: every todo task waits on an unfinished dependency.');
      return 0;
    }
    case 'lint': {
      const p = lint(need());
      console.log(p.length ? p.map((x) => `x ${x}`).join('\n') : 'Task graph OK.');
      return p.length ? 1 : 0;
    }
    case 'add': {
      const title = rest.join(' ');
      if (!title) throw new UserError('Usage: wa task add "title" --pri P0 --lane frontend --est 2 --deps T1,T2');
      const t = edit((tasks) => {
        const n = Math.max(0, ...tasks.map((x) => Number(/^T(\d+)$/.exec(x.ID)?.[1] || 0))) + 1;
        const task = { ID: `T${n}`, Pri: flags.pri || 'P1', Task: title, Lane: flags.lane || '-', Deps: flags.deps || '-', Est: flags.est || '1', Status: 'todo', Owner: '', Evidence: '' };
        const bad = lint([...tasks, task]).filter((p) => p.startsWith(`${task.ID}:`) || p.startsWith('dependency cycle'));
        if (bad.length) throw new UserError(bad.join('\n'));
        tasks.push(task);
        return task;
      });
      console.log(`Added ${line(t)}`);
      return 0;
    }
    case 'claim': {
      const owner = flags.owner;
      if (!owner || owner === true) throw new UserError('Usage: wa task claim T3 --owner alice');
      const t = edit((tasks) => {
        const task = byId(tasks, rest[0]);
        if (task.Owner && task.Owner !== owner && task.Status === 'doing') throw new UserError(`${task.ID} is already being done by ${task.Owner}.`);
        if (['done', 'cut'].includes(task.Status)) throw new UserError(`${task.ID} is ${task.Status}.`);
        const open = deps(task).filter((d) => !['done', 'cut'].includes(tasks.find((x) => x.ID === d)?.Status));
        if (open.length && !flags.force) throw new UserError(`${task.ID} waits on ${open.join(', ')}. Use --force to start against a stub.`);
        Object.assign(task, { Status: 'doing', Owner: owner });
        return { ...task };
      });
      console.log(`Claimed ${line(t)}`);
      return 0;
    }
    case 'done': {
      byId(need(), rest[0]);
      let evidence;
      if (typeof flags.run === 'string') {
        // Runs in the caller's directory, so a worktree proves its own code.
        const r = spawnSync(flags.run, { shell: true, stdio: 'inherit', cwd: process.cwd() });
        if (r.status !== 0) { console.error(`\n${rest[0]} NOT marked done: \`${flags.run}\` exited ${r.status ?? r.signal}.`); return 1; }
        evidence = `\`${flags.run}\` exit 0, ${stamp()}`;
      } else if (typeof flags.evidence === 'string' && flags.evidence.trim()) evidence = `manual: ${flags.evidence}, ${stamp()}`;
      else throw new UserError(`"done" needs proof: --run "npm test" (preferred) or --evidence "what you saw".\nNo proof yet? Use: wa task set ${rest[0]} unverified`);
      const t = edit((tasks) => { const task = byId(tasks, rest[0]); Object.assign(task, { Status: 'done', Evidence: evidence }); return { ...task }; });
      console.log(`Done ${line(t)}\n     ${evidence}`);
      return 0;
    }
    case 'set': {
      const [id, status] = rest;
      if (status === 'done') throw new UserError('Use "wa task done" so the proof is recorded.');
      if (!STATUSES.includes(status)) throw new UserError(`Status must be one of: ${STATUSES.join(', ')}`);
      if (status === 'blocked' && typeof flags.note !== 'string') throw new UserError('Say what blocks it: --note "waiting for API key"');
      const t = edit((tasks) => {
        const task = byId(tasks, id);
        task.Status = status;
        if (status === 'todo') task.Owner = '';
        if (typeof flags.note === 'string') task.Evidence = flags.note;
        return { ...task };
      });
      console.log(`Updated ${line(t)}`);
      return 0;
    }
    default: throw new UserError('Usage: wa task list|next|lint|add|claim|done|set');
  }
}
