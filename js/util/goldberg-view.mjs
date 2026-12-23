import { barrier } from './goldberg-machine.mjs';
import { lockedPart } from './goldberg-room.mjs';
import { offset, add, mix, dist, build, trackPoints, reaches } from './goldberg-machine.mjs';
import { segmentFrame, RADIUS } from './goldberg-physics.mjs';
const maple = [0.86, 0.57, 0.3],
  ink = [0.042, 0.092, 0.125],
  ocean = [0.065, 0.165, 0.22],
  brass = [0.98, 0.68, 0.27],
  ivory = [0.98, 0.91, 0.75],
  red = [1, 0.22, 0.115],
  mint = [0.3, 0.94, 0.8],
  steel = [0.27, 0.47, 0.57];
export function remove(parent, node) {
  const i = Array.from({ length: parent.nChildren() }, (_, i) => i).find((i) => parent.child(i) === node);
  if (i !== undefined) {
    parent.remove(node);
    parent.dataTree?.children.splice(i, 1);
  }
}
export function clear(root) {
  while (root.nChildren()) root.remove(root.child(root.nChildren() - 1));
  if (root.dataTree) root.dataTree.children = [];
}
const box = (root, p, size, c, form = 'cube') =>
  root
    .add(form)
    .move(p)
    .scale(...size)
    .color(c);
