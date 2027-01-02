// Decorating: a camera from above, a tray of things, and moving them on a grid with mouse or finger.
import * as THREE from 'three';
import { G, V, clamp, GUNS, WEAPONS, SKINS, SHELF, FITS, CHARS, skinOf } from '../core.ts';
import { owns, wallet } from '../road.ts';
import { RANKS } from '../ranks.ts';
import { badge } from '../career.ts';
import { badge as medal } from '../mastery.ts';
import { levelOf as mastery } from '../skins/i.gold.ts';
import { pic } from '../locker.ts';
import { tile } from '../maps/den.ts';
import { ITEMS, WALLS, FLOORS as FLOORINGS, MOST, priceOf } from './items.ts';
import { sure } from '../pop.ts';
import { make, free, coreGun } from './models.ts';
import * as room from './room.ts';
import { icon } from '../icons.ts';

const PI = Math.PI;
const MOVE = {
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
const svg = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  turn: svg('<path d="M20 12a8 8 0 1 1-3-6.3M20 3v5h-5"/>'),
  left: svg('<path d="M4 12a8 8 0 1 0 3-6.300M4 3v5h5"/>'),
  bin: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  tick: icon('tick', ''),
  x: icon('cross', ''),
  up: svg('<path d="M4 20h5v-5h5v-5h6V5"/>'),
  lock: icon('lock', ''),
};
const NANA = icon('banana', 'dn-nana');
const TABS = ['Furniture', 'Trophies', 'Walls', 'Floors'];

let sec = null,
  list = null,
  tools = null,
  count = null,
  purse = null,
  upBtn = null,
  invite = null;
let settled = false,
  tab = 0,
  choosing = -1,
  open_ = false,
  level = 0,
  yaw = 0,
  dist = 20;
// what is in the hand: a new piece, or the place in the list of the one picked
let hand = null,
  sel = -1,
  ghost = null,
  mark = null,
  drag = null;
// eye: where this camera is. The player's own camera is set again every frame, so G.cam cannot remember it
const keysDown = new Set<string>(),
  eye = V(),
  aim = V(-4, 0, 0),
  ray = new THREE.Raycaster(),
  ptr = new THREE.Vector2(),
  hit = V(),
  plane = new THREE.Plane(V(0, 1, 0), 0);

const el = (tag, cls?, text?) => {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (text != null) {
    e.textContent = text;
  }
  return e;
};
const btn = (cls, html, label, snd, f) => {
  const b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.innerHTML = html;
  b.dataset.snd = snd;
  if (label) {
    b.setAttribute('aria-label', label);
    b.dataset.tip = label;
  }
  b.onclick = f;
  return b;
};
const sound = (n) => G.audio?.ui?.(n);

