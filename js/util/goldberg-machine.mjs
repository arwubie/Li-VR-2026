import { makeBall, makeSegments, stepBall, RADIUS, segmentFrame } from './goldberg-physics.mjs';

export const PARTS = {
  wood: 'Wood',
  rubber: 'Rubber',
  pad: 'Spring pad',
  funnel: 'Funnel',
  launcher: 'Set launcher',
  domino: 'Domino',
  mass: 'Mass',
  marble: 'Marble',
  lever: 'Seesaw',
  gate: 'Gate',
  swing: 'Pendulum',
  fork: 'Diverter',
  flag: 'Flag lift',
  bucket: 'Bucket',
  stamp: 'Stamp',
  pin: 'Pin',
};
export const paths = ['wood', 'rubber', 'domino'];
export const DT = 1 / 240;
export const add = (p, q) => p.map((v, i) => v + q[i]),
  sub = (p, q) => p.map((v, i) => v - q[i]);
export const mul = (p, k) => p.map((v) => v * k),
  dist = (p, q) => Math.hypot(...sub(p, q));
export const mix = (p, q, t) => add(p, mul(sub(q, p), t));
export const dir = (a) => [Math.cos(a), 0, -Math.sin(a)];
export const offset = (p, a, x, y = 0, z = 0) =>
  add(p, [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]);
export const local = (p, o, a) => offset([0, 0, 0], -a, ...sub(p, o));
export const validPoint = (p) =>
  Array.isArray(p) && p.length === 3 && p.every((v) => Number.isFinite(v) && Math.abs(v) <= 8);
export function validPart(s) {
  if (
    !s ||
    typeof s.id !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,48}$/.test(s.id) ||
    !Object.hasOwn(PARTS, s.material)
  )
    return false;
  if ((s.id === 'start') !== (s.material === 'launcher')) return false;
  if (
    !Array.isArray(s.points) ||
    s.points.length < 1 ||
    s.points.length > (paths.includes(s.material) ? 360 : 1) ||
    !s.points.every(validPoint)
  )
    return false;
  if (s.material === 'domino' && s.points.reduce((n, p, i) => n + (i ? dist(p, s.points[i - 1]) : 0), 0) > 12)
    return false;
  return Object.entries(s).every(
    ([k, v]) =>
      ['id', 'material', 'points'].includes(k) ||
      (Number.isFinite(v) &&
        ((k === 'yaw' && Math.abs(v) <= 100) ||
          (k === 'spacing' && v >= 0.055 && v <= 0.16) ||
          (k === 'tilt' && Math.abs(v) <= 1.25) ||
          (k === 'pivot' && Math.abs(v) <= 0.09) ||
          (k === 'width' && v >= 0.08 && v <= 0.28) ||
          (k === 'side' && Math.abs(v) === 1)))
  );
}
export const startPart = (p = [-0.85, 1.65, -1.8]) => ({ id: 'start', material: 'launcher', points: [p] });
export function example() {
  const p = (material, x, y, z = -1.8, extra = {}) => ({
    id: 'ex-' + material,
    material,
    points: [[x, y, z]],
    ...extra,
  });
  return [
    startPart([-0.94, 1.72, -1.8]),
    p('wood', 0, 0, 0, {
      points: [
        [-1.05, 1.58, -1.8],
        [-0.79, 1.5, -1.8],
        [-0.6, 1.4, -1.8],
        [-0.48, 1.32, -1.8],
      ],
    }),
    p('lever', -0.22, 1.16),
    p('domino', 0, 0, 0, {
      points: [
        [0.045, 1.25, -1.8],
        [0.22, 1.25, -1.85],
        [0.4, 1.25, -1.85],
        [0.6, 1.25, -1.8],
      ],
    }),
    p('gate', 0.7, 1.22, -1.81),
    // Two independent branches meet at the bucket, which tips toward the viewer.
    p('gate', 1.46, 1.22, -1.81, { id: 'ex-return', yaw: Math.PI }),
    p('mass', 1.5, 1.73, -1.81),
    p('bucket', 1.08, 1.04, -1.81, { yaw: -Math.PI / 2 }),
    p('flag', 1.08, 0.83, -1.65),
  ];
}

