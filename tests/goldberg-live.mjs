// Run against a live course server with node tests/goldberg-live.mjs <port>.
import assert from 'node:assert/strict';
import WebSocket from 'ws';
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
  const part = { id: 'test', material: 'pin', points: [[0, 1, 0]] };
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
  console.log('Shared scene verified', a.who, b.who, ends[0]);
} finally {
  for (const s of sockets) s.close();
}
