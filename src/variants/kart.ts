// Kart chaos: four laps in buggies on a track that hangs over the map and loses pieces every lap.
// The buggies are the ones of js/vehicles.js, but on this track they drive by drive() below (G.surface), an arcade
// kart: raised edges bounce, drifting charges a turbo, a gap always has a ramp before it and a broken half leaves a lane.
// The track follows from X.seed alone. The host says who sits where, who got a box, what flies and who is hit;
// every page moves its own buggies.
import * as THREE from 'three';
import { V, arr, clamp, lerp, rr } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { paint, levelNow } from '../rules.ts';
import { icon } from '../icons.ts';
import { once } from '../hints.ts';
import type { KartShot } from '../types/modes.ts';

const PI = Math.PI,
  TAU = PI * 2,
  LAPS = 4,
  WIDE = 5.5,
  GO = 5,
  BACK = 2,
  CAR = 40,
  CP = 10,
  CELL = 6;
const PRIZE = [60, 45, 35, 25, 20, 15, 10, 10],
  LAP_PAY = 5,
  WAIT = 12,
  PARTY = 3.5,
  BOXBACK = 3;
// metres a second, and what pulls a kart down
const TOP = 27,
  BOOST = 41,
  GRAV = 27,
  RAIL = WIDE - 0.9,
  WARN = 3.5;
const ITEMS = ['boost', 'rocket', 'peel', 'blast'],
  ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const NAMES = { boost: 'Turbo', rocket: 'Rocket', peel: 'Banana peel', blast: 'Shockwave' };
const DOES = {
  boost: 'turbo boost',
  rocket: 'rocket the one ahead',
  peel: 'drop a peel behind',
  blast: 'blast karts near you',
};
const HANDS = { easy: 0.9, medium: 0.96, hard: 1 };

let X = null,
  G = null,
  S = null,
  hud = null;
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  A = V(),
  B = V(),
  C = V(),
  ONE = V(1, 1, 1),
  NONE = V(),
  COL = new THREE.Color();
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const P = (id) => G.players.get(id);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const car = (id) => {
  const k = S.car.get(id);
  return k == null ? null : G.vehicles.list.find((v) => v.i == CAR + k) || null;
};
const play = (n, p) => G.audio?.play?.(n, { p });

// ---------- the track ----------
// a loop that goes twice round the middle and crosses itself once, on a bridge
function shape() {
  const r = X.rng(X.seed),
    b = G.world.bounds,
    ax = b.x - 6,
    az = b.z - 6,
    a = r() * TAU,
    c = r() * TAU,
    way = r() < 0.5 ? -1 : 1;
  // well over everything one can stand on where the map starts people
  const high = clamp(Math.max(...G.world.spawns.map((q) => q.y)) + 14, 26, 46);
  const fine = [];
  let len = 0;
  for (let i = 0; i <= 900; i++) {
    const t = (i / 900) * TAU * 2,
      k = 0.74 + 0.24 * Math.cos(t / 2) + 0.06 * Math.sin(3 * t + a);
    const q = {
      x: ax * k * Math.cos(t * way),
      y: high + 5 + 4.2 * Math.sin(t / 2) + 0.8 * Math.sin(3 * t + c),
      z: az * k * Math.sin(t * way),
      at: 0,
    };
    if (i) {
      len += Math.hypot(q.x - fine[i - 1].x, q.z - fine[i - 1].z);
    }
    q.at = len;
    fine.push(q);
  }
  const N = Math.max(60, Math.round(len / 3.5 / CP) * CP),
    pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const at = (len * i) / N;
    while (fine[j + 1].at < at) {
      j++;
    }
    const p = fine[j],
      q = fine[j + 1],
      k = (at - p.at) / (q.at - p.at || 1);
    pts.push(V(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k));
  }
  const seg = pts.map((p, i) => {
    const q = pts[(i + 1) % N],
      dx = q.x - p.x,
      dz = q.z - p.z,
      l = Math.hypot(dx, dz);
    return {
      p,
      q,
      l,
      dx: dx / l,
      dz: dz / l,
      yaw: Math.atan2(-dx, -dz),
      mid: V().addVectors(p, q).multiplyScalar(0.5),
      side: V(-dz / l, 0, dx / l),
    };
  });
  const grid = new Map();
  seg.forEach((s, i) => {
    const m = WIDE + 1.5;
    for (
      let x = Math.floor((Math.min(s.p.x, s.q.x) - m) / CELL);
      x <= Math.floor((Math.max(s.p.x, s.q.x) + m) / CELL);
      x++
    ) {
      for (
        let z = Math.floor((Math.min(s.p.z, s.q.z) - m) / CELL);
        z <= Math.floor((Math.max(s.p.z, s.q.z) + m) / CELL);
        z++
      ) {
        const key = x * 1000 + z;
        if (!grid.has(key)) {
          grid.set(key, []);
        }
        grid.get(key).push(i);
      }
    }
  });
  const pads = [0.12, 0.37, 0.62, 0.87].map((k) => Math.round(N * k)),
    rows = [0.25, 0.5, 0.75].map((k) => Math.round(N * k));
  return { N, seg, grid, pads, rows, holes: breaks(r, N, pads, rows), high };
}
// what goes at the second and at the last lap. keep 0: the whole width for two pieces, with a ramp before it.
// keep 1 or 2: one half for three pieces, the other stays. Never near the start, a pad, a box or another hole
function breaks(r, N, pads, rows) {
  const free = [],
    holes = [],
    taken = [...pads, ...rows];
  for (let i = 12; i < N - 12; i++) {
    free.push(i);
  }
  for (let i = free.length; --i > 0;) {
    const j = (r() * (i + 1)) | 0;
    [free[i], free[j]] = [free[j], free[i]];
  }
  return [
    [0, 1, 1, 1],
    [0, 0, 1, 1, 1],
  ].map((wants) => {
    const out = [];
    for (const want of wants) {
      // no pad or box in the hole, and four whole pieces between two holes
      const len = want ? 3 : 2,
        i = free.find(
          (i) =>
            !taken.some((j) => j >= i && j < i + len) && holes.every((h) => i + len + 4 <= h.i || h.i + h.len + 4 <= i),
        );
      if (i == null) {
        break;
      }
      holes.push({ i, len });
      out.push({ i, len, keep: want && (r() < 0.5 ? 1 : 2) });
    }
    return out;
  });
}
// the piece under a place: its number, how far to the side, how far past its ends, and the height there
const hit = { i: 0, s: 0, t: 0, y: 0, past: 0, d: 0 };
function measure(i, x, z) {
  const s = S.seg[i],
    ax = x - s.p.x,
    az = z - s.p.z,
    t = (ax * s.dx + az * s.dz) / s.l;
  hit.i = i;
  hit.t = t;
  hit.s = ax * s.side.x + az * s.side.z;
  hit.past = Math.max(0, -t, t - 1) * s.l;
  hit.y = s.p.y + (s.q.y - s.p.y) * clamp(t, 0, 1);
  return hit;
}
const mod = (i) => ((i % S.N) + S.N) % S.N;
// the piece nearest to a place, looked for only around `from`: where the loop crosses itself this never jumps
function locate(x, z, from) {
  let best = from,
    d = 1e9;
  for (let k = -4; k <= 6; k++) {
    const i = mod(from + k),
      h = measure(i, x, z),
      q = h.past * h.past + Math.max(0, Math.abs(h.s) - WIDE) ** 2 + h.s * h.s * 0.01;
    if (q < d) {
      d = q;
      best = i;
    }
  }
  return measure(best, x, z);
}
// is there deck under this spot of this piece. The wheels still hold a little way over a missing half
const solid = (h) => !!(S.mask[h.i] & (h.s < 0 ? 1 : 2)) || (!!S.mask[h.i] && Math.abs(h.s) < 0.7);
// highest deck at or below y, for the camera and for karts that other pages drive. Where two pieces meet,
// the one the place is really over counts, so the height runs smoothly
function ground(x, z, y = 99) {
  const l = S.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL));
  let best = 0,
    past = 1e9;
  if (l) {
    for (const i of l) {
      const h = measure(i, x, z);
      if (h.t < -0.2 || h.t > 1.2 || Math.abs(h.s) > WIDE || !solid(h) || h.y > y + 0.05 || h.y < best - 2.5) {
        continue;
      }
      if (h.y > best + 2.5 || h.past < past - 0.01 || (h.past <= past + 0.01 && h.y > best)) {
        best = h.y;
        past = h.past;
      }
    }
  }
  return best;
}
function surface() {
  const b = G.world.bounds;
  return {
    // our own driving, and no wrecks: only items knock a kart about
    tough: true,
    drive,
    fence,
    // what the keys do here, for the panel of the ride (js/ui.js)
    keys: [
      [['fwd', 'left', 'back', 'right'], 'Drive'],
      [['jump', 'slide'], 'Drift'],
      [['fire'], 'Use item'],
    ],
    pads: [],
    map: { bx: b.x + 6, bz: b.z + 6, deep: 0, sea: null },
    ground,
    float: ground,
    solid: () => false,
    slick: () => false,
    hazard: () => '',
    ray: () => null,
  };
}