export function init() {
  mark = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: '#4be1ff', transparent: true, opacity: 0.4, depthWrite: false }),
  );
  mark.visible = false;
  G.scene.add(mark);
}
function buildUi() {
  sec = el('section', 'screen dn-edit');
  sec.dataset.s = 'den';
  sec.hidden = true;
  const top = el('div', 'dn-top'),
    foot = el('div', 'dn-foot');
  upBtn = btn('ink sq', ICON.up, 'Upstairs or downstairs', 'press', () => {
    level ^= 1;
    aim.set(-4, level * 5, level ? -7 : 0);
    upBtn.setAttribute('aria-pressed', !!level);
  });
  count = el('span', 'dn-chip');
  purse = el('span', 'dn-chip dn-purse');
  invite = btn('cyan dn-invite', '', '', 'start', share);
  invite.dataset.tip = 'Get a link for friends';
  top.append(
    upBtn,
    btn('ink sq', ICON.left, 'Look from the left (Q)', 'press', () => {
      yaw -= PI / 4;
    }),
    btn('ink sq', ICON.turn, 'Look from the right (E)', 'press', () => {
      yaw += PI / 4;
    }),
    count,
    el('i'),
    purse,
    invite,
    btn('yel', 'Done', '', 'back', () => G.setScreen(null)),
  );
  tools = el('div', 'dn-tools');
  tools.append(
    btn('ink sq', ICON.turn + '<kbd>Y</kbd>', 'Turn (R)', 'press', turn),
    btn('pink sq', ICON.bin, 'Take away (Del)', 'back', remove),
    btn('ink sq', ICON.tick + '<kbd>X</kbd>', 'Put down', 'equip', () => {
      if (hand) {
        put();
      } else {
        drop();
        sel = -1;
        settle();
      }
    }),
  );
  tools.hidden = true;
  const tabs = el('div', 'dn-tabs');
  TABS.forEach((n, i) =>
    tabs.append(
      btn('ink', n, '', 'press', () => {
        tab = i;
        choosing = -1;
        fill();
      }),
    ),
  );
  list = el('div', 'dn-list');
  foot.append(tools, tabs, list);
  sec.append(top, foot);
  document.getElementById('menu').append(sec);
  sec.addEventListener('pointerdown', down);
  sec.addEventListener('pointermove', moved);
  sec.addEventListener('pointerup', up);
  sec.addEventListener('pointercancel', () => {
    drag = null;
    settle();
  });
  sec.addEventListener(
    'wheel',
    (e) => {
      if (e.target === sec) {
        e.preventDefault();
        dist = clamp(dist + Math.sign(e.deltaY) * 2, 9, 36);
      }
    },
    { passive: false },
  );
  sec.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (hand || sel >= 0) {
      turn();
    }
  });
  // a gamepad: the sticks move the view and what is held, X picks up and puts down in the middle, Y turns
  G.on('padkey', ({ i }) => {
    if (G.screen != 'den') {
      return;
    }
    if (i == 3) {
      turn();
    } else if (i == 2) {
      grab();
    }
  });
  addEventListener('keydown', (e) => {
    // the made up keys of a pad are for the buttons (js/ui.js)
    if (!e.isTrusted || G.screen != 'den' || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    if (e.code == 'KeyR') {
      turn();
    } else if (e.code == 'Delete' || e.code == 'Backspace') {
      remove();
    } else if (e.code == 'KeyQ') {
      yaw -= PI / 4;
    } else if (e.code == 'KeyE') {
      yaw += PI / 4;
    } else if (MOVE[e.code]) {
      e.preventDefault();
      keysDown.add(e.code);
    }
  });
  addEventListener('keyup', (e) => keysDown.delete(e.code));
  addEventListener('blur', () => keysDown.clear());
}

async function share() {
  if (G.online) {
    try {
      await navigator.clipboard.writeText(G.net.link);
      G.ui?.toast?.('Link copied');
      invite.textContent = 'Copied';
      setTimeout(() => {
        invite.textContent = '';
      }, 1200);
    } catch {
      sound('error');
    }
    return;
  }
  G.net?.host?.(false, 'den');
}

export function open() {
  if (!G.den.on || !G.den.mine || !room.theMap()) {
    return;
  }
  if (!sec) {
    buildUi();
  }
  const me = G.self();
  level = me && me.p.y > 3.5 && me.p.z < -3 ? 1 : 0;
  if (me) {
    aim.set(clamp(me.p.x, -11, 13), level * 5, clamp(me.p.z, -9, 13));
  }
  upBtn.setAttribute('aria-pressed', !!level);
  choosing = -1;
  settled = false;
  keysDown.clear();
  open_ = true;
  fill();
  settle();
  G.setScreen('den');
}
export function closed() {
  if (!open_) {
    return;
  }
  open_ = false;
  drag = null;
  letGo();
  sel = -1;
  mark.visible = false;
  const m = room.theMap();
  if (m) {
    for (const f of m.faces) {
      f.g.visible = true;
    }
    m.loft.visible = m.canopy.visible = true;
  }
  for (const o of room.objs) {
    o.visible = true;
  }
}
export function back() {
  if (choosing >= 0) {
    choosing = -1;
    fill();
  } else if (hand || sel >= 0) {
    drag = null;
    letGo();
    sel = -1;
    settle();
  } else {
    G.setScreen(null);
  }
}
// the layout was rebuilt
export function changed() {
  if (sel >= room.objs.length) {
    sel = -1;
  }
  if (open_) {
    settle();
  }
}

// ---------- the tray ----------
const pictures = new Map<number, HTMLCanvasElement>(),
  queue: number[] = [];
