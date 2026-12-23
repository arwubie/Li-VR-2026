import { PARTS } from './goldberg-machine.mjs';
import { levels } from './goldberg-room.mjs';
// Shared navigation. Keep the text sent to Clay labels ASCII.
function sheet(s, xr) {
  const join = [
    xr ? 'studio' : 'join',
    s.room ? (xr ? 'Go solo' : 'Leave room') : xr ? 'Join studio' : 'Join room',
  ];
  const hint = ['hint', 'Guide', s.guide];
  if (s.menu === 'work')
    return [
      'Workshop',
      [
        ['levels', 'Challenges'],
        ['sandbox', 'Sandbox', !s.level],
        ['machine', 'Example'],
        ['showcase', 'Parts demo', false, !!s.room],
        ...(!s.room && !s.level
          ? [
              ['save', 'Save'],
              ['load', 'Load'],
            ]
          : []),
        ['room', 'Room'],
      ],
    ];
  if (s.menu === 'levels')
    return [
      'Challenges',
      [
        ...Object.entries(levels).map(([id, l], i) => [
          id,
          i + 1 + ' ' + l.name + (s.best[id] ? ' ' + s.best[id] + '*' : ''),
          s.level === id,
        ]),
        ['answers', 'Reference answers'],
      ],
    ];
  if (s.menu === 'answers')
    return ['Reference answers', Object.entries(levels).map(([id, level]) => ['answer-' + id, level.name])];
  if (s.menu === 'room') return ['Room', [join]];
  if (s.menu === 'save' || s.menu === 'load')
    return [
      s.menu === 'save' ? 'Save sandbox' : 'Load sandbox',
      [
        ...s.slots.map((n, i) => [
          'slot' + i,
          i + 1 + ' / ' + (n == null ? 'Empty' : n + ' parts'),
          false,
          s.menu === 'load' && n == null,
        ]),
      ],
    ];
  if (s.menu === 'tools')
    return [
      'Tools',
      [
        ['free', 'Free', s.lock === 'free'],
        ['vertical', 'Vertical', s.lock === 'vertical'],
        ['horizontal', 'Horizontal', s.lock === 'horizontal'],
        ['snap', 'Snap', s.snap],
        ['predict', 'Predict', s.predict],
        ...(s.level ? [hint] : []),
        ...(xr ? [['table', 'Bring here']] : []),
      ],
    ];
  if (s.menu === 'parts' && s.level)
    return [
      levels[s.level].name,
      [...Object.entries(s.stock).map(([k, n]) => [k, PARTS[k] + ' x' + n, s.tool === k, n === 0]), hint],
    ];
  return null;
}
const families = ['Guide', 'Trigger', 'Transfer', 'Finish'];
// Keep old part IDs readable in saved builds without offering them in the palette.
export const groups = [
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
  back: 'M19 12H5M11 6L5 12L11 18',
  select: 'M5 3L20 12L13 14L10 21Z',
  parts: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  undo: 'M8 5L3 10L8 15M4 10H14Q21 10 20 16Q19 20 14 20',
  launch: 'M6 4L20 12L6 20Z',
  rewind: 'M4 4V10H10M5 9A8 8 0 1 1 5 16',
  ...Object.fromEntries(Object.keys(PARTS).map((k, i) => [k, icons[i]])),
};
const button = (key, text, active = false, disabled = false) =>
  `<button ${disabled ? 'disabled' : ''} ${
    key === 'back' ? 'aria-label="Back" title="Back"' : ''
  } data-action="${key}" aria-pressed="${active}">${
    glyph[key] ? `<svg viewBox="0 0 24 24"><path d="${glyph[key]}"/></svg>` : ''
  }${text}</button>`;
