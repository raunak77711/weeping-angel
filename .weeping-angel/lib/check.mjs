// One command for "is it actually working?". Steps that do not exist are
// reported as skipped, never as passed.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, git, loadConfig, parseArgs, readJson, readText, stateDir, writeJson, UserError } from './util.mjs';
import { scanRepo } from './secrets.mjs';

export const STEPS = ['secrets', 'lint', 'typecheck', 'test', 'build'];

export function detect(root = ROOT, overrides = {}) {
  const has = (f) => fs.existsSync(path.join(root, f));
  const found = {};
  const pkg = readJson(path.join(root, 'package.json'));
  if (pkg) {
    const pm = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('bun.lock') || has('bun.lockb') ? 'bun' : 'npm';
    const s = pkg.scripts || {};
    const run = (name) => `${pm} run ${name}`;
    if (s.lint) found.lint = run('lint');
    const tc = ['typecheck', 'type-check', 'tsc'].find((n) => s[n]);
    if (tc) found.typecheck = run(tc);
    else if (has('tsconfig.json') && has('node_modules/typescript/bin/tsc')) found.typecheck = 'node node_modules/typescript/bin/tsc --noEmit';
    if (s.test && !/no test specified/.test(s.test)) found.test = run('test');
    if (s.build) found.build = run('build');
  }
  const py = readText(path.join(root, 'pyproject.toml'), '');
  if (py || has('requirements.txt')) {
    if (!found.lint && (/\[tool\.ruff/.test(py) || has('ruff.toml'))) found.lint = 'ruff check .';
    if (!found.typecheck && /\[tool\.mypy/.test(py)) found.typecheck = 'mypy .';
    if (!found.test && (/\[tool\.pytest/.test(py) || has('pytest.ini') || has('tests'))) found.test = 'python -m pytest -q';
  }
  return { ...found, ...overrides };
}

export function checkCommand(argv) {
  const { pos, flags } = parseArgs(argv, ['bail']);
  const unknown = pos.filter((s) => !STEPS.includes(s));
  if (unknown.length) throw new UserError(`Unknown step ${unknown.join(', ')}. Steps: ${STEPS.join(', ')}`);
  const steps = pos.length ? STEPS.filter((s) => pos.includes(s)) : STEPS;
  const commands = detect(ROOT, loadConfig().checks);
  const results = [];
  for (const step of steps) {
    const t0 = Date.now();
    let status; let detail = '';
    if (step === 'secrets') {
      const { findings } = scanRepo();
      status = findings.length ? 'FAIL' : 'pass';
      detail = findings.slice(0, 10).map((f) => `${f.file}:${f.line} ${f.rule}`).join('; ');
    } else if (!commands[step]) { status = 'skip'; detail = 'not configured in this project'; } else {
      detail = commands[step];
      console.log(`\n$ ${detail}`);
      const r = spawnSync(commands[step], { shell: true, cwd: ROOT, stdio: 'inherit', env: { ...process.env, CI: '1' } });
      status = r.status === 0 ? 'pass' : 'FAIL';
    }
    results.push({ step, status, detail, seconds: +((Date.now() - t0) / 1000).toFixed(1) });
    if (status === 'FAIL' && flags.bail) break;
  }
  console.log(`\n${results.map((r) => `${r.status.padEnd(5)}${r.step.padEnd(10)} ${String(r.seconds).padStart(6)}s  ${r.detail}`).join('\n')}`);
  const failed = results.some((r) => r.status === 'FAIL');
  const skipped = results.filter((r) => r.status === 'skip').map((r) => r.step);
  if (!failed && skipped.length) console.log(`\nNothing failed, but ${skipped.join(', ')} did not run. That is unverified, not passing.`);
  writeJson(path.join(stateDir(), 'last-check.json'), { at: new Date().toISOString(), commit: git(['rev-parse', '--short', 'HEAD']).out || null, dirty: git(['status', '--porcelain']).out !== '', results });
  return failed ? 1 : 0;
}

/** Runs from .git/hooks/pre-commit. Keep config.preCommit short: this blocks a human. */
export function preCommitCommand() {
  const steps = loadConfig().preCommit;
  const commands = detect(ROOT, loadConfig().checks);
  for (const step of steps) {
    if (step === 'secrets') {
      const { findings } = scanRepo({ staged: true });
      if (findings.length) {
        console.error(`Weeping Angel blocked this commit:\n${findings.map((f) => `  ${f.file}${f.line ? `:${f.line}` : ''}  ${f.rule}`).join('\n')}\nMove the value to .env. For a false positive, add "wa:allow-secret" on that line.`);
        return 1;
      }
    } else if (commands[step] && spawnSync(commands[step], { shell: true, cwd: ROOT, stdio: 'inherit' }).status !== 0) {
      console.error(`Weeping Angel blocked this commit: ${step} failed.`);
      return 1;
    }
  }
  return 0;
}