function card(inner, name, sub, f, on?) {
  const b = btn('dn-card', '', '', 'press', f);
  const face = el('span', 'dn-face');
  face.append(inner);
  b.append(face, el('b', '', name));
  if (sub) {
    const s = el('small');
    s.innerHTML = sub;
    b.append(s);
  }
  if (on) {
    b.setAttribute('aria-pressed', 'true');
  }
  return b;
}
const drawing = (html) => {
  const s = el('span');
  s.innerHTML = html;
  return s.firstChild;
};
const price = (n) => (n ? NANA + n : '');
function thumb(i) {
  let c = pictures.get(i);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    pictures.set(i, c);
    queue.push(i);
  }
  return c;
}

// buying asks first
async function pay(i, b, name) {
  if (G.den.has(i)) {
    return true;
  }
  if (wallet() < priceOf(i)) {
    sound('error');
    G.ui?.toast?.(`Need ${priceOf(i) - wallet()} more bananas`, '#ff8fb8');
    return false;
  }
  if (!(await sure(b, { title: `Buy ${name}?`, text: `${priceOf(i)} bananas`, yes: 'Buy' }))) {
    return false;
  }
  if (G.screen != 'den' || !G.den.buy(i)) {
    return false;
  }
  b.focus({ preventScroll: true });
  sound('equip');
  return true;
}
function fill() {
  const lay = G.den.lay,
    at = list.scrollLeft,
    kept = [...list.children].indexOf(document.activeElement);
  [...sec.querySelector('.dn-tabs').children].forEach((b, i) => b.setAttribute('aria-pressed', i == tab));
  list.replaceChildren();
  if (choosing >= 0) {
    choices();
    return;
  }
  if (tab < 2) {
    ITEMS.forEach((it, i) => {
      if ((it.cat == 'trophy') != (tab == 1)) {
        return;
      }
      const locked = G.den.locked(i),
        has = !locked && G.den.has(i);
      const rank = it.rank ? RANKS[it.rank].name : '';
      const why = it.wins ? `${it.wins} ${it.wins > 1 ? 'wins' : 'win'}` : rank;
      const cost = has ? '' : price(it.cost);
      const b = card(thumb(i), it.n, locked ? ICON.lock + why : cost, async () => {
        // the card says what it takes
        if (locked) {
          sound('error');
          return;
        }
        if (!(await pay(i, b, it.n))) {
          return;
        }
        if (it.pick) {
          choosing = i;
          fill();
        } else {
          take(i, 0, 0);
          if (!has) {
            fill();
          }
        }
      });
      if (locked) {
        b.classList.add('dn-locked');
      }
      list.append(b);
    });
  } else {
    const walls = tab == 2,
      styles = walls ? WALLS : FLOORINGS;
    styles.forEach(([name, cost], n) => {
      const id = (walls ? 1000 : 1100) + n,
        img = el('canvas');
      img.width = img.height = 128;
      img.getContext('2d').drawImage(tile(walls ? 'wall' : 'floor', n).image, 0, 0);
      const b = card(
        img,
        name,
        G.den.has(id) ? '' : price(cost),
        async () => {
          if (!(await pay(id, b, `${name} ${walls ? 'walls' : 'floor'}`))) {
            return;
          }
          G.den.change({ ...G.den.lay, [walls ? 'w' : 'f']: n });
          fill();
        },
        lay[walls ? 'w' : 'f'] == n,
      );
      list.append(b);
    });
  }
  list.scrollLeft = at;
  list.children[kept]?.focus({ preventScroll: true });
}
// which skin, gun, medal, badge or monke
function choices() {
  const i = choosing,
    kind = ITEMS[i].pick,
    d = G.save.data,
    add = (inner, name, a, b) =>
      list.append(
        card(inner, name, '', () => {
          choosing = -1;
          fill();
          take(i, a, b);
        }),
      );
  list.append(
    btn('ink sq dn-x', ICON.x, 'Back', 'back', () => {
      choosing = -1;
      fill();
    }),
  );
  if (kind == 'skin') {
    for (const s of SHELF) {
      if (s == 0 || owns('skin', s)) {
        add(pic(`gun:${coreGun(s)}:${s}`, 96), SKINS[s][0], s, 0);
      }
    }
  }
  if (kind == 'gun') {
    for (const k of GUNS) {
      if (owns('gun', k)) {
        const s = skinOf(d, k);
        add(pic(`gun:${k}:${s}`, 96), WEAPONS[k].n, GUNS.indexOf(k), s);
      }
    }
  }
  if (kind == 'medal') {
    for (const k of GUNS) {
      const l = mastery(d, k);
      if (l > 0) {
        add(drawing(medal(l)), WEAPONS[k].n, GUNS.indexOf(k), l);
      }
    }
  }
  if (kind == 'badge') {
    for (let r = 0; r <= clamp(d.rank?.best | 0, 0, RANKS.length - 1); r++) {
      add(drawing(badge(r, 0, d.rank?.pr | 0)), RANKS[r].name, r, d.rank?.pr | 0);
    }
  }
  if (kind == 'monke') {
    FITS.forEach((f, n) => {
      if (n == 0 || owns('avatar', n)) {
        add(pic(`fit:${n}:${d.char}`, 96), f[0], n, clamp(d.char, 0, CHARS.length - 1));
      }
    });
  }
  if (list.children.length == 1) {
    list.append(el('p', 'dn-none', 'Earn a gun medal first'));
  }
  list.scrollLeft = 0;
}

