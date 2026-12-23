import { Workshop, outcome } from '../js/util/goldberg-room.mjs';
import { validPart, validPoint, advance, example } from '../js/util/goldberg-machine.mjs';
const rooms = new Map();
let serial = 0;
export function join(ws, name) {
  if (!rooms.has(name) && rooms.size >= 64) return ws.close(1013);
  if (!rooms.has(name)) rooms.set(name, { world: new Workshop(example()), clients: new Map() });
  const room = rooms.get(name),
    { world, clients } = room,
    who = 'P' + ++serial;
  clearTimeout(room.expiry);
  const send = (socket, msg) => {
    if (socket.readyState === 1) socket.send(JSON.stringify(msg));
  };
  const all = (msg, except) => {
    for (const client of clients.values()) if (client !== except) send(client, msg);
  };
  clients.set(who, ws);
  world.votes.clear();
  world.members.set(who, 'Desk');
  send(ws, { type: 'hello', who });
  all(world.snapshot());
  let last = 0;
  ws.on('error', () => ws.terminate());
  ws.on('message', (raw) => {
    if (raw.length > 48000) return;
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'device') {
      world.members.set(who, msg.xr ? 'VR' : 'Desk');
      all(world.snapshot());
      return;
    }
    if (msg.type === 'preview') {
      if (Date.now() - last < 32 || world.run) return;
      last = Date.now();
      const part = validPart(msg.part) && world.locks.get(msg.part.id) === who ? msg.part : null;
      all({ type: 'preview', who, part, p: validPoint(msg.p) ? msg.p : null }, ws);
      return;
    }
    const error = world.edit(who, msg);
    if (error) {
      world.release(who);
      send(ws, { type: 'error', message: error });
    }
    all(world.snapshot());
    if (world.run && !room.timer) {
      room.timer = setInterval(() => {
        if (world.run) {
          for (let i = 0; i < 8 && !world.run.done; i++) advance(world.run);
          all({
            type: 'tick',
            tick: world.run.tick,
            done: world.run.done,
            result: outcome(world.level, world.run),
          });
        }
        if (!world.run || world.run.done) {
          clearInterval(room.timer);
          room.timer = null;
        }
      }, 1000 / 30);
    }
  });
  ws.on('close', () => {
    clients.delete(who);
    world.leave(who);
    all(world.snapshot());
    if (!clients.size) room.expiry = setTimeout(() => rooms.delete(name), 30 * 60 * 1000).unref();
  });
}
