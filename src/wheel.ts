// Quick chat, stickers and dances: hold T (a button on touch, d-pad down on a gamepad), point and let go.
// What is said goes out with G.send('say'), a dance with G.send('emote'); heard() shows it on every screen.
// Update runs right after input and before the player, so that the view holds still while the wheel is open (it eats
// look, fire and emote input).
// Careful: SAYS and STICKERS travel as numbers, so add only at the end of SAYS if old and new pages must understand
// each other.

import { downed } from './status/traits.ts';
import { pad as gamePad } from './input/state.ts';
import * as THREE from 'three';
import { EMOTES } from './anim.ts';
import { iconBody } from './icons.ts';
import { LISTS, danceKey } from './extras/list.ts';
import { paint } from './names.ts';

export const SAYS = [
  'Nice one',
  'Good game',
  'Thank you',
  'Oops',
  'My bad',
  'So close',
  'Over here',
  'Help me',
  'Banana time',
  'Nice hat',
  'Run',
  'One more',
];
const DANCES = ['wave', 'flex', 'laugh', 'flip', 'groove', 'twist', 'floss', 'disco'];
const INK = '#1c1230';
const svg = (s) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
// the banana, heart, crown and flame are those of src/icons.ts, twice as large
const sticker = (k, c = '#ffcb1f') => svg(`<g fill="${c}" transform="scale(2)">${iconBody(k)}</g>`);
const STICKERS = [
  sticker('banana'),
  sticker('heart', '#ee2f78'),
  svg(
    '<path d="M15 22l8-17c5 0 7 4 5 10l-1 4h12c4 0 5 5 2 7 2 2 1 6-2 7 1 3-1 5-3 5 0 3-2 5-6 5H19l-4-3z" fill="#ffd9a0"/><path d="M5 21h10v21H5z" fill="#2f6df6"/>',
  ),
  sticker('crown'),
  svg(
    '<path d="M9 43V21C9 11 16 5 24 5s15 6 15 16v22l-5-4-5 4-5-4-5 4-5-4z" fill="#fff"/><ellipse cx="18" cy="21" rx="3" ry="4" fill="#1c1230"/><ellipse cx="30" cy="21" rx="3" ry="4" fill="#1c1230"/><ellipse cx="24" cy="31" rx="4" ry="3" fill="#ee2f78"/>',
  ),
  sticker('flame', '#ff7a1e'),
  svg(
    '<circle cx="10" cy="22" r="7" fill="#a8623a"/><circle cx="38" cy="22" r="7" fill="#a8623a"/><circle cx="24" cy="25" r="18" fill="#a8623a"/><ellipse cx="24" cy="31" rx="13" ry="11" fill="#ffd9a0"/><path d="M13 20l7 3-7 3M35 20l-7 3 7 3" fill="none"/><path d="M16 31h16c-1 9-15 9-16 0z" fill="#7d1240"/>',
  ),
  svg(
    '<path d="M14 10H6c0 9 3 13 10 13M34 10h8c0 9-3 13-10 13" fill="none"/><path d="M13 6h22v13c0 8-5 13-11 13s-11-5-11-13z" fill="#ffcb1f"/><path d="M20 31h8v7h-8z" fill="#ffcb1f"/><path d="M13 38h22v6H13z" fill="#7c3df0"/>',
  ),
];
const ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/><circle cx="8" cy="10.500" r="1.400" fill="#1c1230"/><circle cx="12" cy="10.500" r="1.400" fill="#1c1230"/><circle cx="16" cy="10.500" r="1.400" fill="#1c1230"/></svg>';
const PAGES = ['Chat', 'Stickers', 'Dance'],
  LIFE = 3.4,
  GAP = 1.5;

let G, root, ring, dot, off, btn, lines;
let open = false,
  page = 0,
  pick = -1,
  cx = 0,
  cy = 0,
  by = '',
  nextAt = 0,
  padWas = false,
  padPage = false;
const spots = [],
  items = [],
  balloons = [],
  said = [];
