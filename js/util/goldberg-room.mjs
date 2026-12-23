import { PARTS, validPart, build, startPart, example, tiles } from './goldberg-machine.mjs';
import { bridgeStroke } from './goldberg-physics.mjs';
export const presets = {
  clear: () => [startPart()],
  demo: () => [startPart([-0.9, 1.65, -1.8]), { id: 'bridge', ...bridgeStroke() }],
  machine: example,
  repair: () => example().filter((s) => s.material !== 'domino'),
};
// The same fixtures, budgets and scoring rules run in solo, on the host and on peers.
const sample = example();
const fixture = (id) => sample.find((s) => s.id === id);
const goal = (p) => ({ id: 'finish', material: 'flag', points: [p] });
const guide = (material, ...points) => ({ material, points });
const slope = guide('wood', [-1.05, 1.58, -1.8], [-0.48, 1.32, -1.8]);
const row = guide('domino', [0.045, 1.25, -1.8], [0.6, 1.25, -1.8]);
export const levels = {
  chain: {
    name: 'Chain Reaction',
    task: 'Use each part type and raise the flag',
    bonus: 'Topple 7 tiles with one track',
    fixed: [fixture('start'), fixture('ex-gate'), goal([1.155, 0.75, -1.81])],
    budget: { wood: 2, lever: 1, domino: 12 },
    guides: [slope, fixture('ex-lever'), row],
  },
  wall: {
    name: 'Around the Wall',
    task: 'Route the ball around the wall',
    bonus: 'Use two tracks or fewer',
    fixed: [startPart([-1, 1.98, -1.8]), goal([1, 0.7, -1.8])],
    budget: { wood: 2, rubber: 1, pad: 1, funnel: 1 },
    guides: [
      guide('wood', [-1, 1.8, -1.8], [-0.17, 1.53, -1.35]),
      guide('funnel', [0, 1.36, -1.26]),
      guide('wood', [0, 1.11, -1.26], [0.84, 0.85, -1.71]),
    ],
  },
  double: {
    name: 'Double Trouble',
    task: 'Open both gates and tip the bucket',
    bonus: 'Catch both gate marbles',
    fixed: [
      fixture('start'),
      fixture('ex-wood'),
      fixture('ex-lever'),
      fixture('ex-return'),
      fixture('ex-flag'),
    ],
    budget: { domino: 12, gate: 1, mass: 1, bucket: 1, wood: 1, funnel: 1 },
    guides: [row, fixture('ex-gate'), fixture('ex-mass'), fixture('ex-bucket')],
  },
};
export const lockedPart = (level, id) => !!levels[level]?.fixed.some((p) => p.id === id);
export function stock(level, parts) {
  if (!level) return null;
  const left = { ...levels[level].budget };
  for (const s of parts)
    if (!lockedPart(level, s.id)) {
      if (!Object.hasOwn(left, s.material)) return null;
      left[s.material] -= s.material === 'domino' ? tiles(s).length : 1;
    }
  return left;
}
export function outcome(level, m) {
  if (!level || !m.done) return null;
  const types = m.events.map((e) => e.type),
    has = (k) => types.includes(k);
  const count = (k) => types.filter((t) => t === k).length;
  const caught = m.balls.filter((b) => b.cup);
  let bonus = false,
    missing = '';
  if (level === 'chain') {
    const unused = Object.entries(stock(level, m.parts)).filter(
      ([material, remaining]) => remaining === levels.chain.budget[material]
    );
    if (unused.length) missing = 'Place ' + unused.map(([material]) => PARTS[material]).join(', ');
    else if (!has('flag')) missing = 'Raise the flag';
    bonus = count('domino') >= 7 && m.parts.filter((s) => s.material === 'wood').length === 1;
  } else if (level === 'wall') {
    if (!m.rounded || !caught.length) missing = 'Clear the wall and land in the cup';
    bonus = m.tracks.length <= 2;
  } else {
    if (count('gate') < 2) missing = 'Trigger both gate latches';
    else if (!has('bucket') || !caught.some((b) => b.fromBucket)) missing = 'Tip two balls into the cup';
    bonus = caught.filter((b) => b.fromBucket && b.id !== 'start').length === 2;
  }
  return {
    won: !missing,
    stars: missing ? Number(has('flag')) : 2 + Number(bonus),
    message: missing || (bonus ? 'Bonus earned' : levels[level].bonus),
  };
}
function checkBudget(level, parts) {
  if (!level) return;
  const left = stock(level, parts);
  if (!left) return 'Part unavailable in this challenge';
  if (Object.values(left).some((n) => n < 0)) return 'Not enough parts';
}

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
    this.level = '';
    this.sandbox = this.parts;
    this.votes = new Set();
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
      level: this.level,
      votes: [...this.votes],
      result: this.run && outcome(this.level, this.run),
      parts: this.parts,
      version: this.version,
      tick: this.run?.tick ?? null,
      locks: Object.fromEntries(this.locks),
      members: Object.fromEntries(this.members),
    };
  }
  leave(who) {
    this.members.delete(who);
    this.votes.clear();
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
      this.votes.clear();
      return;
    }
    if (this.run && !(type === 'preset' && outcome(this.level, this.run)?.won)) return 'Reset before editing';
    if (type === 'run') {
      if (this.locks.size) return 'Finish the active grab first';
      if (this.level && this.members.size > 1) {
        if (version !== this.version || !this.members.has(who)) return 'Check the latest layout';
        if (this.votes.has(who)) {
          this.votes.delete(who);
          return;
        }
        this.votes.add(who);
        if (this.votes.size !== this.members.size) return;
      }
      this.votes.clear();
      this.run = localMachine ?? build(this.parts, this.level);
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
      const error = checkBudget(this.level, next);
      if (error) return error;
      undo.pop();
      this.changed.set(last.id || '*', this.version + 1);
    } else if (type === 'preset') {
      if (this.members.size && this.members.keys().next().value !== who)
        return 'Only the host can replace the layout';
      if (this.locks.size || version !== this.version) return 'Finish edits first';
      const name = msg.name;
      if (typeof name !== 'string') return 'Invalid preset';
      const before = this.parts,
        previous = this.level;
      const answer = name.startsWith('answer-') ? name.slice('answer-'.length) : '';
      if (answer && Object.hasOwn(levels, answer)) {
        this.level = answer;
        const { fixed, guides } = levels[answer];
        next = [...fixed, ...guides.map((part, index) => ({ ...part, id: 'answer-' + index }))];
      } else if (Object.hasOwn(levels, name)) {
        this.level = name;
        next = levels[name].fixed.slice();
      } else if (name === 'clear' && this.level) next = levels[this.level].fixed.slice();
      else if (name === 'sandbox') {
        this.level = '';
        next = this.sandbox;
      } else if (name === 'load' && !this.members.size && validLayout(msg.parts)) {
        this.level = '';
        next = msg.parts;
      } else if (name === 'machine' || name === 'clear') {
        this.level = '';
        next = presets[name]();
      } else return 'Invalid preset';
      this.run = null;
      if (previous === this.level) entry = { before, after: next };
      this.history.clear();
      undo = [];
      this.changed.clear();
      this.changed.set('*', this.version + 1);
    } else {
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(id) || !Number.isInteger(version))
        return 'Invalid part';
      if (lockedPart(this.level, id)) return 'Fixed challenge part';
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
      const error = checkBudget(this.level, next);
      if (error) return error;
      entry = { before, after: type === 'put' ? part : undefined, index, id };
      this.changed.set(id, this.version + 1);
    }
    if (entry) undo.push(entry);
    this.history.set(who, undo.slice(-50));
    this.votes.clear();
    this.parts = next;
    if (!this.level) this.sandbox = next;
    this.version++;
    this.release(who);
  }
}
