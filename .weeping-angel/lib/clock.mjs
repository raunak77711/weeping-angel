// Deadline arithmetic. Everything here is deterministic, so no agent has to guess the time.
import path from 'node:path';
import { intelDir, readJson, writeJson, loadConfig, UserError, parseArgs, hhmm } from './util.mjs';
import { loadTasks } from './tasks.mjs';

const file = () => path.join(intelDir(), 'clock.json');

export function readClock(now = new Date()) {
  const saved = readJson(file());
  if (!saved) return null;
  const cfg = loadConfig();
  const total = saved.hours;
  const scale = total / cfg.phases.at(-1).until;
  const phases = cfg.phases.map((p, i) => ({ ...p, from: (cfg.phases[i - 1]?.until ?? 0) * scale, until: p.until * scale }));
  const elapsed = (now - new Date(saved.start)) / 3600e3;
  const index = elapsed < 0 ? 0 : phases.findIndex((p) => elapsed < p.until);
  const freeze = phases.at(-1).from;
  return { total, elapsed, left: total - elapsed, phases, phase: index < 0 ? null : phases[index], next: index < 0 ? null : phases[index + 1] ?? null, freeze, toFreeze: freeze - elapsed };
}

/**
 * Compare remaining estimates with the hours the team really has before freeze.
 * Suggest cuts from the lowest priority up; P0 is never suggested.
 */
export function plan(clock, tasks, cfg = loadConfig()) {
  const open = tasks.filter((t) => !['done', 'cut'].includes(t.Status));
  const est = (t) => { const n = Number.parseFloat(t.Est); return Number.isFinite(n) ? n : 1; };
  const need = open.reduce((s, t) => s + est(t), 0);
  const capacity = Math.max(0, clock.toFreeze) * cfg.teamSize * cfg.focusFactor;
  const cuts = [];
  let over = need - capacity;
  const order = open.filter((t) => t.Pri !== 'P0' && t.Status !== 'doing').sort((a, b) => b.Pri.localeCompare(a.Pri) || est(b) - est(a));
  for (const t of order) { if (over < 0.05) break; cuts.push(t); over -= est(t); }
  return { need, capacity, cuts, stillOver: over < 0.05 ? 0 : over };
}

export function clockLines(now = new Date()) {
  const c = readClock(now);
  if (!c) return ['Clock: not started (node .weeping-angel/wa.mjs clock start)'];
  if (c.elapsed < 0) return [`Clock: starts in ${hhmm(-c.elapsed)}`];
  if (!c.phase) return [`Clock: TIME IS UP, ${hhmm(c.elapsed - c.total)} past the deadline`];
  const out = [`Clock: ${hhmm(c.elapsed)} in, ${hhmm(c.left)} left of ${c.total}h`, `Phase: ${c.phase.name} (${c.phase.mode}), ends in ${hhmm(c.phase.until - c.elapsed)}`];
  out.push(c.toFreeze > 0 ? `Feature freeze in ${hhmm(c.toFreeze)}` : 'FEATURE FREEZE IS ON: fixes, demo and submission only');
  return out;
}

export function clockCommand(argv) {
  const { pos: [sub = 'show'], flags } = parseArgs(argv, ['force']);
  if (sub === 'start') {
    if (readJson(file()) && !flags.force) throw new UserError('The clock is already running. Use --force to restart it.');
    const hours = Number(flags.hours ?? loadConfig().hours);
    if (!(hours > 0)) throw new UserError('--hours must be a positive number');
    const start = flags.at ? new Date(flags.at) : new Date();
    if (Number.isNaN(+start)) throw new UserError(`--at is not a date: ${flags.at}. Example: --at 2027-03-14T09:00`);
    writeJson(file(), { start: start.toISOString(), hours });
  } else if (sub !== 'show') throw new UserError('Usage: wa clock [start [--hours 48] [--at 2027-03-14T09:00] [--force]]');
  console.log(clockLines().join('\n'));
  const c = readClock();
  if (!c) return 0;
  console.log('');
  for (const p of c.phases) console.log(`${p === c.phase ? '>' : c.elapsed >= p.until ? 'x' : ' '} ${`${hhmm(p.from)}-${hhmm(p.until)}`.padEnd(16)} ${p.name}`);
  const tasks = loadTasks();
  if (tasks?.length) {
    const p = plan(c, tasks);
    console.log(`\nOpen work ${p.need.toFixed(1)}h, realistic capacity before freeze ${p.capacity.toFixed(1)}h`);
    if (p.cuts.length) console.log(`Over budget. Suggested cuts, in order (a human decides):\n${p.cuts.map((t) => `  ${t.ID} ${t.Pri} ${t.Est}h ${t.Task}`).join('\n')}`);
    if (p.stillOver > 0) console.log(`Even after those cuts you are ${p.stillOver.toFixed(1)}h over: shrink the P0 tasks.`);
  }
  return 0;
}
