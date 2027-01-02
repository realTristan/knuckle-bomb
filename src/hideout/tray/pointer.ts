// Hideout decorator: what mouse, finger and pad do: pick a piece, drag it, drop it, turn the view.
import { G, clamp } from '../../core.ts';
import { ptr, ray, T, sound, aim } from './shared.ts';
import * as room from '../room.ts';
import * as THREE from 'three';
import { place, settle, put, fits, change } from './place.ts';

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
  const p = [...T.hand];
  if (place(p)) {
    T.hand = p;
    settle();
  }
}
// Pointer pressed on the room.
export function down(e) {
  if (e.target !== T.sec || e.button > 0 || T.drag) {
    return;
  }
  try {
    T.sec.setPointerCapture(e.pointerId);
  } catch {}
  point(e);
  T.drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lx: e.clientX,
    ly: e.clientY,
    far: false,
    kind: 'pan',
    to: null,
  };
  if (T.hand) {
    T.drag.kind = 'hand';
    moveHand(e);
    return;
  }
  const i = under();
  if (i >= 0) {
    if (T.sel != i) {
      sound('press');
    }
    T.sel = i;
    T.drag.kind = 'piece';
    settle();
  } else {
    T.drag.was = T.sel;
  }
}
// Pointer moved.
export function moved(e) {
  if (!T.drag) {
    if (T.hand && e.pointerType == 'mouse' && e.target === T.sec) {
      moveHand(e);
    }
    return;
  }
  if (e.pointerId != T.drag.id) {
    return;
  }
  if (Math.hypot(e.clientX - T.drag.x, e.clientY - T.drag.y) > 8) {
    T.drag.far = true;
  }
  const dx = e.clientX - T.drag.lx,
    dy = e.clientY - T.drag.ly;
  T.drag.lx = e.clientX;
  T.drag.ly = e.clientY;
  if (T.drag.kind == 'hand') {
    moveHand(e);
  } else if (T.drag.kind == 'piece') {
    if (!T.drag.far || !G.den.lay.p[T.sel]) {
      return;
    }
    point(e);
    const p = [...G.den.lay.p[T.sel]];
    if (place(p)) {
      T.drag.to = p;
      settle();
    }
  } else if (T.drag.far) {
    const k = (T.dist / innerHeight) * 0.8,
      c = Math.cos(T.yaw),
      s = Math.sin(T.yaw);
    aim.x = clamp(aim.x - (dx * c + dy * 1.3 * s) * k, -11, 13);
    aim.z = clamp(aim.z - (-dx * s + dy * 1.3 * c) * k, -9, 13);
  }
}
// Pointer released.
export function up(e) {
  if (!T.drag || e.pointerId != T.drag.id) {
    return;
  }
  const d = T.drag;
  T.drag = null;
  if (d.kind == 'hand') {
    put();
  } else if (d.kind == 'piece' && d.to) {
    if (fits(d.to, T.sel)) {
      change(T.sel, d.to);
      sound('equip');
    } else {
      sound('error');
    }
    settle();
  } else if (d.kind == 'pan' && !d.far) {
    T.sel = -1;
    settle();
  }
}

// ---------- a gamepad ----------
const middle = () => {
  ptr.set(0, 0.15);
  ray.setFromCamera(ptr, G.cam);
};
// what was carried goes down where it stands now
export function drop() {
  const d = T.drag;
  if (d?.id != 'pad') {
    return;
  }
  T.drag = null;
  if (d.to) {
    if (fits(d.to, T.sel)) {
      change(T.sel, d.to);
      sound('equip');
    } else {
      sound('error');
    }
  }
  settle();
}
// Take the piece under the pointer.
export function grab() {
  if (T.hand) {
    return put();
  }
  if (T.drag?.id == 'pad') {
    drop();
    T.sel = -1;
    return settle();
  }
  middle();
  const i = under();
  T.sel = i;
  if (i >= 0) {
    T.drag = { id: 'pad', kind: 'piece', to: null };
    sound('press');
  }
  settle();
}
// Every frame: the gamepad moves the piece or the view.
export function padMoves(dt) {
  const s = G.input?.pad && G.input.stick;
  if (!s || !(s.x || s.y || s.lx || s.ly)) {
    return;
  }
  const t = Math.min(dt || G.raw, 0.05),
    v = T.dist * 0.7 * t;
  aim.x = clamp(aim.x + (s.x * Math.cos(T.yaw) - s.y * Math.sin(T.yaw)) * v, -11, 13);
  aim.z = clamp(aim.z - (s.y * Math.cos(T.yaw) + s.x * Math.sin(T.yaw)) * v, -9, 13);
  T.yaw += s.lx * 2 * t;
  T.dist = clamp(T.dist + s.ly * 20 * t, 9, 36);
  const from = T.hand || (T.drag?.id == 'pad' && (T.drag.to || G.den.lay.p[T.sel]));
  if (!from) {
    return;
  }
  middle();
  const p = [...from];
  if (!place(p)) {
    return;
  }
  if (T.hand) {
    T.hand = p;
  } else {
    T.drag.to = p;
  }
  settle();
}