// ---------- the kart ----------
function kartOf(id) {
  let k = S.kart.get(id);
  if (!k) {
    S.kart.set(
      id,
      (k = {
        at: mod(S.prog.get(id) ?? 0),
        rev: 0,
        started: false,
        jumped: -1,
        dir: 0,
        charge: 0,
        held: false,
        stun: 0,
        safe: 0,
        puff: 0,
        wrong: 0,
      }),
    );
  }
  return k;
}
const turbo = (id, t) => S.boost.set(id, Math.max(S.boost.get(id) || 0, t));
const mineNow = (p) => p.id === G.me;
// the raised edges: put back inside, and what went outwards comes back in. Gives how hard it hit
function rails(v, h) {
  const s = S.seg[h.i],
    out = Math.abs(h.s) - RAIL,
    way = Math.sign(h.s);
  if (out <= 0 || v.p.y < h.y - 1.2 || v.p.y > h.y + 7) {
    return 0;
  }
  v.p.x -= s.side.x * way * out;
  v.p.z -= s.side.z * way * out;
  const go = (v.v.x * s.side.x + v.v.z * s.side.z) * way;
  if (go <= 0) {
    return 0.01;
  }
  const back = go + Math.min(go * 0.5 + 2, 8);
  v.v.x -= s.side.x * way * back;
  v.v.z -= s.side.z * way * back;
  return go;
}
// karts that pushed each other stay on the road too
function fence(v) {
  if (S && v.driver) {
    rails(v, locate(v.p.x, v.p.z, kartOf(v.driver).at));
  }
}
// how fast this one may go today: the race stays close
function pace(p) {
  const q = S.prog.get(p.id) ?? 0;
  if (p.bot) {
    return clamp(1 - (q - S.human) * 0.012, 0.8, 1.22) * HANDS[levelNow()];
  }
  return 1 + clamp((S.first - q - 4) * 0.007, 0, 0.17);
}
// hold jump or slide while steering: the kart slides round the bend and the longer it does, the bigger the kick after
const CHARGE = [
  [1.9, 1.5, '#ff4df0'],
  [1.1, 1, '#ffb01f'],
  [0.5, 0.55, '#4be1ff'],
];
function drifting(v, p, k, o, run, dt) {
  const press = !!(o.drift || o.boost);
  if (press && !k.held && v.ground && !k.stun) {
    v.v.y = 5;
    v.ground = false;
    v.bounceV += 2;
    if (mineNow(p)) {
      G.audio?.play?.('jump', { own: 1, vol: 0.6 });
    }
  }
  k.held = press;
  if (press && !k.dir && Math.abs(o.strafe) > 0.25 && run > 12 && !k.stun) {
    k.dir = Math.sign(o.strafe);
  }
  if (!k.dir) {
    return;
  }
  if (press && run > 9 && !k.stun) {
    k.charge += dt * (o.strafe * k.dir > 0.2 ? 1.25 : 0.85);
    return;
  }
  const got = !k.stun && CHARGE.find((c) => k.charge >= c[0]);
  if (got) {
    turbo(p.id, got[1]);
    kick(v, p);
  }
  k.dir = k.charge = 0;
}
function kick(v, p) {
  play('jet', v.p);
  if (mineNow(p)) {
    G.fx?.shake?.(0.22);
    G.input?.rumble?.(0.6, 140);
  }
}
function sparks(v, k, dt) {
  if (!k.dir || !v.ground || (k.puff -= dt) > 0) {
    return;
  }
  k.puff = 0.04;
  const c = CHARGE.find((q) => k.charge >= q[0])?.[2] || '#fff6e8',
    fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw);
  for (const way of [-1, 1]) {
    G.fx?.puff?.({
      p: V(v.p.x - fx * 1.9 - fz * way * 1.4, v.p.y + 0.25, v.p.z - fz * 1.9 + fx * way * 1.4),
      v: V(rr(-2, 2), rr(1, 4), rr(-2, 2)),
      s: rr(0.16, 0.34),
      heat: 1.6,
      life: 0.24,
      c,
      c2: c,
    });
  }
}
// off the deck too far: straight back onto the next whole piece, facing on, safe for a moment
function rescue(v, p, k) {
  let i = k.at;
  for (let n = 0; n < S.N && (S.mask[i] != 3 || S.mask[mod(i + 1)] != 3 || S.mask[mod(i + 2)] != 3); n++) {
    i = mod(i + 1);
  }
  const s = S.seg[i];
  v.p.copy(s.mid);
  v.v.set(s.dx * 16, 0, s.dz * 16);
  v.yaw = s.yaw;
  v.ground = true;
  v.steer = 0;
  Object.assign(k, { at: i, jumped: -1, dir: 0, charge: 0, stun: 0, safe: G.time + 2.2 });
  S.boost.delete(p.id);
  G.fx?.ring?.(V(v.p.x, v.p.y + 0.2, v.p.z), 5, 0.45, '#ffcb1f', true);
  play('crate', v.p);
  if (mineNow(p)) {
    p.yaw = v.yaw;
    G.fx?.flash?.('#ffffff', 0.25);
  }
}
// one fixed step of one kart of mine, called by js/vehicles.js in place of its own driving
function drive(v, p, o, dt) {
  if (!S || !p) {
    return;
  }
  const k = kartOf(p.id);
  if (G.time < GO) {
    // stand dead still on the grid; a late foot on the gas gives a flying start
    v.v.set(0, 0, 0);
    v.boosting = false;
    v.ground = true;
    if (o.fwd > 0) {
      k.rev += dt;
    }
    return;
  }
  if (!k.started) {
    k.started = true;
    if (p.bot ? Math.random() < 0.5 : k.rev > 0.1 && k.rev < 1.3) {
      turbo(p.id, 1.4);
      kick(v, p);
    }
  }
  if (v.p.distanceToSquared(S.seg[k.at].mid) > 400) {
    k.at = mod(S.prog.get(p.id) ?? 0);
  }
  let h = locate(v.p.x, v.p.z, k.at);
  k.at = h.i;
  if (!isFinite(v.p.x + v.p.y + v.p.z + v.v.x + v.v.y + v.v.z + v.yaw) || v.p.y < h.y - 5 || Math.abs(h.s) > WIDE + 8) {
    rescue(v, p, k);
    return;
  }
  const fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw);
  let run = v.v.x * fx + v.v.z * fz,
    slip = v.v.x * -fz + v.v.z * fx;
  k.stun = Math.max(0, k.stun - dt);
  drifting(v, p, k, o, run, dt);

  // pads, ramps and the engine
  if (v.ground && S.pads.includes(h.i)) {
    if (!(S.boost.get(p.id) > 0.3)) {
      kick(v, p);
    }
    turbo(p.id, 0.9);
  }
  const left = S.boost.get(p.id) || 0;
  if (left > 0) {
    S.boost.set(p.id, left - dt);
  }
  v.boosting = left > 0;
  // no key held still rolls on
  const gas = o.fwd ? Math.sign(o.fwd) : 0.6,
    top = TOP * pace(p);
  if (k.stun) {
    run = lerp(run, Math.min(run, TOP * 0.35), Math.min(1, dt * 4));
  } else if (left > 0) {
    run = lerp(run, Math.max(BOOST, top + 8), Math.min(1, dt * 7));
  } else if (gas < 0) {
    run = Math.max(-10, run - (run > 0 ? 50 : 22) * dt);
  } else {
    run =
      run < top * gas
        ? Math.min(top * gas, run + (run < 14 ? 40 : 22) * dt)
        : lerp(run, top * gas, Math.min(1, dt * 1.6));
  }

  // steering, on the road and in the air alike
  v.steer = lerp(v.steer, k.stun ? 0 : o.strafe, Math.min(1, dt * 12));
  const bite = clamp(Math.abs(run) / 7, 0, 1) * (run < -0.5 ? -1 : 1);
  const turn = k.dir ? k.dir * (1.75 + v.steer * k.dir * 1.05) : v.steer * lerp(2.5, 1.9, clamp((run - 14) / 25, 0, 1));
  v.yaw -= turn * bite * dt;
  // hands off: the kart leans into the road. Facing the wrong way for a while turns it round
  const ahead2 = S.seg[mod(h.i + 2)],
    off = wrap(ahead2.yaw - v.yaw);
  k.wrong = Math.abs(off) > 2 ? k.wrong + dt : 0;
  if (!k.dir && Math.abs(o.strafe) < 0.15 && Math.abs(off) < 1.2 && run > 3) {
    v.yaw += off * Math.min(1, dt * 2.6);
  } else if (k.wrong > 1.2) {
    v.yaw += off * Math.min(1, dt * 4);
  }
  const grip = v.ground ? 10 : 2;
  slip = slip * Math.exp(-(k.dir ? 3.5 : grip) * dt) - k.dir * run * 0.45 * dt;
  v.slide = lerp(v.slide || 0, -k.dir * 0.38, Math.min(1, dt * 10));

  const nx = -Math.sin(v.yaw),
    nz = -Math.cos(v.yaw);
  v.v.x = nx * run - nz * slip;
  v.v.z = nz * run + nx * slip;
  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  h = locate(v.p.x, v.p.z, k.at);
  k.at = h.i;
  steerClear(v, h, dt);
  bounce(v, p, h, dt);
  upDown(v, p, k, h, dt);
  sparks(v, k, dt);
}
// off the edge and on: the speed stays and the nose comes round to the road, so nobody sticks to a wall
function bounce(v, p, h, dt) {
  const before = Math.hypot(v.v.x, v.v.z),
    into = rails(v, h);
  if (!into) {
    return;
  }
  const after = Math.hypot(v.v.x, v.v.z),
    off = wrap(S.seg[h.i].yaw - v.yaw);
  if (after > 1) {
    const k = (before * (into > 5 ? 0.92 : 1)) / after;
    v.v.x *= k;
    v.v.z *= k;
  }
  v.yaw += off * Math.min(1, dt * (Math.abs(off) < 1.6 ? 7 : 3));
  if (into <= 5) {
    return;
  }
  play('boing', v.p);
  v.leanV += rr(-3, 3);
  v.bounceV += 1.5;
  if (mineNow(p)) {
    G.fx?.shake?.(Math.min(0.25, into * 0.015));
  }
}
// a broken half a little way ahead nudges the kart over to the half that stays
function steerClear(v, h, dt) {
  for (let n = 0; n <= 8; n++) {
    const m = S.mask[mod(h.i + n)];
    if (m != 1 && m != 2) {
      continue;
    }
    const s = S.seg[h.i],
      way = m == 1 ? -1 : 1,
      short = WIDE * 0.45 - h.s * way;
    if (short > 0) {
      const d = Math.min(short, 11 * dt) * way;
      v.p.x += s.side.x * d;
      v.p.z += s.side.z * d;
    }
    return;
  }
}
function upDown(v, p, k, h, dt) {
  const s = S.seg[h.i],
    on = solid(h),
    along = Math.cos(wrap(s.yaw - v.yaw));
  // the ramp before a gap throws every kart over it, however slow it came. Once a visit: next lap it throws again
  if (k.jumped != h.i) {
    k.jumped = -1;
  }
  if (k.jumped != h.i && on && along > 0 && v.p.y < h.y + 2.5 && !S.mask[mod(h.i + 1)]) {
    k.jumped = h.i;
    v.ground = false;
    v.v.y = 11;
    turbo(p.id, 0.8);
    const run = Math.hypot(v.v.x, v.v.z),
      up = Math.max(28, run) / (run || 1);
    v.v.x *= up;
    v.v.z *= up;
    play('boing', v.p);
    if (mineNow(p)) {
      G.fx?.shake?.(0.3);
      G.fx?.pop?.('Jump', V(v.p.x, v.p.y + 4, v.p.z), 40, '#ffcb1f', true);
    }
  }
  if (v.ground && on) {
    v.p.y = h.y;
    v.v.y = 0;
  } else {
    v.ground = false;
    v.v.y -= GRAV * (v.v.y < 0 ? 1.15 : 1) * dt;
    v.p.y += v.v.y * dt;
    // down onto the deck, or the deck came up under it
    if (on && v.p.y <= h.y && (v.v.y <= 0 || v.p.y < h.y - 0.15) && v.p.y > h.y - 1.5) {
      const hard = -v.v.y;
      v.p.y = h.y;
      v.v.y = 0;
      v.ground = true;
      v.bounceV -= Math.min(hard * 0.3, 4);
      if (hard > 7) {
        play('land', v.p);
        if (mineNow(p)) {
          G.fx?.shake?.(0.15);
        }
      }
    }
  }
  const want = v.ground ? Math.atan2(s.q.y - s.p.y, s.l) * along : clamp(v.v.y * 0.025, -0.35, 0.4);
  v.pitch = lerp(v.pitch, want, Math.min(1, dt * 12));
}