// Carry the residual length through corners. The spacing does not depend on input frequency.
export function tiles(s) {
  const out = [],
    gap = s.spacing ?? 0.09;
  let need = gap;
  const put = (p, yaw) => out.push({ p, yaw, angle: 0, id: s.id });
  put(s.points[0], s.yaw || 0);
  for (let i = 1; i < s.points.length; i++) {
    const a = s.points[i - 1],
      b = s.points[i],
      d = sub(b, a),
      len = Math.hypot(...d);
    if (len < 1e-7) continue;
    const yaw = Math.hypot(d[0], d[2]) < 0.0001 ? out.at(-1).yaw : Math.atan2(-d[2], d[0]);
    if (out.length === 1) out[0].yaw = yaw;
    while (need <= len + 1e-8 && out.length < 220) {
      put(mix(a, b, Math.min(1, need / len)), yaw);
      need += gap;
    }
    need -= len;
  }
  return out;
}
export function trackPoints(s) {
  if (s.material !== 'pad') return s.points;
  const a = s.yaw || 0,
    t = s.tilt ?? 0.22;
  return [-0.13, 0.13].map((x) => offset(s.points[0], a, x * Math.cos(t), x * Math.sin(t)));
}
export const barrier = { center: [0, 1.23, -1.8], half: [0.095, 0.77, 0.275] };
export function build(parts, level = '') {
  const tracks = [],
    balls = [],
    devices = [],
    rows = [],
    weights = [];
  for (const s of parts) {
    const p = s.points[0],
      yaw = s.yaw || 0;
    if (['wood', 'rubber', 'pad'].includes(s.material))
      tracks.push({ ...s, points: trackPoints(s), material: s.material === 'pad' ? 'rubber' : s.material });
    else if (['marble', 'launcher'].includes(s.material)) balls.push({ ...makeBall(p), id: s.id });
    else if (s.material === 'domino') rows.push(tiles(s));
    else if (s.material === 'mass') weights.push({ ...makeBall(p), id: s.id });
    else if (s.material !== 'pin') {
      const d = { ...s, p, yaw, value: 0, hits: 0 };
      devices.push(d);
      if (s.material === 'gate') {
        const ball = { ...makeBall(offset(p, yaw, 0.072, 0.04)), id: s.id, held: true };
        d.ball = ball;
        balls.push(ball);
        tracks.push({
          material: 'wood',
          points: [offset(p, yaw, 0.01, 0.008), offset(p, yaw, 0.21, -0.022)],
        });
      }
    }
  }
  const segments = makeSegments(tracks);
  for (const b of [...balls, ...weights]) b.initial = { p: b.p.slice(), held: !!b.held };
  return {
    parts,
    wall: level === 'wall',
    rounded: false,
    tracks,
    segments,
    balls,
    devices,
    rows,
    weights,
    tick: 0,
    events: [],
    trace: [],
    done: false,
  };
}
// Preserve references held by the render nodes, including the ball inside each gate.
export function resetMachine(m) {
  m.tick = 0;
  m.rounded = false;
  m.last = 0;
  m.done = false;
  m.events.length = m.trace.length = 0;
  for (const row of m.rows) for (const t of row) t.angle = 0;
  for (const d of m.devices) {
    d.value = d.hits = 0;
    d.active = false;
  }
  for (const b of [...m.balls, ...m.weights]) {
    b.p = b.initial.p.slice();
    b.v = [0, 0, 0];
    b.held = b.initial.held;
    b.fromBucket = b.hit = b.rest = false;
    b.cup = b.bucket = b.fork = null;
  }
}
const record = (m, type, id, p) => {
  m.events.push({ type, id, p: [...p], tick: m.tick });
  m.last = m.tick;
};
function trigger(m, d) {
  if (d.active) return;
  d.active = true;
  record(m, d.material, d.id, d.p);
}
const tip = (t) => offset(t.p, t.yaw, 0.14 * Math.sin(t.angle), 0.14 * Math.cos(t.angle) - 0.07);
export function reaches(a, b) {
  const [x, y, z] = local(b.p, a.p, a.yaw);
  return (
    x > 0.035 && x < 0.157 && Math.abs(z) < 0.064 && Math.abs(y) < 0.09 && Math.cos(a.yaw - b.yaw) > 0.25
  );
}
function push(m, t) {
  if (!t.angle) {
    t.angle = 0.001;
    record(m, 'domino', t.id, t.p);
  }
}
function strike(m, p, r, velocity) {
  for (const d of m.devices) {
    if (d.active || d.material === 'funnel' || d.material === 'fork') continue;
    const [x, y, z] = local(p, d.p, d.yaw);
    if (Math.abs(z) > 0.075 + r) continue;
    if (d.material === 'lever' && x > -0.235 - r && x < (d.pivot || 0) - 0.018 && Math.abs(y) < 0.018 + r)
      trigger(m, d);
    if (d.material === 'gate' && x >= -0.045 - r && x <= 0.01 && Math.abs(y) < 0.066 + r) trigger(m, d);
    if (['stamp', 'flag'].includes(d.material) && Math.abs(x) < 0.078 + r && Math.abs(y) < 0.04 + r)
      trigger(m, d);
    if (d.material === 'swing' && Math.abs(x) < 0.06 + r && Math.abs(y) < 0.06 + r) trigger(m, d);
  }
  for (const row of m.rows)
    for (const t of row) {
      if (t.angle) continue;
      const [x, y, z] = local(p, t.p, t.yaw);
      if (
        x > -0.017 - r &&
        x < 0.012 &&
        Math.abs(z) < 0.05 + r &&
        Math.abs(y) < 0.07 + r &&
        (!velocity || local(velocity, [0, 0, 0], t.yaw)[0] > 0 || velocity[1] < -0.4)
      )
        push(m, t);
    }
}
function moveBody(m, b, mass) {
  if (b.held || b.rest) return;
  const r = mass ? 0.055 : RADIUS;
  if (mass) {
    b.v[1] -= 9.81 * DT;
    b.p = add(b.p, mul(b.v, DT));
  } else stepBall(b, m.segments, DT);
  for (const d of m.devices) {
    const [x, y, z] = local(b.p, d.p, d.yaw);
    if (b.v[1] > 0 || mass) continue;
    if (d.material === 'flag' && Math.abs(x) < 0.1 && Math.abs(z) < 0.1 && y < 0.055 && y > 0) {
      b.held = true;
      b.cup = d.id;
      const other = m.balls.find((ball) => ball !== b && ball.cup === d.id);
      if (other) {
        other.p[0] = d.p[0] - 0.037;
        b.p[0] = d.p[0] + 0.037;
      } else b.p[0] = d.p[0];
      b.v = [0, 0, 0];
      trigger(m, d);
      break;
    }
    if (d.material === 'funnel' && y <= 0.02 && y > -0.16 && Math.hypot(x, z) < (d.width ?? 0.16) + 0.005) {
      const radius = Math.max(0.01, (d.width ?? 0.16) * (1 + y / 0.16) - 0.018),
        l = Math.hypot(x, z);
      if (l > radius) b.p = offset(d.p, d.yaw, (x * radius) / l, y, (z * radius) / l);
      b.v[0] = b.v[2] = 0;
    }
    if (
      d.material === 'fork' &&
      Math.abs(x) < 0.1 &&
      Math.abs(z) < 0.1 &&
      y <= r &&
      y > 0 &&
      b.fork !== d.id
    ) {
      b.fork = d.id;
      b.v = offset([0, 0, 0], d.yaw, 1.15 * (d.side || 1), 0.4);
      record(m, 'fork', d.id, b.p);
    }
    if (
      d.material === 'bucket' &&
      Math.abs(x) < 0.105 &&
      Math.abs(z) < 0.105 &&
      y < 0.043 &&
      y > 0 &&
      !d.active
    ) {
      b.held = true;
      b.bucket = d.id;
      // Seat the pair side by side so the second arrival stays visible.
      b.p = offset(d.p, d.yaw, 0, 0, d.hits ? -0.04 : 0.04);
      b.v = [0, 0, 0];
      if (++d.hits >= 2) trigger(m, d);
    }
  }
  if (m.wall) {
    // Resolve against the nearest face of the solid divider, including funnel corrections.
    const q = sub(b.p, barrier.center);
    const depth = q.map((x, i) => barrier.half[i] + r - Math.abs(x));
    const penetration = Math.min(...depth);
    if (penetration > 0) {
      const axis = depth.indexOf(penetration),
        sign = Math.sign(q[axis]) || 1;
      b.p[axis] += sign * penetration;
      if (b.v[axis] * sign < 0) b.v[axis] *= -0.15;
    }
    if (Math.abs(q[0]) < 0.09 && Math.abs(q[2]) >= barrier.half[2] + r - 0.001) m.rounded = true;
  }
  strike(m, b.p, r, b.v);
  if (b.p[1] < r || Math.hypot(...b.p) > 16) {
    b.rest = true;
    b.p[1] = r;
    b.v = [0, 0, 0];
  }
}
export function advance(m) {
  if (m.done) return;
  m.tick++;
  for (const b of m.balls) moveBody(m, b, false);
  for (const w of m.weights) {
    moveBody(m, w, true);
    for (const b of m.balls)
      if (!b.held && !w.hit && dist(b.p, w.p) < 0.093) {
        w.hit = true;
        b.v = add(b.v, [1.4, 0.86, 0]);
        record(m, 'mass', w.id, w.p);
      }
  }
  for (const d of m.devices) {
    if (!d.active || d.value >= 1) continue;
    d.value = Math.min(1, d.value + DT * (d.material === 'flag' ? 1.45 : 3.4));
    const v = d.value;
    if (d.material === 'flag')
      for (const b of m.balls) if (b.cup === d.id) b.p = [b.p[0], d.p[1] + 0.035 - 0.19 * v, d.p[2]];
    if (d.material === 'lever') {
      const pivot = d.pivot || 0,
        a = v * 0.52;
      if (v > 0.24)
        strike(
          m,
          offset(d.p, d.yaw, pivot + (0.235 - pivot) * Math.cos(a), (0.235 - pivot) * Math.sin(a)),
          0.038
        );
    }
    if (d.material === 'swing')
      strike(m, offset(d.p, d.yaw, 0.32 * Math.sin(1.4 * v), 0.32 * (1 - Math.cos(1.4 * v))), 0.06);
    if (d.material === 'gate' && d.ball.held && v > 0.66) {
      d.ball.held = false;
      d.ball.v = mul(dir(d.yaw), 0.42);
    }
    if (d.material === 'bucket' && v > 0.78)
      for (const b of m.balls)
        if (b.bucket === d.id) {
          b.fromBucket = true;
          b.bucket = null;
          b.held = false;
          b.v = mul(dir(d.yaw), 0.8);
        }
  }
  for (const row of m.rows)
    for (let i = 0; i < row.length; i++) {
      const t = row[i];
      if (!t.angle || t.angle >= 1.46) continue;
      t.angle = Math.min(1.46, t.angle + DT * 5.6);
      const n = row[i + 1];
      if (n && !n.angle && reaches(t, n)) {
        const [x, y] = local(tip(t), n.p, n.yaw);
        if (x >= -0.026 && Math.abs(y) < 0.086) push(m, n);
      }
      if (t.angle > 0.25) strikeDevices(m, tip(t));
    }
  if (m.tick % 12 === 0)
    for (const b of m.balls)
      if (!b.rest && !b.held) {
        m.trace.push({ p: b.p.slice(), id: b.id });
        if (m.trace.length > 160) m.trace.shift();
      }
  const settled = m.balls.concat(m.weights).every((b) => b.rest || b.held || Math.hypot(...b.v) < 0.02);
  m.done = m.tick >= 7200 || (m.tick > 240 && settled && m.tick - (m.last || 0) > 200);
}
function strikeDevices(m, p) {
  // Domino propagation is ordered, never a radial test against adjacent rows.
  for (const d of m.devices) {
    if (d.active) continue;
    const [x, y, z] = local(p, d.p, d.yaw);
    if (Math.abs(z) > 0.085) continue;
    if (
      (d.material === 'gate' && x >= -0.066 && x <= 0.01 && Math.abs(y) < 0.09) ||
      (['flag', 'stamp', 'swing'].includes(d.material) && Math.abs(x) < 0.09 && Math.abs(y) < 0.06) ||
      (d.material === 'lever' && x > -0.245 && x < -0.025 && Math.abs(y) < 0.035)
    )
      trigger(m, d);
  }
}
