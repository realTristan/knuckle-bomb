// The ball against the world: blocks, floor, goal posts, nets and the edges of the arena.
import { V, G, arr } from '../../core.ts';
import { N, A, R, BOUNCE, WIDE, HIGH, X, DEEP, GRAV, mid } from './state.ts';
import { floor } from './pitch.ts';

const DIRS = [];
for (let y = -1; y <= 1; y++) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      c = y ? 0.72 : 1;
    DIRS.push(V(Math.cos(a) * c, y * 0.7, Math.sin(a) * c).normalize());
  }
}
DIRS.push(V(0, 1, 0));
// Breaks blocks where a ball hits hard or is stuck
export const crumble = (p, r) => G.send('boom', { p: arr(p), r, w: 'suck', by: null, s: (Math.random() * 1e9) | 0 });
// Bounces the ball off the buildings
export function blocks(b) {
  N.set(0, 0, 0);
  let n = 0;
  const bd = G.world.bounds;
  for (const d of DIRS) {
    A.copy(b.p).addScaledVector(d, R * 0.96);
    if (A.y > 0.2 && Math.abs(A.x) < bd.x && Math.abs(A.z) < bd.z && G.world.solid(A.x, A.y, A.z)) {
      N.sub(d);
      n++;
    }
  }
  if (!n || N.lengthSq() < 1e-4) {
    return;
  }
  N.normalize();
  const into = b.v.dot(N);
  if (into < 0) {
    // hit hard: the wall gives
    if (into < -14) {
      crumble(A.copy(b.p).addScaledVector(N, -R), 2.4);
    }
    b.v.addScaledVector(N, -into * (1 + BOUNCE));
  }
  b.p.addScaledVector(N, 0.08);
}
// the floor under a round thing
export function rest(b) {
  let y = floor(b.p.x, b.p.z, b.p.y) + R;
  for (const o of [R * 0.55, R * 0.85]) {
    const up = Math.sqrt(R * R - o * o);
    for (const [a, c] of [
      [o, 0],
      [-o, 0],
      [0, o],
      [0, -o],
    ]) {
      y = Math.max(y, floor(b.p.x + a, b.p.z + c, b.p.y - up * 0.6) + up);
    }
  }
  return y;
}
// How far behind the goal line a point is
export const depth = (g, p) => -((p.x - g.x) * g.nx + (p.z - g.z) * g.nz);
// How far left or right of the goal middle a point is
export const side = (g, p) => (p.x - g.x) * -g.nz + (p.z - g.z) * g.nx;
// Bounces the ball off the two goal posts
export function posts(b, g) {
  for (const s of [-WIDE / 2, WIDE / 2]) {
    const x = g.x - g.nz * s,
      z = g.z + g.nx * s,
      dx = b.p.x - x,
      dz = b.p.z - z,
      l = Math.hypot(dx, dz) || 1;
    if (l >= R + 0.34 || b.p.y > g.y + HIGH + R) {
      continue;
    }
    const nx = dx / l,
      nz = dz / l,
      into = b.v.x * nx + b.v.z * nz;
    b.p.x = x + nx * (R + 0.34);
    b.p.z = z + nz * (R + 0.34);
    if (into < 0) {
      b.v.x -= nx * into * 1.8;
      b.v.z -= nz * into * 1.8;
      if (into < -5) {
        X.sound('prop_ball', b.p);
      }
    }
  }
}
// the net and the roof are solid from outside, so the only way in is through the mouth
export function net(b, g) {
  const d = depth(g, b.p),
    l = side(g, b.p),
    y = b.p.y - g.y,
    pad = R * 0.8;
  if (d <= 0.3 || d >= DEEP + pad || Math.abs(l) >= WIDE / 2 + pad || y >= HIGH + pad) {
    return;
  }
  const top = HIGH + pad - y,
    flank = WIDE / 2 + pad - Math.abs(l),
    back = DEEP + pad - d;
  const bd = G.world.bounds,
    roomBehind = Math.abs(b.p.x - g.nx * back) < bd.x - R && Math.abs(b.p.z - g.nz * back) < bd.z - R;
  if (top <= flank && (!roomBehind || top <= back)) {
    b.p.y += top;
    b.v.y = Math.abs(b.v.y) * BOUNCE + 4;
  } else if (roomBehind && back < flank) {
    b.p.x -= g.nx * back;
    b.p.z -= g.nz * back;
    const into = b.v.x * g.nx + b.v.z * g.nz;
    if (into > 0) {
      b.v.x -= g.nx * into * 1.7;
      b.v.z -= g.nz * into * 1.7;
    }
  } else {
    const s = Math.sign(l) || 1,
      tx = -g.nz * s,
      tz = g.nx * s,
      into = b.v.x * tx + b.v.z * tz;
    b.p.x += tx * flank;
    b.p.z += tz * flank;
    if (into < 0) {
      b.v.x -= tx * into * 1.7;
      b.v.z -= tz * into * 1.7;
    }
  }
}
// Last resort for a stuck ball: a high leap to the middle
export function hopHome(b) {
  const up = 22,
    grav = GRAV * G.grav,
    t = (2 * up) / grav;
  b.v.set((mid.x - b.p.x) / t, up, (mid.z - b.p.z) / t);
  b.hop = G.time + t * 0.85;
  b.still = G.time;
  X.sound('jump', b.p);
}
// the arena walls: a fast ball rides up them, a slow one rolls back off so nobody has to dig it out of a corner
export function walls(b, h) {
  const bd = G.world.bounds;
  for (const a of ['x', 'z']) {
    const edge = bd[a] - R * 0.8,
      s = Math.sign(b.p[a]);
    if (Math.abs(b.p[a]) > edge) {
      b.p[a] = s * edge;
      const out = b.v[a] * s;
      if (out > 0) {
        b.v[a] *= -0.75;
        if (out > 9) {
          b.v.y += out * 0.3;
        }
      }
    } else if (Math.abs(b.p[a]) > edge - 1.2 && b.v.lengthSq() < 20) {
      b.v[a] -= s * 5 * h;
    }
  }
}