const css = `
:host{position:fixed;inset:0;z-index:7;pointer-events:none;color:#fff2de;font:14px/1.4 -apple-system,BlinkMacSystemFont,Arial,sans-serif;--accent:#f5c681;--bg:#171b20;--button:#282b30}
*{box-sizing:border-box}nav,aside,section,footer,article{display:flex;align-items:center;gap:5px;pointer-events:auto}nav,aside,article{background:var(--bg);border:1px solid #393737;border-radius:12px;padding:7px}
header{position:absolute;top:22px;left:24px;display:flex;align-items:center;gap:12px}strong{font-size:18px;letter-spacing:-.5px}em{font:600 11px monospace;letter-spacing:1px;color:var(--accent);font-style:normal}
aside{max-width:92vw}footer{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);flex-direction:column;gap:10px;max-width:97vw}
section{position:absolute;left:24px;top:82px;flex-direction:column;align-items:flex-start}header button{pointer-events:auto}
button{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:var(--button);border:1px solid transparent;color:inherit;border-radius:7px;font:inherit;font-weight:550;padding:0 14px;min-height:43px;white-space:nowrap;cursor:pointer}
button:disabled{opacity:.38;cursor:default}button:not(:disabled):hover,button:focus-visible{border-color:var(--accent);background:#3b3733}button[aria-pressed=true],button[data-action=launch],button[data-action=rewind]{background:#493923;color:#fff2de}button[data-action=launch],button[data-action=rewind]{padding:0 23px}
svg{height:19px;width:19px;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}
output{background:var(--bg);color:#fff2de;border-radius:7px;padding:7px 15px;text-align:center;font-size:13px;pointer-events:none}
aside{flex-direction:column;padding:12px;gap:10px}aside div{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}aside .cards button{min-width:104px;min-height:60px;flex-direction:column}aside .pane-heading{align-self:stretch;justify-content:flex-start;align-items:center}button[data-action=back]{min-width:38px;min-height:34px;padding:0 8px}aside .cards svg{color:var(--accent)}article{flex-wrap:wrap;justify-content:center}input{accent-color:var(--accent);width:140px}small{color:inherit;padding:0 7px}.back{position:absolute;right:20px;bottom:20px;pointer-events:auto}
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
      state.extra,
    ]);
    if (prev === signature) return;
    prev = signature;
    const back = b('back', '');
    const param = adjustKey(selected);
    const properties = selected
      ? `<article>${back}<small>${PARTS[selected.material]}</small>${b('move', 'Move', mode === 'move')}${b(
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
      panel = `<aside><div class="pane-heading">${back}<small>Parts</small></div><div>${families
        .map((x, i) => b('family' + i, x, group === i))
        .join('')}</div><div class="cards">${groups[group]
        .map((k) => b(k, PARTS[k], k === tool))
        .join('')}</div></aside>`;
    const page = sheet(state, false);
    if (page)
      panel =
        '<aside><div class="pane-heading">' +
        back +
        '<small>' +
        page[0] +
        '</small></div><div class="cards">' +
        page[1].map((item) => b(...item)).join('') +
        '</div></aside>';
    if (menu === 'view')
      panel =
        '<article>' +
        back +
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
    <header><strong>Chainworks</strong><em>${
      state.showcase ? 'PARTS DEMO' : room ? room + ' / ' + peers : 'SOLO'
    }</em>${
          state.showcase
            ? b('exitShowcase', 'Exit demo')
            : b('work', 'Workshop', ['work', 'room', 'levels', 'answers', 'save', 'load'].includes(menu))
        }${state.showcase ? '' : b('present', 'Present')}</header>
    ${
      playing || state.showcase
        ? ''
        : '<section>' +
          b('view', view + ' view', menu === 'view') +
          b('tools', 'Tools', menu === 'tools') +
          (!state.level ? b('launcher', 'Set launcher', tool === 'launcher') : '') +
          b('clear', 'Clear') +
          '</section>'
    }
    <footer>${
      state.result
        ? '<article><strong>' +
          ((state.result.won ? 'Level complete ' : 'Try again ') + '★'.repeat(state.result.stars)) +
          '</strong> ' +
          state.result.message +
          (state.result.won && state.host
            ? b('nextLevel', state.level === 'double' ? 'Sandbox' : 'Next level')
            : '') +
          '</article>'
        : playing
        ? ''
        : panel || properties
    }<output class="hint"></output><nav>
    ${
      state.showcase
        ? menu === 'parts'
          ? b('demoReplay', 'Replay', false, !state.demoPart)
          : b('parts', 'Parts')
        : playing
        ? b('inspect', 'Trace', inspect) + b('rewind', 'Reset')
        : b('select', 'Select', tool === 'select') +
          b('parts', 'Parts', menu === 'parts') +
          b('active', name, tool !== 'select') +
          b('undo', 'Undo') +
          b('launch', state.runLabel, state.voted)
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
    brass = [1, 0.76, 0.45],
    charcoal = [0.029, 0.027, 0.025],
    outline = [0.52, 0.45, 0.37],
    muted = [0.35, 0.31, 0.27],
    cream = [1, 0.94, 0.84];
  // Give the ink a tiny depth offset from the shared surface to avoid z-fighting.
  const outlineZ = 0.0006,
    labelZ = 0.0012;
  let buttons = [],
    key = '',
    visible = false,
    drag = null,
    status,
    top = 0.115,
    low = -0.09,
    pending = null;
  // Allocate once, including the largest edit page. No mesh creation in input callbacks.
  const backing = root.add('square').color(charcoal).dull();
  root.add('square').move(0, 0.103, outlineZ).scale(0.032, 0.001, 1).color(outline).dull();
  // Clay's fixed-width font stores dark glyphs on an opaque white atlas.
  const lettering = (x, y, size) =>
    label(root, ' ', [x, y, labelZ], size, cream).dull().flag('uTransparentTexture');
  const heading = lettering(0, 0.076, 0.009);
  status = lettering(0, 0, 0.0073);
  function makeOutline(halfWidth, halfHeight) {
    const frame = root.add().dull();
    const halfStroke = 0.00045;
    for (const side of [-1, 1]) {
      frame
        .add('square')
        .move(0, side * (halfHeight - halfStroke), 0)
        .scale(halfWidth, halfStroke, 1);
      frame
        .add('square')
        .move(side * (halfWidth - halfStroke), 0, 0)
        .scale(halfStroke, halfHeight - 2 * halfStroke, 1);
    }
    return frame;
  }
  const back = {
    id: 'back',
    x: -0.145,
    y: 0.076,
    frame: makeOutline(0.025, 0.017),
    text: lettering(0, 0, 0.009),
    edge: outline,
  };
  let canGoBack = false;
  const slots = Array.from({ length: 12 }, (_, i) => {
    const x = ((i % 3) - 1) * 0.117,
      y = 0.019 - Math.floor(i / 3) * 0.054;
    const frame = makeOutline(0.054, 0.023);
    const text = lettering(x, y, 0.0086);
    return { x, y, frame, text };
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
      s.extra,
      field && selected[field],
    ].join('/');
    if (key !== sig) {
      key = sig;

      const folded = s.menu === 'fold',
        run = s.playing ? ['rewind', 'Reset'] : ['launch', s.runLabel, s.voted];
      let title = PARTS[s.tool] || 'Select';
      if (s.level) title = levels[s.level].name + ' / ' + title;
      let list = [
        ['select', 'Select'],
        ['parts', 'Parts'],
        run,
        ['undo', 'Undo'],
        ['tools', 'Tools'],
        ['clear', 'Clear'],
        ['work', 'Workshop'],
        ...(!s.level ? [['launcher', 'Set launcher']] : []),
        ['fold', 'Hide'],
      ];
      const page = sheet(s, true);
      if (page) [title, list] = page;
      else if (s.menu === 'parts') {
        title = families[s.group] + '   ' + (s.group + 1) + '/4';
        list = [
          ['prev', '< Prev'],
          ['next', 'Next >'],
          run,
          ...groups[s.group].map((k) => [k, PARTS[k]]),
          ['fold', 'Hide'],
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
        ];
      }
      if (folded) list = [['back', 'Tools'], ['undo', 'Undo'], run];
      if (s.showcase) {
        title = s.menu === 'parts' ? families[s.group] + ' / Parts demo' : 'Parts demo';
        list =
          s.menu === 'parts'
            ? [
                ['prev', '< Prev'],
                ['next', 'Next >'],
                ['demoReplay', 'Replay', false, !s.demoPart],
                ...groups[s.group].map((id) => [id, PARTS[id], id === s.demoPart]),
                ['exitShowcase', 'Exit demo'],
              ]
            : [
                ['parts', 'Parts'],
                ['exitShowcase', 'Exit demo'],
              ];
      }
      if (s.playing) {
        list = [['inspect', 'Trace'], ['table', 'Bring here'], run];
        title = 'Playback';
        if (s.result) {
          title = (s.result.won ? 'Level complete  ' : 'Try again  ') + '* '.repeat(s.result.stars);
          if (s.result.won && s.host)
            list[1] = ['nextLevel', s.level === 'double' ? 'Sandbox' : 'Next level'];
        }
      }
      const rows = Math.ceil(list.length / 3);
      low = 0.019 - 0.054 * (rows - 1) - 0.061;
      canGoBack = !s.showcase && !s.playing && !folded && !!(s.menu || selected);
      back.hot = false;
      if (canGoBack) {
        back.frame.identity().move(back.x, back.y, outlineZ).color(back.edge);
        back.text.identity().move(back.x, back.y, labelZ).scale(0.009).info('<-');
      } else {
        back.frame.identity().move(0, -100, 0);
        back.text.info(' ').identity().move(0, -100, 0);
      }
      backing
        .identity()
        .move(0, (top + low) / 2, 0)
        .scale(0.183, (top - low) / 2, 1);
      heading
        .identity()
        .move(canGoBack ? 0.024 : 0, 0.076, labelZ)
        .scale(Math.min(0.009, (canGoBack ? 0.22 : 0.27) / title.length))
        .info(title);
      status
        .identity()
        .move(0, low + 0.019, labelZ)
        .scale(0.0073);
      buttons = slots.slice(0, list.length);
      if (canGoBack) buttons.push(back);
      slots.forEach((slot, i) => {
        const { frame, text, x, y } = slot;
        slot.hot = false;
        if (!list[i]) {
          frame.identity().move(0, -100, 0);
          text.info(' ').identity().move(0, -100, 0).scale(0.001);
          return;
        }
        const [id, name, on, disabled] = list[i];
        const main = id === 'launch' || id === 'rewind';
        const active = on || id === s.tool || id === s.mode || (id === 'inspect' && s.inspect);
        slot.id = disabled ? null : id;
        slot.edge = disabled ? muted : main || active ? brass : outline;
        frame.identity().move(x, y, outlineZ).color(slot.edge);
        text
          .identity()
          .move(x, y, labelZ)
          .scale(Math.min(0.0098, 0.096 / name.length))
          .info(name)
          .color(disabled ? outline : cream);
      });
    }
    const next = (s.confirm ? 'Press again / ' + s.confirm : s.feedback || ' ').slice(0, 44);
    if (next !== feedback) {
      feedback = next;
      status
        .identity()
        .move(0, low + 0.019, labelZ)
        .scale(Math.min(0.0073, 0.29 / next.length))
        .info(next);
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
    if (inside(touch) && Math.abs(touch[2] - labelZ) < 0.05) p = touch;
    else if (!window.handtracking) {
      const ray = handRay(model, hand);
      if (!ray) return null;
      const a = cg.mTransform(inv, ray.origin),
        b = cg.mTransform(inv, cg.add(ray.origin, ray.direction)),
        t = (labelZ - a[2]) / (b[2] - a[2]);
      if (!Number.isFinite(t) || t < 0) return null;
      p = cg.mix(a, b, t);
    }
    if (!p || !inside(p)) return null;
    if (canGoBack && Math.abs(p[0] - back.x) < 0.029 && Math.abs(p[1] - back.y) < 0.021) return back;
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
        const hot = !!k.id && (k === a || k === b);
        if (k.hot === hot) continue;
        k.hot = hot;
        k.frame.color(hot ? cream : k.edge);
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
