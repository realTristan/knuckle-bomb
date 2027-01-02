// Hit tests and small helpers shared by every weapon: rays against the map and players, who is a friend, the small
// cartoon effects and the toy geometry. Used by weapons/, the packs (through kit), bots and aim assist.
// Changes nothing in the game.
// Careful: rayWorld, rayPlayers and friends return shared objects that the next call overwrites; copy what you keep.
// Who may be hurt is decided in friend() and rayPlayers(): a new team mode or co-op mode has to be true there.
import * as THREE from 'three';
import { G, V, clamp, rr } from '../core.ts';
import { heard } from '../world/impact.ts';

export const UP = V(0, 1, 0);
const a = V(),
  b = V();

// p.sink: how far my camera sits from the standing eye (slide, landing dip, stairs; player/camera.ts). Shots start there.
export const eyeOf = (p, out) => out.set(p.p.x, p.p.y + p.eye * p.scale + (p.sink || 0), p.p.z);
// how much bigger than p.scale somebody is drawn: a Horror monster looms over everybody and is pulled tall or wide
// (horror/bodies.ts). monkes/draw.ts draws with these and the hit tests below use them, so what is seen can be hit
export const wideOf = (p) => (G.mode == 'horror' ? (p.loom || 1) * (p.thin || 1) : 1) * (p.scale || 1);
export const tallOf = (p) => (G.mode == 'horror' ? (p.loom || 1) * (p.tall || 1) : 1) * (p.scale || 1);
export const centre = (p, out) => out.set(p.p.x, p.p.y + 1.35 * tallOf(p), p.p.z);
export const on = (p, k) => (p.st[k] || 0) > G.time;
// a monke inside a vehicle is shielded by it
export const riding = (p) => !!G.vehicles?.of?.(p.id);
export const newSeed = () => (Math.random() * 1e9) | 0;
// somebody `by` can not harm: a fellow survivor, or somebody of the same team. Nothing should go hunting them
export const friend = (by, q) =>
  q.id !== by &&
  (G.mode == 'zombie' || G.variant?.coop ? !q.zombie && !q.extra : !!G.variants?.foe && !G.variants.foe(by, q.id));

// where a ray meets the map. Always returns something, so callers never check for null.
const wh = { t: 0, p: V(), n: V(), kind: 'none', b: null, raw: null };
export function rayWorld(o, d, max = 90) {
  const h = G.world?.ray?.(o, d, max);
  wh.raw = h || null;
  if (h) {
    wh.t = h.t;
    wh.p.copy(h.p);
    wh.n.copy(h.n);
    wh.kind = h.kind;
    wh.b = h.b;
    return wh;
  }
  let t = max;
  wh.kind = 'none';
  if (!G.world?.ray && d.y < -0.001 && -o.y / d.y < max) {
    t = Math.max(0, -o.y / d.y);
    wh.kind = 'floor';
  }
  wh.t = t;
  wh.p.copy(o).addScaledVector(d, t);
  wh.n.copy(UP);
  wh.b = null;
  return wh;
}

// ray against a ball, returns distance or -1. A start inside the ball counts as 0.
function ball(o, d, x, y, z, r) {
  a.set(x - o.x, y - o.y, z - o.z);
  const l = a.lengthSq();
  if (l < r * r) {
    return 0;
  }
  const t = a.dot(d);
  if (t < 0) {
    return -1;
  }
  const q = l - t * t;
  return q > r * r ? -1 : t - Math.sqrt(r * r - q);
}
// body = three balls standing in for a capsule, head = one ball
const BODY = [
  [1.55, 0.66],
  [1.05, 0.68],
  [0.5, 0.55],
];
// a monke in a slide sits low: head at 1.6, not 2.3
const SLIDING = [
  [1.05, 0.66],
  [0.7, 0.68],
  [0.4, 0.55],
];
export const headAt = (p) => p.top || (p.move == 'slide' ? 1.6 : 2.3);
export function rayPlayer(o, d, p, pad, out) {
  // a part of something big (G.extra) is one ball
  if (p.ball) {
    out.t = ball(o, d, p.p.x, p.p.y + 1.35 * p.scale, p.p.z, p.ball + pad);
    out.head = false;
    return out.t >= 0;
  }
  // some zombies are shaped otherwise: balls [height, radius, side], top = where the head is (zombies/kinds.js)
  const s = wideOf(p),
    up = tallOf(p),
    hx = p.headZ ? -Math.sin(p.yaw) * p.headZ * s : 0,
    hz = p.headZ ? -Math.cos(p.yaw) * p.headZ * s : 0;
  let t = ball(o, d, p.p.x + hx, p.p.y + headAt(p) * up, p.p.z + hz, (p.headR || 0.7) * s + pad),
    head = t >= 0;
  // z: forward, for the long ones on four legs
  for (const [y, r, x = 0, z = 0] of p.balls || (p.move == 'slide' ? SLIDING : BODY)) {
    const u = ball(
      o,
      d,
      p.p.x - (x ? Math.cos(p.yaw) * x * s : 0) - (z ? Math.sin(p.yaw) * z * s : 0),
      p.p.y + y * up,
      p.p.z + (x ? Math.sin(p.yaw) * x * s : 0) - (z ? Math.cos(p.yaw) * z * s : 0),
      r * s + pad,
    );
    if (u >= 0 && (t < 0 || u < t - 0.12)) {
      t = u;
      head = false;
    }
  }
  out.t = t;
  out.head = head;
  return t >= 0;
}
// nearest living player along a ray. skip = id that can not be hit, seen = ids already pierced
const ph = { t: 0, pl: null, head: false },
  tmp = { t: 0, head: false };
