// Every page: a piece of track is warned about, shakes and falls.
import { S, WARN, num, X, G, WIDE, ONE, NONE, play } from './state.ts';
import { put, halfPiece } from './build.ts';
import { mod } from './track.ts';

// a piece glows and shakes for a moment, then goes with a bang
export function fall(level, now) {
  for (let n = S.level; n < level; n++) {
    for (const h of S.holes[n]) {
      S.falls.push({ h, t: now ? 9 : -WARN, cut: false });
      for (const q of h.signs) {
        put(q.o, q.n, q.p.x, q.p.y, q.p.z, q.yaw, q.pitch);
        q.o.instanceMatrix.needsUpdate = true;
      }
    }
  }
  S.level = level;
}
// The host says the next pieces go (`kfall`)
export function onFall(d) {
  const n = Math.min(2, num(d.n) | 0);
  if (!S || n <= S.level) {
    return;
  }
  fall(n, false);
  const later = S.lastLap ? 'Last lap' : 'More track gone';
  X.say(n == 1 ? 'Track breaking' : later, 'Take the ramps');
  G.audio?.play?.('siren', { own: 1 });
  G.fx?.shake?.(0.4);
}
const sidesOf = (keep) => (keep == 0 ? [-1, 1] : [keep == 1 ? 1 : -1]);
// the glow over every doomed piece, and the shiver of the piece under it
function warn(f, on) {
  const { h } = f,
    sides = sidesOf(h.keep);
  let n = h.glow;
  for (let j = 0; j < h.len; j++) {
    const i = mod(h.i + j),
      s = S.seg[i],
      shiver = on ? Math.sin(G.time * 55 + j * 2) * 0.16 : 0;
    for (const side of sides) {
      if (on) {
        halfPiece(i, side, -shiver, shiver * 0.2);
      }
      put(
        S.glow,
        n++,
        s.mid.x + (s.side.x * side * WIDE) / 2,
        s.mid.y + 0.1 + shiver,
        s.mid.z + (s.side.z * side * WIDE) / 2,
        Math.atan2(s.dx, s.dz),
        -Math.atan2(s.q.y - s.p.y, s.l),
        0,
        on ? ONE : NONE,
      );
    }
  }
  S.glow.instanceMatrix.needsUpdate = true;
}
function cut(f) {
  const { h } = f;
  f.cut = true;
  warn(f, false);
  for (let j = 0; j < h.len; j++) {
    S.mask[mod(h.i + j)] = h.keep;
  }
  if (f.t > 1.75) {
    return;
  }
  const mid = S.seg[mod(h.i + (h.len >> 1))].mid;
  G.fx?.explode?.(mid.clone(), 4);
  play('rebuild', mid);
}
// Animates the pieces that are going
export function falling(dt) {
  if (S.falls.some((f) => f.t < 0)) {
    S.glow.material.opacity = 0.45 + 0.35 * Math.sin(G.time * 14);
  }
  for (let j = S.falls.length; j--;) {
    const f = S.falls[j];
    f.t += dt;
    if (f.t < 0) {
      warn(f, true);
      continue;
    }
    if (!f.cut) {
      cut(f);
    }
    const drop = f.t > 1.75 ? 50 : Math.min(41, 14 * f.t * f.t);
    for (let n = 0; n < f.h.len; n++) {
      for (const s of sidesOf(f.h.keep)) {
        halfPiece(mod(f.h.i + n), s, drop, f.t * s * 1.6);
      }
    }
    if (f.t > 1.75) {
      S.falls.splice(j, 1);
    }
  }
}