// ---------- the hand ----------
const pieceNow = () => hand || (sel >= 0 ? G.den.lay.p[sel] : null);
function letGo() {
  if (ghost) {
    room.group.remove(ghost);
    free(ghost);
    ghost = null;
  }
  hand = null;
}
// a new piece into the hand, in the middle of what you look at
function take(i, a, b) {
  letGo();
  sel = -1;
  if (G.den.lay.p.length >= MOST || (ITEMS[i].max && G.den.lay.p.filter((p) => p[0] == i).length >= ITEMS[i].max)) {
    G.ui?.toast?.('No room for more');
    sound('error');
    return;
  }
  const it = ITEMS[i],
    p = [i, Math.round(aim.x * 2), Math.round(aim.z * 2), level * 10, 0, a, b];
  if (it.at == 'hang') {
    hangAt(p);
  }
  if (it.at == 'wall') {
    // on the nearest wall that looks this way
    ptr.set(0, 0.15);
    ray.setFromCamera(ptr, G.cam);
    if (!place(p)) {
      p[1] = -8;
      p[2] = -20;
      p[3] = level ? 14 : 6;
      p[4] = 0;
    }
  } else if (!fits(p, -1)) {
    // the closest free spot
    const x = p[1],
      z = p[2];
    seek: for (let r = 1; r < 16; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) != r) {
            continue;
          }
          p[1] = x + dx;
          p[2] = z + dz;
          if (it.at == 'hang') {
            hangAt(p);
          }
          if (fits(p, -1)) {
            break seek;
          }
          p[1] = x;
          p[2] = z;
        }
      }
    }
  }
  hand = p;
  ghost = make(i, a, b);
  room.group.add(ghost);
  settle();
}
function put() {
  if (!hand) {
    return;
  }
  // the pink mark says it does not fit
  if (!fits(hand, -1)) {
    sound('error');
    return;
  }
  const p = [...hand];
  letGo();
  sel = G.den.lay.p.length;
  G.den.change({ ...G.den.lay, p: [...G.den.lay.p, p] });
  sound('equip');
  settle();
}
function change(i, p) {
  const l = G.den.lay.p.slice();
  l[i] = p;
  G.den.change({ ...G.den.lay, p: l });
}
function turn() {
  const p = pieceNow();
  if (!p) {
    return;
  }
  if (ITEMS[p[0]].at == 'wall') {
    sound('error');
    return;
  }
  const q = [...p];
  q[4] = (p[4] + 1) % 8;
  if (hand) {
    hand = q;
  } else if (fits(q, sel)) {
    change(sel, q);
  } else {
    // skip the turns that do not fit
    for (let n = 2; n < 8; n++) {
      q[4] = (p[4] + n) % 8;
      if (fits(q, sel)) {
        change(sel, q);
        break;
      }
    }
  }
  sound('press');
  settle();
}
function remove() {
  drag = null;
  if (hand) {
    letGo();
  } else if (sel >= 0) {
    const i = sel;
    sel = -1;
    G.den.change({ ...G.den.lay, p: G.den.lay.p.filter((_, n) => n != i) });
  } else {
    return;
  }
  settle();
}

