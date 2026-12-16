import { PARTS } from './goldberg-machine.mjs';
const families = ['Guide', 'Trigger', 'Transfer', 'Finish'];
// Keep old part IDs readable in saved builds without offering them in the palette.
const groups = [
  ['wood', 'rubber', 'pad', 'funnel'],
  ['launcher', 'domino', 'mass'],
  ['lever', 'gate', 'swing'],
  ['flag', 'bucket', 'stamp'],
];
const icons = [
  'M3 17C9 17 14 7 21 7M3 21C9 21 14 11 21 11',
  'M3 15Q8 3 12 13T21 8',
  'M3 17L21 11M6 20L18 16',
  'M3 5H21L14 14V20H10V14Z',
  'M12 3V11M8 8L12 12L16 8M3 14Q12 26 21 14',
  'M4 5V20H7V5ZM11 5V20H14V5ZM17 6L21 19',
  'M5 8H19L21 21H3ZM9 8V4H15V8',
  'M20 12A8 8 0 1 1 4 12A8 8 0 0 1 20 12M8 10L10 8',
  'M2 14L22 8M12 12L7 20H17Z',
  'M4 21V4H20V21M12 18V7M8 11L12 7L16 11',
  'M5 3H17M10 3L16 15M19 17A3 3 0 1 1 13 17A3 3 0 0 1 19 17',
  'M12 21V13L4 5M12 13L20 5M4 11V5H10M14 5H20V11',
  'M5 22V3L20 7L5 12',
  'M3 6L6 20H18L21 6ZM6 9Q12 17 18 9',
  'M5 20H19M4 16V12H10L9 5H15L14 12H20V16Z',
  'M12 21V11M16 7A4 4 0 1 1 8 7A4 4 0 0 1 16 7',
];
const glyph = {
  select: 'M5 3L20 12L13 14L10 21Z',
  parts: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  undo: 'M8 5L3 10L8 15M4 10H14Q21 10 20 16Q19 20 14 20',
  launch: 'M6 4L20 12L6 20Z',
  rewind: 'M4 4V10H10M5 9A8 8 0 1 1 5 16',
  ...Object.fromEntries(Object.keys(PARTS).map((k, i) => [k, icons[i]])),
};
const button = (key, text, active = false) =>
  `<button data-action="${key}" aria-pressed="${active}">${
    glyph[key] ? `<svg viewBox="0 0 24 24"><path d="${glyph[key]}"/></svg>` : ''
  }${text}</button>`;
const css = `
:host{position:fixed;inset:0;z-index:7;pointer-events:none;color:#e5eef5;font:14px/1.4 -apple-system,BlinkMacSystemFont,Arial,sans-serif;--mint:#9af2ce;--bg:#132530f7}
*{box-sizing:border-box}nav,aside,section,footer,article{display:flex;align-items:center;gap:5px;pointer-events:auto}nav,aside,article{background:var(--bg);box-shadow:0 12px 40px #0005,inset 0 0 0 1px #ffffff20;border-radius:19px;padding:7px}
header{position:absolute;top:22px;left:24px;display:flex;align-items:center;gap:12px}strong{font-size:18px;letter-spacing:-.5px}em{font:600 11px monospace;letter-spacing:1px;color:var(--mint);font-style:normal}
footer{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);flex-direction:column;gap:10px;max-width:97vw}
section{position:absolute;left:24px;top:82px;flex-direction:column;align-items:flex-start}section button,header button{background:#172b37df;pointer-events:auto}
button{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:transparent;border:none;color:#ccdbe6;border-radius:12px;font:inherit;font-weight:550;padding:0 14px;min-height:43px;white-space:nowrap;cursor:pointer}
button:hover{background:#ffffff18;color:white}button[aria-pressed=true]{background:#284743;color:var(--mint)}button[data-action=launch],button[data-action=rewind]{background:var(--mint);color:#102b29;padding:0 23px}button[data-action=rewind]{background:#ffbb88}
svg{height:19px;width:19px;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}
output{background:#0c1c26eb;color:#cae2e8;border-radius:12px;padding:7px 15px;text-align:center;font-size:13px;pointer-events:none}
aside{flex-direction:column;padding:12px;gap:10px}aside div{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}aside .cards button{background:#233c49;min-width:104px;min-height:86px;flex-direction:column}aside .cards button:hover{background:#345563}aside svg{height:30px;width:30px;color:#ffcc85}article{flex-wrap:wrap;justify-content:center}input{accent-color:var(--mint);width:140px}small{color:#b9d2df;padding:0 7px}.back{position:absolute;right:20px;bottom:20px;pointer-events:auto;background:#132530;opacity:.42}.back:hover{opacity:1}
@media(max-width:700px){header{left:8px;gap:3px;top:7px}strong{font-size:13px}button{font-size:12px;padding:0 7px;min-height:35px}button svg{width:15px}nav{flex-wrap:wrap;justify-content:center}footer{width:98vw;bottom:8px}section{left:7px;top:57px}aside .cards button{min-width:72px}header em{display:none}}
`;
export const adjustKey = (s) =>
  ({ domino: 'spacing', lever: 'pivot', pad: 'tilt', funnel: 'width', fork: 'side' }[s?.material]);
