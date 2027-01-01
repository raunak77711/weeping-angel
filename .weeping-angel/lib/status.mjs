// Compact project state for humans, session start and handoffs.
import fs from 'node:fs';
import path from 'node:path';
import { git, intelDir, mainRoot, readJson, readText, stateDir, writeText, ROOT, stamp } from './util.mjs';
import { clockLines, plan, readClock } from './clock.mjs';
import { loadTasks, lint, ready, summary } from './tasks.mjs';

/** Open blockers are unchecked boxes in BLOCKERS.md. */
export const openBlockers = () => (readText(path.join(intelDir(), 'BLOCKERS.md'), '').match(/^- \[ \] .+$/gm) || []).filter((l) => !/<.+>/.test(l)).map((l) => l.slice(6));

const short = (s, n = 110) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function lastCheck() {
  const c = readJson(path.join(stateDir(), 'last-check.json'));
  if (!c) return 'never run';
  const by = (s) => c.results.filter((r) => r.status === s).map((r) => r.step);
  const head = git(['rev-parse', '--short', 'HEAD']).out || null;
  const parts = [by('FAIL').length && `FAILED ${by('FAIL').join(', ')}`, by('pass').length && `passed ${by('pass').join(', ')}`, by('skip').length && `skipped ${by('skip').join(', ')}`].filter(Boolean);
  return `${parts.join('; ')} at ${stamp(new Date(c.at))}${c.commit !== head || c.dirty ? ' (code may have changed since)' : ''}`;
}

export function statusLines() {
  const out = [...clockLines()];
  const tasks = loadTasks();
  if (tasks?.length) {
    out.push(`Tasks: ${summary(tasks)}`);
    for (const t of tasks.filter((x) => ['doing', 'blocked', 'partial', 'unverified'].includes(x.Status)).slice(0, 8)) out.push(`  ${t.Status}: ${t.ID} ${short(t.Task, 70)}${t.Owner ? ` @${t.Owner}` : ''}`);
    const next = ready(tasks).slice(0, 3);
    if (next.length) out.push(`Ready next: ${next.map((t) => `${t.ID} ${short(t.Task, 50)}`).join('; ')}`);
    const problems = lint(tasks);
    if (problems.length) out.push(`Task graph problems: ${problems.slice(0, 3).join('; ')}`);
    const c = readClock();
    if (c?.phase) { const p = plan(c, tasks); if (p.cuts.length) out.push(`Over capacity by ${(p.need - p.capacity).toFixed(1)}h: run "wa clock" for suggested cuts`); }
  } else out.push('Tasks: none yet');
  const blockers = openBlockers();
  if (blockers.length) out.push(`Open blockers: ${blockers.slice(0, 3).map((b) => short(b, 80)).join('; ')}`);
  out.push(`Last check: ${lastCheck()}`);
  return out;
}

const START = '<!-- wa:auto:start -->'; const END = '<!-- wa:auto:end -->';

export function snapshot() {
  const branch = git(['branch', '--show-current'], ROOT).out || '(detached or no commits)';
  const log = git(['log', '--oneline', '-5'], ROOT).out || '(no commits yet)';
  const dirty = git(['status', '--short'], ROOT).out.split('\n').filter(Boolean);
  const trees = git(['worktree', 'list'], ROOT).out.split('\n').slice(1);
  return [
    `Generated ${stamp()} on branch ${branch}`, '', ...statusLines().map((l) => (l.startsWith('  ') ? `  - ${l.trim()}` : `- ${l}`)), '',
    'Recent commits:', '```', log, '```',
    `Uncommitted files: ${dirty.length}${dirty.length ? `\n\`\`\`\n${dirty.slice(0, 15).join('\n')}${dirty.length > 15 ? `\n... ${dirty.length - 15} more` : ''}\n\`\`\`` : ''}`,
    ...(trees.length ? ['Worktrees:', '```', ...trees, '```'] : []),
  ].join('\n');
}

/** Refresh the generated part of HANDOFF.md and leave the human notes alone. */
export function handoffCommand() {
  const file = path.join(intelDir(), 'HANDOFF.md');
  const body = `${START}\n${snapshot()}\n${END}`;
  const old = readText(file) ?? readText(path.join(mainRoot(), '.weeping-angel', 'templates', 'HANDOFF.md'), `# Handoff\n\n${START}\n${END}\n`);
  const s = old.indexOf(START); const e = old.indexOf(END);
  writeText(file, s >= 0 && e > s ? old.slice(0, s) + body + old.slice(e + END.length) : `${old.trimEnd()}\n\n${body}\n`);
  console.log(`Updated ${path.relative(process.cwd(), file)}. Now fill in the notes above the generated block: what you learned, what you would do next.`);
  return 0;
}

/** Create any missing intel file from its template. Never overwrites. */
export function intelCommand() {
  const from = path.join(mainRoot(), '.weeping-angel', 'templates');
  const made = [];
  for (const f of fs.readdirSync(from)) {
    const to = path.join(intelDir(), f);
    if (!fs.existsSync(to)) { writeText(to, fs.readFileSync(path.join(from, f), 'utf8')); made.push(f); }
  }
  console.log(made.length ? `Created intel/: ${made.join(', ')}` : 'intel/ already complete, nothing changed.');
  return 0;
}