// ---------- the grid ----------
const rectAt = (x, z, l) => room.FLOORS.find((r) => r.l == l && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
function size(p) {
  const it = ITEMS[p[0]],
    a = (p[4] * PI) / 4,
    c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a));
  return [c * it.w + s * it.d, s * it.w + c * it.d];
}
function hangAt(p) {
  const l = room.levelOf(p),
    r = rectAt(p[1] / 2, p[2] / 2, l) || rectAt(p[1] / 2, p[2] / 2, 0);
  // the height says which floor it belongs to as well
  p[3] = r ? Math.round(r.top * 2) : level ? 18 : 15;
}
// eighth turns, so that a thing on a wall faces into the room
const WALLTURN = (f) => {
  if (f.ax == 'x') {
    return f.n > 0 ? 0 : 4;
  }
  return f.n > 0 ? 2 : 6;
};
function faceOf(p) {
  return room.FACES.find(
    (f) =>
      WALLTURN(f) == p[4] &&
      Math.abs((f.ax == 'x' ? p[2] : p[1]) / 2 - f.at) < 0.01 &&
      (f.ax == 'x' ? p[1] : p[2]) / 2 >= f.a &&
      (f.ax == 'x' ? p[1] : p[2]) / 2 <= f.b &&
      p[3] / 2 >= f.y0 &&
      p[3] / 2 <= f.y1,
  );
}
function fits(p, skip) {
  const it = ITEMS[p[0]],
    all = G.den.lay.p,
    x = p[1] / 2,
    z = p[2] / 2,
    y = p[3] / 2;
  if (it.at == 'wall') {
    const f = faceOf(p);
    if (!f) {
      return false;
    }
    const u = f.ax == 'x' ? x : z;
    if (
      u - it.w / 2 < f.a - 0.01 ||
      u + it.w / 2 > f.b + 0.01 ||
      y - it.h / 2 < f.y0 - 0.01 ||
      y + it.h / 2 > f.y1 + 0.01
    ) {
      return false;
    }
    return all.every((q, i) => {
      const o = ITEMS[q[0]];
      if (i == skip || o.at != 'wall' || q[4] != p[4] || (f.ax == 'x' ? q[2] != p[2] : q[1] != p[1])) {
        return true;
      }
      return (
        Math.abs((f.ax == 'x' ? q[1] : q[2]) / 2 - u) > (it.w + o.w) / 2 - 0.06 ||
        Math.abs(q[3] / 2 - y) > (it.h + o.h) / 2 - 0.06
      );
    });
  }
  if (it.at == 'hang') {
    return (
      !!(rectAt(x, z, 0) || rectAt(x, z, 1)) &&
      all.every(
        (q, i) =>
          i == skip ||
          ITEMS[q[0]].at != 'hang' ||
          q[3] != p[3] ||
          Math.hypot(q[1] / 2 - x, q[2] / 2 - z) > (it.w + ITEMS[q[0]].w) / 2 - 0.1,
      )
    );
  }
  const [w, d] = size(p),
    l = room.levelOf(p);
  for (let i = 0, nx = Math.ceil(w * 2); i <= nx; i++) {
    for (let k = 0, nz = Math.ceil(d * 2); k <= nz; k++) {
      if (!rectAt(x + (w - 0.16) * (i / nx - 0.5), z + (d - 0.16) * (k / nz - 0.5), l)) {
        return false;
      }
    }
  }
  return all.every((q, i) => {
    if (i == skip || ITEMS[q[0]].at != it.at || room.levelOf(q) != l) {
      return true;
    }
    const [w2, d2] = size(q);
    return Math.abs(q[1] / 2 - x) > (w + w2) / 2 - 0.12 || Math.abs(q[2] / 2 - z) > (d + d2) / 2 - 0.12;
  });
}
const shown = (f) => (f.ax == 'x' ? G.cam.position.z - f.at : G.cam.position.x - f.at) * f.n > 0;
// where the ray says this piece goes. Changes p, false when it points at nothing
function place(p) {
  const it = ITEMS[p[0]];
  if (it.at == 'wall') {
    let best = 1e9;
    for (const f of room.FACES) {
      if (!shown(f)) {
        continue;
      }
      const along = f.ax == 'x',
        o = ray.ray.origin,
        d = ray.ray.direction,
        t = (f.at - (along ? o.z : o.x)) / (along ? d.z : d.x);
      if (!(t > 0) || t >= best) {
        continue;
      }
      const u = along ? o.x + d.x * t : o.z + d.z * t,
        y = o.y + d.y * t;
      if (u < f.a - 0.5 || u > f.b + 0.5 || y < f.y0 - 0.5 || y > f.y1 + 0.5) {
        continue;
      }
      // under the loft a thing on the wall has to stay below it, and upstairs above
      const under = (along ? f.at : u) < -4 && (along ? u : f.at) < 4;
      const y0 = level ? Math.max(f.y0, 5) : f.y0,
        y1 = !level && under ? Math.min(f.y1, 4.2) : f.y1;
      if (f.b - f.a < it.w || y1 - y0 < it.h) {
        continue;
      }
      const cu = clamp(
        Math.round(u * 2) / 2,
        Math.ceil((f.a + it.w / 2) * 2) / 2,
        Math.floor((f.b - it.w / 2) * 2) / 2,
      );
      const cy = clamp(Math.round(y * 2), Math.ceil((y0 + it.h / 2) * 2), Math.floor((y1 - it.h / 2) * 2));
      best = t;
      p[1] = Math.round((along ? cu : f.at) * 2);
      p[2] = Math.round((along ? f.at : cu) * 2);
      p[3] = cy;
      p[4] = WALLTURN(f);
    }
    return best < 1e9;
  }
  plane.constant = -(level * 5 + (it.at == 'hang' ? 2 : 0));
  if (!ray.ray.intersectPlane(plane, hit)) {
    return false;
  }
  p[1] = clamp(Math.round(hit.x * 2), -24, 28);
  p[2] = clamp(Math.round(hit.z * 2), -20, 28);
  if (it.at == 'hang') {
    hangAt(p);
  } else {
    p[3] = level * 10;
  }
  return true;
}
// show what is in the hand or picked, and where it would stand
function settle() {
  const p = pieceNow();
  tools.hidden = !p;
  const n = `${G.den.lay.p.length}/${MOST}`;
  if (count.textContent != n) {
    count.textContent = n;
  }
  // how many fit only matters when the room fills up
  count.hidden = G.den.lay.p.length < MOST - 8;
  // a thing on the wall has no turn button
  if (p) {
    tools.firstChild.hidden = ITEMS[p[0]].at == 'wall';
  }
  if (!p) {
    mark.visible = false;
    return;
  }
  const q = drag?.to && sel >= 0 && !hand ? drag.to : p,
    it = ITEMS[q[0]],
    o = hand ? ghost : room.objs[sel];
  if (!o) {
    return;
  }
  room.at(o, q);
  mark.visible = true;
  mark.material.color.set(fits(q, hand ? -1 : sel) ? '#4be1ff' : '#ee2f78');
  mark.rotation.y = o.rotation.y;
  if (it.at == 'wall') {
    mark.scale.set(it.w + 0.25, it.h + 0.25, 0.08);
    const a = o.rotation.y;
    mark.position.set(o.position.x + Math.sin(a) * 0.05, o.position.y, o.position.z + Math.cos(a) * 0.05);
  } else {
    mark.scale.set(it.w + 0.25, 0.08, it.d + 0.25);
    mark.position.set(o.position.x, it.at == 'hang' ? o.position.y - it.h : o.position.y + 0.03, o.position.z);
  }
}

