// Recording: a ring of the last frames of players, vehicles and zombies (typed arrays, no garbage), the events
// between them, and the score that picks the best moment, which capture() copies out of the ring.

import { AFTER, BEFORE, CHAIN, EVENTS, F, LONGEST, MAX, N, NOT, ON, ZED, ZF } from './tables.ts';
import { record } from '../status/traits.ts';
import { G } from './ctx.ts';
import { RP } from './state.ts';

const TIME = new Float64Array(N);
const FR = new Float32Array(N * MAX * F);
const ID = new Array(N * MAX);
const W = new Array(N * MAX);
const MV = new Array(N * MAX);
const COUNT = new Uint8Array(N);
const ZFR = new Float32Array(N * ZED * ZF);
export const ZREF = new Array(N * ZED);
const ZACT = new Array(N * ZED);
const ZCOUNT = new Uint8Array(N);
export const events = [];
export const runs = new Map();
const VEH = new Array(N);
export let grabAt = 0;
const recording = () => ON.includes(G.mode) && !NOT.includes(G.variants?.id) && !RP.done && !RP.show;

// ---------- recording ----------
export function frame() {
  const f = RP.head;
  RP.head = (RP.head + 1) % N;
  RP.filled = Math.min(N, RP.filled + 1);
  TIME[f] = RP.T;
  let n = 0;
  for (const p of G.players.values()) {
    if (p.dummy || n >= MAX) {
      continue;
    }
    const i = f * MAX + n++,
      o = i * F;
    ID[i] = p.id;
    W[i] = p.w;
    MV[i] = p.move;
    FR[o] = p.p.x;
    FR[o + 1] = p.p.y;
    FR[o + 2] = p.p.z;
    FR[o + 3] = p.yaw;
    FR[o + 4] = p.pitch;
    FR[o + 5] = p.scale || 1;
    FR[o + 6] = (p.alive ? 1 : 0) | (G.vehicles?.of?.(p.id) ? 2 : 0) | (p.firing ? 4 : 0);
    FR[o + 7] = record(p);
  }
  COUNT[f] = n;
  VEH[f] = (G.vehicles?.list || [])
    .filter((v) => !v.dead)
    .map((v) => ({ i: v.i, kind: v.kind, x: v.p.x, y: v.p.y, z: v.p.z, yaw: v.yaw, by: v.driver }));
  n = 0;
  if (G.mode == 'zombie') {
    for (const z of G.zombies.list) {
      if (n >= ZED) {
        break;
      }
      const i = f * ZED + n++,
        o = i * ZF;
      ZREF[i] = z;
      ZACT[i] = z.act;
      ZFR[o] = z.p.x;
      ZFR[o + 1] = z.p.y;
      ZFR[o + 2] = z.p.z;
      ZFR[o + 3] = z.yaw;
      ZFR[o + 4] = z.hp;
      ZFR[o + 5] = G.time - z.actT;
    }
  }
  ZCOUNT[f] = n;
}
export function note(k, d) {
  if (!recording()) {
    return;
  }
  events.push({ t: RP.T, k, d });
  if (events.length > EVENTS) {
    events.splice(0, 100);
  }
}
// one more splat by somebody. Splats close together are one moment
function score(hero, victim, points) {
  let m = runs.get(hero);
  if (m && RP.T - m.t1 <= CHAIN) {
    m.score += points + 15;
    m.kills.push({ t: RP.T, victim });
    m.t1 = RP.T;
  } else {
    runs.set(hero, (m = { hero, t0: RP.T, t1: RP.T, score: points, kills: [{ t: RP.T, victim }] }));
  }
  if (m.score > (RP.best?.score || 0) && m.score >= (RP.pending && RP.pending !== m ? RP.pending.score : 0)) {
    // the one waiting is taken now, its frames would be gone later
    if (RP.pending && RP.pending !== m) {
      capture();
    }
    RP.pending = m;
    grabAt = RP.T + AFTER + 0.2;
  }
}
export function onDie(d) {
  note('die', d);
  if (!recording() || G.phase != 'play' || d.by == null || d.by === d.id) {
    return;
  }
  const k = G.players.get(d.by),
    v = G.players.get(d.id);
  if (!k || !v || v.dummy) {
    return;
  }
  const far = Math.hypot(k.p.x - v.p.x, k.p.y - v.p.y, k.p.z - v.p.z);
  let n = 10 + (d.head ? 4 : 0) + (far > 22 ? 8 + (far - 22) / 2 : 0);
  if (v.crown) {
    n += 12;
  }
  if (v.golden) {
    n += 10;
  }
  if (k.alive && k.hp < 30) {
    n += 10;
  }
  score(d.by, d.id, n);
}
export function onZed(d) {
  note('zdie', d);
  if (!recording() || G.phase != 'play' || d.by == null) {
    return;
  }
  const k = G.players.get(d.by);
  if (!k) {
    return;
  }
  const far = d.p ? Math.hypot(k.p.x - d.p[0], k.p.z - d.p[2]) : 0;
  score(d.by, d.id, 3 + (d.k == 'chief' ? 30 : 0) + (far > 22 ? (far - 22) / 2 : 0) + (k.hp < 30 ? 4 : 0));
}

// copy the moment out of the ring
export function capture() {
  const m = RP.pending;
  RP.pending = null;
  if (!m || m.score <= (RP.best?.score || 0)) {
    return;
  }
  const to = Math.min(m.t1 + AFTER, RP.T),
    from = Math.max(m.t0 - BEFORE, to - LONGEST),
    frames = [],
    cast = new Map();
  for (let j = RP.filled; j > 0; j--) {
    const f = (RP.head - j + N) % N;
    if (TIME[f] < from || TIME[f] > to) {
      continue;
    }
    const at = f * MAX,
      n = COUNT[f],
      zat = f * ZED,
      zn = ZCOUNT[f];
    const o = {
      t: TIME[f],
      id: ID.slice(at, at + n),
      w: W.slice(at, at + n),
      mv: MV.slice(at, at + n),
      v: FR.slice(at * F, (at + n) * F),
      veh: VEH[f],
      z: ZREF.slice(zat, zat + zn),
      za: ZACT.slice(zat, zat + zn),
      zv: ZFR.slice(zat * ZF, (zat + zn) * ZF),
    };
    frames.push(o);
    for (const id of o.id) {
      const p = !cast.has(id) && G.players.get(id);
      if (p) {
        cast.set(id, { id, name: p.name, look: { ...p.look, skins: { ...p.look.skins } } });
      }
    }
  }
  if (frames.length < 10 || !cast.has(m.hero)) {
    return;
  }
  RP.best = {
    score: m.score,
    hero: m.hero,
    kills: m.kills.slice(),
    frames,
    cast,
    events: events.filter((e) => e.t >= from && e.t <= to),
  };
}
