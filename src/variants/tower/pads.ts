// Flattening the top, and the jump pads round the tower that throw a player up and over the edge.
import { V, PAL } from '../../core.ts';
import { G, T, flatTo, R, A, pads, flying, X } from './state.ts';

// a hut or a chimney in the circle goes, so it is flat and the crown sits in the middle
export function level() {
  G.world.keepFree((x, y, z) => y > T.p.y && y < T.p.y + 9 && flatTo(x, z) < R + 1 && G.world.solid(x, T.p.y - 0.5, z));
}

// ---------- pads ----------
// open ground around the tower, on up to four sides, to be thrown up from
export function padsFor(at, top) {
  const W = G.world,
    B = W.bounds,
    out = [];
  for (const i of [0, 2, 4, 6, 1, 3, 5, 7]) {
    const a = (i * Math.PI) / 4;
    for (let d = R + 1.5; d < 20 && out.length < 4; d += 1) {
      const x = at.x + Math.cos(a) * d,
        z = at.z + Math.sin(a) * d;
      if (Math.abs(x) > B.x - 2 || Math.abs(z) > B.z - 2) {
        break;
      }
      const y = W.ground(x, z, Math.max(0, top - 3));
      if (W.ground(x, z, 90) > y + 0.3 || W.hazard?.(x, y, z) || (W.free && !W.free(A.set(x, y + 0.05, z)))) {
        continue;
      }
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 5)) {
        continue;
      }
      out.push(V(x, y, z));
      break;
    }
  }
  return out;
}
// Sets the pads again as rubble changes the ways up
export function layPads() {
  pads.length = 0;
  // on flat ground nobody needs throwing
  if (T.n && !T.gone && T.top > 3) {
    pads.push(...padsFor(T.p, T.top));
  }
}
// Throws a player up off a pad
export function launch(p) {
  flying.set(p.id, { t: G.time, y: T.top, over: false });
  p.fuel = 1;
  p.v.set(0, 0, 0);
  A.set(0, Math.min(30, Math.sqrt(50 * G.grav * (T.top - p.p.y + 3.5))), 0);
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(A);
  } else {
    p.v.copy(A);
    p.ground = false;
  }
  G.fx?.ring?.(p.p.clone(), 2.6, 0.35, PAL.cyan, 1);
  X.sound('boing', p);
}
// up past the roof first, then in over it, so no wall is ever in the way
export function fly(p, v, f) {
  const age = G.time - f.t;
  if (age > 3.5 || (age > 0.4 && p.ground)) {
    return flying.delete(p.id);
  }
  if (!f.over) {
    f.over = p.p.y > f.y + 1.5;
    if (!f.over) {
      v.y = Math.max(v.y, Math.min(30, Math.sqrt(50 * G.grav * (f.y + 3.5 - p.p.y))));
    }
    return;
  }
  const x = T.p.x - p.p.x,
    z = T.p.z - p.p.z,
    l = Math.hypot(x, z);
  if (l < 2) {
    return flying.delete(p.id);
  }
  const s = Math.min(22, l * 1.8) / l;
  v.x = x * s;
  v.z = z * s;
}