const rod = (root, a, b, r, c) => root.add('tubeZ').placeLimb(a, b, r).color(c);
export function stage(root) {
  box(root, [0, 0.374, -1.8], [1.59, 0.009, 0.845], brass);
  for (const x of [-1.34, 1.34])
    for (const z of [-2.4, -1.2]) {
      box(root, [x, 0.19, z], [0.065, 0.19, 0.065], ink);
      box(root, [x, 0.033, z], [0.069, 0.008, 0.069], brass);
    }
  box(root, [0, 0.41, -1.8], [1.58, 0.042, 0.83], ink);
  box(root, [0, 0.455, -1.8], [1.56, 0.006, 0.815], ocean);
  box(root, [0, 0.411, -0.968], [1.535, 0.002, 0.002], brass);
  for (const x of [-1.48, 1.48])
    for (const z of [-2.53, -1.07]) {
      box(root, [x, 0.462, z], [0.022, 0.003, 0.022], brass, 'tubeY');
      box(root, [x, 0.464, z], [0.012, 0.003, 0.012], ink, 'tubeY');
    }
  for (let i = -14; i <= 14; i++)
    box(root, [i * 0.1, 0.462, -1.024], [0.001, 0.001, i % 5 === 0 ? 0.023 : 0.011], steel);
}
function rail(root, f, color) {
  const mid = mix(f.a, f.b, 0.5);
  root.setMatrix([...f.side, 0, ...f.normal, 0, ...f.tangent, 0, ...mid, 1]).move(0, -0.008, 0);
  box(root, [0, 0, 0], [0.085, 0.008, f.length * 0.5 + 0.001], color);
  for (const sign of [-1, 1]) {
    box(
      root,
      [sign * 0.088, 0.05, 0],
      [0.009, 0.009, f.length * 0.5 + 0.003],
      color === maple ? brass : ivory,
      'tubeZ'
    );
    box(
      root,
      [sign * 0.084, 0.023, 0],
      [0.004, 0.021, f.length * 0.5 + 0.001],
      color === maple ? maple : red
    );
  }
}
function tile(root, t) {
  box(root, [0, 0.07, 0], [0.015, 0.07, 0.05], ivory);
  box(root, [0, 0.14, 0], [0.015, 0.002, 0.05], brass);
  box(root, [0, 0.075, 0.0505], [0.013, 0.002, 0.001], ink);
  box(root, [0, 0.105, 0.051], [0.005, 0.005, 0.001], ink, 'tubeZ');
  return () =>
    root.identity().move(t.p).turnY(t.yaw).move(0.015, -0.07, 0).turnZ(-t.angle).move(-0.015, 0, 0);
}
function device(root, d) {
  const group = root.add().move(d.p).turnY(d.yaw),
    moving = group.add();
  const shape = (p, s, c, form) => box(group, p, s, c, form);
  const body = (p, s, c, form) => box(moving, p, s, c, form);
  const pivot = d.pivot || 0;
  switch (d.material) {
    case 'lever':
      shape([pivot, -0.052, 0], [0.03, 0.052, 0.055], ocean);
      shape([pivot, 0, 0], [0.032, 0.032, 0.084], brass, 'tubeZ');
      shape([pivot, 0, 0], [0.012, 0.012, 0.086], ink, 'tubeZ');
      body([-pivot, 0, 0], [0.235, 0.012, 0.062], maple);
      body([-0.167 - pivot, 0.014, 0], [0.065, 0.004, 0.063], red);
      body([0.225 - pivot, 0.016, 0], [0.014, 0.018, 0.061], brass);
      return () =>
        moving
          .identity()
          .move(pivot, 0, 0)
          .turnZ(0.52 * d.value);
    case 'gate':
      for (const sign of [-1, 1]) shape([0.108, 0.005, sign * 0.082], [0.012, 0.116, 0.012], steel);
      shape([0.108, 0.12, 0], [0.023, 0.012, 0.102], brass);
      body([0.112, 0.04, 0], [0.009, 0.055, 0.07], red);
      body([0.036, -0.008, 0], [0.076, 0.009, 0.01], brass);
      body([-0.04, 0, 0], [0.012, 0.057, 0.06], brass);
      return () => moving.identity().move(0, 0.135 * d.value, 0);
    case 'flag': {
      shape([0.143, 0.05, 0], [0.011, 0.37, 0.011], brass, 'tubeY');
      shape([0.143, -0.323, 0], [0.08, 0.014, 0.08], ink, 'tubeY');
      shape([0.143, 0.42, 0], [0.026, 0.026, 0.026], brass, 'sphere');
      shape([0.14, 0.35, 0], [0.036, 0.036, 0.015], steel, 'tubeZ');
      shape([0.09, 0.35, 0], [0.088, 0.004, 0.005], ivory);
      const cord = group.add('tubeY').color(ivory),
        flag = group.add();
      box(flag, [0.225, 0.044, 0], [0.081, 0.052, 0.009], red);
      box(flag, [0.225, 0.044, 0.01], [0.026, 0.026, 0.003], ivory, 'tubeZ');
      box(flag, [0.225, 0.044, 0.014], [0.013, 0.013, 0.002], red, 'tubeZ');
      body([0, -0.01, 0], [0.105, 0.012, 0.105], brass, 'tubeY');
      body([0, 0.031, 0], [0.105, 0.03, 0.105], ivory, 'ringY');
      for (let i = 0; i < 10; i++)
        body(offset([0, 0.012, 0], (i * Math.PI) / 5, 0.1), [0.003, 0.024, 0.003], brass, 'tubeY');
      return () => {
        const drop = 0.19 * d.value;
        moving.identity().move(0, -drop, 0);
        flag.identity().move(0, 0.016 + drop, 0);
        cord
          .identity()
          .move(0.055, 0.19 - drop / 2, 0)
          .scale(0.003, 0.16 + drop / 2, 0.003);
      };
    }
    case 'funnel': {
      const r = d.width ?? 0.16;
      for (let i = 0; i <= 8; i++) {
        const w = r + ((0.04 - r) * i) / 8;
        shape([0, -0.02 * i, 0], [w, 0.012, w], i === 0 ? brass : steel, 'ringY');
      }
      for (let i = 0; i < 16; i++)
        rod(
          group,
          offset([0, 0, 0], (i * Math.PI) / 8, r),
          offset([0, -0.16, 0], (i * Math.PI) / 8, 0.04),
          0.005,
          steel
        );
      break;
    }
    case 'fork':
      shape([0, -0.023, 0], [0.12, 0.014, 0.1], ocean);
      group
        .add('cube')
        .turnZ(-0.22 * (d.side || 1))
        .scale(0.11, 0.01, 0.092)
        .color(red);
      shape([0.09 * (d.side || 1), 0.004, 0], [0.017, 0.005, 0.075], brass);
      break;
    case 'swing':
      shape([0, 0.32, 0], [0.022, 0.022, 0.084], brass, 'tubeZ');
      body([0, -0.16, 0], [0.008, 0.16, 0.008], ivory, 'tubeY');
      body([0, -0.32, 0], [0.06, 0.06, 0.06], brass, 'sphere');
      return () =>
        moving
          .identity()
          .move(0, 0.32, 0)
          .turnZ(1.4 * d.value);
    case 'bucket':
      body([0, -0.05, 0], [0.108, 0.01, 0.095], maple);
      for (const sign of [-1, 1]) {
        body([sign * 0.104, 0, 0], [0.008, 0.05, 0.093], brass);
        body([0, -0.005, sign * 0.095], [0.104, 0.043, 0.006], ocean);
      }
      shape([0, 0, 0], [0.015, 0.015, 0.11], brass, 'tubeZ');
      return () => moving.identity().turnZ(-1.55 * d.value);
    case 'stamp': {
      shape([0, -0.145, 0], [0.126, 0.008, 0.075], ivory);
      body([0, 0, 0], [0.054, 0.046, 0.054], brass, 'tubeY');
      body([0, -0.056, 0], [0.085, 0.015, 0.055], red);
      const check = group.add();
      rod(check, [-0.047, 0, 0], [-0.015, 0, 0.028], 0.008, red);
      rod(check, [-0.015, 0, 0.028], [0.052, 0, -0.033], 0.008, red);
      return () => {
        moving.identity().move(0, -0.067 * Math.sin(Math.PI * d.value), 0);
        check.identity().move(0, d.value > 0.48 ? -0.132 : -0.146, 0);
      };
    }
  }
}
function stand(root, p) {
  // Decorative feet only on the workbench. Free-space strokes remain unsupported.
  if (p[1] < 0.51 || Math.abs(p[0]) > 1.48 || Math.abs(p[2] + 1.8) > 0.73) return;
  const [x, y, z] = p;
  box(root, [x, 0.464, z], [0.078, 0.002, 0.078], ink, 'tubeY');
  box(root, [x, 0.475, z], [0.059, 0.011, 0.059], brass, 'tubeY');
  box(root, [x, 0.501, z], [0.04, 0.017, 0.04], steel, 'tubeY');
  box(root, [x, (y + 0.5) / 2, z], [0.015, (y - 0.5) / 2, 0.015], steel, 'tubeY');
  box(root, [x, y - 0.013, z], [0.026, 0.013, 0.026], brass, 'tubeY');
}
export function drawMachine(root, m, assembled = false) {
  clear(root);
  const update = [];
  for (const s of m.parts) {
    if (assembled) {
      const p = s.points[0],
        a = s.yaw || 0;
      if (s.material === 'wood' || s.material === 'rubber') {
        stand(root, add(p, [0, -0.012, 0]));
        if (dist(p, s.points.at(-1)) > 0.32) stand(root, add(s.points.at(-1), [0, -0.012, 0]));
      }
      if (s.material === 'lever') stand(root, offset(p, a, s.pivot || 0, -0.097));
      if (s.material === 'gate') stand(root, offset(p, a, 0.108, -0.018));
      if (s.material === 'domino') {
        stand(root, add(p, [0, -0.078, 0]));
        if (dist(p, s.points.at(-1)) > 0.3) stand(root, add(s.points.at(-1), [0, -0.078, 0]));
      }
    }
    if (s.material === 'launcher') box(root, s.points[0], [0.061, 0.012, 0.061], brass, 'ringY');
    if (s.material === 'pin') {
      box(root, s.points[0], [0.018, 0.018, 0.018], mint, 'sphere');
      box(root, add(s.points[0], [0, 0.045, 0]), [0.002, 0.045, 0.002], mint, 'tubeY');
      box(root, add(s.points[0], [0, 0.09, 0]), [0.04, 0.04, 0.01], mint, 'ringZ');
    }
  }
  for (const s of m.tracks)
    for (let i = 1; i < s.points.length; i++) {
      const f = segmentFrame(s.points[i - 1], s.points[i]);
      if (f) rail(root.add(), f, s.material === 'wood' ? maple : red);
      else if (dist(s.points[i - 1], s.points[i]) > 0.003)
        rod(root, s.points[i - 1], s.points[i], 0.003, red);
    }
  for (const row of m.rows)
    row.forEach((t, i) => {
      update.push(tile(root.add(), t));
      if (i && dist(row[i - 1].p, t.p) > 0.001) {
        const a = add(row[i - 1].p, [0, -0.076, 0]),
          b = add(t.p, [0, -0.076, 0]);
        rod(root, a, b, 0.009, reaches(row[i - 1], t) ? steel : red);
      }
    });
  for (const d of m.devices) {
    const fn = device(root, d);
    if (fn) update.push(fn);
  }
  // A tabletop projection gives depth cues without shadow maps or extra render passes.
  if (assembled)
    for (const b of [...m.balls, ...m.weights]) {
      const shadow = root.add('tubeY').color([0.047, 0.12, 0.16]).opacity(1).dull();
      update.push(() => {
        const [x, y, z] = b.p;
        if (y < 0.462 || Math.abs(x) > 1.51 || Math.abs(z + 1.8) > 0.75) {
          shadow.identity().move(0, -20, 0).scale(0.0001);
          return;
        }
        const r = 0.031 + Math.min(0.024, (y - 0.46) * 0.016);
        shadow.identity().move(x, 0.4625, z).scale(r, 0.00065, r);
      });
    }
  for (const b of m.balls) {
    const n = root.add('sphere').color(red);
    update.push(() => n.identity().move(b.p).scale(RADIUS));
  }
  for (const w of m.weights) {
    const n = root.add();
    box(n, [0, 0, 0], [0.053, 0.055, 0.053], steel);
    box(n, [0, 0, 0], [0.054, 0.012, 0.054], brass);
    update.push(() => n.identity().move(w.p));
  }
  const refresh = () => {
    for (const fn of update) fn();
  };
  refresh();
  return refresh;
}
// During freehand drawing only append segments or tiles. The live tip is independent.
export function brush(root) {
  let count = 0,
    first = null;
  const tip = root.add('sphere').color(mint),
    line = root.add('tubeZ').color(mint),
    solid = root.add();
  return (s, p) => {
    const end = s.points.at(-1);
    tip.identity().move(p).scale(0.009);
    if (dist(end, p) > 0.0001) line.placeLimb(end, p, 0.003);
    else line.identity().move(p).scale(0.0001);
    if (s.material === 'domino') {
      const row = build([s]).rows[0];
      if (first && row.length > 1) first.identity().move(row[0].p).turnY(row[0].yaw).move(0, -0.07, 0);
      while (count < row.length) {
        const n = solid.add(),
          t = row[count];
        tile(n, t)();
        if (!count) first = n;
        if (count)
          rod(
            solid,
            add(row[count - 1].p, [0, -0.076, 0]),
            add(t.p, [0, -0.076, 0]),
            0.009,
            reaches(row[count - 1], t) ? steel : red
          );
        count++;
      }
    } else
      while (count < s.points.length - 1) {
        const a = s.points[count],
          b = s.points[++count],
          f = segmentFrame(a, b);
        if (f) rail(solid.add(), f, s.material === 'wood' ? maple : red);
        else rod(solid, a, b, 0.003, red);
      }
  };
}
export function trace(root, m) {
  clear(root);
  for (const { p } of m.trace) box(root, p, [0.006, 0.006, 0.006], mint, 'sphere');
  if (m.events.length) box(root, m.events.at(-1).p, [0.057, 0.057, 0.014], brass, 'ringZ');
}

