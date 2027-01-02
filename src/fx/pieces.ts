// What the skins of guns fire and what bursts out of a hit: sculpted pieces with their own ways of moving (MOVE, PATH)
// and shower(), which the skins call. A new skin effect is a row in these tables.

import * as THREE from 'three';
import { G, V, clamp, rr, pick } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { ammo, dyeing } from '../skins/ammo.ts';
import { A, B, D, E, M, Q, Z, col, floorAt, rndDir, upload } from './base.ts';
import { INK, TAU } from './sizes.ts';
import { Slots } from './pools.ts';
import { fx } from './effects.ts';
import { cubes, pieces, soft, sparks } from '../fx.ts';

// ---------- what the skins of guns fire, and what bursts out of a hit
// how a piece moves: g falls, b bounces, drag, w turns, face = flat to the camera on one spot
export const MOVE = {
  fall: { g: 22, b: 0.42, life: 0.8, w: 9 },
  float: { g: -4, drag: 2.6, life: 0.8, w: 1.5 },
  sway: { g: 6, drag: 3, life: 1.2, w: 3, sway: 1 },
  out: { drag: 3, life: 0.22, w: 12 },
  rain: { g: 30, life: 0.4, w: 6 },
  still: { drag: 6, life: 0.35, w: 2 },
  jump: { life: 0.25, w: 0, jump: 1 },
  in: { life: 0.28, w: 8, in: 1 },
  wild: { life: 0.6, w: 2, wild: 1 },
  pop: { life: 0.2, face: 1 },
  drop: { life: 0.16, face: 2 },
};
// how a bullet strays from its straight line, s metres from the gun: sideways in W[0], up in W[1]. It always starts and ends on the line
const W = [0, 0];
const jitter = (s) => {
  const v = Math.sin(s * 127.1) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const PATH = {
  wave: (s) => {
    W[0] = Math.sin(s * 1.1) * 0.17;
  },
  spiral: (s) => {
    W[0] = Math.cos(s * 1.5) * 0.2;
    W[1] = Math.sin(s * 1.5) * 0.2;
  },
  stairs: (s) => {
    W[1] = Math.round(Math.sin(s * 0.8) * 2) * 0.15;
    W[0] = Math.round(Math.cos(s * 0.5)) * 0.12;
  },
  jump: (s) => {
    W[0] = jitter(Math.floor(s / 2.2)) * 0.3;
    W[1] = jitter(Math.floor(s / 2.2) + 9) * 0.25;
  },
  hop: (s) => {
    W[1] = Math.abs(Math.sin(s * 0.55)) * 0.42;
  },
  wild: (s, z) => {
    W[0] = Math.sin(s * 0.9 + z) * 0.32;
    W[1] = Math.cos(s * 1.3 + z) * 0.28;
  },
  glide: (s, z) => {
    W[0] = Math.sin(s * 0.3 + z) * 0.25;
    W[1] = Math.sin(s * 0.45) * 0.25;
  },
  arch: () => {
    W[1] = 0.5;
  },
};
// the streak behind it, strand i of o.n, at s metres, k = 0 at the gun to 1 at the end
const LINE = {
  dash: () => {},
  ribbon: (o, i, s, k) => {
    const x = (i - (o.n - 1) / 2) * o.gap * (o.slash ? 0.4 + k : 1);
    W[o.tall ? 1 : 0] = x;
  },
  wave: (o, i, s) => {
    const a = Math.sin(s * 1.5 + (i * TAU) / o.n) * o.amp;
    W[0] = o.tall ? a * 0.4 : a;
    W[1] = o.tall ? a + i * 0.1 : a * 0.3;
  },
  helix: (o, i, s, k) => {
    const a = (i * TAU) / o.n + (o.turns ? k * o.turns * TAU : s * 1.5),
      r = o.amp * (o.in ? 2 - 2 * k : 1);
    W[0] = Math.cos(a) * r;
    W[1] = Math.sin(a) * r;
  },
  bolt: (o) => {
    W[0] = rr(-1, 1) * o.amp;
    W[1] = rr(-1, 1) * o.amp;
  },
  tear: (o) => {
    W[0] = rr(-1, 1) * o.amp;
    W[1] = rr(-1, 1) * o.amp;
  },
  grid: (o, i, s, k, n) => {
    W[0] = (((n + 1) >> 1) & 1) * o.amp;
    W[1] = ((n >> 1) & 1) * o.amp;
  },
};
// which way a mesh flies. Meshes look along +z, the others are turned so that they do
const HALF = Math.PI / 2,
  turned = (x, y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0));
