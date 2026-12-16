import test from 'node:test';
import assert from 'node:assert/strict';
import {
  build,
  advance,
  example,
  tiles,
  dist,
  validPart,
  resetMachine,
} from '../js/util/goldberg-machine.mjs';
import { Workshop, presets } from '../js/util/goldberg-room.mjs';
function run(parts) {
  const m = build(parts);
  while (!m.done) advance(m);
  return m;
}
test('flag depends on every handoff, completes once and repeats after reset', () => {
  const times = [];
  for (let i = 0; i < 5; i++) {
    const m = run(example());
    assert.deepEqual(
      m.events.map((e) => e.type),
      ['gate', 'lever', ...Array(7).fill('domino'), 'gate', 'bucket', 'flag']
    );
    assert.equal(m.balls[1].cup, 'ex-flag');
    assert.equal(m.balls[2].cup, 'ex-flag');
    assert.equal(m.events[0].id, 'ex-return');
    assert.equal(m.devices.find((d) => d.material === 'bucket').hits, 2);
    times.push(m.tick);
  }
  assert.equal(new Set(times).size, 1);
  for (const k of ['wood', 'lever', 'domino', 'gate', 'return', 'mass', 'bucket']) {
    const m = run(example().filter((s) => s.id !== 'ex-' + k));
    assert.ok(!m.events.some((e) => e.type === 'flag'), k);
  }
});
test('sampling speed does not change domino spacing or corners', () => {
  const a = tiles({
    points: [
      [0, 0, 0],
      [0.36, 0, 0],
      [0.36, 0, -0.18],
    ],
  });
  const b = tiles({
    points: [
      [0, 0, 0],
      [0.12, 0, 0],
      [0.36, 0, 0],
      [0.36, 0, -0.08],
      [0.36, 0, -0.18],
    ],
  });
  assert.equal(a.length, 7);
  a.forEach((t, i) => assert.ok(dist(t.p, b[i].p) < 1e-7));
  assert.ok(Math.abs(a.at(-1).yaw - Math.PI / 2) < 1e-6);
});
test('two builders get independent undo, exclusive grabs and disconnect recovery', () => {
  const w = new Workshop(presets.repair());
  const tile = example().find((s) => s.material === 'domino');
  const pin = { id: 'pin', material: 'pin', points: [[0, 1, 0]] };
  assert.equal(w.edit('A', { type: 'grab', id: tile.id, version: 0 }), undefined);
  assert.match(w.edit('B', { type: 'grab', id: tile.id, version: 0 }), /holding/);
  assert.match(w.edit('B', { type: 'run' }), /grab/);
  w.edit('B', { type: 'put', part: pin, version: 0 });
  w.edit('A', { type: 'put', part: tile, version: 0 });
  w.edit('B', { type: 'undo' });
  assert.deepEqual(w.parts.at(-1), tile);
  assert.ok(!w.parts.includes(pin));
  w.edit('A', { type: 'grab', id: tile.id, version: 3 });
  w.leave('A');
  assert.equal(w.locks.size, 0);
  assert.equal(validPart({ ...tile, points: [[NaN, 0, 0]] }), false);
});

test('reset reuses the original bodies, resets the gate and reproduces every contact', () => {
  const m = run(example()),
    first = JSON.stringify(m.events),
    gate = m.balls[1];
  resetMachine(m);
  assert.equal(m.balls[1], gate);
  assert.ok(gate.held);
  assert.equal(gate.cup, null);
  assert.equal(m.devices.find((d) => d.material === 'gate').ball, gate);
  while (!m.done) advance(m);
  assert.equal(JSON.stringify(m.events), first);
});