const V = new THREE.Vector3(),
  O = new THREE.Vector3(),
  D = new THREE.Vector3();
const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};

export function init(g) {
  G = g;
  root = el('div');
  root.id = 'wheel';
  root.hidden = true;
  ring = el('div', 'wh-ring');
  const tabs = el('div', 'wh-tabs');
  PAGES.forEach((n, i) => {
    const b = el('button', 'btn wh-tab', n);
    b.type = 'button';
    b.dataset.snd = 'press';
    b.onclick = () => show(i);
    tabs.append(b);
  });
  dot = el('i', 'wh-dot');
  off = el('b', 'wh-off', 'Quick chat is off');
  root.append(ring, tabs, off, dot);
  btn = el('button', 'btn white wh-btn');
  btn.type = 'button';
  btn.hidden = true;
  btn.innerHTML = ICON;
  btn.setAttribute('aria-label', 'Quick chat');
  btn.onclick = () => (open ? close() : start('touch'));
  lines = el('ul', 'wh-lines');
  lines.setAttribute('aria-live', 'polite');
  const over = el('div', 'wh-over');
  for (let i = 0; i < 8; i++) {
    const e = el('div', 'wh-b');
    e.hidden = true;
    over.append(e);
    balloons.push({ e, id: null, t: 0, look: 0, seen: false });
  }
  document.body.append(over, lines, btn, root);
  // a tap beside the wheel closes it
  root.addEventListener('pointerdown', (e) => {
    if (e.target == root && by == 'touch') {
      close();
    }
  });

  addEventListener(
    'keydown',
    (e) => {
      if (e.code == 'KeyT') {
        if (
          !e.repeat &&
          !open &&
          G.canPlay() &&
          !e.ctrlKey &&
          !e.metaKey &&
          !/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)
        ) {
          start('key');
        }
      } else if (open && /^(Digit|Numpad)[123]$/.test(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        show(+e.code.slice(-1) - 1);
      } else if (open && e.code == 'Escape') {
        close();
      }
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.code == 'KeyT' && open && by == 'key') {
        release();
      }
    },
    true,
  );
  addEventListener('blur', () => close());
  addEventListener('mousemove', (e) => {
    if (!open || by == 'pad' || G.input?.locked) {
      return;
    }
    cx = e.clientX - innerWidth / 2;
    cy = e.clientY - innerHeight / 2;
  });
  addEventListener(
    'mousedown',
    (e) => {
      if (!open || by == 'touch' || (e.target as HTMLElement).closest?.('#wheel button')) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.button == 2) {
        show((page + 1) % 3);
      } else {
        release();
      }
    },
    true,
  );
  addEventListener(
    'wheel',
    (e) => {
      if (!open) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (Math.abs(e.deltaY) > 4) {
        show((page + (e.deltaY > 0 ? 1 : 2)) % 3);
      }
    },
    { capture: true, passive: false },
  );
  addEventListener('resize', () => {
    if (open) {
      place();
    }
  });
  G.on('say', heard);
  G.on('screen', () => close());
}

