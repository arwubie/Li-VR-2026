import { validPart, validPoint, build, advance, startPart, example, tiles } from './goldberg-machine.mjs';
import { bridgeStroke } from './goldberg-physics.mjs';
export const presets = {
  clear: () => [startPart()],
  demo: () => [startPart([-0.9, 1.65, -1.8]), { id: 'bridge', ...bridgeStroke() }],
  machine: example,
  repair: () => example().filter((s) => s.material !== 'domino'),
};
export function validLayout(parts) {
  return (
    Array.isArray(parts) &&
    parts.length <= 90 &&
    parts.every(validPart) &&
    parts.some((s) => s.id === 'start') &&
    new Set(parts.map((s) => s.id)).size === parts.length &&
    parts.reduce((n, s) => n + (s.material === 'domino' ? tiles(s).length : s.points.length), 0) <= 1100
  );
}
// Same edit rules for an offline player and for the server. Layout objects are immutable.
export class Workshop {
  constructor(parts) {
    this.parts = validLayout(parts) ? parts : presets.clear();
    this.version = 0;
    this.run = null;
    this.locks = new Map();
    this.history = new Map();
    this.members = new Map();
    this.changed = new Map();
  }
  snapshot() {
    return {
      type: 'state',
      parts: this.parts,
      version: this.version,
      tick: this.run?.tick ?? null,
      locks: Object.fromEntries(this.locks),
      members: Object.fromEntries(this.members),
    };
  }
  leave(who) {
    this.members.delete(who);
    this.history.delete(who);
    this.release(who);
    if (!this.members.size) this.run = null;
  }
  release(who) {
    for (const [id, owner] of this.locks) if (owner === who) this.locks.delete(id);
  }
  edit(who, msg, localMachine) {
    const { type, part, version } = msg,
      id = part?.id ?? msg.id;
    if (type === 'cancel') {
      this.release(who);
      return;
    }
    if (type === 'reset') {
      this.run = null;
      return;
    }
    if (this.run) return 'Reset before editing';
    if (type === 'run') {
      if (this.locks.size) return 'Finish the active grab first';
      this.run = localMachine ?? build(this.parts);
      return;
    }
    let next,
      undo = this.history.get(who) || [],
      entry;
    const conflict = (key) => this.locks.has(key) && this.locks.get(key) !== who;
    if (type === 'undo') {
      const last = undo.at(-1);
      if (!last) return 'No earlier edit';
      if (last.id) {
        if (conflict(last.id)) return 'Part in use';
        if (this.parts.find((s) => s.id === last.id) !== last.after) {
          undo.pop();
          return 'Partner changed this part';
        }
        next = this.parts.filter((s) => s.id !== last.id);
        if (last.before) next.splice(last.index, 0, last.before);
      } else {
        if (this.locks.size || this.parts !== last.after) return 'Layout has changed';
        next = last.before;
      }
      if (!validLayout(next)) return 'Layout full';
      undo.pop();
      this.changed.set(last.id || '*', this.version + 1);
    } else if (type === 'preset') {
      if (this.members.size && this.members.keys().next().value !== who)
        return 'Only the host can replace the layout';
      if (!Object.hasOwn(presets, msg.name) || this.locks.size || version !== this.version)
        return 'Finish edits first';
      next = presets[msg.name]();
      entry = { before: this.parts, after: next };
      this.history.clear();
      undo = [];
      this.changed.clear();
      this.changed.set('*', this.version + 1);
    } else {
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(id) || !Number.isInteger(version))
        return 'Invalid part';
      if (conflict(id)) return 'Partner is holding this part';
      if (version < Math.max(this.changed.get('*') || 0, this.changed.get(id) || 0))
        return 'Part changed, try again';
      if (type === 'grab') {
        this.release(who);
        this.locks.set(id, who);
        return;
      }
      const index = this.parts.findIndex((s) => s.id === id),
        before = this.parts[index];
      next = this.parts.slice();
      if (type === 'delete' && before && id !== 'start') next.splice(index, 1);
      else if (type === 'put' && validPart(part)) next[index < 0 ? next.length : index] = part;
      else return 'Invalid edit';
      if (!validLayout(next)) return 'Workspace limit reached';
      entry = { before, after: type === 'put' ? part : undefined, index, id };
      this.changed.set(id, this.version + 1);
    }
    if (entry) undo.push(entry);
    this.history.set(who, undo.slice(-50));
    this.parts = next;
    this.version++;
    this.release(who);
  }
}