// These helpers live outside the simulation tree, so testing a machine never rebuilds it.
export function challengeView(root, level, parts, guides, locks, who) {
  clear(root);
  if (level === 'wall') {
    const { center, half } = barrier;
    box(root, center, half, ocean);
    for (const sign of [-1, 1]) {
      box(root, add(center, [0, 0, sign * half[2]]), [half[0] + 0.003, half[1], 0.006], ink);
      for (let j = -5; j <= 5; j++)
        box(root, add(center, [0, j * 0.128, sign * (half[2] + 0.009)]), [0.068, 0.002, 0.002], steel);
    }
    box(root, add(center, [0, half[1], 0]), [half[0] + 0.004, 0.006, half[2] + 0.01], brass);
  }
  const marks = root.add();
  for (const s of parts) {
    const p = s.points[0],
      owner = locks[s.id];
    if (owner && owner !== who) {
      for (const q of [p, s.points.at(-1)]) box(marks, q, [0.1, 0.1, 0.01], playerTint(owner), 'ringZ');
    }
    if (!lockedPart(level, s.id)) continue;
    const tag = marks.add().move(add(p, [0, 0.118, 0.08]));
    box(tag, [0, 0.017, 0], [0.013, 0.014, 0.004], brass, 'ringZ');
    box(tag, [0, 0, 0], [0.021, 0.014, 0.007], brass);
    box(tag, [0, 0, 0.008], [0.003, 0.007, 0.001], ink);
  }
  for (const s of guides) {
    const [a, b] = s.points;
    box(marks, a, [0.021, 0.021, 0.021], mint, 'sphere');
    if (b) {
      box(marks, b, [0.024, 0.024, 0.024], brass, 'sphere');
      for (let i = 1; i < 12; i++) box(marks, mix(a, b, i / 12), [0.005, 0.005, 0.005], mint, 'sphere');
    }
  }
  return marks;
}
export function playerTint(id) {
  return (
    [mint, [1, 0.52, 0.22], [0.72, 0.54, 1], [0.36, 0.72, 1]][(parseInt(id.slice(1), 10) - 1) % 4] || mint
  );
}
export function assistView(world) {
  const grid = world.add(),
    path = world.add(),
    fire = world.add(),
    ping = world.add('ringZ').color(brass);
  const hide = (n) => n.identity().move(0, -20, 0).scale(0.0001);
  for (let i = -6; i <= 6; i++) {
    box(grid, [0.1 * i, 0, 0], [0.0007, 0.6, 0.0007], steel);
    box(grid, [0, 0.1 * i, 0], [0.6, 0.0007, 0.0007], steel);
  }
  const dots = Array.from({ length: 48 }, () => path.add('sphere').color(mint));
  const sparks = Array.from({ length: 26 }, (_, i) => fire.add('cube').color([mint, brass, ivory][i % 3]));
  for (const n of [grid, path, fire, ping]) hide(n);
  let lastEvent, start;
  return {
    grid(p, axis) {
      if (!p) return hide(grid);
      grid
        .identity()
        .move(p)
        .turnX(axis === 1 ? Math.PI / 2 : 0);
    },
    show(points) {
      if (!points?.length) return hide(path);
      path.identity();
      dots.forEach((d, i) => {
        if (i >= points.length) hide(d);
        else
          d.identity()
            .move(points[i])
            .scale(0.008)
            .color(points[i][1] < 0.46 ? red : mint);
      });
    },
    animate(m, playing, won, now) {
      const e = playing && m.events.at(-1);
      if (e && m.tick - e.tick < 52) {
        const t = (m.tick - e.tick) / 52;
        ping
          .identity()
          .move(e.p)
          .scale(0.045 + 0.09 * t, 0.045 + 0.09 * t, 0.009 * (1 - t));
      } else if (lastEvent) hide(ping);
      lastEvent = e && m.tick - e.tick < 52;
      if (!won) {
        if (start != null) hide(fire);
        start = null;
        return;
      }
      start ??= now;
      const t = (now - start) / 1000;
      if (t > 1.3) {
        hide(fire);
        return;
      }
      fire.identity().move(m.devices.find((d) => d.material === 'flag').p);
      sparks.forEach((s, i) => {
        const a = i * 2.4,
          v = 0.26 + 0.13 * (i % 5);
        s.identity()
          .move(v * Math.cos(a) * t, 0.22 + (1.1 + (i % 4) * 0.36) * t - 2 * t * t, v * Math.sin(a) * t)
          .turnX(a + t * 6)
          .turnY(i + t * 7)
          .scale(0.011, 0.019, 0.003);
      });
    },
  };
}
