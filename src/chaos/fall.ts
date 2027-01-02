// Things that drop from the sky onto marks: pianos, meteors. The places come from the event's seed, so every screen shows
// the same; each page hurts only the players and cars it owns.
import { rng, clamp, V, arr } from '../core.ts';
import { edge, topAt, G, each } from './state.ts';
import { marks, put, COL, T, rings } from './props.ts';

// ---------- things that fall from the sky ----------
// Each item: t when it lands, x z where. A marker grows on the ground first, so you can step away.
const FALL = 1.5;

export const MARK = 2.1;

export function planFall(a, n, from, to, far?) {
  const r = rng(a.s),
    hx = edge('x', 3),
    hz = edge('z', 3);
  a.items = [];
  for (let i = 0; i < n; i++) {
    a.items.push({
      t: from + ((to - from) * i) / (n - 1),
      x: (r() * 2 - 1) * hx,
      z: (r() * 2 - 1) * hz,
      rx: r() * 6,
      ry: r() * 6,
      dx: far ? (r() - 0.5) * 30 : 0,
      seed: (r() * 1e9) | 0,
    });
  }
}

export function tickFall(a, pool, o) {
  let m = 0,
    n = 0;
  for (const it of a.items) {
    const left = it.t - a.t;
    if (it.done || left > MARK) {
      continue;
    }
    if (left <= 0) {
      it.done = true;
      // joined late: this one landed before we came
      if (left < -0.6) {
        continue;
      }
      land(it, o);
      continue;
    }
    it.y = topAt(it.x, it.z);
    if (m < marks.count) {
      const k = clamp(1 - (left - 0.4) / (MARK - 0.4), 0.15, 1);
      put(marks, m, it.x, it.y + 0.08, it.z, o.r * k);
      marks.setColorAt(m++, COL.set(o.mark));
    }
    if (left > FALL || !pool[n]) {
      continue;
    }
    const p = pool[n++],
      k = left / FALL;
    p.visible = true;
    p.scale.setScalar(o.size);
    p.position.set(it.x + it.dx * k, it.y + 1 + k * 46, it.z + it.dx * 0.6 * k);
    p.rotation.set(it.rx + a.t * 2.2, it.ry, a.t * 1.4);
    o.trail?.(p.position, T.set(-it.dx, -46, -it.dx * 0.6).divideScalar(FALL));
  }
  for (let i = m; i < marks.count; i++) {
    put(marks, i, 0, -99, 0, 0.001);
  }
  for (; n < pool.length; n++) {
    pool[n].visible = false;
  }
  marks.visible = rings.visible = m > 0;
  marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true;
}

function land(it, o) {
  const p = V(it.x, topAt(it.x, it.z) + 0.6, it.z);
  G.local('boom', { p: arr(p), r: o.blast, w: o.w, by: null, s: it.seed });
  hurtNear(p, o.r, o.dmg, o.w);
  hurtCars((v) => o.dmg * (1 - Math.max(0, v.p.distanceTo(p) - v.r) / o.r));
}

// the host knocks dents in vehicles
export function hurtCars(f) {
  if (G.isHost) {
    for (const v of [...(G.vehicles?.list || [])]) {
      if (!v.dead) {
        G.vehicles.hurt(v, f(v), {});
      }
    }
  }
}

export function hurtNear(p, r, dmg, w) {
  each((q) => {
    const c = V(q.p.x, q.p.y + q.h * q.scale * 0.5, q.p.z),
      l = Math.max(0, c.distanceTo(p) - q.r * q.scale);
    if (l > r) {
      return;
    }
    const dir = c.sub(p);
    dir.y = Math.max(dir.y, 0.8);
    G.rules?.hit(q, dmg * (1 - (0.6 * l) / r), { w, dir: dir.normalize(), knock: 14 });
  });
}

export function endFall(pool) {
  marks.visible = rings.visible = false;
  for (const p of pool) {
    p.visible = false;
  }
}