export function controls(action) {
  const el = document.createElement('section'),
    root = el.attachShadow({ mode: 'open' });
  document.body.append(el);
  const style = document.createElement('style');
  style.textContent = `
 #header {position:fixed!important;left:auto!important; right:18px; top:16px; max-width:min(390px,45vw); z-index:9; border-radius:12px}
 #header:not(.goldberg-open){background:none;padding:0}
 #header:not(.goldberg-open)>:not(.goldberg-scenes):not(.webvr-ui-button){display:none}
 #header .goldberg-scenes{border:0;padding:12px 16px;background:#172b37;color:#d6e5ec;border-radius:12px;cursor:pointer}
 #header button:disabled,body.present #header{display:none}
 #header #connection-status,#header #active-demo{display:none}
 #header.goldberg-open{max-height:65vh;overflow:auto}
 `;
  document.head?.append(style);
  const details = document.getElementById?.('header-details'),
    wasOpen = details?.open;
  const header = document.getElementById?.('header'),
    scenes = document.createElement('button');
  if (header && !window.onlyScene) {
    scenes.className = 'goldberg-scenes';
    scenes.textContent = 'Scenes';
    scenes.onclick = () => {
      scenes.textContent = header.classList.toggle('goldberg-open') ? 'Close' : 'Scenes';
    };
    header.prepend(scenes);
  }
  if (details) details.open = false;
  root.innerHTML = '<style>' + css + '</style><div class="body"></div><output hidden></output>';
  const body = root.querySelector('.body');
  let prev = '';
  const render = (state) => {
    el.hidden = immersive();
    if (el.hidden) return;
    const {
      tool,
      menu,
      group,
      selected,
      playing,
      present,
      view,
      plane,
      room,
      count,
      peers,
      axis,
      inspect,
      mode,
    } = state;
    const name = PARTS[tool] || 'Select',
      b = button;
    const signature = JSON.stringify([
      tool,
      menu,
      group,
      selected,
      playing,
      present,
      view,
      room,
      count,
      peers,
      axis,
      inspect,
      mode,
    ]);
    if (prev === signature) return;
    prev = signature;
    const param = adjustKey(selected);
    const properties = selected
      ? `<article><small>${PARTS[selected.material]}</small>${b('move', 'Move', mode === 'move')}${b(
          'bend',
          'Bend',
          mode === 'bend'
        )}${b('ccw', '↶ 15°')}${b('cw', '↷ 15°')}${
          param
            ? b('less', '−') +
              '<small>' +
              param +
              ' ' +
              (
                selected[param] ?? { spacing: 0.09, pivot: 0, tilt: 0.22, width: 0.16, side: 1 }[param]
              ).toFixed(2) +
              '</small>' +
              b('more', '+')
            : ''
        }${selected.material === 'domino' ? b('reverse', 'Reverse') : ''}${
          selected.id !== 'start' ? b('copy', 'Copy') + b('delete', 'Delete') : ''
        }</article>`
      : '';
    let panel = '';
    if (menu === 'parts')
      panel = `<aside><div>${families
        .map((x, i) => b('family' + i, x, group === i))
        .join('')}</div><div class="cards">${groups[group]
        .map((k) => b(k, PARTS[k], k === tool))
        .join('')}</div></aside>`;
    if (menu === 'work')
      panel =
        '<article>' + b('machine', 'Example') + b('join', room ? 'Leave room' : 'Join room') + '</article>';
    if (menu === 'view')
      panel =
        '<article>' +
        ['3D', 'Front', 'Top', 'Side'].map((x) => b(x, x, view === x)).join('') +
        b('zoomIn', '＋') +
        b('zoomOut', '−') +
        '<small>' +
        ['X', 'Y', 'Z'][axis] +
        ' plane</small><input type="range" min="-4" max="4" step=".01" value="' +
        plane +
        '" aria-label="Drawing plane"></article>';
    body.innerHTML = present
      ? '<button class="back" data-action="present">Exit view</button>'
      : `
    <header><strong>Spatial Goldberg</strong><em>${room ? room + ' / ' + peers : 'SOLO'}</em>${b(
          'work',
          'Workshop',
          menu === 'work'
        )}${b('present', 'Present')}</header>
    ${
      playing
        ? ''
        : '<section>' +
          b('view', view + ' view', menu === 'view') +
          b('launcher', 'Start ball', tool === 'launcher') +
          b('clear', 'Clear') +
          '</section>'
    }
    <footer>${playing ? '' : panel || properties}<output class="hint"></output><nav>
    ${
      playing
        ? b('inspect', 'Trace', inspect) + b('rewind', 'Reset')
        : b('select', 'Select', tool === 'select') +
          b('parts', 'Parts', menu === 'parts') +
          b('active', name, tool !== 'select') +
          b('undo', 'Undo') +
          b('launch', 'Run')
    }
    </nav></footer>`;
    body
      .querySelectorAll('[data-action]')
      .forEach((node) => (node.onclick = () => action(node.dataset.action)));
    if (menu === 'view') body.querySelector('input').oninput = (e) => action('plane', Number(e.target.value));
  };
  return {
    render,
    status(text) {
      const out = body.querySelector('.hint');
      if (out) out.textContent = text;
      root.querySelector('output').textContent = text;
    },
    dispose() {
      el.remove();
      style.remove();
      scenes.remove();
      header?.classList.remove('goldberg-open');
      if (details) details.open = wasOpen;
    },
  };
}

