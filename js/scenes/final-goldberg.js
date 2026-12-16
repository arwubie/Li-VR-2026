import * as cg from '../render/core/cg.js';
import { joyStickState } from '../render/core/controllerInput.js';
import { label, handPoint, handRay, localHead, ownInput } from '../util/final-prototype-ui.js';
import {
  PARTS,
  paths,
  example,
  build,
  resetMachine,
  advance,
  validPoint,
  mix,
  add,
  sub,
  mul,
  offset,
  dist,
  DT,
} from '../util/goldberg-machine.mjs';
import { Workshop, validLayout } from '../util/goldberg-room.mjs';
import { controls, tray, adjustKey, immersive } from '../util/goldberg-controls.mjs';
import { stage, drawMachine, brush, trace, clear, remove } from '../util/goldberg-view.mjs';
import { segmentFrame } from '../util/goldberg-physics.mjs';

export const reloadOnFocus = false;
let cleanup;
const uid = () => Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const SAVE = 'goldberg-workbench-v1';
export const init = async (model) => {
  cleanup?.();
  let room = new URLSearchParams(location.search).get('room') || '';
  let online = /^[a-zA-Z0-9_-]{1,32}$/.test(room);
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(SAVE));
  } catch {}
  const solo = new Workshop(validLayout(saved) ? saved : example());
  const world = model.add(),
    machine = world.add(),
    preview = world.add(),
    handles = world.add(),
    trail = world.add(),
    others = world.add(),
    bench = world.add();
  stage(bench);
  const target = world.add('ringY').color(0.36, 1, 0.8).move(0, -20, 0);
  const tip = world.add('sphere').color(0.36, 1, 0.8),
    surface = window.canvas;
  let parts = solo.parts,
    m = build(parts),
    refresh = drawMachine(machine, m, true),
    version = 0,
    playing = false;
  let socket,
    who = 'solo',
    ready = !online,
    peers = {},
    locks = {},
    retry,
    timeout,
    closed = false,
    lastSend = 0,
    lastXR = immersive();
  const remote = new Map();
  let draft = null,
    tool = 'wood',
    menu = '',
    mode = 'move',
    selectedId = '',
    group = 0,
    present = false,
    inspect = false,
    confirm = '',
    confirmTime = 0;
  let note = '',
    until = 0,
    previous = performance.now(),
    acc = 0,
    remoteTick = 0,
    pointer = null,
    orbit = null,
    pending = false;
  const heldKeys = new Set();
  let mouse = null;
  let camera = {
      view: '3D',
      rx: 0.24,
      ry: -0.22,
      zoom: 1,
      x: 0,
      y: 0,
      walkX: 0,
      walkZ: 0,
      axis: 2,
      plane: -1.8,
    },
    beforePresent,
    table = cg.mIdentity();
  const ui = controls(action),
    palette = tray(model, cg, label, localHead, handPoint, handRay, action);
  // Keep other course scenes' media settings intact across scene switches.
  const media = Array.from(document.querySelectorAll?.('audio, video') ?? [], (el) => [el, el.muted]);
  for (const [el] of media) el.muted = true;
  const selected = () => parts.find((s) => s.id === selectedId);
  const notice = (text, duration = 2000) => {
    note = text;
    until = performance.now() + duration;
  };
  function report() {
    const count = parts.length - 1,
      people = Object.entries(peers)
        .map(([id, device]) => id + ' ' + device)
        .join(' · ');
    const data = {
      ...camera,
      menu,
      group,
      tool,
      selected: selected(),
      playing,
      present,
      mode,
      room: online ? room : '',
      count,
      inspect,
      confirm: confirm === 'machine' ? 'Example' : confirm,
      peers: online ? (ready ? people : 'Connecting') : 'Solo',
    };
    const hint =
      tool === 'launcher'
        ? 'Aim above track / pinch to set start'
        : tool === 'mass'
        ? 'Drop over gate latch or red seesaw end'
        : tool === 'gate'
        ? 'Hit brass latch to release ball'
        : tool === 'lever'
        ? 'Hit red end / gold end lifts'
        : online
        ? room + ' / ' + people.replaceAll(' · ', ' + ')
        : 'Left stick: walk / Hold left: tools';
    data.feedback = !ready
      ? 'Connecting / Workshop to leave'
      : confirm
      ? ''
      : until > performance.now()
      ? note
      : playing
      ? (m.done ? 'Stopped' : 'Running') +
        ' / ' +
        (m.tick * DT).toFixed(1) +
        's / ' +
        (m.events.at(-1)?.type || 'Marble')
      : hint;
    ui.render(data);
    palette.render(data);
    if (immersive()) return;
    let text = playing
      ? (m.done ? 'Stopped' : 'Running') +
        ' · ' +
        (m.tick * DT).toFixed(1) +
        ' s · ' +
        (m.events.at(-1)?.type || 'Marble')
      : tool === 'select'
      ? selected()
        ? mode === 'bend'
          ? 'Drag a point on the path'
          : 'Drag to move · Arrow keys to nudge'
        : 'Pick a part to edit'
      : paths.includes(tool)
      ? 'WASD to move · Drag to draw · Right-drag to orbit'
      : tool === 'launcher'
      ? 'Click to move the starting marble'
      : tool === 'mass'
      ? 'Place above the brass gate latch or the red end of a seesaw'
      : tool === 'gate'
      ? 'Hit the brass latch to release the ball'
      : tool === 'lever'
      ? 'Hit the red end to lift the gold end'
      : 'Click to place ' + PARTS[tool];
    if (!ready) text = 'Connecting to ' + room + ' · Check the server or leave room';
    if (until > performance.now() && (!playing || note.startsWith('Partner'))) text = note;
    ui.status(text + '  ·  ' + count + ' 笔');
  }
  function redraw() {
    m = build(parts);
    refresh = drawMachine(machine, m, true);
    if (draft?.original) drawMachine(machine, build(parts.filter((s) => s.id !== draft.part.id)));
    selection();
  }
  function selection() {
    clear(handles);
    const s = selected();
    if (!s || playing || draft) return;
    const pts = s.points;
    for (const i of new Set([0, Math.floor(pts.length / 2), pts.length - 1])) {
      handles.add('sphere').move(pts[i]).scale(0.018).color(0.33, 1, 0.79);
    }
    handles
      .add('ringZ')
      .move(pts[Math.floor(pts.length / 2)])
      .scale(0.089, 0.089, 0.025)
      .color(0.33, 1, 0.79);
  }
  function apply(state) {
    const changed = state.version !== version || !ready;
    ready = true;
    version = state.version;
    parts = state.parts;
    locks = state.locks;
    peers = state.members;
    for (const [id, v] of remote)
      if (!peers[id] || (v.part && locks[v.part.id] !== id)) {
        remove(others, v.root);
        remote.delete(id);
      }
    if (draft && locks[draft.part.id] && locks[draft.part.id] !== who) cancel(false);
    if (!selected()) selectedId = '';
    const running = state.tick !== null;
    if (running !== playing || changed) {
      inspect = false;
      clear(trail);
      playing = running;
      remoteTick = state.tick || 0;
      acc = 0;
      if (playing) {
        menu = '';
        selectedId = '';
        note = '';
      }
      if (changed) redraw();
      else {
        // Run and Reset do not change geometry.
        resetMachine(m);
        refresh();
        selection();
      }
    }
    if (running) remoteTick = state.tick;
    report();
  }
  function send(msg) {
    if (!ready) return false;
    msg.version ??= version;
    if (online) {
      if (socket?.readyState !== 1) return false;
      socket.send(JSON.stringify(msg));
      return true;
    }
    const error = solo.edit(who, msg, m);
    if (error) {
      solo.release(who);
      notice(error);
      redraw();
    }
    if (!error && solo.version !== version)
      try {
        localStorage.setItem(SAVE, JSON.stringify(solo.parts));
      } catch {
        notice('Local storage unavailable');
      }
    // Solo playback is advanced on the display clock.
    if (solo.run && playing) solo.run = m;
    apply(solo.snapshot());
    return !error;
  }
  function connect() {
    if (closed) return;
    socket = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/goldberg/' + room
    );
    timeout = setTimeout(() => {
      if (!ready) socket.close();
    }, 5000);
    socket.onmessage = (e) => {
      let data;
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      if (data.type === 'hello') {
        who = data.who;
        sendDevice();
      }
      if (data.type === 'state') {
        clearTimeout(timeout);
        apply(data);
      }
      if (data.type === 'tick') {
        remoteTick = data.tick;
      }
      if (data.type === 'error') {
        pending = false;
        clear(preview);
        cancel(false);
        notice(data.message);
        redraw();
        report();
      }
      if (data.type === 'preview') {
        const id = data.who;
        if (!remote.has(id)) remote.set(id, { root: others.add() });
        const peer = remote.get(id);
        clear(peer.root);
        peer.part = data.part;
        peer.time = performance.now();
        if (data.part) drawMachine(peer.root.add().opacity(0.5), build([data.part]));
        if (data.p) {
          peer.root.add('sphere').move(data.p).scale(0.013).color(1, 0.65, 0.18);
          label(peer.root, id, add(data.p, [0, 0.054, 0]), 0.012, [1, 0.8, 0.4]);
        }
      }
    };
    socket.onclose = () => {
      clearTimeout(timeout);
      ready = false;
      pending = false;
      clear(preview);
      cancel(false);
      remote.clear();
      clear(others);
      if (!closed) {
        report();
        retry = setTimeout(connect, 1800);
      }
    };
  }
  function sendDevice() {
    if (socket?.readyState === 1) socket.send(JSON.stringify({ type: 'device', xr: immersive() }));
  }
  function broadcast(p) {
    if (!online || !ready || playing || performance.now() - lastSend < 66 || socket.bufferedAmount > 65536)
      return;
    lastSend = performance.now();
    send({ type: 'preview', p, part: draft?.part });
  }
  function cancel(release = true) {
    if (!draft) return;
    draft = null;
    clear(preview);
    redraw();
    if (release) send({ type: 'cancel' });
  }
  function change(part) {
    send({ type: 'put', part });
  }
  function choose(id) {
    selectedId = '';
    tool = id;
    mode = 'move';
    menu = '';
    selection();
  }
  function action(key, value) {
    if (key === 'join' || key === 'studio') {
      if (draft || playing) return;
      const code = online
        ? ''
        : key === 'studio'
        ? 'studio'
        : window.prompt('Room name · VR uses studio', 'studio');
      if (!online && !code) return;
      if (code && !/^[a-zA-Z0-9_-]{1,32}$/.test(code)) {
        notice('Use 1-32 letters, numbers, - or _');
        report();
        return;
      }
      clearTimeout(timeout);
      clearTimeout(retry);
      if (socket) {
        socket.onmessage = socket.onclose = null;
        socket.close();
        socket = null;
      }
      pending = false;
      clear(preview);
      clear(others);
      remote.clear();
      clear(trail);
      room = code;
      online = !!code;
      ready = false;
      who = 'solo';
      peers = {};
      locks = {};
      choose('wood');
      if (online) {
        connect();
        report();
      } else apply(solo.snapshot());
      return;
    }
    if (key === 'present') {
      present = !present;
      document.body.classList?.toggle('present', present);
      if (present) {
        beforePresent = camera;
        camera = { ...camera, rx: 0.18, ry: -0.28, zoom: 1.11, x: 0, y: 0, walkX: 0, walkZ: 0 };
        menu = '';
      } else camera = beforePresent;
      report();
      return;
    }
    if (key === 'inspect' && playing) {
      inspect = !inspect;
      if (inspect) trace(trail, m);
      else clear(trail);
      report();
      return;
    }
    if (key === 'rewind') {
      if (playing) {
        notice('Rewound', 1100);
        send({ type: 'reset' });
      }
      return;
    }
    if (key === 'work') {
      menu = menu === 'work' ? '' : 'work';
      report();
      return;
    }
    if ((playing && key !== 'table') || draft) return;
    const s = selected();
    if (key === 'launch') {
      menu = '';
      send({ type: 'run' });
      return;
    }
    if (key === 'undo') {
      send({ type: 'undo' });
      return;
    }
    if (['machine', 'clear'].includes(key)) {
      if ((parts.length > 1 || online) && (confirm !== key || performance.now() > confirmTime)) {
        confirm = key;
        confirmTime = performance.now() + 3500;
        notice('Press ' + (key === 'machine' ? 'Example' : 'Clear') + ' again to replace the layout', 3500);
        report();
        return;
      }
      confirm = '';
      note = '';
      choose('wood');
      send({ type: 'preset', name: key });
      return;
    }
    confirm = '';
    note = '';
    if (key === 'parts' || key === 'active' || key === 'view' || key === 'fold') {
      const page = key === 'active' ? 'parts' : key;
      menu = menu === page ? '' : page;
    } else if (key === 'back') {
      menu = '';
      selectedId = '';
      selection();
    } else if (key === 'next' || key === 'prev') group = (group + (key === 'next' ? 1 : 3)) % 4;
    else if (key.startsWith('family')) group = Number(key.slice(-1));
    else if (key === 'recenter') palette.recenter();
    else if (key === 'table') {
      const h = localHead(model);
      table = cg.mMultiply(
        cg.mTranslate(...h.slice(12, 15)),
        cg.mMultiply(cg.mRotateY(Math.atan2(h[8], h[10])), cg.mTranslate(0, -1.5, 1.18))
      );
      menu = '';
    } else if (key === 'plane') camera.plane = value;
    else if (key === 'zoomIn' || key === 'zoomOut')
      camera.zoom = clamp(camera.zoom * (key === 'zoomIn' ? 1.2 : 1 / 1.2), 0.3, 4);
    else if (['3D', 'Top', 'Front', 'Side'].includes(key)) {
      camera = {
        view: key,
        rx: key === 'Top' ? Math.PI / 2 : key === '3D' ? 0.24 : 0,
        ry: key === 'Side' ? -Math.PI / 2 : key === '3D' ? -0.22 : 0,
        x: 0,
        y: 0,
        walkX: 0,
        walkZ: 0,
        zoom: 1,
        axis: key === 'Top' ? 1 : key === 'Side' ? 0 : 2,
        plane: key === 'Top' ? 1.22 : key === 'Side' ? 0 : -1.8,
      };
    } else if (key === 'select' || Object.hasOwn(PARTS, key)) choose(key);
    else if (s) {
      const p = s.points[Math.floor(s.points.length / 2)];
      if (key === 'move' || key === 'bend') mode = key;
      if (key === 'delete' && s.id !== 'start') {
        selectedId = '';
        send({ type: 'delete', id: s.id });
      }
      if (key === 'copy' && s.id !== 'start') {
        selectedId = uid();
        change({ ...s, id: selectedId, points: s.points.map((v) => add(v, [0.08, 0.1, 0])) });
      }
      if (key === 'reverse') change({ ...s, points: [...s.points].reverse(), yaw: (s.yaw || 0) + Math.PI });
      if (key === 'cw' || key === 'ccw') {
        const a = ((key === 'cw' ? -1 : 1) * Math.PI) / 12;
        change({
          ...s,
          yaw: ((s.yaw || 0) + a) % (Math.PI * 2),
          points: s.points.map((v) => offset(p, a, ...sub(v, p))),
        });
      }
      if (key === 'more' || key === 'less') {
        const k = adjustKey(s),
          [base, step, min, max] = {
            spacing: [0.09, 0.005, 0.055, 0.16],
            pivot: [0, 0.01, -0.09, 0.09],
            tilt: [0.22, 0.05, -1.25, 1.25],
            width: [0.16, 0.02, 0.08, 0.28],
            side: [1, 1, -1, 1],
          }[k];
        change({
          ...s,
          [k]:
            k === 'side' ? -(s[k] || 1) : clamp((s[k] ?? base) + (key === 'more' ? step : -step), min, max),
        });
      }
    }
    report();
  }
  function closest(point, ray) {
    let found = null,
      best = Infinity;
    for (const s of parts) {
      if (locks[s.id] && locks[s.id] !== who) continue;
      const pts = s.points;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[i + 1] || a,
          n = Math.max(1, Math.ceil(dist(a, b) / 0.03));
        for (let j = 0; j < n; j++) {
          const q = mix(a, b, j / n);
          const t = ray ? cg.dot(sub(q, ray.a), ray.d) : 0;
          if (t < 0) continue;
          const gap = dist(q, ray ? add(ray.a, mul(ray.d, t)) : point);
          const score = gap + t * 0.005;
          if (gap < (paths.includes(s.material) ? 0.085 : 0.13) && score < best) {
            best = score;
            found = { s, index: i + j / n, q };
          }
        }
      }
    }
    return found;
  }
  const planePoint = (ray, axis, value) => {
    if (!ray || Math.abs(ray.d[axis]) < 0.0001) return null;
    const t = (value - ray.a[axis]) / ray.d[axis];
    return t > 0 ? add(ray.a, mul(ray.d, t)) : null;
  };
  // Assist only new vertical drops. Freehand paths and Select edits stay unconstrained.
  function aimDrop(p) {
    target.identity().move(0, -20, 0);
    if (!immersive() || (tool !== 'launcher' && tool !== 'mass') || playing || !validPoint(p)) return p;
    let aim,
      best = 0.075;
    const consider = (x, y, z) => {
      const gap = Math.hypot(x - p[0], z - p[2]);
      if (gap < best && p[1] > y + 0.05 && p[1] < y + 0.7) {
        aim = [x, y, z];
        best = gap;
      }
    };
    if (tool === 'launcher') {
      for (const { a, b } of m.segments) {
        const dx = b[0] - a[0],
          dz = b[2] - a[2];
        const t = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz), 0, 1);
        consider(a[0] + t * dx, a[1] + t * (b[1] - a[1]), a[2] + t * dz);
      }
    }
    for (const d of m.devices) {
      if (d.material === 'gate') consider(...offset(d.p, d.yaw, -0.04, 0.057));
      if (d.material === 'lever') consider(...offset(d.p, d.yaw, -0.167, 0.018));
    }
    if (!aim) return p;
    target.identity().move(aim).scale(0.039, 0.004, 0.039);
    return [aim[0], p[1], aim[2]];
  }
  function begin(p, source, ray) {
    if (draft || playing || present || !ready) return;
    p = aimDrop(p);
    let hit;
    if (tool === 'select') {
      hit = closest(p, ray);
      if (!hit) {
        selectedId = '';
        selection();
        report();
        return;
      }
      selectedId = hit.s.id;
      if (ray) p = planePoint(ray, camera.axis, hit.q[camera.axis]);
    }
    if (!validPoint(p)) return;
    const part = hit
      ? { ...hit.s, points: hit.s.points.slice() }
      : { material: tool, id: tool === 'launcher' ? 'start' : uid(), points: [p] };
    if (tool === 'launcher') {
      choose('wood');
      notice('Launcher placed');
      change(part);
      return;
    }
    draft = { source, part, original: hit?.s, index: hit?.index, from: p, version };
    if (!send({ type: 'grab', id: part.id })) {
      cancel(false);
      return;
    }
    clear(preview);
    clear(handles);
    if (hit) drawMachine(machine, build(parts.filter((s) => s.id !== part.id)));
    if (!hit && paths.includes(tool)) draft.render = brush(preview);
    extend(p);
    report();
  }
  function extend(p) {
    if (!validPoint(p)) return;
    p = aimDrop(p);
    pointer = p;
    broadcast(p);
    if (!draft) return;
    const { part, from, original, index, render } = draft;
    if (original) {
      const delta = sub(p, from),
        n = original.points.length - 1;
      if (mode === 'bend' && n > 0) {
        if (n === 1 && index > 0.1 && index < 0.9)
          part.points = [original.points[0], add(mix(...original.points, index), delta), original.points[1]];
        else
          part.points = original.points.map((v, i) => {
            const k = Math.round(index),
              w = i === k ? 1 : i < k ? i / k : (n - i) / (n - k);
            return add(v, mul(delta, w * w * (3 - 2 * w)));
          });
      } else part.points = original.points.map((v) => add(v, delta));
    } else if (render) {
      const pts = part.points;
      if (pts.length < 359 && dist(pts.at(-1), p) > (tool === 'domino' ? 0.009 : 0.035)) pts.push(p);
      render(part, p);
      return;
    } else part.points = [p];
    if (draft.last && dist(p, draft.last) < 0.001) return;
    draft.last = p;
    drawMachine(preview, build([part]));
  }
  function finish() {
    if (!draft) return;
    const { part, original, version: base } = draft;
    if (
      !original &&
      paths.includes(part.material) &&
      part.points.length < 360 &&
      validPoint(pointer) &&
      dist(pointer, part.points.at(-1)) > 0.01
    )
      part.points.push(pointer);
    if (
      ['wood', 'rubber'].includes(part.material) &&
      !part.points.some((p, i) => i && segmentFrame(part.points[i - 1], p))
    ) {
      notice('Draw a longer, less vertical path');
      cancel();
      report();
      return;
    }
    draft = null;
    if (!online) clear(preview);
    else pending = part.id;
    send({ type: 'put', part, version: base });
  }
  const handPos = (hand) => cg.mTransform(cg.mInverse(world.getMatrix()), handPoint(model, hand));
  let leftDown = null,
    shortcut = null;
  const restore = ownInput({
    onXRSelectStart: () => {},
    onPress: (hand) => {
      if (palette.press(hand)) return;
      if (hand === 'left') {
        if (!draft) leftDown = performance.now();
        return;
      }
      begin(handPos(hand), hand);
    },
    onDrag: (hand) => {
      palette.drag(hand);
      if (draft?.source === hand) extend(handPos(hand));
      if (hand === 'left' && leftDown !== null && performance.now() - leftDown >= 550) {
        leftDown = null;
        menu = '';
        palette.recenter();
        notice('Tray centered');
        report();
      }
    },
    onRelease: (hand) => {
      palette.release(hand);
      if (hand === 'left' && leftDown !== null) {
        leftDown = null;
        if (!draft) shortcut = playing ? 'rewind' : 'launch';
      }
      if (draft?.source === hand) finish();
    },
    onMove: (hand) => {
      if (hand === 'right' && immersive() && !draft) extend(handPos(hand));
    },
    onClick: () => {},
    onDoublePress: () => {},
  });
  const rayFor = (e) => {
    const v = clay.views?.[0],
      r = surface?.getBoundingClientRect();
    if (!v || !r?.width) return null;
    const M = cg.mMultiply(
      cg.mInverse(world.getGlobalMatrix()),
      cg.mInverse(cg.mMultiply(v.projectionMatrix, v.viewMatrix))
    );
    const at = (z) => {
      const q = cg.mTransform(M, [
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
        z,
        1,
      ]);
      return q.slice(0, 3).map((x) => x / q[3]);
    };
    const a = at(-1);
    return { a, d: cg.normalize(sub(at(0.5), a)) };
  };
  const consume = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  function down(e) {
    if (immersive() || e.target !== surface || present) return;
    consume(e);
    if (e.button !== 0) {
      orbit = { x: e.clientX, y: e.clientY, pan: e.button === 1 };
      return;
    }
    const ray = rayFor(e);
    if (!ray) return;
    mouse = { clientX: e.clientX, clientY: e.clientY };
    if (menu && menu !== 'view') {
      menu = '';
      report();
    }
    begin(planePoint(ray, camera.axis, camera.plane), 'mouse', ray);
  }
  function move(e) {
    if (immersive() || present) return;
    if (orbit) {
      consume(e);
      const dx = e.clientX - orbit.x,
        dy = e.clientY - orbit.y;
      orbit.x = e.clientX;
      orbit.y = e.clientY;
      if (orbit.pan) {
        camera.x += dx * 0.003;
        camera.y -= dy * 0.003;
      } else {
        camera.view = '3D';
        camera.ry += dx * 0.007;
        camera.rx = clamp(camera.rx + dy * 0.007, -1.55, 1.55);
        const v = [
          Math.abs(Math.sin(camera.ry) * Math.cos(camera.rx)),
          Math.abs(Math.sin(camera.rx)),
          Math.abs(Math.cos(camera.ry) * Math.cos(camera.rx)),
        ];
        const axis = v.indexOf(Math.max(...v));
        if (axis !== camera.axis) {
          camera.axis = axis;
          camera.plane = [0, 1.22, -1.8][axis];
        }
      }
      return;
    }
    if (e.target !== surface && !draft) {
      mouse = null;
      return;
    }
    mouse = { clientX: e.clientX, clientY: e.clientY };
    if (draft) consume(e);
    extend(planePoint(rayFor(e), camera.axis, draft?.from[camera.axis] ?? camera.plane));
  }
  const up = (e) => {
    if (orbit) {
      orbit = null;
      report();
    }
    if (draft?.source === 'mouse') {
      consume(e);
      finish();
    }
  };
  const blur = () => {
    orbit = null;
    heldKeys.clear();
    mouse = null;
    cancel();
  };
  const walkCode = (e) => e.code || 'Key' + e.key.toUpperCase();
  const key = (e) => {
    const target = e.composedPath?.()[0] || e.target;
    if (immersive() || target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName))
      return;
    const code = walkCode(e);
    if (/^Key[WASD]$/.test(code) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      consume(e);
      heldKeys.add(code);
      return;
    }
    const k = e.key,
      s = selected();
    if (k === 'Escape') {
      consume(e);
      cancel();
      action(present ? 'present' : 'select');
    } else if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') {
      consume(e);
      action('undo');
    } else if (k === ' ' && !e.repeat) {
      consume(e);
      action(playing ? 'rewind' : 'launch');
    } else if (s && !playing && !draft && k.startsWith('Arrow')) {
      consume(e);
      const h = (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0) * 0.01,
        v = (k === 'ArrowDown' ? -1 : k === 'ArrowUp' ? 1 : 0) * 0.01;
      const delta = camera.axis === 2 ? [h, v, 0] : camera.axis === 1 ? [h, 0, -v] : [0, v, -h];
      change({ ...s, points: s.points.map((p) => add(p, delta)) });
    }
  };
  const handlers = {
    mousedown: down,
    mousemove: move,
    mouseup: up,
    blur,
    keydown: key,
    keyup: (e) => {
      if (heldKeys.delete(walkCode(e))) consume(e);
    },
    contextmenu: (e) => {
      if (e.target === surface) consume(e);
    },
    wheel: (e) => {
      if (e.target === surface && !immersive() && !present) {
        consume(e);
        camera.zoom = clamp(camera.zoom * Math.exp(-e.deltaY * 0.001), 0.3, 4);
      }
    },
  };
  for (const [name, fn] of Object.entries(handlers))
    window.addEventListener(name, fn, { capture: true, passive: false });
  function walk(dt) {
    const xr = immersive();
    const stick = xr && !window.handtracking ? joyStickState.left : null;
    let x = xr ? stick?.x ?? 0 : Number(heldKeys.has('KeyD')) - Number(heldKeys.has('KeyA'));
    let z = xr ? stick?.y ?? 0 : Number(heldKeys.has('KeyS')) - Number(heldKeys.has('KeyW'));
    const length = Math.hypot(x, z),
      dead = xr ? 0.18 : 0;
    if (!Number.isFinite(length) || length <= dead || document.hidden) return false;
    const scale = (Math.min(1, (length - dead) / (1 - dead)) * dt * (xr ? 0.85 : 1.25)) / length;
    x *= scale;
    z *= scale;
    // Move only the local view. Keep the shared layout, brush and physics in table coordinates.
    if (xr) {
      const h = localHead(model),
        yaw = Math.atan2(h[8], h[10]);
      if (!Number.isFinite(yaw)) return false;
      table[12] -= Math.cos(yaw) * x + Math.sin(yaw) * z;
      table[14] -= Math.cos(yaw) * z - Math.sin(yaw) * x;
    } else {
      camera.walkX += Math.cos(camera.ry) * x - Math.sin(camera.ry) * z;
      camera.walkZ += Math.cos(camera.ry) * z + Math.sin(camera.ry) * x;
    }
    return true;
  }
  function position() {
    if (immersive()) {
      world.setMatrix(table);
      return;
    }
    const v = clay.views?.[0];
    if (!v) return;
    const inv = cg.mInverse(cg.mMultiply(v.viewMatrix, model.getGlobalMatrix()));
    const z = Math.max(1.65 * v.projectionMatrix[0], 1.12 * v.projectionMatrix[5]) + 0.92;
    world
      .setMatrix(inv)
      .move(camera.x, camera.y, -z)
      .scale(camera.zoom)
      .turnX(camera.rx)
      .turnY(camera.ry)
      .move(-camera.walkX, -1.1, 1.8 - camera.walkZ);
  }
  report();
  if (online) connect();
  model.animate(() => {
    const now = performance.now(),
      dt = clamp((now - previous) / 1000, 0, 0.08);
    previous = now;
    if (lastXR !== immersive()) {
      lastXR = immersive();
      heldKeys.clear();
      mouse = null;
      leftDown = null;
      pointer = null;
      sendDevice();
      cancel();
      if (present) action('present');
      menu = '';
      report();
    }
    const moved = walk(dt);
    position();
    if (moved && !playing && !present) {
      if (immersive()) extend(handPos('right'));
      else if (mouse && !orbit)
        extend(planePoint(rayFor(mouse), camera.axis, draft?.from[camera.axis] ?? camera.plane));
    }
    palette.update();
    if (shortcut) {
      const id = shortcut;
      shortcut = null;
      action(id);
    }
    if (confirm && now > confirmTime) {
      confirm = '';
      report();
    }
    if (pending && !locks[pending] && parts.some((s) => s.id === pending)) {
      pending = false;
      if (!draft) clear(preview);
    }
    if (playing && !m.done) {
      acc += dt;
      let steps = online ? Math.min(12, remoteTick - m.tick) : Math.min(12, Math.floor(acc / DT));
      if (!online) acc -= steps * DT;
      while (steps-- > 0 && !m.done) advance(m);
      refresh();
      if (m.done && inspect) trace(trail, m);
    }
    if (playing || !immersive() || (tool !== 'launcher' && tool !== 'mass'))
      target.identity().move(0, -20, 0);
    if (pointer && !playing && !present) tip.identity().move(pointer).scale(0.007);
    else tip.identity().move(0, -20, 0).scale(0.001);
    for (const [id, peer] of remote)
      if (now - peer.time > 1500 || playing) {
        remove(others, peer.root);
        remote.delete(id);
      }
    if (!thisFrame || now - thisFrame > 90) {
      thisFrame = now;
      report();
    }
  });
  let thisFrame = 0;
  cleanup = () => {
    closed = true;
    clearTimeout(retry);
    clearTimeout(timeout);
    socket?.close();
    restore();
    palette.dispose();
    ui.dispose();
    for (const [el, muted] of media) el.muted = muted;
    document.body.classList?.remove('present');
    for (const [name, fn] of Object.entries(handlers)) window.removeEventListener(name, fn, true);
  };
};
export const deinit = () => {
  cleanup?.();
  cleanup = null;
};
