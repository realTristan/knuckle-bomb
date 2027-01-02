// Hideout decorator: taking a piece into the hand, moving, turning, removing it, and the rules of where it fits
// (floor, rug, wall, hanging, two floors).
import { T, sound, aim, ptr, ray, PI, plane, hit } from './shared.ts';
import { G, clamp } from '../../core.ts';
import * as room from '../room.ts';
import { free, make } from '../models.ts';
import { MOST, ITEMS } from '../items.ts';

// ---------- the hand ----------
const pieceNow = () => T.hand || (T.sel >= 0 ? G.den.lay.p[T.sel] : null);
// Empty the hand.
export function letGo() {
  if (T.ghost) {
    room.group.remove(T.ghost);
    free(T.ghost);
    T.ghost = null;
  }
  T.hand = null;
}
// a new piece into the hand, in the middle of what you look at
export function take(i, a, b) {
  letGo();
  T.sel = -1;
  if (G.den.lay.p.length >= MOST || (ITEMS[i].max && G.den.lay.p.filter((p) => p[0] == i).length >= ITEMS[i].max)) {
    G.ui?.toast?.('No room for more');
    sound('error');
    return;
  }
  const it = ITEMS[i],
    p = [i, Math.round(aim.x * 2), Math.round(aim.z * 2), T.level * 10, 0, a, b];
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
      p[3] = T.level ? 14 : 6;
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
  T.hand = p;
  T.ghost = make(i, a, b);
  room.group.add(T.ghost);
  settle();
}
// Put down what is in the hand.
export function put() {
  if (!T.hand) {
    return;
  }
  // the pink mark says it does not fit
  if (!fits(T.hand, -1)) {
    sound('error');
    return;
  }
  const p = [...T.hand];
  letGo();
  T.sel = G.den.lay.p.length;
  G.den.change({ ...G.den.lay, p: [...G.den.lay.p, p] });
  sound('equip');
  settle();
}
// Send a changed layout through G.den.change.
export function change(i, p) {
  const l = G.den.lay.p.slice();
  l[i] = p;
  G.den.change({ ...G.den.lay, p: l });
}
// Turn the piece in the hand.
export function turn() {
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
  if (T.hand) {
    T.hand = q;
  } else if (fits(q, T.sel)) {
    change(T.sel, q);
  } else {
    // skip the turns that do not fit
    for (let n = 2; n < 8; n++) {
      q[4] = (p[4] + n) % 8;
      if (fits(q, T.sel)) {
        change(T.sel, q);
        break;
      }
    }
  }
  sound('press');
  settle();
}
// Take the picked piece out of the room.
export function remove() {
  T.drag = null;
  if (T.hand) {
    letGo();
  } else if (T.sel >= 0) {
    const i = T.sel;
    T.sel = -1;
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
  const guess = T.level ? 18 : 15;
  p[3] = r ? Math.round(r.top * 2) : guess;
}
// eighth turns, so that a thing on a wall faces into the room
const WALLTURN = (f) => {
  if (f.ax == 'x') {
    return f.n > 0 ? 0 : 4;
  }
  return f.n > 0 ? 2 : 6;
};
// The wall a wall piece is on.
export function faceOf(p) {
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
// May this piece stand here.
export function fits(p, skip) {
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
// Is this wall visible to the camera.
export const shown = (f) => (f.ax == 'x' ? G.cam.position.z - f.at : G.cam.position.x - f.at) * f.n > 0;
// where the ray says this piece goes. Changes p, false when it points at nothing
export function place(p) {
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
      const y0 = T.level ? Math.max(f.y0, 5) : f.y0,
        y1 = !T.level && under ? Math.min(f.y1, 4.2) : f.y1;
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
  plane.constant = -(T.level * 5 + (it.at == 'hang' ? 2 : 0));
  if (!ray.ray.intersectPlane(plane, hit)) {
    return false;
  }
  p[1] = clamp(Math.round(hit.x * 2), -24, 28);
  p[2] = clamp(Math.round(hit.z * 2), -20, 28);
  if (it.at == 'hang') {
    hangAt(p);
  } else {
    p[3] = T.level * 10;
  }
  return true;
}
// show what is in the hand or picked, and where it would stand
export function settle() {
  const p = pieceNow();
  T.tools.hidden = !p;
  const n = `${G.den.lay.p.length}/${MOST}`;
  if (T.count.textContent != n) {
    T.count.textContent = n;
  }
  // how many fit only matters when the room fills up
  T.count.hidden = G.den.lay.p.length < MOST - 8;
  // a thing on the wall has no turn button
  if (p) {
    T.tools.firstChild.hidden = ITEMS[p[0]].at == 'wall';
  }
  if (!p) {
    T.mark.visible = false;
    return;
  }
  const q = T.drag?.to && T.sel >= 0 && !T.hand ? T.drag.to : p,
    it = ITEMS[q[0]],
    o = T.hand ? T.ghost : room.objs[T.sel];
  if (!o) {
    return;
  }
  room.at(o, q);
  T.mark.visible = true;
  T.mark.material.color.set(fits(q, T.hand ? -1 : T.sel) ? '#4be1ff' : '#ee2f78');
  T.mark.rotation.y = o.rotation.y;
  if (it.at == 'wall') {
    T.mark.scale.set(it.w + 0.25, it.h + 0.25, 0.08);
    const a = o.rotation.y;
    T.mark.position.set(o.position.x + Math.sin(a) * 0.05, o.position.y, o.position.z + Math.cos(a) * 0.05);
  } else {
    T.mark.scale.set(it.w + 0.25, 0.08, it.d + 0.25);
    T.mark.position.set(o.position.x, it.at == 'hang' ? o.position.y - it.h : o.position.y + 0.03, o.position.z);
  }
}