// ---------- looks ----------
function many(g, n, ink) {
  const o = new THREE.InstancedMesh(g.geo, toon(), n),
    line = new THREE.InstancedMesh(g.ink, ink, n);
  line.instanceMatrix = o.instanceMatrix;
  o.frustumCulled = line.frustumCulled = false;
  for (let i = 0; i < n; i++) {
    o.setColorAt(i, COL.set('#fff'));
  }
  X.layer.add(o, line);
  return o;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const put = (o, i, x, y, z, yaw, pitch, roll = 0, s = ONE) =>
  o.setMatrixAt(i, M4.compose(C.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), s));
// one half of a piece of track. side -1 or 1
function halfPiece(i, side, drop, turn) {
  const s = S.seg[i],
    n = i * 2 + (side > 0 ? 1 : 0),
    gone = drop > 40;
  const yaw = Math.atan2(s.dx, s.dz),
    pitch = -Math.atan2(s.q.y - s.p.y, s.l);
  put(
    S.deck,
    n,
    s.mid.x + (s.side.x * side * WIDE) / 2,
    s.mid.y - 0.35 - drop,
    s.mid.z + (s.side.z * side * WIDE) / 2,
    yaw,
    pitch + turn * 0.6,
    turn,
    gone ? NONE : ONE,
  );
  put(
    S.curb,
    n,
    s.mid.x + s.side.x * side * (WIDE - 0.15),
    s.mid.y + 0.45 - drop,
    s.mid.z + s.side.z * side * (WIDE - 0.15),
    yaw,
    pitch + turn * 0.6,
    turn,
    gone ? NONE : ONE,
  );
  S.deck.instanceMatrix.needsUpdate = S.curb.instanceMatrix.needsUpdate = true;
}
// what shows where the track will go: a red glow on the doomed pieces, ramps before gaps, arrows on the half that stays
function warnings(long, ink, chevron) {
  const all = S.holes.flat();
  S.glow = new THREE.InstancedMesh(
    box(WIDE - 0.2, 0.12, long),
    new THREE.MeshBasicMaterial({ color: '#ff2a3d', transparent: true, opacity: 0.6, depthWrite: false }),
    all.reduce((n, h) => n + h.len * 2, 0) || 1,
  );
  S.glow.frustumCulled = false;
  X.layer.add(S.glow);
  for (let i = 0; i < S.glow.count; i++) {
    put(S.glow, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  const ramps = many(
    paint([
      [box(WIDE * 2 - 1.2, 0.3, long), '#ffcb1f'],
      [chevron(), '#ee2f78', -2.4, 0.3, 0],
      [chevron(), '#ee2f78', 2.4, 0.3, 0],
    ]),
    5,
    ink,
  );
  const arrows = many(paint([[chevron(), '#ffcb1f']]), 16, ink);
  for (let i = 0; i < 5; i++) {
    put(ramps, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  for (let i = 0; i < 16; i++) {
    put(arrows, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  let g = 0,
    r = 0,
    a = 0;
  for (const h of all) {
    h.glow = g;
    g += h.len * 2;
    h.signs = [];
    const s = S.seg[mod(h.i - 1)],
      yaw = Math.atan2(s.dx, s.dz),
      pitch = -Math.atan2(s.q.y - s.p.y, s.l);
    if (!h.keep && r < 5) {
      h.signs.push({ o: ramps, n: r++, p: V(s.mid.x, s.mid.y + 0.55, s.mid.z), yaw, pitch: pitch - 0.3 });
    } else if (h.keep) {
      for (let back = 1; back < 3 && a < 16; back++) {
        const q = S.seg[mod(h.i - back)],
          x = ((h.keep == 1 ? -1 : 1) * WIDE) / 2;
        h.signs.push({
          o: arrows,
          n: a++,
          p: V(q.mid.x + q.side.x * x, q.mid.y + 0.1, q.mid.z + q.side.z * x),
          yaw: Math.atan2(q.dx, q.dz),
          pitch: -Math.atan2(q.q.y - q.p.y, q.l),
        });
      }
    }
  }
}
function build() {
  const { N, seg } = S,
    ink = inkMat(0.08),
    long = seg[0].l + 0.7;
  S.deck = many(
    paint([
      [box(WIDE, 0.7, long), '#554a78'],
      [box(WIDE - 0.5, 0.1, long * 0.45), '#6a5e92', 0, 0.34, 0],
    ]),
    N * 2,
    ink,
  );
  S.curb = many(
    paint([
      [box(0.6, 0.9, long * 0.5), '#ff3d5e', 0, 0, long * 0.25],
      [box(0.6, 0.9, long * 0.5), '#fff6e6', 0, 0, -long * 0.25],
    ]),
    N * 2,
    ink,
  );
  for (let i = 0; i < N; i++) {
    halfPiece(i, -1, 0, 0);
    halfPiece(i, 1, 0, 0);
  }
  // the line
  const flag = [];
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 2; j++) {
      flag.push([
        box(WIDE / 6, 0.08, 0.7),
        (i + j) % 2 ? '#1c1230' : '#fff6e6',
        -WIDE + ((i + 0.5) * WIDE) / 6,
        0,
        j * 0.7,
      ]);
    }
  }
  const s0 = seg[0],
    line = many(paint(flag), 1, ink);
  put(line, 0, s0.p.x, s0.p.y + 0.06, s0.p.z, Math.atan2(s0.dx, s0.dz), 0);
  S.gates = many(
    paint([
      [new THREE.TorusGeometry(WIDE + 0.7, 0.35, 6, 18, PI), '#fff6e6'],
      [box(1, 1.1, 1), '#7c3df0', -WIDE - 0.7, 0.2, 0],
      [box(1, 1.1, 1), '#7c3df0', WIDE + 0.7, 0.2, 0],
      [box(2.2, 0.9, 0.6), '#ee2f78', 0, WIDE + 0.75, 0],
    ]),
    N / CP,
    ink,
  );
  for (let g = 0; g < N / CP; g++) {
    const s = seg[g * CP];
    put(S.gates, g, s.p.x, s.p.y, s.p.z, Math.atan2(s.dx, s.dz), 0, 0);
  }
  const arrow = new THREE.Shape(
    [
      [-1.6, -1],
      [0, 0.6],
      [1.6, -1],
      [1.6, 0],
      [0, 1.6],
      [-1.6, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const chevron = () => new THREE.ExtrudeGeometry(arrow, { depth: 0.12, bevelEnabled: false }).rotateX(PI / 2);
  const pads = many(
    paint([
      [box(6, 0.12, 3.6), '#ff8a1e'],
      [chevron(), '#ffcb1f', 0, 0.2, 0],
      [chevron(), '#fff6e6', 0, 0.19, -1.4],
    ]),
    S.pads.length,
    ink,
  );
  S.pads.forEach((i, n) => {
    const s = seg[i];
    put(pads, n, s.mid.x, s.mid.y + 0.04, s.mid.z, Math.atan2(s.dx, s.dz), -Math.atan2(s.q.y - s.p.y, s.l));
  });
  warnings(long, ink, chevron);
  S.boxes = [];
  for (const i of S.rows) {
    for (const side of [-3.4, 0, 3.4]) {
      S.boxes.push({ p: seg[i].mid.clone().addScaledVector(seg[i].side, side), back: 0 });
    }
  }
  S.cubes = many(
    paint([
      [box(1.2, 1.2, 1.2), '#4be1ff'],
      [box(1.32, 0.22, 1.32), '#ffcb1f', 0, 0.52, 0],
      [box(1.32, 0.22, 1.32), '#ffcb1f', 0, -0.52, 0],
      [box(0.4, 0.4, 1.3), '#ee2f78'],
      [box(1.3, 0.4, 0.4), '#ee2f78'],
    ]),
    S.boxes.length,
    ink,
  );
  const one = (parts, n) => {
    const g = paint(parts),
      m = toon(),
      out = [];
    for (let i = 0; i < n; i++) {
      const o = new THREE.Mesh(g.geo, m);
      o.add(new THREE.Mesh(g.ink, ink));
      o.visible = false;
      X.layer.add(o);
      out.push(o);
    }
    return out;
  };
  const tip = new THREE.ConeGeometry(0.4, 0.8, 8).rotateX(PI / 2);
  S.rocketMesh = one(
    [
      [new THREE.CylinderGeometry(0.4, 0.4, 1.4, 10).rotateX(PI / 2), '#fff6e6'],
      [tip, '#ff3d5e', 0, 0, 1.1],
      [box(1.4, 0.12, 0.5), '#ee2f78', 0, 0, -0.6],
      [box(0.12, 1.4, 0.5), '#ee2f78', 0, 0, -0.6],
    ],
    8,
  );
  S.peelMesh = one(
    [
      [new THREE.SphereGeometry(0.45, 8, 6), '#ffcb1f', 0, 0.35, 0],
      [new THREE.SphereGeometry(0.16, 6, 5), '#6a4a20', 0, 0.85, 0],
      ...[0, 1, 2, 3].map((k) => [
        new THREE.ConeGeometry(0.24, 1.1, 5).rotateZ(PI / 2).rotateY((k * PI) / 2),
        '#ffe05a',
        Math.cos((k * PI) / 2) * 0.6,
        0.14,
        -Math.sin((k * PI) / 2) * 0.6,
      ]),
    ],
    16,
  );
}

// ---------- start and stop ----------
function start(x) {
  X = x;
  G = x.G;
  G.vehicles.clear(CAR);
  const t = shape();
  S = {
    ...t,
    mask: new Array(t.N).fill(3),
    level: 0,
    falls: [],
    car: new Map(),
    prog: new Map(),
    fin: [],
    finAt: 0,
    hold: new Map(),
    lost: new Map(),
    boost: new Map(),
    rockets: [],
    peels: [],
    shot: 0,
    tick: 0,
    went: G.time > GO,
    bots: new Map(),
    done: new Map(),
    paid: false,
    kart: new Map(),
    spun: new Map(),
    first: 0,
    human: 0,
    lastFin: 0,
    pop: 0,
    flame: 0,
    tell: 0,
  };
  build();
  // no tower sticks up through the road
  G.world.keepFree?.((x, y, z) =>
    S.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL))?.some((i) => {
      const h = measure(i, x, z);
      return h.past < 1 && Math.abs(h.s) < WIDE + 1.5 && y > h.y - 1.5 && y < h.y + 6;
    }),
  );
  G.surface = surface();
  X.say('Kart chaos', 'Four laps');
}
function stop() {
  if (!G) {
    return;
  }
  delete G.surface;
  G.vehicles.clear(1e9);
  X?.layer.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose();
    }
  });
  S = null;
  hud = null;
}

// ---------- places on the track ----------
const gridSlot = (k) => ({ i: S.N - 3 - (k >> 1) * 2, side: k % 2 ? 2.2 : -2.2 });
// where racer id comes back: the last gate passed, on a piece that is still whole
function back(id) {
  const k = S.car.get(id) ?? 0,
    prog = S.prog.get(id) ?? 0;
  let i, side;
  if (prog < 0) {
    ({ i, side } = gridSlot(k));
  } else {
    i = (Math.floor(prog / CP) * CP) % S.N;
    side = ((k % 3) - 1) * 2.4;
    for (let n = 0; n < S.N && S.mask[i] != 3; n++) {
      i = (i + S.N - 1) % S.N;
    }
  }
  const s = S.seg[i];
  return { i, p: s.mid.clone().addScaledVector(s.side, side), yaw: s.yaw };
}
function place(id) {
  const k = S.car.get(id),
    q = back(id),
    p = arr(q.p);
  G.send('veh', { i: CAR + k, k: 'buggy', p, yaw: +q.yaw.toFixed(3) });
  G.send('veh', { i: CAR + k, k: 'own', id });
  const prog = S.prog.get(id) ?? 0;
  if (prog >= 0) {
    S.prog.set(id, Math.floor(prog / CP) * CP);
  }
}
// follows a buggy along the track. Only the pieces near the last one count, so there is no short cut
function follow(id, v) {
  const at = S.prog.get(id) ?? 0,
    i = ((at % S.N) + S.N) % S.N;
  let best = 0,
    near = 9;
  for (let k = -4; k <= 9; k++) {
    const s = S.seg[(i + k + S.N) % S.N],
      l = v.p.distanceTo(s.mid);
    if (l < near) {
      near = l;
      best = k;
    }
  }
  if (best) {
    S.prog.set(id, Math.min(at + best, LAPS * S.N));
  }
}
const order = () =>
  [...S.car.keys()].filter(P).sort((a, b) => {
    const x = S.fin.indexOf(a),
      y = S.fin.indexOf(b);
    return x >= 0 || y >= 0
      ? (x < 0 ? 99 : x) - (y < 0 ? 99 : y)
      : (S.prog.get(b) ?? 0) - (S.prog.get(a) ?? 0) || (a < b ? -1 : 1);
  });

// ---------- the host ----------
// what a box hands out: the leader gets something to drop or a boost, the further back the more often a blast
function boxItem(leads, r, behind) {
  if (leads) {
    return r < 0.65 ? 'peel' : 'boost';
  }
  if (r < 0.25) {
    return 'boost';
  }
  if (r < 0.6) {
    return 'rocket';
  }
  return r < 0.65 + behind * 0.35 ? 'blast' : 'peel';
}
function lead(dt) {
  const people = X.people();
  for (const id of [...S.car.keys()]) {
    if (!P(id)) {
      for (const m of [S.car, S.prog, S.hold, S.lost, S.kart, S.boost, S.spun, S.bots]) {
        m.delete(id);
      }
    }
  }
  for (const p of people) {
    if (!S.car.has(p.id)) {
      const used = new Set(S.car.values());
      let k = 0;
      while (used.has(k)) {
        k++;
      }
      if (k > 7) {
        continue;
      }
      S.car.set(p.id, k);
      // somebody late starts where the last one is
      S.prog.set(
        p.id,
        G.time < GO
          ? gridSlot(k).i - S.N
          : Math.max(0, Math.min(...[...S.prog.values()].filter((n) => n >= 0), LAPS * S.N - 1)),
      );
      S.lost.set(p.id, 9);
    }
    const v = car(p.id),
      q = S.prog.get(p.id),
      s = S.seg[((q % S.N) + S.N) % S.N];
    // a kart that fell puts itself back (rescue). This is for one that is lost altogether
    const gone = !v || v.dead || v.p.y < s.mid.y - 14 || v.p.distanceTo(s.mid) > 30,
      out = !gone && v.driver !== p.id;
    if (!gone && !out) {
      S.lost.set(p.id, 0);
      continue;
    }
    const n = (S.lost.get(p.id) || 0) + dt;
    S.lost.set(p.id, n);
    if (n > (gone ? BACK : 0.6) && p.alive) {
      S.lost.set(p.id, 0);
      place(p.id);
    }
  }
  if (G.time < GO) {
    return;
  }
  let top = 0;
  for (const p of people) {
    const q = S.prog.get(p.id) ?? 0,
      lap = Math.floor(q / S.N);
    top = Math.max(top, lap);
    if (lap > (S.done.get(p.id) || 0) && !S.fin.includes(p.id)) {
      S.done.set(p.id, lap);
      if (lap >= LAPS) {
        X.add(p.id, PRIZE[S.fin.length] || 10);
        X.send('kfin', { a: p.id, n: S.fin.length });
      } else {
        X.add(p.id, LAP_PAY);
      }
    }
  }
  const level = Math.min(2, top);
  if (level > S.level) {
    X.send('kfall', { n: level });
  }
  // boxes
  for (let i = 0; i < S.boxes.length; i++) {
    const b = S.boxes[i];
    if (b.back > G.time) {
      continue;
    }
    for (const p of people) {
      const v = car(p.id);
      if (
        !v ||
        v.dead ||
        v.driver !== p.id ||
        S.fin.includes(p.id) ||
        S.hold.has(p.id) ||
        Math.hypot(v.p.x - b.p.x, v.p.z - b.p.z) > 2.8 ||
        Math.abs(v.p.y - b.p.y) > 4
      ) {
        continue;
      }
      const l = order(),
        behind = l.indexOf(p.id) / Math.max(1, l.length - 1),
        r = Math.random();
      // the leader gets things to defend with, the back of the field gets the big ones
      X.send('kbox', {
        i,
        a: p.id,
        k: boxItem(l[0] === p.id, r, behind),
      });
      break;
    }
  }
  // what flies and what lies about
  for (const m of S.rockets) {
    const v = car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 3.2) {
      X.send('khit', { i: m.n, b: m.b, k: 'rocket' });
    }
  }
  for (const m of S.peels) {
    for (const p of people) {
      const v = car(p.id);
      if (!v || v.dead || (p.id === m.a && G.time - m.at < 1.5) || v.p.distanceTo(m.p) > 2.4) {
        continue;
      }
      X.send('khit', { i: m.n, b: p.id, k: 'peel' });
      break;
    }
  }
  if (G.online && (S.tick -= dt) <= 0) {
    S.tick = 0.5;
    const l = [...S.car.keys()].slice(0, 8),
      v = [];
    for (const id of l) {
      v.push(S.car.get(id), S.prog.get(id) ?? 0);
    }
    X.send('ks', { l, v, n: S.level });
  }
}
function onState(d) {
  if (!S || X.host || !Array.isArray(d.l) || !Array.isArray(d.v)) {
    return;
  }
  S.car.clear();
  d.l.forEach((id, j) => {
    const k = d.v[j * 2],
      q = num(d.v[j * 2 + 1]);
    if (!Number.isInteger(k) || k < 0 || k > 7) {
      return;
    }
    S.car.set(id, k);
    if (Math.abs((S.prog.get(id) ?? 1e9) - q) > 4) {
      S.prog.set(id, q);
    }
    // should the host leave, laps already paid are not paid again
    S.done.set(id, Math.max(S.done.get(id) || 0, Math.floor(q / S.N)));
  });
  if (d.n > S.level) {
    fall(Math.min(2, d.n), true);
  }
}
function onFin(d) {
  if (!S || S.fin.includes(d.a) || !P(d.a)) {
    return;
  }
  if (!S.fin.length) {
    S.finAt = G.time;
  }
  S.fin.push(d.a);
  S.lastFin = G.time;
  G.fx?.confetti?.(S.seg[0].mid.clone().setY(S.seg[0].mid.y + 3), 60);
  G.fx?.explode?.(S.seg[0].mid.clone().setY(S.seg[0].mid.y + 9), 5);
  X.say(d.a === G.me ? 'You finished' : P(d.a).name + ' finished', ORD[S.fin.length - 1]);
  G.audio?.play?.('win', { own: true, vol: d.a === G.me ? 1 : 0.45 });
}
// a piece glows and shakes for a moment, then goes with a bang
function fall(level, now) {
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
function onFall(d) {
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
function falling(dt) {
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

// ---------- items ----------
function onBox(d) {
  const b = S?.boxes[d.i];
  if (!b || !ITEMS.includes(d.k) || !P(d.a)) {
    return;
  }
  b.back = G.time + BOXBACK;
  S.hold.set(d.a, d.k);
  if (d.a === G.me) {
    S.tell = G.time + 3;
  }
  play('crate', b.p);
  const at = b.p.clone().setY(b.p.y + 1);
  G.fx?.confetti?.(at, 24);
  G.fx?.ring?.(at, 3.5, 0.35, '#4be1ff', false);
}
// host: somebody pressed the button
function use(d, from) {
  const p = P(d.a),
    k = p && S?.hold.get(p.id),
    v = k && car(p.id);
  if (!v || p.owner !== from || v.dead || G.time < GO || S.fin.includes(p.id)) {
    return;
  }
  const msg: KartShot = { a: p.id, k, i: ++S.shot };
  if (k == 'rocket') {
    const l = order(),
      at = l.indexOf(p.id),
      b = at > 0 ? l[at - 1] : l[1];
    if (b) {
      msg.b = b;
    }
  } else if (k == 'peel') {
    msg.p = arr(B.set(v.p.x + Math.sin(v.yaw) * 4, v.p.y, v.p.z + Math.cos(v.yaw) * 4));
  }
  X.send('kgo', msg);
}
function onGo(d) {
  const p = S && P(d.a),
    v = p && car(p.id);
  if (!p) {
    return;
  }
  S.shot = Math.max(S.shot, num(d.i));
  S.hold.delete(p.id);
  if (!v) {
    return;
  }
  if (d.k == 'boost') {
    turbo(p.id, 2.2);
    kick(v, p);
  } else if (d.k == 'blast') {
    shockwave(p, v);
  } else if (d.k == 'rocket') {
    if (S.rockets.length >= S.rocketMesh.length) {
      S.rockets.shift();
    }
    const at = S.prog.get(p.id) ?? 0;
    S.rockets.push({
      n: d.i,
      a: p.id,
      b: d.b ?? null,
      p: v.p.clone().setY(v.p.y + 1.4),
      at: (((at % S.N) + S.N) % S.N) + 2,
      t: 0,
      d: V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)),
    });
    play('gun_rocket', v.p);
  } else if (d.k == 'peel' && Array.isArray(d.p) && d.p.length == 3 && d.p.every(Number.isFinite)) {
    if (S.peels.length >= S.peelMesh.length) {
      S.peels.shift();
    }
    const m = { n: d.i, a: p.id, p: V().fromArray(d.p), at: G.time };
    m.p.y = ground(m.p.x, m.p.z, m.p.y + 1.5) || m.p.y;
    S.peels.push(m);
    play('drop', m.p);
  }
}
// thrown up and round. The owner slows it, everybody sees it turn; a moment of protection follows
function spin(id, v) {
  const p = v.driver && P(v.driver);
  if (!p) {
    return;
  }
  const k = kartOf(id);
  if (G.time < k.safe) {
    return;
  }
  S.spun.set(id, G.time + 0.9);
  if (!G.mine(p)) {
    return;
  }
  v.v.multiplyScalar(0.4);
  v.v.y = 10;
  v.ground = false;
  v.leanV += rr(-7, 7);
  Object.assign(k, { stun: 0.9, safe: G.time + 2.5, dir: 0, charge: 0 });
  S.boost.delete(id);
  if (mineNow(p)) {
    G.fx?.shake?.(0.5);
    G.fx?.flash?.('#ff8a1e', 0.3);
    G.input?.rumble?.(1, 300);
  }
}
// everybody near goes flying
function shockwave(p, v) {
  const at = v.p.clone().setY(v.p.y + 1.5);
  G.fx?.explode?.(at, 8);
  G.fx?.ring?.(at, 18, 0.5, '#ffcb1f', true);
  turbo(p.id, 0.8);
  for (const [id] of S.car) {
    const t = id !== p.id && car(id);
    if (!t || t.dead || t.p.distanceTo(v.p) > 18) {
      continue;
    }
    G.fx?.explode?.(t.p.clone().setY(t.p.y + 1), 2.5);
    spin(id, t);
  }
}
function onHit(d) {
  if (!S) {
    return;
  }
  const list = d.k == 'rocket' ? S.rockets : S.peels,
    j = list.findIndex((m) => m.n === d.i);
  if (j < 0) {
    return;
  }
  const [m] = list.splice(j, 1),
    p = P(d.b),
    v = p && car(p.id);
  G.fx?.explode?.(m.p.clone().setY(m.p.y + 0.6), d.k == 'rocket' ? 4.5 : 3);
  if (v) {
    spin(p.id, v);
  }
}
function flying(dt) {
  for (let j = S.rockets.length; j--;) {
    const m = S.rockets[j];
    m.t += dt;
    const v = m.b != null && car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 13) {
      B.copy(v.p).y += 1.2;
    } else {
      const s = S.seg[(m.at | 0) % S.N];
      if (v) {
        B.copy(s.mid).y += 1.4;
        if (m.p.distanceTo(B) < 4) {
          m.at++;
        }
      } else {
        B.copy(m.p).addScaledVector(m.d, 10);
      }
    }
    A.subVectors(B, m.p);
    const l = A.length() || 1;
    m.p.addScaledVector(A, Math.min(1, (52 * dt) / l));
    m.d.copy(A).divideScalar(l);
    if (Math.random() < dt * 30) {
      G.fx?.smoke?.({ p: m.p.clone(), v: V(0, 1, 0), s: 0.35, c: '#fff6e8', c2: '#8f8296', life: 0.4 });
    }
    if (m.t > 6) {
      G.fx?.explode?.(m.p, 1.6);
      S.rockets.splice(j, 1);
    }
  }
  for (let j = S.peels.length; j--;) {
    if (G.time - S.peels[j].at > 25) {
      S.peels.splice(j, 1);
    }
  }
}

// ---------- the drivers ----------
// a bot at the wheel
function wheel(p, v, dt) {
  let b = S.bots.get(p.id);
  if (!b) {
    S.bots.set(p.id, (b = { lane: rr(-3.5, 3.5), wait: 0, o: { fwd: 1, strafe: 0, drift: false } }));
  }
  const i = kartOf(p.id).at;
  let lane = b.lane;
  for (let n = 8; n >= 0; n--) {
    const m = S.mask[mod(i + n)];
    if (m == 1) {
      lane = -WIDE / 2;
    } else if (m == 2) {
      lane = WIDE / 2;
    }
  }
  const s = S.seg[mod(i + 4)];
  B.copy(s.mid).addScaledVector(s.side, lane);
  const off = wrap(Math.atan2(v.p.x - B.x, v.p.z - B.z) - v.yaw);
  b.o.strafe = clamp(-off * 2.4, -1, 1);
  b.o.fwd = Math.abs(off) > 1.4 ? 0 : 1;
  // drifts into bends like a person, and gets the same kick for it
  b.o.drift = Math.abs(off) > (b.o.drift ? 0.12 : 0.38);
  p.yaw = v.yaw;
  p.pitch = -0.05;
  if (S.hold.has(p.id) && (b.wait += dt) > 1.2) {
    b.wait = -rr(0, 2);
    X.ask('kuse', { a: p.id });
  }
  G.vehicles.drive(p, b.o);
}
function drivers(dt) {
  S.first = 0;
  S.human = -1;
  for (const [id, q] of S.prog) {
    S.first = Math.max(S.first, q);
    const p = P(id);
    if (p && !p.bot) {
      S.human = Math.max(S.human, q);
    }
  }
  if (S.human < 0) {
    S.human = S.first;
  }
  for (const [id] of S.car) {
    const p = P(id),
      v = p && car(id);
    if (!v || v.dead || v.driver !== id) {
      continue;
    }
    if (G.time >= GO) {
      follow(id, v);
    }
    if (!G.mine(p)) {
      continue;
    }
    if (p.bot) {
      wheel(p, v, dt);
    }
    // any of the buttons that fire or use does the item
    else if (id === G.me && G.canPlay() && (G.input?.fireHit || G.input?.altHit || G.input?.useHit)) {
      G.input.altHit = G.input.useHit = false;
      // and with nothing it says where to get one
      if (S.hold.has(id)) {
        X.ask('kuse', { a: id });
      } else if (G.time >= GO && G.time > (S.empty || 0)) {
        S.empty = G.time + 2;
        G.audio?.ui?.('error');
        G.ui?.toast?.('Drive through a box first');
      }
    }
  }
}
// flames, the turning of a hit one and the blinking of a protected one
function karts(dt) {
  const flame = (S.flame -= dt) <= 0;
  if (flame) {
    S.flame = 0.03;
  }
  for (const [id] of S.car) {
    const v = car(id);
    if (!v || v.dead) {
      continue;
    }
    const spun = Math.max(0, (S.spun.get(id) || 0) - G.time),
      safe = S.kart.get(id)?.safe || 0;
    v.twirl = (v.slide || 0) + spun * spun * TAU * 2.5;
    v.m.g.visible = !(safe > G.time && !spun && ((G.time * 12) | 0) % 2);
    if (!flame || !v.boosting) {
      continue;
    }
    const fx = -Math.sin(v.yaw),
      fz = -Math.cos(v.yaw);
    for (const way of [-1, 1]) {
      G.fx?.puff?.({
        p: V(v.p.x - fx * 2.5 - fz * way * 0.7, v.p.y + 1.4, v.p.z - fz * 2.5 + fx * way * 0.7),
        s: rr(0.35, 0.65),
        heat: 1.6,
        life: 0.2,
        c: '#ffb01f',
        c2: '#ff5a1f',
      });
    }
  }
}
// fireworks over the line once somebody is home
function party(dt) {
  if (!S.fin.length || G.time - S.finAt > 9 || (S.pop -= dt) > 0) {
    return;
  }
  S.pop = rr(0.2, 0.45);
  const s = S.seg[0],
    at = s.mid
      .clone()
      .addScaledVector(s.side, rr(-14, 14))
      .setY(s.mid.y + rr(6, 14));
  G.fx?.explode?.(at, rr(2, 4));
  G.fx?.confetti?.(at, 30);
}
function looks() {
  const t = G.time;
  S.boxes.forEach((b, i) =>
    put(
      S.cubes,
      i,
      b.p.x,
      b.p.y + 1.2 + Math.sin(t * 3 + i) * 0.2,
      b.p.z,
      t * 1.6 + i,
      0.25,
      0.15,
      b.back > t ? NONE : ONE,
    ),
  );
  S.cubes.instanceMatrix.needsUpdate = true;
  S.rocketMesh.forEach((o, i) => {
    const m = S.rockets[i];
    o.visible = !!m;
    if (m) {
      o.position.copy(m.p);
      o.lookAt(A.copy(m.p).add(m.d));
    }
  });
  S.peelMesh.forEach((o, i) => {
    const m = S.peels[i];
    o.visible = !!m;
    if (m) {
      o.position.copy(m.p);
      o.rotation.y = i * 2 + Math.sin(t * 3 + i) * 0.3;
    }
  });
  const q = S.prog.get(G.me) ?? 0,
    next = (Math.floor(Math.max(q, -1) / CP) + 1) % (S.N / CP);
  if (next !== S.next) {
    for (let g = 0; g < S.N / CP; g++) {
      S.gates.setColorAt(g, COL.set(g == next ? '#ffcb1f' : '#ffffff'));
    }
    S.gates.instanceColor.needsUpdate = true;
    S.next = next;
  }
}
function update(dt) {
  if (!S) {
    return;
  }
  G.vehicles.clear(CAR);
  if (!(dt > 0)) {
    return;
  }
  if (X.host) {
    lead(dt);
  }
  drivers(dt);
  falling(dt);
  flying(dt);
  karts(dt);
  party(dt);
  looks();
  if (!S.went && G.time >= GO) {
    S.went = true;
    X.say('Go');
    G.audio?.play?.('honk', { own: 1 });
  }
}

// ---------- the rules ----------
function respawn(p) {
  if (!S) {
    return undefined;
  }
  const q = S.car.has(p.id) ? back(p.id) : { p: S.seg[S.N - 3].mid.clone(), yaw: S.seg[S.N - 3].yaw };
  q.p.y += 0.2;
  return { p: q.p, yaw: q.yaw };
}
// host: the first one home, once the others had a moment
function end(late) {
  if (!S) {
    return late ? { win: [] } : null;
  }
  const racers = X.people(),
    all = racers.length && racers.every((p) => S.fin.includes(p.id));
  if (!late && !(S.fin.length && ((all && G.time - S.lastFin > PARTY) || G.time - S.finAt > WAIT))) {
    return null;
  }
  const l = order();
  if (!S.paid) {
    S.paid = true;
    l.forEach((id, i) => {
      if (!S.fin.includes(id)) {
        X.add(id, Math.ceil((PRIZE[i] || 10) / 2));
      }
    });
  }
  return { win: l.slice(0, 1) };
}
function bot(p) {
  if (!S) {
    return null;
  }
  const q = S.prog.get(p.id) ?? 0,
    s = S.seg[(((q + 4) % S.N) + S.N) % S.N];
  return { go: s.mid.clone(), at: null, fire: false, run: true };
}

// ---------- late joiners ----------
function snapshot() {
  if (!S) {
    return null;
  }
  return {
    car: [...S.car].slice(0, 8).map(([id, k]) => [id, k, S.prog.get(id) ?? 0, S.hold.get(id) ?? '']),
    fin: S.fin.slice(0, 8),
    finAt: +S.finAt.toFixed(1),
    level: S.level,
  };
}
function restore(s) {
  if (!S || !s || typeof s !== 'object' || !Array.isArray(s.car)) {
    return;
  }
  S.car.clear();
  S.prog.clear();
  S.hold.clear();
  S.kart.clear();
  for (const e of s.car.slice(0, 8)) {
    if (!Array.isArray(e) || !P(e[0]) || !Number.isInteger(e[1]) || e[1] < 0 || e[1] > 7) {
      continue;
    }
    S.car.set(e[0], e[1]);
    S.prog.set(e[0], clamp(num(e[2]) | 0, -S.N, LAPS * S.N));
    if (ITEMS.includes(e[3])) {
      S.hold.set(e[0], e[3]);
    }
  }
  S.fin = (Array.isArray(s.fin) ? s.fin : []).filter(P).slice(0, 8);
  S.finAt = num(s.finAt);
  S.done = new Map([...S.prog].map(([id, q]) => [id, Math.floor(q / S.N)]));
  fall(clamp(num(s.level) | 0, 0, 2), true);
  S.went = G.time > GO;
}

// ---------- on the screen ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  boost: svg('<path d="M3 4h6l8 8-8 8H3l8-8Zm9 0h4l8 8-8 8h-4l8-8Z"/>'),
  rocket: svg(
    '<path d="M22 2c-6 0-11 3-13.500 8H5l-3 5 5 .5L8.500 17l.5 5 5-3v-3.500C19 13 22 8 22 2Zm-6 4.500a2 2 0 1 1-.01 0ZM2 18l4-1.500 1.500 1.500L6 22Z"/>',
  ),
  blast: svg(
    '<path d="M12 1l2.6 6 5.900-3-2 6.300L23 12l-4.500 1.700 2 6.300-5.900-3L12 23l-2.600-6-5.900 3 2-6.300L1 12l4.500-1.700-2-6.300 5.900 3Z"/>',
  ),
  peel: svg(
    '<path d="M12 3c1.500 0 2 1.500 1.700 3 2.800 2.700 3.300 6 2.800 8.500L22 19c-3 2-6 1-8-2l-1 5h-2l-1-5c-2 3-5 4-8 2l5.500-4.500C7 12 7.500 8.700 10.300 6 10 4.500 10.500 3 12 3Z"/>',
  ),
};
const ARROW = icon('up', '');
function makeHud(root) {
  const e = document.createElement('div');
  e.className = 'vk';
  e.innerHTML = `<div class="vk-top box"><b class="vk-place"></b><span class="vk-lap"></span><i class="vk-arrow" role="img" aria-label="Way to the next gate">${ARROW}</i><i class="vk-item" role="img" aria-label="No item"></i></div><b class="vk-count" hidden></b><span class="vk-hint box" hidden></span>`;
  root.append(e);
  const q = (s) => e.querySelector(s);
  hud = {
    place: q('.vk-place'),
    lap: q('.vk-lap'),
    arrow: q('.vk-arrow'),
    item: q('.vk-item'),
    count: q('.vk-count'),
    hint: q('.vk-hint'),
  };
}
const write = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
// a lesson is shown the first race or the first time
const first = (k) => ((S.first ||= {})[k] ??= once(k));
// one short line: how to drift at the start, how to use the first item, how long is left once somebody is home
function hint() {
  let text = '';
  if (S.fin.length && !S.fin.includes(G.me)) {
    text = 'Hurry ' + Math.max(0, Math.ceil(WAIT - G.time + S.finAt));
  } else if (S.hold.has(G.me) && G.time < S.tell && first('kart_' + S.hold.get(G.me))) {
    text = (G.input?.keyOf?.('fire') || 'Fire') + ': ' + DOES[S.hold.get(G.me)];
  } else if (G.time < GO && first('kart_gas')) {
    text = 'Gas on 1 for a boost';
  } else if (G.time >= GO && G.time < GO + 6 && first('kart_drift')) {
    text = 'Hold ' + (G.input?.keyOf?.('jump') || 'jump') + ' to drift';
  }
  if (hud.hint.hidden == !!text) {
    hud.hint.hidden = !text;
  }
  write(hud.hint, text);
}
function draw() {
  if (!hud || !S) {
    return;
  }
  const q = S.prog.get(G.me) ?? 0,
    at = order().indexOf(G.me);
  write(hud.place, ORD[at] || '');
  const lap = clamp(Math.floor(q / S.N) + 1, 1, LAPS);
  write(hud.lap, 'Lap ' + lap + '/' + LAPS);
  if (lap > (S.myLap || 1) && !S.fin.includes(G.me)) {
    S.myLap = lap;
    G.audio?.play?.(lap == LAPS ? 'lastlap' : 'lap', { own: true });
  }
  // the music follows the race: every lap hotter, more with somebody on my tail, all of it on the last
  const near =
    G.self() && [...G.players.values()].some((p) => p.id !== G.me && !p.dummy && p.p.distanceTo(G.self().p) < 12);
  if (G.audio && G.time > GO) {
    G.audio.intensity = Math.max(G.audio.intensity, lap == LAPS ? 1 : 0.2 + lap * 0.12 + (near ? 0.2 : 0));
  }
  // said when it is my own last one, whatever the leader is on
  if (lap == LAPS && !S.lastLap && !S.fin.includes(G.me)) {
    S.lastLap = true;
    X.say('Last lap');
  }
  const item = S.hold.get(G.me) || '';
  if (hud.item._k !== item) {
    hud.item._k = item;
    hud.item.innerHTML = ICON[item] || '';
    hud.item.className = 'vk-item' + (item ? ' has' : '');
    hud.item.setAttribute('aria-label', NAMES[item] || 'No item');
  }
  const me = G.self(),
    s = S.seg[((Math.floor(Math.max(q, -1) / CP) + 1) * CP) % S.N];
  if (me) {
    const a = Math.round(wrap(Math.atan2(me.p.x - s.p.x, me.p.z - s.p.z) - me.yaw) * 20) / 20;
    if (hud.arrow._a !== a) {
      hud.arrow._a = a;
      hud.arrow.style.transform = `rotate(${-a}rad)`;
    }
  }
  hint();
  const n = G.time < GO && G.time > GO - 3 ? Math.ceil(GO - G.time) : 0;
  if (hud.count.hidden == !!n) {
    hud.count.hidden = !n;
  }
  if (n && hud.count._t !== n) {
    write(hud.count, n);
    G.audio?.play?.('countdown', { own: 1 });
    hud.count.style.animation = 'none';
    void hud.count.offsetWidth;
    hud.count.style.animation = '';
  }
}

export default {
  locked: true,
  delay: 2,
  // empty hands: fire is for the item
  weapon: () => '',
  // only the buggies take the knocks
  allow: () => false,
  start,
  stop,
  update,
  respawn,
  over: end,
  bot,
  snapshot,
  restore,
  draw,
  hud: makeHud,
  asks: ['kuse'],
  on: { ks: onState, kfin: onFin, kfall: onFall, kbox: onBox, kgo: onGo, khit: onHit, kuse: use },
};
