import test from 'node:test';
import assert from 'node:assert/strict';
import { project, wa, put, get, git } from './helpers.mjs';

const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const clock = (d, h, hours = 48) => put(d, 'intel/clock.json', JSON.stringify({ start: ago(h), hours }));

test('phases follow the schedule and scale to shorter events', (t) => {
  const d = project(t);
  for (const [h, re] of [[1, /Research/], [4, /MVP planning/], [20, /Parallel/], [30, /Integration/], [40, /refinement/], [45, /FREEZE IS ON/], [50, /TIME IS UP/]]) { clock(d, h); assert.match(wa(['clock'], d).out, re, `hour ${h}`); }
  clock(d, 4, 24); // hour 4 of 24 is hour 8 of 48
  assert.match(wa(['clock'], d).out, /Parallel implementation.*\n.*freeze in 17h00m/i);
  clock(d, -2); assert.match(wa(['clock'], d).out, /starts in 2h/);
});

test('cuts go from the lowest priority up and never touch P0', (t) => {
  const d = project(t); clock(d, 40); // 2h to freeze x 4 people x 0.6 = 4.8h
  for (const [n, p, e] of [['core', 'P0', 4], ['nice', 'P2', 2], ['good', 'P1', 3]]) wa(['task', 'add', n, '--pri', p, '--est', String(e)], d);
  const out = wa(['clock'], d).out;
  assert.match(out, /Open work 9\.0h, realistic capacity before freeze 4\.8h/);
  assert.match(out, /T2 P2[\s\S]*T3 P1/); assert.doesNotMatch(out.split('Suggested cuts')[1], /core/);
});

test('an exact fit after cuts is not reported as over budget', (t) => {
  const d = project(t); clock(d, 27); // 15h x 4 x 0.6 = 36h, minus the seconds this test takes
  wa(['task', 'add', 'core', '--pri', 'P0', '--est', '36'], d); wa(['task', 'add', 'extra', '--pri', 'P2', '--est', '6'], d);
  const out = wa(['clock'], d).out; assert.match(out, /T2 P2/); assert.doesNotMatch(out, /Even after those cuts/);
});

test('the clock is not restarted by accident', (t) => {
  const d = project(t);
  assert.equal(wa(['clock', 'start', '--hours', '36'], d).code, 0);
  assert.equal(wa(['clock', 'start'], d).code, 1);
  assert.equal(JSON.parse(get(d, 'intel/clock.json')).hours, 36);
  assert.equal(wa(['clock', 'start', '--force', '--at', 'nonsense'], d).code, 1);
});

test('handoff refreshes facts and keeps human notes', (t) => {
  const d = project(t);
  put(d, 'intel/HANDOFF.md', get(d, 'intel/HANDOFF.md').replace('**Do next:**', '**Do next:** call the clinic'));
  put(d, 'intel/BLOCKERS.md', '- [ ] 10:00 T1 waiting for key, owner ben\n- [x] old one\n');
  git(['add', '-A'], d); git(['commit', '-qm', 'first milestone'], d);
  wa(['handoff'], d); wa(['handoff'], d);
  const h = get(d, 'intel/HANDOFF.md');
  assert.match(h, /call the clinic/); assert.match(h, /first milestone/); assert.match(h, /waiting for key/); assert.doesNotMatch(h, /old one/);
  assert.equal(h.match(/wa:auto:start/g).length, 1);
});