// ---------- the wheel ----------
const muted = () => G.save.data.set.chat === false;
function start(how) {
  by = how;
  open = true;
  cx = cy = 0;
  pick = -1;
  root.hidden = false;
  root.querySelector('.wh-tabs').hidden = muted();
  // say why there is only dancing
  off.hidden = !muted();
  show(page);
  G.audio?.ui?.('open');
}
function close() {
  if (!open) {
    return;
  }
  open = false;
  root.hidden = true;
}
function release() {
  if (pick >= 0) {
    send(pick);
  }
  close();
}
// the dance you bought comes first
// [name for the animation, words]: the second part only when it is not the name
const dances = (): string[][] => {
  const i = G.self()?.look?.dance,
    k = danceKey(i);
  return k ? [[k, String(LISTS.dance[i][0])], ...DANCES.map((d) => [d])] : DANCES.map((d) => [d]);
};
function show(n) {
  page = muted() ? 2 : n;
  pick = -1;
  const list = dances();
  const count = [SAYS.length, STICKERS.length, list.length][page];
  items.length = 0;
  for (let i = 0; i < count; i++) {
    const b = el('button', 'btn wh-item' + (page == 1 ? ' wh-sticker' : ''));
    b.type = 'button';
    b.dataset.snd = 'none';
    if (page == 1) {
      b.innerHTML = STICKERS[i];
    } else {
      b.textContent = page == 0 ? SAYS[i] : list[i][1] || list[i][0][0].toUpperCase() + list[i][0].slice(1);
    }
    b.onclick = () => {
      send(i);
      close();
    };
    items.push(b);
  }
  ring.replaceChildren(...items);
  root.querySelectorAll('.wh-tab').forEach((b, i) => b.setAttribute('aria-pressed', i == page));
  place();
}
// an oval in two halves, so that it fits a phone both ways round
function place() {
  const n = items.length,
    half = n / 2,
    step = Math.min(page == 1 ? 68 : 52, (innerHeight - 60) / half);
  spots.length = 0;
  items.forEach((b, i) => {
    const right = i < half,
      k = right ? i : n - 1 - i,
      y = (k - (half - 1) / 2) * step;
    const bulge = Math.sqrt(Math.max(0, 1 - (y / (half * step * 0.62)) ** 2));
    const x = (right ? 1 : -1) * ((page == 1 ? 72 : 54) + bulge * Math.max(0, Math.min(90, innerWidth / 2 - 199)));
    b.style.transform = `translate(${x}px,${y}px) translate(${right ? 0 : -100}%,-50%)`;
    b.style.setProperty('--i', k);
    spots.push({ x: x + (right ? 63 : -63), y });
  });
}
function send(i) {
  const p = G.self();
  if (!p || G.time < nextAt - GAP - 1) {
    nextAt = 0;
  }
  if (!p || G.time < nextAt) {
    return G.audio?.ui?.('error');
  }
  nextAt = G.time + GAP;
  G.audio?.ui?.('press');
  if (page == 2) {
    const k = dances()[i]?.[0],
      n = EMOTES.indexOf(k);
    if (k && p.alive && !downed(p) && !G.vehicles?.of?.(G.me)) {
      G.send('emote', { id: G.me, k: n < 0 ? k : n });
    }
    return;
  }
  G.send('say', { id: G.me, i: page ? SAYS.length + i : i });
}

// ---------- what somebody said ----------
function heard({ id, i }) {
  const p = G.players.get(id),
    n = SAYS.length + STICKERS.length;
  if (!p || !Number.isInteger(i) || i < 0 || i >= n || (id !== G.me && G.save.data.set.chat === false)) {
    return;
  }
  const sticker = i >= SAYS.length;
  const fill = (e) => {
    if (sticker) {
      const s = el('span', 'wh-pic');
      s.innerHTML = STICKERS[i - SAYS.length];
      e.append(s);
    } else {
      e.append(el('span', '', SAYS[i]));
    }
  };
  const li = el('li'),
    who = el('b', '', id === G.me ? 'You' : p.name);
  if (id !== G.me) {
    paint(who, p.look, '');
  }
  li.append(who);
  fill(li);
  lines.append(li);
  said.push({ e: li, t: 6 });
  if (said.length > 3) {
    said.shift().e.remove();
  }
  if (id === G.me) {
    return;
  }
  const b = balloons.find((q) => q.id === id) || balloons.find((q) => !q.id) || balloons[0];
  b.id = id;
  b.t = LIFE;
  b.look = 0;
  b.e.replaceChildren();
  b.e.classList.toggle('wh-big', sticker);
  fill(b.e);
  b.e.hidden = true;
  G.audio?.ui?.('equip');
}
// over the head, but never through a wall: that would give away who hides
function over(b, dt) {
  const p = G.players.get(b.id);
  if ((b.t -= dt) <= 0 || !p) {
    b.id = null;
    b.e.hidden = true;
    return;
  }
  // nor over somebody who hides in Horror: in a bush, in the corn, in a wardrobe
  const H = G.horror?.on && G.horror.s,
    hides = !!H && (!!H.hid[b.id] || H.in[b.id] != null);
  let on = p.alive && !G.screen && !hides && !G.powers?.hidden?.(p) && !!G.cam;
  if (on) {
    V.set(p.p.x, p.p.y + 3.7 * (p.scale || 1), p.p.z);
    if ((b.look -= dt) <= 0) {
      b.look = 0.2;
      O.copy(G.cam.position);
      D.copy(V).sub(O);
      const far = D.length();
      b.seen = far < 70 && !G.world?.ray?.(O, D.divideScalar(far || 1), far - 1);
    }
    V.project(G.cam);
    on = b.seen && V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1;
  }
  if (b.e.hidden == on) {
    b.e.hidden = !on;
  }
  if (on) {
    b.e.style.transform = `translate(${(((V.x + 1) / 2) * G.W).toFixed(1)}px,${(((1 - V.y) / 2) * G.H).toFixed(1)}px) translate(-50%,-100%)`;
  }
}