const AHEAD = {
  y: turned(HALF, 0),
  '-y': turned(-HALF, 0),
  x: turned(0, -HALF),
  w: turned(0, HALF),
  d: turned(-HALF, 0),
};
export const QS = new THREE.Quaternion(),
  EY = new THREE.Euler(0, 0, 0, 'YXZ'),
  SIDE = V(),
  LIFT = V(),
  CUT = V(),
  A2 = V();
let pieceMat, pieceInk;
// Small meshes of any kind in a fixed number of draw calls: each of the sets shows one mesh at a time, whichever is needed.
// When all are busy with other meshes, or the mesh is still on its way, add gives null
export class Pieces extends Slots {
  cam: () => THREE.Camera;
  /** pieces that arrived this frame */
  done: any[];
  sets: any[];
  stamp: number;
  was: number;
  arrive?: (o: any, k: number) => void;
  constructor(scene, n, sets, cam) {
    super(n, () => ({ p: V(), v: V(), r: V(), w: V(), from: V(), to: V(), set: null, c: null }));
    this.cam = cam;
    this.done = [];
    pieceMat ||= toon();
    pieceInk ||= inkMat(0.016);
    const A = G.assets;
    this.sets = Array.from({ length: sets }, () => {
      const m = new THREE.InstancedMesh(A.geo.banana, pieceMat, 64),
        i = new THREE.InstancedMesh(A.ink.banana, pieceInk, 64);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3).setUsage(
        THREE.DynamicDrawUsage,
      );
      i.instanceMatrix = m.instanceMatrix;
      m.frustumCulled = i.frustumCulled = m.visible = i.visible = false;
      m.count = i.count = 0;
      scene.add(m, i);
      return { m, i, k: '', n: 0, busy: 0, used: 0, r: 1, c: null };
    });
  }
  find(k) {
    const A = G.assets;
    if (!A.has(k)) {
      A.want(k);
      return null;
    }
    let free = null;
    for (const q of this.sets) {
      if (q.k === k) {
        return q;
      }
      if (!q.busy && (!free || q.used < free.used)) {
        free = q;
      }
    }
    if (!free) {
      return null;
    }
    const g = A.geo[k];
    free.k = k;
    free.m.geometry = g;
    free.i.geometry = A.ink[k];
    free.r = g.boundingSphere.radius;
    free.c = g.boundingSphere.center;
    return free;
  }
  // r = how big in metres from the middle
  add(k, x, y, z, vx, vy, vz, r, life, c) {
    const set = this.find(k);
    if (!set) {
      return null;
    }
    const o = this.take(life);
    if (o.set && o.counted) {
      o.set.busy--;
    }
    o.set = set;
    o.counted = true;
    set.busy++;
    set.used = ++this.stamp || (this.stamp = 1);
    o.p.set(x, y, z);
    o.v.set(vx, vy, vz);
    o.s = r;
    o.c = c ? col(c) : null;
    o.r.set(rr(0, 6), rr(0, 6), rr(0, 6));
    o.w.set(rr(-1, 1), rr(-1, 1), rr(-1, 1));
    o.g = o.b = o.drag = 0;
    o.fl = -99;
    o.T = MOVE.fall;
    o.e = null;
    o.land = 0;
    o.z = rr(0, 9);
    return o;
  }
  // from a to b in a straight line, strays and turns the way e says
  fly(e, a, b, r, hit) {
    const L = CUT.copy(b).sub(a).length();
    const o = this.add(
      Array.isArray(e.m) ? pick(e.m) : e.m,
      a.x,
      a.y,
      a.z,
      0,
      0,
      0,
      r,
      clamp(L / 62, 0.07, 0.36),
      e.tint ? pick(e.mix) : null,
    );
    if (!o) {
      return null;
    }
    o.e = e;
    o.from.copy(a);
    o.to.copy(b);
    o.v.copy(CUT).divideScalar(L);
    o.L = L;
    o.land = hit;
    o.n = dyeing();
    return o;
  }
  step(dt) {
    if (!this.live && !this.was) {
      return;
    }
    this.was = this.live;
    for (const q of this.sets) {
      q.n = 0;
    }
    let live = 0;
    for (const o of this.a) {
      if (o.t >= o.life) {
        if (o.counted) {
          o.counted = false;
          o.set.busy--;
        }
        continue;
      }
      if ((o.t += dt) >= o.life) {
        if (o.land) {
          o.t = o.life - 1e-6;
          this.done.push(o);
          live++;
        } else {
          o.counted = false;
          o.set.busy--;
        }
        continue;
      }
      live++;
      const q = o.set;
      if (q.n >= 64) {
        continue;
      }
      const k = o.t / o.life;
      let s = o.s;
      if (o.e) {
        s *= this.along(o, k);
      } else {
        s *= this.loose(o, k, dt);
      }
      s = Math.max(0.0001, s / q.r);
      // turns around its middle. A strike from above stands on the spot instead
      A.copy(o.p).sub(B.copy(q.c).multiplyScalar(s).applyQuaternion(Q));
      if (!o.e && o.T.face == 2) {
        A.y += o.s;
      }
      M.compose(A, Q, B.setScalar(s)).toArray(q.m.instanceMatrix.array, q.n * 16);
      const c = o.c?.l,
        t = q.m.instanceColor.array,
        j = q.n * 3;
      t[j] = c ? c.r : 1;
      t[j + 1] = c ? c.g : 1;
      t[j + 2] = c ? c.b : 1;
      q.n++;
    }
    for (const q of this.sets) {
      q.m.count = q.i.count = q.n;
      q.m.visible = q.n > 0;
      q.i.visible = q.n > 0 && fx.q > 0.2;
      if (q.n) {
        upload(q.m.instanceMatrix, q.n);
        upload(q.m.instanceColor, q.n);
      }
    }
    this.live = live;
    // bullets that have arrived burst once the loop is over, or they would take places it has yet to visit
    for (const o of this.done) {
      const k = o.land;
      o.land = 0;
      o.t = o.life;
      this.live--;
      this.arrive?.(o, k);
    }
    this.done.length = 0;
  }
  // a bullet. Leaves its turn in Q and gives back how much of its size to show
  along(o, k) {
    const { e, v } = o,
      s = k * o.L,
      a = o.t * (e.spin || 0),
      turn = e.step ? Math.floor(a / HALF) * HALF : a;
    o.p.lerpVectors(o.from, o.to, k);
    if (e.path) {
      const f = Math.sin(k * Math.PI) * Math.min(1, o.L / 10);
      W[0] = W[1] = 0;
      PATH[e.path](s, o.z);
      sides(v);
      o.p.addScaledVector(SIDE, W[0] * f).addScaledVector(LIFT, W[1] * f);
    }
    const yaw = Math.atan2(v.x, v.z),
      f = e.f;
    if (f == 'up') {
      Q.setFromEuler(EY.set(0, yaw + turn, 0));
    } else {
      Q.setFromEuler(EY.set(-Math.asin(clamp(v.y, -1, 1)), yaw, 0));
      if (f == 't') {
        EY.set(turn, turn * 0.7, 0);
      } else if (f == 'w' || f == 'e') {
        EY.set(turn, 0, 0);
      } else if (f == 'd') {
        EY.set(0, turn, 0);
      } else {
        EY.set(0, 0, turn);
      }
      Q.multiply(QS.setFromEuler(EY));
      if (AHEAD[f]) {
        Q.multiply(AHEAD[f]);
      }
    }
    // small at first, so it never hides what I aim at
    return Math.min(1, 0.3 + s * 0.2);
  }
  loose(o, k, dt) {
    const T = o.T;
    if (T.face) {
      Q.copy(this.cam().quaternion);
      if (T.face == 1) {
        Q.multiply(QS.setFromAxisAngle(Z, o.w.z * 0.5));
      }
      return k < 0.25 ? 0.4 + 2.8 * k : 1.1 - Math.max(0, k - 0.7) * 3;
    }
    if (T.jump) {
      if (Math.random() < 0.3) {
        o.p.addScaledVector(o.v, dt * 4);
      }
    } else {
      o.v.y -= o.g * G.air * dt;
      if (o.drag) {
        o.v.multiplyScalar(Math.exp(-o.drag * dt));
      }
      if (T.wild) {
        o.v.x += Math.sin(o.t * 31 + o.z) * 60 * dt;
        o.v.y += Math.cos(o.t * 23 + o.z) * 60 * dt;
      }
      o.p.addScaledVector(o.v, dt);
      if (T.sway) {
        o.p.x += Math.sin(o.t * 5 + o.z) * 0.9 * dt;
        o.p.z += Math.cos(o.t * 4 + o.z) * 0.9 * dt;
      }
      if (o.p.y < o.fl && o.v.y < 0) {
        o.p.y = o.fl;
        o.v.y *= -o.b;
        o.v.x *= 0.7;
        o.v.z *= 0.7;
        o.w.multiplyScalar(0.6);
      }
      o.r.addScaledVector(o.w, dt * T.w);
    }
    Q.setFromEuler(E.set(o.r.x, o.r.y, o.r.z));
    return k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
  }
  clear() {
    super.clear();
    for (const o of this.a) {
      o.counted = false;
    }
    for (const q of this.sets) {
      q.busy = 0;
    }
    this.done.length = 0;
    this.was = 1;
  }
}
// the two directions across a flight, in SIDE and LIFT
function sides(d) {
  SIDE.set(-d.z, 0, d.x);
  if (SIDE.lengthSq() < 1e-4) {
    SIDE.set(1, 0, 0);
  }
  LIFT.crossVectors(SIDE.normalize(), d);
}
// Throws the rows of a skin out of a point. out = where they are drawn, k how many, big how large, sp how fast, d = which way they fly off
export function shower(e, rows, at, out, k = 1, big = 1, sp = 1, d = null) {
  for (const [what, n, s, speed, move, tint] of rows) {
    const T = MOVE[move];
    if (what == 'ring') {
      if (Math.random() < k) {
        out.ring?.(at, s * big * 1.8, 0.25, e.pal[1], 0);
      }
      continue;
    }
    if (what == 'splat') {
      if (Math.random() < n * k) {
        out.splat?.(at, e.pal[1], s * big);
      }
      continue;
    }
    let c = n * k;
    c = Math.floor(c) + (Math.random() < c % 1 ? 1 : 0);
    if (T.face) {
      c = Math.min(c, Math.ceil(n));
    }
    while (c-- > 0) {
      const v = speed * sp,
        r = s * big * rr(0.8, 1.2),
        life = T.life * rr(0.75, 1.25) * (big > 1.2 ? 1.3 : 1);
      rndDir(D, T.g > 9 ? -0.2 : -1).multiplyScalar(v * rr(0.5, 1));
      if (T.g > 9) {
        D.y += v * 0.6;
      }
      if (d) {
        D.addScaledVector(d, v * 0.5);
      }
      let { x, y, z } = at;
      // comes from outside and ends in the middle
      if (T.in) {
        x += D.x * life;
        y += D.y * life;
        z += D.z * life;
        D.negate();
      } else if (T.face == 1 && c) {
        x += D.x * 0.08;
        y += D.y * 0.08;
        z += D.z * 0.08;
      }
      const q = out[what]
        ? out[what](x, y, z, D.x, D.y, D.z, r, life, e)
        : out.piece(what, x, y, z, D.x, D.y, D.z, r, life, tint ? pick(e.mix) : null);
      if (!q) {
        continue;
      }
      q.g = T.g || 0;
      q.drag = T.drag || 0;
      q.b = T.b || 0;
      if (q.T) {
        q.T = T;
      }
      q.fl = out.floor?.(at, r) ?? -99;
    }
  }
}
/** One colour of a skin effect. */
export const tone = (e) => pick(e.mix || e.pal);
// the pools of the match
export const OUT = {
  piece(k, x, y, z, vx, vy, vz, r, life, c) {
    return (
      pieces.add(k, x, y, z, vx, vy, vz, r, life, c) ||
      cubes.add(x, y, z, vx, vy, vz, r * 0.9, life, c || tone(ammo(1) || NOSKIN))
    );
  },
  cube: (x, y, z, vx, vy, vz, r, life, e) => cubes.add(x, y, z, vx, vy, vz, r, life, tone(e)),
  spark(x, y, z, vx, vy, vz, r, life, e) {
    const q = sparks.add(x, y, z, vx || 0.01, vy, vz, r, life, tone(e));
    q.line = 0.8;
    return q;
  },
  puff(x, y, z, vx, vy, vz, r, life, e) {
    const q = soft.add(x, y, z, vx, vy, vz, r, life, e.mix ? pick(e.mix) : e.pal[0], e.mix ? e.pal[0] : e.pal[1]);
    q.grow = 0.06;
    q.op = 0.8;
    q.ink = 0.6;
    q.thin = 0.6;
    return q;
  },
  hot(x, y, z, vx, vy, vz, r, life) {
    const q = soft.add(x, y, z, vx, vy, vz, r, life * 0.7);
    q.grow = 0.05;
    q.heat = 1.5;
    return q;
  },
  ring: (p, R, d, c) => fx.ring(p, R, d, c, 0),
  splat: (p, c, s) => fx.splat(p, c, s),
  // the same point is asked for once per piece
  floor(p, r) {
    const l = (this.last ||= V(1e9));
    if (!l.equals(p)) {
      l.copy(p);
      this.y = floorAt(p.x, p.z, p.y + 0.5);
    }
    return this.y + r * 0.7;
  },
};
/** nuke: the big one. quiet: no sound. c, c2: colours of what flies. */
export type Blast = { nuke?: boolean; quiet?: boolean; c?: string; c2?: string; [more: string]: any };
const NOSKIN = { pal: ['#fff', '#fff', '#fff'] };
// the streak of a bullet: one moving dash, or a few strands that stay for a blink
export function streaks(e, a, b, w, f) {
  const [kind, o = {}] = e.line;
  if (kind == 'none') {
    return;
  }
  const n = f > 0.5 ? o.n || 1 : 1,
    L = CUT.copy(b).sub(a).length(),
    from = Math.min(1.5, L * 0.12);
  CUT.divideScalar(L);
  sides(CUT);
  const straight = kind == 'dash' || kind == 'ribbon',
    N = straight ? 1 : clamp(Math.round(L / 1.7), 3, w < 1 ? 6 : 12);
  for (let i = 0; i < n; i++) {
    let c;
    if (o.ink && i % 2) {
      c = INK;
    } else if (o.slash && i == 1) {
      c = INK;
    } else if (n > 1 && e.mix) {
      c = e.mix[i % e.mix.length];
    } else {
      c = e.pal[i % 2];
    }
    const thick = (o.w || 0.7) * (w < 1 ? 1 : 1.5);

    if (straight && !o.full) {
      W[0] = W[1] = 0;
      LINE[kind](o, i, 0, 0.5);
      const len = Math.min(4, L * 0.45),
        v = Math.max(105, L / 0.1),
        s = from + len / 2;
      const q = sparks.add(
        a.x + CUT.x * s + SIDE.x * W[0] + LIFT.x * W[1],
        a.y + CUT.y * s + SIDE.y * W[0] + LIFT.y * W[1],
        a.z + CUT.z * s + SIDE.z * W[0] + LIFT.z * W[1],
        CUT.x * v,
        CUT.y * v,
        CUT.z * v,
        thick,
        Math.max(0.03, (L - len) / v),
        c,
      );
      q.line = len / thick;
      q.hold = 1;
      continue;
    }
    for (let j = 0; j <= N; j++) {
      const k = j / N,
        s = from + (L - from) * k;
      W[0] = W[1] = 0;
      LINE[kind](o, i, s, k, j);
      // tied to the gun and to what it hit
      const t = kind == 'tear' || straight ? 1 : Math.min(1, j, N - j + (o.in ? 1 : 0));
      A.copy(a)
        .addScaledVector(CUT, s)
        .addScaledVector(SIDE, W[0] * t)
        .addScaledVector(LIFT, W[1] * t);
      if (j) {
        D.copy(A).sub(B);
        const l = D.length();
        if (l > 0.01) {
          // torn lines are level pieces that do not meet
          if (kind == 'tear') {
            D.copy(CUT);
          }
          const q = sparks.add(
            (A.x + B.x) / 2,
            (A.y + B.y) / 2,
            (A.z + B.z) / 2,
            (D.x / l) * 0.01,
            (D.y / l) * 0.01,
            (D.z / l) * 0.01,
            thick,
            w < 1 ? 0.075 : 0.15,
            c,
          );
          q.line = (l / thick) * (kind == 'tear' ? 0.8 : 1.04);
          q.hold = w < 1 ? 1 : 0;
        }
      }
      B.copy(A);
    }
  }
}
