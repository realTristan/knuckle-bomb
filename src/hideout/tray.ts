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
import { G, clamp } from '../core.ts';
import * as room from './room.ts';
import { buildUi } from './tray/panel.ts';
import { fill, queue } from './tray/cards.ts';
import { settle, letGo, shown, faceOf } from './tray/place.ts';
import { snap } from './tray/studio.ts';
import { padMoves } from './tray/pointer.ts';
import { ready } from './models.ts';
import { ITEMS } from './items.ts';
import { wallet } from '../road.ts';

// pictures of the things wait for their models
let loaded = false;
ready.then(() => {
  loaded = true;
});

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
