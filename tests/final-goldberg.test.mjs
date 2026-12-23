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

import { levels, stock, outcome } from '../js/util/goldberg-room.mjs';
for (const [name, level] of Object.entries(levels)) {
  test(
    'Challenge ' + name + ' locks fixtures, restores sandbox, and has a repeatable three-star solution',
    () => {
      const w = new Workshop(example()),
        original = w.parts;
      const send = (type, params = {}) => w.edit('solo', { type, version: w.version, ...params });
      assert.equal(send('preset', { name }), undefined);
      for (const s of w.parts) {
        for (const type of ['delete', 'grab', 'put'])
          assert.match(send(type, { id: s.id, part: s }), /Fixed/);
      }
      assert.match(
        send('put', { part: { id: 'cheat', material: 'flag', points: [[0, 1, 0]] } }),
        /unavailable/
      );
      assert.equal(send('run'), undefined);
      while (!w.run.done) advance(w.run);
      assert.equal(outcome(name, w.run).won, false);
      send('reset');
      for (const [i, s] of level.guides.entries())
        assert.equal(send('put', { part: { ...s, id: 'test-' + i } }), undefined);
      for (let i = 0; i < 2; i++) {
        send('run');
        while (!w.run.done) advance(w.run);
        assert.equal(outcome(name, w.run).stars, 3);
        send('reset');
      }
      send('preset', { name: 'clear' });
      assert.deepEqual(stock(name, w.parts), level.budget);
      send('preset', { name: 'sandbox' });
      assert.deepEqual(w.parts, original);
    }
  );
}
test('Wall blocks a direct ramp through the divider', () => {
  const parts = [
    ...levels.wall.fixed,
    {
      id: 'wood',
      material: 'wood',
      points: [
        [-1, 1.8, -1.8],
        [0.95, 0.8, -1.8],
      ],
    },
  ];
  const m = build(parts, 'wall');
  while (!m.done) advance(m);
  assert.ok(m.balls[0].p[0] < 0);
  assert.equal(outcome('wall', m).won, false);
});
test('Stock counts tiles and concurrent edits cannot overspend or retain stale ready votes', () => {
  const w = new Workshop(example());
  w.members.set('A', 'Desk');
  w.members.set('B', 'VR');
  const send = (who, type, params = {}) => w.edit(who, { type, version: w.version, ...params });
  assert.match(send('B', 'preset', { name: 'chain' }), /host/);
  send('A', 'preset', { name: 'chain' });
  const part = { ...levels.chain.guides.at(-1), id: 'd1' };
  send('A', 'run');
  assert.deepEqual(w.snapshot().votes, ['A']);
  send('B', 'put', { part });
  assert.deepEqual(w.snapshot().votes, []);
  assert.equal(stock('chain', w.parts).domino, 5);
  assert.match(send('A', 'put', { part: { ...part, id: 'd2' } }), /enough/);
  send('B', 'delete', { id: 'd1' });
  assert.equal(stock('chain', w.parts).domino, 12);
  send('B', 'undo');
  assert.equal(stock('chain', w.parts).domino, 5);
  send('A', 'run');
  send('A', 'run');
  assert.equal(w.run, null);
  send('B', 'run');
  assert.equal(w.run, null);
  send('A', 'run');
  assert.ok(w.run);
});

test('Chainworks reference answers win all three challenges and preserve the sandbox', () => {
  const initial = example();
  const w = new Workshop(initial);
  for (const id of Object.keys(levels)) {
    assert.equal(w.edit('solo', { type: 'preset', name: 'answer-' + id, version: w.version }), undefined);
    assert.ok(Object.values(stock(id, w.parts)).every((count) => count >= 0));
    const sim = build(w.parts, id);
    while (!sim.done) advance(sim);
    assert.equal(outcome(id, sim).stars, 3);
    if (id === 'wall') {
      const offCenter = w.parts.map((part) =>
        part.id === 'answer-0' ? { ...part, points: part.points.map(([x, y, z]) => [x, y, z + 0.3]) } : part
      );
      const miss = build(offCenter, id);
      while (!miss.done) advance(miss);
      assert.equal(outcome(id, miss).won, false);
    }
  }
  w.edit('solo', { type: 'preset', name: 'sandbox', version: w.version });
  assert.equal(w.parts, initial);
});

test('Chain Reaction accepts a raised flag with each part type placed, regardless of event order', () => {
  const w = new Workshop(example());
  w.edit('solo', { type: 'preset', name: 'answer-chain', version: 0 });
  const m = build(w.parts, 'chain');
  m.done = true;
  m.events.push({ type: 'flag', id: 'finish' });
  assert.equal(outcome('chain', m).won, true);
  assert.equal(outcome('chain', m).stars, 2);
  m.parts = m.parts.filter((p) => p.material !== 'domino');
  assert.equal(outcome('chain', m).message, 'Place Domino');
  assert.equal(outcome('chain', m).won, false);
  m.parts = w.parts;
  m.events.length = 0;
  assert.equal(outcome('chain', m).message, 'Raise the flag');
});