// ---------- fingers and mouse ----------
function point(e) {
  const r = G.gl.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ptr, G.cam);
}
function under() {
  const found = ray.intersectObjects(
    room.objs.filter((o) => o.visible),
    true,
  );
  for (const h of found) {
    const mat = (h.object as THREE.Mesh).material as THREE.Material | undefined;
    if (mat?.transparent && !mat.alphaTest) {
      continue;
    }
    for (let o = h.object; o; o = o.parent) {
      const i = room.objs.indexOf(o);
      if (i >= 0) {
        return i;
      }
    }
  }
  return -1;
}
function moveHand(e) {
  point(e);
  const p = [...hand];
  if (place(p)) {
    hand = p;
    settle();
  }
}
function down(e) {
  if (e.target !== sec || e.button > 0 || drag) {
    return;
  }
  try {
    sec.setPointerCapture(e.pointerId);
  } catch {}
  point(e);
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lx: e.clientX,
    ly: e.clientY,
    far: false,
    kind: 'pan',
    to: null,
  };
  if (hand) {
    drag.kind = 'hand';
    moveHand(e);
    return;
  }
  const i = under();
  if (i >= 0) {
    if (sel != i) {
      sound('press');
    }
    sel = i;
    drag.kind = 'piece';
    settle();
  } else {
    drag.was = sel;
  }
}
function moved(e) {
  if (!drag) {
    if (hand && e.pointerType == 'mouse' && e.target === sec) {
      moveHand(e);
    }
    return;
  }
  if (e.pointerId != drag.id) {
    return;
  }
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
    drag.far = true;
  }
  const dx = e.clientX - drag.lx,
    dy = e.clientY - drag.ly;
  drag.lx = e.clientX;
  drag.ly = e.clientY;
  if (drag.kind == 'hand') {
    moveHand(e);
  } else if (drag.kind == 'piece') {
    if (!drag.far || !G.den.lay.p[sel]) {
      return;
    }
    point(e);
    const p = [...G.den.lay.p[sel]];
    if (place(p)) {
      drag.to = p;
      settle();
    }
  } else if (drag.far) {
    const k = (dist / innerHeight) * 0.8,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    aim.x = clamp(aim.x - (dx * c + dy * 1.3 * s) * k, -11, 13);
    aim.z = clamp(aim.z - (-dx * s + dy * 1.3 * c) * k, -9, 13);
  }
}
function up(e) {
  if (!drag || e.pointerId != drag.id) {
    return;
  }
  const d = drag;
  drag = null;
  if (d.kind == 'hand') {
    put();
  } else if (d.kind == 'piece' && d.to) {
    if (fits(d.to, sel)) {
      change(sel, d.to);
      sound('equip');
    } else {
      sound('error');
    }
    settle();
  } else if (d.kind == 'pan' && !d.far) {
    sel = -1;
    settle();
  }
}

