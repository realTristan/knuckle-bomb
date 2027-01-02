// Everything that pushes a ball: shots, slams, bodies and cars. The host moves the ball; a guest gathers its pushes and
// asks (`bpush`) a few times a second.
import { G, clamp } from '../../core.ts';
import { MOST, X, C, is3, A, B, R, PUSH, S, NONE } from './state.ts';
import { live } from './balls.ts';

// ---------- pushing ----------
export function shove(b, x, y, z, by = null) {
  b.v.x += x;
  b.v.y += y;
  b.v.z += z;
  b.v.clampLength(0, MOST);
  if (by != null) {
    b.last = by;
  }
  b.still = Math.max(b.still, G.time);
}
// a weapon got it, on the page that shot
export function struck(b, dmg, o) {
  if (!live(b) || !(dmg > 0) || o.w == 'slam') {
    return;
  }
  const by = o.by?.id ?? o.by ?? null,
    p = by != null && G.players.get(by);
  if (by != null ? !p || !G.mine(p) : !X.host) {
    return;
  }
  const f = Math.min(28, dmg * 0.1 + (o.knock || 0) * 0.7);
  if (o.dir?.isVector3) {
    C.copy(o.dir);
  } else if (is3(o.dir)) {
    C.fromArray(o.dir);
  } else {
    C.set(0, 1, 0);
  }
  C.normalize();
  C.y = Math.max(C.y, 0) + 0.2;
  C.multiplyScalar(f);
  if (by === G.me && G.time > b.mine) {
    b.mine = G.time + 0.08;
    G.fx?.hitmark?.(false);
    X.sound('prop_ball');
    A.copy(b.p).addScaledVector(B.copy(C).normalize(), -R);
    G.fx?.puff?.({ p: A.clone(), s: 0.3, grow: 0.12, c: '#ffffff', c2: '#ffcb1f', life: 0.22 });
  }
  if (X.host) {
    shove(b, C.x, C.y, C.z, by);
    b.hop = 0;
    return;
  }
  b.push.add(C);
  b.by = by;
}
// a guest sends what it did a few times a second, not once a bullet
let pushT = 0;
// Sends a guest's gathered pushes to the host a few times a second
export function flush(dt) {
  if ((pushT -= dt) > 0) {
    return;
  }
  pushT = PUSH;
  for (const b of S.balls) {
    if (!b.by || b.push.lengthSq() < 0.01) {
      continue;
    }
    b.push.clampLength(0, 30);
    X.ask('bpush', { a: b.by, i: b.i, v: [+b.push.x.toFixed(2), +b.push.y.toFixed(2), +b.push.z.toFixed(2)] });
    b.push.set(0, 0, 0);
    b.by = null;
  }
}
// A ground slam near a ball throws it, host only
export function onSlam(d) {
  if (!S || !X.host || !is3(d.p)) {
    return;
  }
  for (const b of S.balls) {
    if (!live(b)) {
      continue;
    }
    C.copy(b.p).sub(A.fromArray(d.p));
    const l = C.length() || 1;
    if (l <= R + 5) {
      shove(b, (C.x / l) * 10, 13, (C.z / l) * 10);
    }
  }
}

// ---------- the host ----------
export function bodies(b) {
  for (const p of G.players.values()) {
    if (!p.alive) {
      continue;
    }
    const s = p.scale || 1;
    A.set(p.p.x, clamp(b.p.y, p.p.y + 0.5 * s, p.p.y + 2.3 * s), p.p.z);
    C.copy(b.p).sub(A);
    const l = C.length() || 1,
      over = R + 0.65 * s - l;
    if (over <= 0) {
      continue;
    }
    C.divideScalar(l);
    const into = (p.v.x - b.v.x) * C.x + (p.v.y - b.v.y) * C.y + (p.v.z - b.v.z) * C.z;
    // a running start sends it flying, standing in the way only nudges
    const f = Math.max(into, 0) * 0.7 + over * 1.4 + 0.3;
    shove(b, C.x * f, Math.max(0, C.y) * f + Math.max(into, 0) * 0.2, C.z * f, p.id);
    b.hop = 0;
  }
  // and it bounces off cars, tanks and mechs, not only off who sits in them
  for (const v of G.vehicles?.list || []) {
    if (v.dead) {
      continue;
    }
    const r = v.r || 1.5;
    A.set(v.p.x, clamp(b.p.y, v.p.y + 0.5, v.p.y + r + 1), v.p.z);
    C.copy(b.p).sub(A);
    const l = C.length() || 1,
      over = R + r - l;
    if (over <= 0) {
      continue;
    }
    C.divideScalar(l);
    const s = v.v || NONE,
      into = (s.x - b.v.x) * C.x + (s.y - b.v.y) * C.y + (s.z - b.v.z) * C.z,
      f = Math.max(into, 0) * 0.7 + over * 1.4 + 0.3;
    shove(b, C.x * f, Math.max(0, C.y) * f + Math.max(into, 0) * 0.2, C.z * f, v.driver || null);
    b.hop = 0;
  }
}
