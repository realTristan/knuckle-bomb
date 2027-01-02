// The big one: fireball, stem, cap and shock wave, timed with after().

import { V, clamp, rr, pick } from '../core.ts';
import { dyed } from '../skins/ammo.ts';
import { fx } from './effects.ts';
import { D, SOUND, after, camP, floorAt, rndDir, some } from './base.ts';
import { TAU, YEL } from './sizes.ts';
import { glow, kick } from './trails.ts';
import { cubes, soft, sparks } from '../fx.ts';

// ---------- the big one: fireball, rising stem, rolling cap, collar rings and a wall of dust
function capTick(o) {
  // a doughnut that climbs, widens and rolls over itself
  const n = o.n,
    k = Math.min(1, o.t / 2.2),
    rise = 1 - (1 - k) ** 2.6,
    roll = o.a2 + o.t * 2.1;
  const R = n.r * (0.2 + 0.46 * rise) * o.k,
    T = n.r * 0.2 * (0.55 + 0.45 * rise),
    out = R + Math.cos(roll) * T;
  o.p.set(n.x + Math.cos(o.a1) * out, n.y + n.r * (0.25 + 1.2 * rise) + Math.sin(roll) * T, n.z + Math.sin(o.a1) * out);
}
function stemTick(o) {
  const n = o.n,
    k = Math.min(1, o.t / 2.2),
    rise = 1 - (1 - k) ** 2.6,
    h = o.k * n.r * (0.2 + 1.15 * rise);
  const R = n.r * (0.11 + 0.16 * (1 - o.k) ** 3);
  o.p.set(n.x + Math.cos(o.a1 + o.t) * R, n.y + h, n.z + Math.sin(o.a1 + o.t) * R);
}
function collarTick(o) {
  const n = o.n,
    k = 1 - Math.exp(-o.t * 2.2),
    R = n.r * (0.2 + 0.42 * k);
  o.p.set(n.x + Math.cos(o.a1) * R, n.y + n.r * (0.62 + 0.2 * k), n.z + Math.sin(o.a1) * R);
}
/** The whole nuke at p with radius r. */
export function nuke(p, r, o) {
  r = clamp(r, 6, 34);
  const size = Math.min(1, r / 10); // a small nuke shakes less
  const f = 0.55 + 0.45 * fx.q,
    d = camP.distanceTo(p),
    near = clamp(1.25 - d / 110, 0.35, 1) * size;
  const n = { x: p.x, y: floorAt(p.x, p.z, p.y + 0.5), z: p.z, r };
  if (!o.quiet) {
    SOUND('bigboom', { p, vol: 1.3 });
  }
  fx.flash('#fff3c0', 0.45 * near);
  kick(near, 0.09, 1);
  for (let i = 1; i < 6; i++) {
    after(i * 0.16, () => fx.shake(0.28 * near * (1 - i / 7)));
  }
  glow(p, 2600, r * 5);

  const puff = (tick, s, life, heat, c, c2) => {
    const q = soft.add(n.x, n.y, n.z, 0, 0, 0, s, life, c, c2);
    q.n = n;
    q.tick = tick;
    q.heat = heat;
    q.grow = 0.25;
    q.thin = 0.5;
    return q;
  };
  for (let i = some(46, f), N = i; i--;) {
    const q = puff(capTick, r * rr(0.1, 0.17), rr(2.7, 3.6), rr(1.25, 1.75), dyed('#b9a3ae'), dyed('#5a4358'));
    q.a1 = i * 2.39996;
    q.a2 = rr(0, TAU);
    q.k = i < N * 0.3 ? 0.35 : 1;
  }
  for (let i = some(26, f), N = i; i--;) {
    const q = puff(stemTick, r * rr(0.075, 0.12), rr(2.4, 3.2), rr(0.9, 1.35), dyed('#b9a3ae'), dyed('#5a4358'));
    q.a1 = i * 2.39996;
    q.k = (i + 0.5) / N;
  }
  after(0.45, () => {
    for (let i = some(20, f), N = i; i--;) {
      const q = puff(collarTick, r * 0.06, 1.7, 0, dyed('#fff6e8'), dyed('#d8b8a0'));
      q.a1 = (i / N) * TAU;
      q.op = 0.75;
      q.ink = 0.7;
    }
  });
  // dust rolling out along the ground
  for (let i = some(44, f), N = i; i--;) {
    const a = (i / N) * TAU + rr(-0.06, 0.06),
      v = r * rr(1.9, 2.7),
      s = r * rr(0.06, 0.1);
    const q = soft.add(
      n.x + Math.cos(a) * r * 0.15,
      n.y + s * 1.7,
      n.z + Math.sin(a) * r * 0.15,
      Math.cos(a) * v,
      rr(0.2, 1.2),
      Math.sin(a) * v,
      s,
      rr(1.4, 2.3),
      dyed('#fff0e0'),
      dyed('#d8b8a0'),
    );
    q.drag = 2.1;
    q.grow = 0.5;
    q.op = 0.75;
    q.ink = 0.7;
    q.thin = 0.6;
    q.swell = 0.6;
  }
  for (let i = some(40, f); i--;) {
    rndDir(D, 0);
    const v = rr(25, 60);
    const q = sparks.add(
      p.x,
      n.y + 1,
      p.z,
      D.x * v,
      D.y * v,
      D.z * v,
      rr(3, 6),
      rr(0.4, 0.9),
      dyed(pick(['#fff', YEL, '#ff9a1f'])),
    );
    q.drag = 1.6;
    q.line = 1.4;
    q.g = 14;
  }
  for (let i = some(70, f); i--;) {
    rndDir(D, 0.1);
    const v = rr(10, 30);
    const q = cubes.add(
      p.x + D.x * 2,
      n.y + 1,
      p.z + D.z * 2,
      D.x * v,
      D.y * v + 8,
      D.z * v,
      rr(0.4, 1),
      rr(2, 3.4),
      dyed(pick(['#f5547f', '#ffb52e', '#fff6e6', '#8c5cf0', '#4d4463'])),
    );
    q.g = 20;
    q.b = 0.35;
  }
  const floor = V(n.x, n.y + 0.2, n.z);
  fx.ring(floor, r * 2.6, 0.9, '#fff3c0');
  after(0.14, () => fx.ring(floor, r * 2, 0.8));
  after(0.5, () => fx.ring(floor.setY(n.y + r * 0.95), r * 1.1, 0.8, '#ffd9a0'));
  fx.splat(floor, '#3c3048', r * 1.3);
}