// ---------- a gamepad ----------
const middle = () => {
  ptr.set(0, 0.15);
  ray.setFromCamera(ptr, G.cam);
};
// what was carried goes down where it stands now
function drop() {
  const d = drag;
  if (d?.id != 'pad') {
    return;
  }
  drag = null;
  if (d.to) {
    if (fits(d.to, sel)) {
      change(sel, d.to);
      sound('equip');
    } else {
      sound('error');
    }
  }
  settle();
}
function grab() {
  if (hand) {
    return put();
  }
  if (drag?.id == 'pad') {
    drop();
    sel = -1;
    return settle();
  }
  middle();
  const i = under();
  sel = i;
  if (i >= 0) {
    drag = { id: 'pad', kind: 'piece', to: null };
    sound('press');
  }
  settle();
}
function padMoves(dt) {
  const s = G.input?.pad && G.input.stick;
  if (!s || !(s.x || s.y || s.lx || s.ly)) {
    return;
  }
  const t = Math.min(dt || G.raw, 0.05),
    v = dist * 0.7 * t;
  aim.x = clamp(aim.x + (s.x * Math.cos(yaw) - s.y * Math.sin(yaw)) * v, -11, 13);
  aim.z = clamp(aim.z - (s.y * Math.cos(yaw) + s.x * Math.sin(yaw)) * v, -9, 13);
  yaw += s.lx * 2 * t;
  dist = clamp(dist + s.ly * 20 * t, 9, 36);
  const from = hand || (drag?.id == 'pad' && (drag.to || G.den.lay.p[sel]));
  if (!from) {
    return;
  }
  middle();
  const p = [...from];
  if (!place(p)) {
    return;
  }
  if (hand) {
    hand = p;
  } else {
    drag.to = p;
  }
  settle();
}

// ---------- pictures of the pieces ----------
let studio = null,
  cam = null,
  target = null;
const pixels = new Uint8Array(128 * 128 * 4),
  box = new THREE.Box3(),
  mid = V(),
  dim = V(),
  clear = new THREE.Color();
