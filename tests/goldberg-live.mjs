// Run against a live course server with node tests/goldberg-live.mjs <port>.
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { levels } from '../js/util/goldberg-room.mjs';
const url = 'ws://localhost:' + Number(process.argv[2] || 2026) + '/goldberg/check-' + Date.now();
const sockets = [];
async function join(xr) {
  const s = new WebSocket(url);
  sockets.push(s);
  const inbox = [];
  let signal = () => {};
  s.on('message', (raw) => {
    inbox.push(JSON.parse(raw.toString()));
    signal();
  });
  const wait = async (check) => {
    while (true) {
      const index = inbox.findIndex(check);
      if (index !== -1) return inbox.splice(index, 1)[0];
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('No response for ' + check)), 6500);
        signal = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
  };
  const send = (msg) => s.send(JSON.stringify(msg));
  const { who } = await wait((m) => m.type === 'hello');
  send({ type: 'device', xr });
  return { send, wait, who };
}
try {
  const a = await join(false),
    b = await join(true);
  const state = await a.wait((m) => m.members?.[b.who] === 'VR');
  assert.equal(state.members[a.who], 'Desk');
  assert.ok(Array.isArray(state.votes), 'Restart the course server to load Chainworks');
  const part = { id: 'test', material: 'stamp', points: [[0, 1, 0]] };
  a.send({ type: 'grab', id: part.id, version: 0 });
  await b.wait((m) => m.locks?.test === a.who);
  b.send({ type: 'run' });
  await b.wait((m) => m.type === 'error');
  a.send({ type: 'preview', part, p: part.points[0] });
  await b.wait((m) => m.type === 'preview' && m.part?.id === 'test');
  a.send({ type: 'put', version: 0, part });
  await b.wait((m) => m.version === 1 && m.parts.at(-1).id === 'test');
  b.send({ type: 'run' });
  const ends = await Promise.all([a, b].map((peer) => peer.wait((m) => m.type === 'tick' && m.done)));
  assert.equal(ends[0].tick, ends[1].tick);
  a.send({ type: 'reset' });
  await b.wait((m) => m.tick === 0 && m.version === 1);
  await b.wait((m) => m.tick === null && m.version === 1 && !Object.keys(m.locks).length);
  a.send({ type: 'preset', name: 'double', version: 1 });
  const challenge = await b.wait((m) => m.level === 'double');
  assert.equal(challenge.version, 2);
  let version = challenge.version;
  for (const [i, g] of levels.double.guides.entries()) {
    const builder = i % 2 ? a : b,
      other = i % 2 ? b : a;
    builder.send({ type: 'put', part: { ...g, id: 'joint' + i }, version });
    version++;
    await other.wait((m) => m.version === version);
  }
  b.send({ type: 'run', version });
  const waiting = await a.wait((m) => m.votes?.includes(b.who));
  assert.equal(waiting.tick, null);
  a.send({ type: 'run', version });
  const results = await Promise.all([a, b].map((p) => p.wait((m) => m.type === 'tick' && m.result?.won)));
  assert.equal(results[0].result.stars, 3);
  assert.deepEqual(results[0], results[1]);
  console.log('Cooperative challenge verified', results[0]);
  console.log('Shared scene verified', a.who, b.who, ends[0]);
} finally {
  for (const s of sockets) s.close();
}