// All immersive controls are Clay meshes, parented to the course scene, never to the DOM.
// A fixed origin keeps Run/Reset under the same finger as secondary pages change.
export const immersive = () => window.isXR?.() ?? !!window.vr;
export function tray(model, cg, label, localHead, handPoint, handRay, action) {
  const root = model.add(),
    mint = [0.41, 0.97, 0.77],
    gold = [1, 0.69, 0.28],
    ink = [0.026, 0.066, 0.096],
    white = [0.91, 0.97, 1];
  let buttons = [],
    key = '',
    visible = false,
    drag = null,
    status,
    top = 0.115,
    low = -0.09,
    pending = null;
  // Allocate once, including the largest edit page. No mesh creation in input callbacks.
  const backing = root.add('cube').color(ink);
  root.add('cube').move(0, 0.103, 0.006).scale(0.032, 0.002, 0.002).color(gold);
  const heading = label(root, ' ', [0, 0.076, 0.008], 0.009, white);
  status = label(root, ' ', [0, 0, 0.007], 0.0073, mint);
  const slots = Array.from({ length: 12 }, (_, i) => {
    const x = ((i % 3) - 1) * 0.117,
      y = 0.019 - Math.floor(i / 3) * 0.054;
    const part = root.add('cube').move(x, y, 0.009).scale(0.054, 0.023, 0.004);
    const text = label(root, ' ', [x, y, 0.015], 0.0086, white);
    return { x, y, part, text };
  });
  root.move(0, -100, 0);
  let feedback = '';
  const recenter = () => {
    const h = localHead(model);
    root
      .identity()
      .move(h.slice(12, 15))
      .turnY(Math.atan2(h[8], h[10]))
      .move(-0.295, -0.205, -0.46)
      .turnY(0.46)
      .turnX(-0.31);
  };
  function render(s) {
    if (!immersive()) {
      if (visible) {
        root.identity().move(0, -100, 0);
        pending = null;
        visible = false;
        drag = null;
        key = '';
      }
      return;
    }
    if (!visible) {
      recenter();
      visible = true;
    }
    const selected = s.selected,
      field = adjustKey(selected);
    const sig = [
      s.tool,
      s.menu,
      s.group,
      s.playing,
      selected?.id,
      s.mode,
      s.confirm,
      s.room,
      s.inspect,
      field && selected[field],
    ].join('/');
    if (key !== sig) {
      key = sig;

      const folded = s.menu === 'fold',
        run = s.playing ? ['rewind', 'Reset'] : ['launch', 'Run'];
      let title = PARTS[s.tool] || 'Select';
      let list = [
        ['select', 'Select'],
        ['parts', 'Parts'],
        run,
        ['undo', 'Undo'],
        ['work', 'Workshop'],
        ['launcher', 'Start ball'],
        ['table', 'Bring here'],
        ['clear', 'Clear'],
        ['fold', 'Hide'],
      ];
      if (s.menu === 'parts') {
        title = families[s.group] + '   ' + (s.group + 1) + '/4';
        list = [
          ['prev', '< Prev'],
          ['next', 'Next >'],
          run,
          ...groups[s.group].map((k) => [k, PARTS[k]]),
          ['back', 'Done'],
          ['fold', 'Hide'],
        ];
      } else if (s.menu === 'work') {
        title = 'Workshop';
        list = [
          ['machine', 'Example'],
          ['studio', s.room ? 'Go solo' : 'Join studio'],
          ['back', 'Done'],
        ];
      } else if (selected) {
        title = PARTS[selected.material];
        if (field)
          title +=
            ' / ' +
            field +
            ' ' +
            (selected[field] ?? { spacing: 0.09, pivot: 0, tilt: 0.22, width: 0.16, side: 1 }[field]).toFixed(
              2
            );
        list = [
          ['move', 'Move'],
          pathsForBend(selected) ? ['bend', 'Bend'] : ['select', 'Select'],
          run,
          ['ccw', 'Turn -'],
          ['cw', 'Turn +'],
          ['undo', 'Undo'],
          ...(field
            ? [
                ['less', 'Adjust -'],
                ['more', 'Adjust +'],
              ]
            : []),
          ...(selected.material === 'domino' ? [['reverse', 'Reverse']] : []),
          ...(selected.id === 'start'
            ? []
            : [
                ['copy', 'Copy'],
                ['delete', 'Delete'],
              ]),
          ['back', 'Done'],
        ];
      }
      if (folded) list = [['back', 'Tools'], ['undo', 'Undo'], run];
      if (s.playing) {
        list = [['inspect', 'Trace'], ['table', 'Bring here'], run];
        title = 'Playback';
      }
      const rows = Math.ceil(list.length / 3);
      low = 0.019 - 0.054 * (rows - 1) - 0.061;
      backing
        .identity()
        .move(0, (top + low) / 2, 0)
        .scale(0.183, (top - low) / 2, 0.004);
      heading.info(title);
      status
        .identity()
        .move(0, low + 0.019, 0.007)
        .scale(0.0073);
      buttons = slots.slice(0, list.length);
      slots.forEach((slot, i) => {
        const { part, text, x, y } = slot;
        slot.hot = false;
        if (!list[i]) {
          part.identity().move(0, -100, 0).scale(0.001);
          text.info(' ').identity().move(0, -100, 0).scale(0.001);
          return;
        }
        const [id, name] = list[i];
        const main = id === 'launch' || id === 'rewind';
        const active = id === s.tool || id === s.mode || (id === 'inspect' && s.inspect);
        slot.id = id;
        slot.base = main ? (s.playing ? gold : mint) : active ? [0.08, 0.39, 0.33] : [0.082, 0.165, 0.212];
        slot.ink = main ? ink : white;
        part.identity().move(x, y, 0.009).scale(0.054, 0.023, 0.004).color(slot.base);
        text
          .identity()
          .move(x, y, 0.015)
          .scale(Math.min(0.0098, 0.096 / name.length))
          .info(name)
          .color(slot.ink);
      });
    }
    const next = (s.confirm ? 'Press again / ' + s.confirm : s.feedback || ' ').slice(0, 44);
    if (next !== feedback) {
      feedback = next;
      status.info(next);
    }
  }
  function pathsForBend(s) {
    return s.points.length > 1;
  }
  function hit(hand) {
    if (!visible) return null;
    const inv = cg.mInverse(root.getMatrix()),
      touch = cg.mTransform(inv, handPoint(model, hand));
    const inside = (p) => Math.abs(p[0]) < 0.184 && p[1] >= low && p[1] <= top;
    let p;
    if (inside(touch) && Math.abs(touch[2] - 0.015) < 0.05) p = touch;
    else if (!window.handtracking) {
      const ray = handRay(model, hand);
      if (!ray) return null;
      const a = cg.mTransform(inv, ray.origin),
        b = cg.mTransform(inv, cg.add(ray.origin, ray.direction)),
        t = (0.015 - a[2]) / (b[2] - a[2]);
      if (!Number.isFinite(t) || t < 0) return null;
      p = cg.mix(a, b, t);
    }
    if (!p || !inside(p)) return null;
    if (p[1] > 0.049) return { grip: p };
    return buttons.find((b) => Math.abs(b.x - p[0]) < 0.056 && Math.abs(b.y - p[1]) < 0.025) || {};
  }
  return {
    render,
    recenter,
    press(hand) {
      const b = hit(hand);
      if (!b) return false;
      if (b.grip) {
        const grip = b.grip.slice(0, 3);
        drag = { hand, grip, start: handPoint(model, hand), anchor: cg.mTransform(root.getMatrix(), grip) };
        return true;
      }
      if (b.id && !pending) pending = b.id;
      return true;
    },
    drag(hand) {
      if (drag?.hand !== hand) return;
      // Rotate around the grabbed point, even when grabbed from a distance by ray.
      const anchor = cg.add(drag.anchor, cg.subtract(handPoint(model, hand), drag.start));
      const [x, y, z] = cg.subtract(localHead(model).slice(12, 15), anchor);
      const horizontal = Math.hypot(x, z);
      if (!Number.isFinite(horizontal + y) || horizontal < 0.05) return;
      root
        .identity()
        .move(anchor)
        .turnY(Math.atan2(x, z))
        .turnX(-Math.atan2(y, horizontal))
        .move(drag.grip.map((v) => -v));
    },
    release(hand) {
      if (drag?.hand === hand) drag = null;
    },
    update() {
      if (!visible) return;
      const a = hit('right'),
        b = hit('left');
      for (const k of buttons) {
        const hot = k === a || k === b;
        if (k.hot === hot) continue;
        k.hot = hot;
        k.part.color(hot ? [0.18, 0.43, 0.46] : k.base);
        k.text.color(hot ? gold : k.ink);
      }
      // The course calls inputEvents.update() before its animation error boundary.
      // Consume a captured command once inside the frame, never during picking.
      if (pending) {
        const id = pending;
        pending = null;
        action(id);
      }
    },
    dispose: () => model.remove(root),
  };
}