function pad(_I) {
  // the same pad the game listens to (input/setup.ts)
  const g = navigator.getGamepads?.()[gamePad.i];
  const held = !!g?.buttons[13].pressed,
    up = !!g?.buttons[12].pressed;
  if (held && !padWas && !open) {
    start('pad');
  }
  if (!held && padWas && open && by == 'pad') {
    release();
  }
  padWas = held;
  if (open && by == 'pad') {
    if (up && !padPage) {
      show((page + 1) % 3);
    }
    const x = g?.axes[2] || 0,
      y = g?.axes[3] || 0;
    if (Math.hypot(x, y) > 0.4) {
      cx = x * 130;
      cy = y * 130;
    }
  }
  padPage = up;
}

// runs right after input and before the player, so the view holds still while the wheel is open
export function update(G, dt) {
  const I = G.input,
    raw = G.raw || dt,
    can = G.canPlay();
  const touch = !!I?.touch && can;
  if (btn.hidden == touch) {
    btn.hidden = !touch;
  }
  if (open && !can) {
    close();
  }
  if (I?.pad && can) {
    pad(I);
  }
  if (open && I) {
    if (I.locked && by == 'key') {
      const s = G.save.data.set,
        k = 450 / (s.sens || 1);
      cx += I.lookX * k;
      cy -= I.lookY * k * (s.invert ? -1 : 1);
      const far = Math.hypot(cx, cy);
      if (far > 150) {
        cx *= 150 / far;
        cy *= 150 / far;
      }
    }
    I.lookX = I.lookY = 0;
    I.fire = I.fireHit = I.alt = I.altHit = I.emote = I.emoteHit = false;
    let best = -1,
      bd = 1e9;
    if (by != 'touch' && Math.hypot(cx, cy) > 28) {
      spots.forEach((s, i) => {
        const d = Math.hypot(s.x - cx, s.y - cy);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
    }
    if (best != pick) {
      items[pick]?.classList.remove('wh-on');
      items[(pick = best)]?.classList.add('wh-on');
      if (best >= 0) {
        G.audio?.ui?.('hover');
      }
    }
    // not before it was moved: in the middle it lay on the tabs
    dot.hidden = by == 'touch' || (!cx && !cy);
    dot.style.transform = `translate(${cx.toFixed(0)}px,${cy.toFixed(0)}px)`;
  }
  for (const b of balloons) {
    if (b.id) {
      over(b, raw);
    }
  }
  for (let i = said.length - 1; i >= 0; i--) {
    if ((said[i].t -= raw) <= 0) {
      said[i].e.remove();
      said.splice(i, 1);
    }
  }
  if (lines.hidden != !!G.screen) {
    lines.hidden = !!G.screen;
  }
}

export function reset() {
  close();
  nextAt = 0;
  for (const b of balloons) {
    b.id = null;
    b.e.hidden = true;
  }
  for (const s of said) {
    s.e.remove();
  }
  said.length = 0;
  if (G.mode == 'menu') {
    btn.hidden = true;
  }
}