function snap(i) {
  if (!studio) {
    studio = new THREE.Scene();
    const sun = new THREE.DirectionalLight('#fff3dc', 2.6);
    sun.position.set(4, 8, 7);
    studio.add(new THREE.HemisphereLight('#e8ecff', '#8a6ad0', 1.7), sun);
    cam = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
    target = new THREE.WebGLRenderTarget(128, 128, { samples: 4 });
    target.texture.colorSpace = THREE.SRGBColorSpace;
  }
  const o = make(i, 0, 0),
    extra = [];
  // light on the floor would make the picture tiny
  o.traverse((c) => {
    if (/^(dot|halo|drop)/.test(c.name)) {
      extra.push(c);
    }
  });
  for (const c of extra) {
    c.removeFromParent();
  }
  studio.add(o);
  o.updateMatrixWorld(true);
  box.setFromObject(o);
  box.getCenter(mid);
  const far = (box.getSize(dim).length() / 2 / Math.sin((13 * PI) / 180)) * 0.92;
  cam.position.set(0.45, 0.38, 0.8).normalize().multiplyScalar(far).add(mid);
  cam.lookAt(mid);
  const gl = G.gl,
    was = gl.getRenderTarget(),
    alpha = gl.getClearAlpha();
  gl.getClearColor(clear);
  gl.setRenderTarget(target);
  gl.setClearColor(0, 0);
  gl.clear();
  gl.render(studio, cam);
  gl.readRenderTargetPixels(target, 0, 0, 128, 128, pixels);
  gl.setRenderTarget(was);
  gl.setClearColor(clear, alpha);
  const x = pictures.get(i).getContext('2d'),
    img = x.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    img.data.set(pixels.subarray((127 - y) * 512, (128 - y) * 512), y * 512);
  }
  x.putImageData(img, 0, 0);
  studio.remove(o);
  free(o);
}

// still shown while only the ground floor is looked at: what stands, hangs or is fixed below the upper floor
function downstairs(it, p) {
  if (it.at == 'wall') {
    return p[3] < 10 || p[1] >= 8 || p[2] >= -8;
  }
  return it.at == 'hang' ? p[3] < 18 : p[3] < 10;
}
// ---------- every frame ----------
export function update(dt) {
  const m = room.theMap();
  if (!open_ || !m) {
    return;
  }
  if (queue.length) {
    snap(queue.shift());
  }
  padMoves(dt);
  for (const q of keysDown) {
    const [x, z] = MOVE[q],
      v = dist * 0.7 * Math.min(dt, 0.05);
    aim.x = clamp(aim.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * v, -11, 13);
    aim.z = clamp(aim.z + (z * Math.cos(yaw) - x * Math.sin(yaw)) * v, -9, 13);
  }
  const c = G.cam,
    far = dist * Math.max(1, 0.9 / Math.max(0.3, c.aspect)),
    flat = far * 0.55;
  // look a little in front of the spot, so it sits above the tray
  const back = far * 0.14,
    s = Math.sin(yaw),
    k = Math.cos(yaw),
    a = Math.min(1, dt * 10 || 1);
  hit.set(aim.x + s * flat, aim.y + far * 0.84, aim.z + k * flat);
  if (!settled) {
    eye.copy(hit);
    settled = true;
  } else {
    eye.lerp(hit, a);
  }
  c.position.copy(eye);
  c.lookAt(c.position.x - s * (flat - back), c.position.y - far * 0.84, c.position.z - k * (flat - back));
  c.updateMatrixWorld();
  for (const f of m.faces) {
    f.g.visible = shown(f);
  }
  m.loft.visible = !!level;
  m.canopy.visible = false;
  for (let i = 0; i < room.objs.length; i++) {
    const o = room.objs[i],
      p = o.userData.p,
      it = ITEMS[p[0]];
    const f = it.at == 'wall' ? faceOf(p) : null;
    o.visible = (!f || shown(f)) && (level == 1 || downstairs(it, p));
  }
  const n = wallet() + '';
  if (purse.dataset.n != n) {
    purse.dataset.n = n;
    purse.innerHTML = NANA + n;
  }
  const can = !G.noNet;
  if (invite.hidden == can) {
    invite.hidden = !can;
  }
  const linked = invite.textContent == 'Copied' ? 'Copied' : 'Copy link';
  const word = G.online ? linked : 'Invite';
  if (invite.textContent != word) {
    invite.textContent = word;
  }
}