export function rayPlayers(o, d, max, skip, pad = 0, seen = null, by = skip) {
  ph.pl = null;
  ph.t = max;
  const coop = G.mode == 'zombie' || !!G.variant?.coop; // friends are no cover there, shots go past them
  for (const p of G.targets()) {
    if (
      (coop && !p.zombie && !p.extra) ||
      friend(by, p) ||
      !p.alive ||
      p.id === skip ||
      (seen && seen.includes(p.id))
    ) {
      continue;
    }
    if (rayPlayer(o, d, p, pad, tmp) && tmp.t <= ph.t && !riding(p)) {
      ph.t = tmp.t;
      ph.pl = p;
      ph.head = tmp.head;
    }
  }
  return ph.pl ? ph : null;
}
// gap between a point and a body surface, 0 when touching
export function gap(p, pl) {
  if (pl.ball) {
    return Math.max(0, Math.hypot(p.x - pl.p.x, p.y - pl.p.y - 1.35 * pl.scale, p.z - pl.p.z) - pl.ball);
  }
  const s = wideOf(pl),
    up = tallOf(pl),
    y = clamp(p.y, pl.p.y + 0.5 * up, pl.p.y + headAt(pl) * up);
  return Math.max(0, Math.hypot(p.x - pl.p.x, p.y - y, p.z - pl.p.z) - 0.66 * s);
}
// nearest monke to chase. Prefers what is in front when a direction is given
export function prey(p, by, max, dir?) {
  let best = null,
    bs = 1e9;
  for (const q of G.targets()) {
    if (friend(by, q) || !q.alive || q.id === by || riding(q) || G.powers?.hidden(q)) {
      continue;
    }
    centre(q, b).sub(p);
    const d = b.length();
    if (d > max) {
      continue;
    }
    let s = d;
    if (dir) {
      const k = b.dot(dir) / (d || 1);
      if (k < 0.55) {
        continue;
      }
      s = d * (2 - k * 1.6);
    }
    if (s < bs) {
      bs = s;
      best = q;
    }
  }
  return best;
}

// ---- small cartoon effects built on G.fx, which copies every vector it is given
export const puff = (p, o) => G.fx?.puff?.({ p, s: 0.3, grow: 0.05, c: '#fff', life: 0.3, ...o });
export const smoke = (p, o) =>
  G.fx?.smoke?.({ p, s: 0.2, grow: 0.08, c: '#fff', c2: '#aaa2b6', op: 0.6, life: 0.6, ...o });
export const cube = (p, o) => G.fx?.cube?.({ p, s: 0.12, c: '#fff', life: 0.9, g: 22, b: 0.4, fl: p.y - 0.6, ...o });
export const spark = (p, o) => G.fx?.spark?.({ p, s: 0.8, line: 0.7, c: '#ffcb1f', life: 0.2, g: 12, ...o });
const bv = V();
export const burst = (f, p, n, sp, up, o) => {
  for (let i = 0; i < n; i++) {
    f(p, { v: bv.set(rr(-sp, sp), rr(0, up), rr(-sp, sp)), ...o(i) });
  }
};
// the weapon speaks for itself where it lands: no second knock from the map (world/impact.ts)
const LANDS = /_(bonk|splat|clang|wall|stick|tick|ring|thud|crash|smash|land|clank)$/;
let landing = false;
export const sound = (k, p, o = {}) => {
  if (p && (landing || LANDS.test(k))) {
    heard(p);
  }
  return G.audio?.play?.(k, { p, ...o });
};
/** Every sound made in f is of a swing that lands. */
export function lands(f: () => void) {
  landing = true;
  try {
    f();
  } finally {
    landing = false;
  }
}

// ---- toy geometry: simple coloured parts merged into one mesh that takes the cel and ink materials
const col = new THREE.Color();
export function toy(parts) {
  const P = [],
    N = [],
    C = [],
    I = [];
  for (const [g, c] of parts) {
    const base = P.length / 3,
      p = g.attributes.position,
      n = g.attributes.normal;
    col.set(c);
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i));
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      C.push(col.r, col.g, col.b);
    }
    if (g.index) {
      for (const i of g.index.array) {
        I.push(base + i);
      }
    } else {
      for (let i = 0; i < p.count; i++) {
        I.push(base + i);
      }
    }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 4), 4));
  g.setIndex(I);
  return g;
}
