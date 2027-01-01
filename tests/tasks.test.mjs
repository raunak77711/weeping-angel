import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { project, wa, git, get, put } from './helpers.mjs';

test('a task cannot be closed without proof, or with a failing command', (t) => {
  const d = project(t);
  wa(['task', 'add', 'Skeleton', '--pri', 'P0', '--est', '2'], d);
  assert.equal(wa(['task', 'done', 'T1'], d).code, 1);
  assert.equal(wa(['task', 'set', 'T1', 'done'], d).code, 1);
  assert.equal(wa(['task', 'done', 'T1', '--run', 'node -e "process.exit(3)"'], d).code, 1);
  assert.match(get(d, 'intel/TASKS.md'), /\| todo \|/);
  assert.equal(wa(['task', 'done', 'T1', '--run', 'node --version'], d).code, 0);
  assert.match(get(d, 'intel/TASKS.md'), /\| done \|.*`node --version` exit 0/);
});

test('claiming respects dependencies and other owners', (t) => {
  const d = project(t);
  wa(['task', 'add', 'API'], d); wa(['task', 'add', 'UI', '--deps', 'T1'], d);
  assert.match(wa(['task', 'claim', 'T2', '--owner', 'ben'], d).err, /waits on T1/);
  assert.equal(wa(['task', 'claim', 'T1', '--owner', 'asha'], d).code, 0);
  assert.match(wa(['task', 'claim', 'T1', '--owner', 'ben'], d).err, /already being done by asha/);
  assert.match(wa(['task', 'next'], d).out, /Nothing is ready/);
  wa(['task', 'done', 'T1', '--evidence', 'saw it work'], d);
  assert.match(wa(['task', 'next'], d).out, /^T2/);
});

test('the graph check finds cycles, unknown ids and unproven work', (t) => {
  const d = project(t);
  put(d, 'intel/TASKS.md', '# Tasks\n\n| ID | Pri | Task | Lane | Deps | Est | Status | Owner | Evidence |\n|---|---|---|---|---|---|---|---|---|\n| T1 | P0 | a | - | T2 | 1 | todo | | |\n| T2 | P0 | b | - | T1, T9 | 1 | done | | |\n\nnotes stay\n');
  const r = wa(['task', 'lint'], d);
  assert.equal(r.code, 1);
  assert.match(r.out, /cycle: T1 -> T2 -> T1/); assert.match(r.out, /unknown task T9/); assert.match(r.out, /done without evidence/);
  wa(['task', 'set', 'T1', 'cut'], d);
  assert.match(get(d, 'intel/TASKS.md'), /notes stay/);
});

test('pipes in a title survive a round trip', (t) => {
  const d = project(t);
  wa(['task', 'add', 'a | b'], d); wa(['task', 'claim', 'T1', '--owner', 'x'], d);
  assert.match(wa(['task', 'list'], d).out, /a \| b/);
});

test('twelve processes writing at once lose nothing', async (t) => {
  const d = project(t);
  await Promise.all(Array.from({ length: 12 }, (_, i) => new Promise((ok, no) => {
    spawn(process.execPath, [path.join(d, '.weeping-angel/wa.mjs'), 'task', 'add', `parallel ${i}`], { cwd: d }).on('exit', (c) => (c === 0 ? ok() : no(new Error(`exit ${c}`))));
  })));
  const ids = [...get(d, 'intel/TASKS.md').matchAll(/^\| (T\d+) /gm)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 12);
});

test('a worktree updates the main task board and proves its own code', (t) => {
  const d = project(t);
  put(d, 'proof.txt', 'main');
  assert.match(wa(['worktree', 'add', 'T1'], d).err, /Commit once/);
  git(['add', '-A'], d); git(['commit', '-qm', 'x'], d);
  wa(['task', 'add', 'Lane work'], d);
  assert.equal(wa(['worktree', 'add', 'T1'], d).code, 0);
  const w = path.join(d, '.worktrees', 'T1');
  put(w, 'only-here.txt', '1');
  assert.equal(wa(['task', 'done', 'T1', '--run', 'node -e "require(\'fs\').statSync(\'only-here.txt\')"'], w).code, 0);
  assert.match(get(d, 'intel/TASKS.md'), /\| done \|/);
  assert.equal(wa(['worktree', 'remove', 'T1'], d).code, 1, 'must refuse while there is uncommitted work');
  git(['add', '-A'], w); git(['commit', '-qm', 'lane'], w);
  assert.match(wa(['worktree', 'remove', 'T1'], d).out, /not merged/);
  assert.match(git(['branch'], d).out, /wa\/T1/);
});
