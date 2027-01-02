// The decorator of the hideout, the front door: the tray at the bottom with everything that can be put in the room.
// room.ts calls init once, open (B or the button), back (Esc), changed (the layout came over the net) and update.
// The rest is in tray/:
//   shared.ts  what is going on right now (T) and small helpers     panel.ts    the page elements, inviting friends
//   cards.ts   the cards in the tray, buying, choosing colours      studio.ts   draws the little picture of a card
//   place.ts   the rules of where a piece fits, and putting it down  pointer.ts  mouse, finger and pad
// Only the owner of the room (G.den.mine) changes anything, and only through G.den.change, which saves and sends it.
//
// Careful: a layout is numbers only (items.ts). place.ts decides what fits on MY screen; what arrives from the net is
// cleaned by look() in items.ts, not checked against those rules.
import { T, aim, keysDown, MOVE, hit, eye, NANA } from './tray/shared.ts';
import * as THREE from 'three';
<<<<<<< HEAD
import { G, clamp } from '../core.ts';
=======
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
import { make, free, coreGun, ready } from './models.ts';
>>>>>>> cvlast
import * as room from './room.ts';
import { buildUi } from './tray/panel.ts';
import { fill, queue } from './tray/cards.ts';
import { settle, letGo, shown, faceOf } from './tray/place.ts';
import { snap } from './tray/studio.ts';
import { padMoves } from './tray/pointer.ts';
import { ITEMS } from './items.ts';
import { wallet } from '../road.ts';

// Once: build the page elements and listeners.
export function init() {
  T.mark = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: '#4be1ff', transparent: true, opacity: 0.4, depthWrite: false }),
  );
  T.mark.visible = false;
  G.scene.add(T.mark);
}

// Start decorating.
export function open() {
  if (!G.den.on || !G.den.mine || !room.theMap()) {
    return;
  }
  if (!T.sec) {
    buildUi();
  }
  const me = G.self();
  T.level = me && me.p.y > 3.5 && me.p.z < -3 ? 1 : 0;
  if (me) {
    aim.set(clamp(me.p.x, -11, 13), T.level * 5, clamp(me.p.z, -9, 13));
  }
  T.upBtn.setAttribute('aria-pressed', !!T.level);
  T.choosing = -1;
  T.settled = false;
  keysDown.clear();
  T.open_ = true;
  fill();
  settle();
  G.setScreen('den');
}
// Leave decorating: put the camera and the hand back.
export function closed() {
  if (!T.open_) {
    return;
  }
  T.open_ = false;
  T.drag = null;
  letGo();
  T.sel = -1;
  T.mark.visible = false;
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
// Esc: let go of the piece, then close.
export function back() {
  if (T.choosing >= 0) {
    T.choosing = -1;
    fill();
  } else if (T.hand || T.sel >= 0) {
    T.drag = null;
    letGo();
    T.sel = -1;
    settle();
  } else {
    G.setScreen(null);
  }
}
// the layout was rebuilt
export function changed() {
  if (T.sel >= room.objs.length) {
    T.sel = -1;
  }
  if (T.open_) {
    settle();
  }
}

<<<<<<< HEAD
// still shown while only the ground floor is looked at: what stands, hangs or is fixed below the upper floor
function downstairs(it, p) {
=======
// ---------- the tray ----------
const pictures = new Map(),
  queue = [];
let loaded = false;
ready.then(() => {
  loaded = true;
});
function card(inner, name, sub, f, on) {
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
      const why = it.wins ? `${it.wins} ${it.wins > 1 ? 'wins' : 'win'}` : it.rank ? RANKS[it.rank].name : '';
      const b = card(thumb(i), it.n, locked ? ICON.lock + why : has ? '' : price(it.cost), async () => {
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
>>>>>>> cvlast
  if (it.at == 'wall') {
    return p[3] < 10 || p[1] >= 8 || p[2] >= -8;
  }
  return it.at == 'hang' ? p[3] < 18 : p[3] < 10;
}
// ---------- every frame ----------
export function update(dt) {
  const m = room.theMap();
  if (!T.open_ || !m) {
    return;
  }
  if (loaded && queue.length) {
    snap(queue.shift());
  }
  padMoves(dt);
  for (const q of keysDown) {
    const [x, z] = MOVE[q],
      v = T.dist * 0.7 * Math.min(dt, 0.05);
    aim.x = clamp(aim.x + (x * Math.cos(T.yaw) + z * Math.sin(T.yaw)) * v, -11, 13);
    aim.z = clamp(aim.z + (z * Math.cos(T.yaw) - x * Math.sin(T.yaw)) * v, -9, 13);
  }
  const c = G.cam,
    far = T.dist * Math.max(1, 0.9 / Math.max(0.3, c.aspect)),
    flat = far * 0.55;
  // look a little in front of the spot, so it sits above the tray
  const back = far * 0.14,
    s = Math.sin(T.yaw),
    k = Math.cos(T.yaw),
    a = Math.min(1, dt * 10 || 1);
  hit.set(aim.x + s * flat, aim.y + far * 0.84, aim.z + k * flat);
  if (!T.settled) {
    eye.copy(hit);
    T.settled = true;
  } else {
    eye.lerp(hit, a);
  }
  c.position.copy(eye);
  c.lookAt(c.position.x - s * (flat - back), c.position.y - far * 0.84, c.position.z - k * (flat - back));
  c.updateMatrixWorld();
  for (const f of m.faces) {
    f.g.visible = shown(f);
  }
  m.loft.visible = !!T.level;
  m.canopy.visible = false;
  for (let i = 0; i < room.objs.length; i++) {
    const o = room.objs[i],
      p = o.userData.p,
      it = ITEMS[p[0]];
    const f = it.at == 'wall' ? faceOf(p) : null;
    o.visible = (!f || shown(f)) && (T.level == 1 || downstairs(it, p));
  }
  const n = wallet() + '';
  if (T.purse.dataset.n != n) {
    T.purse.dataset.n = n;
    T.purse.innerHTML = NANA + n;
  }
  const can = !G.noNet;
  if (T.invite.hidden == can) {
    T.invite.hidden = !can;
  }
  const linked = T.invite.textContent == 'Copied' ? 'Copied' : 'Copy link';
  const word = G.online ? linked : 'Invite';
  if (T.invite.textContent != word) {
    T.invite.textContent = word;
  }
}
export { T } from './tray/shared.ts';
