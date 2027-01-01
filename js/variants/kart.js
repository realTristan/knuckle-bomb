// Kart chaos: three laps in buggies on a track that hangs over the map and loses pieces every lap.
// The buggies are the ones of js/vehicles.js. They drive on ground of our own (G.surface), so everything they can do
// elsewhere they can do here. The track follows from X.seed alone. The host says who sits where, who got a box,
// what flies and who is hit; every page moves its own buggies.
import * as THREE from 'three';
import { V, arr, clamp, rr } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint, levelNow } from '../rules.js';

const PI = Math.PI, TAU = PI * 2, LAPS = 3, WIDE = 4.5, GO = 5, BACK = 2, CAR = 40, CP = 10, CELL = 6;
const PRIZE = [60, 45, 35, 25, 20, 15, 10, 10], LAP_PAY = 5, WAIT = 14, BOXBACK = 4, FAST = 34;
const ITEMS = ['boost', 'rocket', 'peel'], ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const HANDS = { easy: .84, medium: .93, hard: 1 };

let X = null, G = null, S = null, hud = null;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), A = V(), B = V(), C = V(), ONE = V(1, 1, 1), NONE = V(), COL = new THREE.Color();
const num = (x, d = 0) => (typeof x == 'number' && isFinite(x) ? x : d);
const P = id => G.players.get(id);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const car = id => { const k = S.car.get(id); return k == null ? null : G.vehicles.list.find(v => v.i == CAR + k) || null; };
const play = (n, p) => G.audio?.play?.(n, { p });

// ---------- the track ----------
// a loop that goes twice round the middle and crosses itself once, on a bridge
function shape() {
  const r = X.rng(X.seed), b = G.world.bounds, ax = b.x - 6, az = b.z - 6, a = r() * TAU, c = r() * TAU, way = r() < .5 ? -1 : 1;
  // well over everything one can stand on where the map starts people
  const high = clamp(Math.max(...G.world.spawns.map(q => q.y)) + 14, 26, 46);
  const fine = [];
  let len = 0;
  for (let i = 0; i <= 900; i++) {
    const t = i / 900 * TAU * 2, k = .74 + .24 * Math.cos(t / 2) + .06 * Math.sin(3 * t + a);
    const q = { x: ax * k * Math.cos(t * way), y: high + 5 + 4.2 * Math.sin(t / 2) + .8 * Math.sin(3 * t + c), z: az * k * Math.sin(t * way), at: 0 };
    if (i) len += Math.hypot(q.x - fine[i - 1].x, q.z - fine[i - 1].z);
    q.at = len;
    fine.push(q);
  }
  const N = Math.max(60, Math.round(len / 3.5 / CP) * CP), pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const at = len * i / N;
    while (fine[j + 1].at < at) j++;
    const p = fine[j], q = fine[j + 1], k = (at - p.at) / (q.at - p.at || 1);
    pts.push(V(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k));
  }
  const seg = pts.map((p, i) => {
    const q = pts[(i + 1) % N], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
    return { p, q, l, dx: dx / l, dz: dz / l, yaw: Math.atan2(-dx, -dz), mid: V().addVectors(p, q).multiplyScalar(.5), side: V(-dz / l, 0, dx / l) };
  });
  const grid = new Map();
  seg.forEach((s, i) => {
    const m = WIDE + 1.5;
    for (let x = Math.floor((Math.min(s.p.x, s.q.x) - m) / CELL); x <= Math.floor((Math.max(s.p.x, s.q.x) + m) / CELL); x++)
      for (let z = Math.floor((Math.min(s.p.z, s.q.z) - m) / CELL); z <= Math.floor((Math.max(s.p.z, s.q.z) + m) / CELL); z++) {
        const key = x * 1000 + z;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(i);
      }
  });
  const pads = [.12, .37, .62, .87].map(k => Math.round(N * k)), rows = [.25, .5, .75].map(k => Math.round(N * k));
  // which pieces go, and in what order. Never at the start, under a pad or a box, or two in a row
  const cand = [];
  for (let i = 10; i < N - 12; i++) if (![...pads, ...rows].some(j => Math.abs(i - j) < 3)) cand.push(i);
  for (let i = cand.length; --i > 0;) { const j = r() * (i + 1) | 0; [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const holes = [[], []], used = [];
  for (const [n, want, full] of [[0, 9, 3], [1, 12, 5]]) for (const i of cand) {
    if (holes[n].length >= want) break;
    if (used.some(j => Math.abs(i - j) < 3)) continue;
    used.push(i);
    holes[n].push({ i, keep: holes[n].length < full ? 0 : r() < .5 ? 1 : 2 });
  }
  return { N, seg, grid, pads, rows, holes, high };
}
// the piece under a place: its number, how far to the side, and the height there. f gets every one
const hit = { i: 0, s: 0, t: 0, y: 0 };
function over(x, z, wide, f) {
  const l = S.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL));
  if (!l) return;
  for (const i of l) {
    const s = S.seg[i], ax = x - s.p.x, az = z - s.p.z, t = (ax * s.dx + az * s.dz) / s.l;
    if (t < -.2 || t > 1.2) continue;
    const side = ax * s.side.x + az * s.side.z;
    if (Math.abs(side) > wide) continue;
    hit.i = i; hit.s = side; hit.t = t; hit.y = s.p.y + (s.q.y - s.p.y) * clamp(t, 0, 1);
    f(hit);
  }
}
const there = h => S.mask[h.i] & (h.s < 0 ? 1 : 2);
let gY = 0, gBest = 0;
const higher = h => { if (there(h) && h.y <= gY + .05 && h.y > gBest) gBest = h.y; };
function ground(x, z, y = 99) { gY = y; gBest = 0; over(x, z, WIDE, higher); return gBest; }
// low walls at the edges, where there still is an edge
let cP = null, cR = 0, cW = false;
const cN = V();
function rail(h) {
  const m = S.mask[h.i];
  if (!m || Math.abs(h.y - cP.y) > 2.5 || h.t < 0 || h.t > 1) return;
  const lim = WIDE - cR * .7, s = S.seg[h.i], out = h.s > lim && m & 2 ? h.s - lim : h.s < -lim && m & 1 ? h.s + lim : 0;
  if (!out) return;
  cP.x -= s.side.x * out; cP.z -= s.side.z * out;
  cN.copy(s.side).multiplyScalar(-Math.sign(out));
  cW = true;
}
const solidHit = { ground: false, wallN: null, ceil: false };
function surface() {
  const b = G.world.bounds;
  return {
    pads: [], map: { bx: b.x + 4, bz: b.z + 4, deep: 0, sea: null },
    ground, float: ground, solid: () => false, free: () => true, slick: () => false, hazard: () => '', blast: () => 0, chip() {},
    collide(p, r) {
      cP = p; cR = r; cW = false;
      over(p.x, p.z, WIDE + 1.5, rail);
      solidHit.wallN = cW ? cN : null;
      return solidHit;
    },
    ray(o, d, max) {
      let y = o.y, t = 0;
      while (t < max) {
        const u = Math.min(max, t + 1.4), x = o.x + d.x * u, z = o.z + d.z * u, ny = o.y + d.y * u;
        const deck = ground(x, z, Math.max(y, ny));
        if (deck && (y - deck) * (ny - deck) < 0) {
          const at = t + (u - t) * (y - deck) / (y - ny);
          return { t: at, p: V(o.x + d.x * at, deck, o.z + d.z * at), n: V(0, d.y < 0 ? 1 : -1, 0), kind: 'floor', b: null };
        }
        t = u; y = ny;
      }
      return null;
    },
  };
}

// ---------- looks ----------
function many(g, n, ink) {
  const o = new THREE.InstancedMesh(g.geo, toon(), n), line = new THREE.InstancedMesh(g.ink, ink, n);
  line.instanceMatrix = o.instanceMatrix;
  o.frustumCulled = line.frustumCulled = false;
  for (let i = 0; i < n; i++) o.setColorAt(i, COL.set('#fff'));
  X.layer.add(o, line);
  return o;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const put = (o, i, x, y, z, yaw, pitch, roll = 0, s = ONE) => o.setMatrixAt(i, M4.compose(C.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), s));
// one half of a piece of track. side -1 or 1
function halfPiece(i, side, drop, turn) {
  const s = S.seg[i], n = i * 2 + (side > 0 ? 1 : 0), gone = drop > 40;
  const yaw = Math.atan2(s.dx, s.dz), pitch = -Math.atan2(s.q.y - s.p.y, s.l);
  put(S.deck, n, s.mid.x + s.side.x * side * WIDE / 2, s.mid.y - .35 - drop, s.mid.z + s.side.z * side * WIDE / 2, yaw, pitch + turn * .6, turn, gone ? NONE : ONE);
  put(S.curb, n, s.mid.x + s.side.x * side * (WIDE - .15), s.mid.y + .2 - drop, s.mid.z + s.side.z * side * (WIDE - .15), yaw, pitch + turn * .6, turn, gone ? NONE : ONE);
  S.deck.instanceMatrix.needsUpdate = S.curb.instanceMatrix.needsUpdate = true;
}
function tint(i, side, c) {
  const n = i * 2 + (side > 0 ? 1 : 0);
  S.deck.setColorAt(n, COL.set(c));
  S.deck.instanceColor.needsUpdate = true;
}
function build() {
  const { N, seg } = S, ink = inkMat(.08), long = seg[0].l + .7;
  S.deck = many(paint([[box(WIDE, .7, long), '#554a78'], [box(WIDE - .5, .1, long * .45), '#6a5e92', 0, .34, 0]]), N * 2, ink);
  S.curb = many(paint([[box(.55, .45, long * .5), '#ff3d5e', 0, 0, long * .25], [box(.55, .45, long * .5), '#fff6e6', 0, 0, -long * .25]]), N * 2, ink);
  for (let i = 0; i < N; i++) { halfPiece(i, -1, 0, 0); halfPiece(i, 1, 0, 0); }
  // the line
  const flag = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) flag.push([box(WIDE / 6, .08, .7), (i + j) % 2 ? '#1c1230' : '#fff6e6', -WIDE + (i + .5) * WIDE / 6, 0, j * .7]);
  const s0 = seg[0], line = many(paint(flag), 1, ink);
  put(line, 0, s0.p.x, s0.p.y + .06, s0.p.z, Math.atan2(s0.dx, s0.dz), 0);
  S.gates = many(paint([
    [new THREE.TorusGeometry(WIDE + .7, .35, 6, 18, PI), '#fff6e6'],
    [box(1, 1.1, 1), '#7c3df0', -WIDE - .7, .2, 0], [box(1, 1.1, 1), '#7c3df0', WIDE + .7, .2, 0], [box(2.2, .9, .6), '#ee2f78', 0, WIDE + .75, 0],
  ]), N / CP, ink);
  for (let g = 0; g < N / CP; g++) { const s = seg[g * CP]; put(S.gates, g, s.p.x, s.p.y, s.p.z, Math.atan2(s.dx, s.dz), 0, 0); }
  const arrow = new THREE.Shape([[-1.6, -1], [0, .6], [1.6, -1], [1.6, 0], [0, 1.6], [-1.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const chevron = () => new THREE.ExtrudeGeometry(arrow, { depth: .12, bevelEnabled: false }).rotateX(PI / 2);
  const pads = many(paint([[box(4.4, .12, 3.6), '#ff8a1e'], [chevron(), '#ffcb1f', 0, .2, 0], [chevron(), '#fff6e6', 0, .19, -1.4]]), S.pads.length, ink);
  S.pads.forEach((i, n) => { const s = seg[i]; put(pads, n, s.mid.x, s.mid.y + .04, s.mid.z, Math.atan2(s.dx, s.dz), -Math.atan2(s.q.y - s.p.y, s.l)); });
  S.boxes = [];
  for (const i of S.rows) for (const side of [-2.4, 0, 2.4]) S.boxes.push({ p: seg[i].mid.clone().addScaledVector(seg[i].side, side), back: 0 });
  S.cubes = many(paint([
    [box(1.2, 1.2, 1.2), '#4be1ff'], [box(1.32, .22, 1.32), '#ffcb1f', 0, .52, 0], [box(1.32, .22, 1.32), '#ffcb1f', 0, -.52, 0],
    [box(.4, .4, 1.3), '#ee2f78'], [box(1.3, .4, .4), '#ee2f78'],
  ]), S.boxes.length, ink);
  const one = (parts, n) => {
    const g = paint(parts), m = toon(), out = [];
    for (let i = 0; i < n; i++) { const o = new THREE.Mesh(g.geo, m); o.add(new THREE.Mesh(g.ink, ink)); o.visible = false; X.layer.add(o); out.push(o); }
    return out;
  };
  const tip = new THREE.ConeGeometry(.4, .8, 8).rotateX(PI / 2);
  S.rocketMesh = one([[new THREE.CylinderGeometry(.4, .4, 1.4, 10).rotateX(PI / 2), '#fff6e6'], [tip, '#ff3d5e', 0, 0, 1.1], [box(1.4, .12, .5), '#ee2f78', 0, 0, -.6], [box(.12, 1.4, .5), '#ee2f78', 0, 0, -.6]], 8);
  S.peelMesh = one([
    [new THREE.SphereGeometry(.45, 8, 6), '#ffcb1f', 0, .35, 0], [new THREE.SphereGeometry(.16, 6, 5), '#6a4a20', 0, .85, 0],
    ...[0, 1, 2, 3].map(k => [new THREE.ConeGeometry(.24, 1.1, 5).rotateZ(PI / 2).rotateY(k * PI / 2), '#ffe05a', Math.cos(k * PI / 2) * .6, .14, -Math.sin(k * PI / 2) * .6]),
  ], 16);
}

// ---------- start and stop ----------
function start(x) {
  X = x; G = x.G;
  G.vehicles.clear(CAR);
  const t = shape();
  S = {
    ...t, mask: new Array(t.N).fill(3), level: 0, falls: [], car: new Map(), prog: new Map(), fin: [], finAt: 0, hold: new Map(), lost: new Map(),
    boost: new Map(), rockets: [], peels: [], shot: 0, tick: 0, went: G.time > GO, bots: new Map(), done: new Map(), paid: false,
  };
  build();
  G.surface = surface();
  X.say('Kart chaos', 'Three laps');
}
function stop() {
  if (!G) return;
  delete G.surface;
  G.vehicles.clear(1e9);
  X?.layer.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  S = null; hud = null;
}

// ---------- places on the track ----------
const gridSlot = k => ({ i: S.N - 3 - (k >> 1) * 2, side: k % 2 ? 2.2 : -2.2 });
// where racer id comes back: the last gate passed, on a piece that is still whole
function back(id) {
  const k = S.car.get(id) ?? 0, prog = S.prog.get(id) ?? 0;
  let i, side;
  if (prog < 0) ({ i, side } = gridSlot(k));
  else {
    i = Math.floor(prog / CP) * CP % S.N;
    side = (k % 3 - 1) * 2.4;
    for (let n = 0; n < S.N && S.mask[i] != 3; n++) i = (i + S.N - 1) % S.N;
  }
  const s = S.seg[i];
  return { i, p: s.mid.clone().addScaledVector(s.side, side), yaw: s.yaw };
}
function place(id) {
  const k = S.car.get(id), q = back(id), p = arr(q.p);
  G.send('veh', { i: CAR + k, k: 'buggy', p, yaw: +q.yaw.toFixed(3) });
  G.send('veh', { i: CAR + k, k: 'own', id });
  const prog = S.prog.get(id) ?? 0;
  if (prog >= 0) S.prog.set(id, Math.floor(prog / CP) * CP);
}
// follows a buggy along the track. Only the pieces near the last one count, so there is no short cut
function follow(id, v) {
  const at = S.prog.get(id) ?? 0, i = ((at % S.N) + S.N) % S.N;
  let best = 0, near = 9;
  for (let k = -4; k <= 9; k++) {
    const s = S.seg[(i + k + S.N) % S.N], l = v.p.distanceTo(s.mid);
    if (l < near) { near = l; best = k; }
  }
  if (best) S.prog.set(id, Math.min(at + best, LAPS * S.N));
}
const order = () => [...S.car.keys()].filter(P).sort((a, b) => {
  const x = S.fin.indexOf(a), y = S.fin.indexOf(b);
  return x >= 0 || y >= 0 ? (x < 0 ? 99 : x) - (y < 0 ? 99 : y) : (S.prog.get(b) ?? 0) - (S.prog.get(a) ?? 0) || (a < b ? -1 : 1);
});

// ---------- the host ----------
function lead(dt) {
  const people = X.people();
  for (const id of [...S.car.keys()]) if (!P(id)) { S.car.delete(id); S.prog.delete(id); S.hold.delete(id); S.lost.delete(id); }
  for (const p of people) {
    if (!S.car.has(p.id)) {
      const used = new Set(S.car.values());
      let k = 0;
      while (used.has(k)) k++;
      if (k > 7) continue;
      S.car.set(p.id, k);
      // somebody late starts where the last one is
      S.prog.set(p.id, G.time < GO ? gridSlot(k).i - S.N : Math.max(0, Math.min(...[...S.prog.values()].filter(n => n >= 0), LAPS * S.N - 1)));
      S.lost.set(p.id, 9);
    }
    const v = car(p.id), q = S.prog.get(p.id), s = S.seg[((q % S.N) + S.N) % S.N];
    const gone = !v || v.dead || v.p.y < S.high - 5 || v.p.distanceTo(s.mid) > 22, out = !gone && v.driver !== p.id;
    if (!gone && !out) { S.lost.set(p.id, 0); continue; }
    const n = (S.lost.get(p.id) || 0) + dt;
    S.lost.set(p.id, n);
    if (n > (gone ? BACK : .6) && p.alive) { S.lost.set(p.id, 0); place(p.id); }
  }
  if (G.time < GO) return;
  let top = 0;
  for (const p of people) {
    const q = S.prog.get(p.id) ?? 0, lap = Math.floor(q / S.N);
    top = Math.max(top, lap);
    if (lap > (S.done.get(p.id) || 0) && !S.fin.includes(p.id)) {
      S.done.set(p.id, lap);
      if (lap >= LAPS) { X.add(p.id, PRIZE[S.fin.length] || 10); X.send('kfin', { a: p.id, n: S.fin.length }); }
      else X.add(p.id, LAP_PAY);
    }
  }
  const level = Math.min(2, top);
  if (level > S.level) X.send('kfall', { n: level });
  // boxes
  for (let i = 0; i < S.boxes.length; i++) {
    const b = S.boxes[i];
    if (b.back > G.time) continue;
    for (const p of people) {
      const v = car(p.id);
      if (!v || v.dead || v.driver !== p.id || S.hold.has(p.id) || Math.hypot(v.p.x - b.p.x, v.p.z - b.p.z) > 2.4 || Math.abs(v.p.y - b.p.y) > 2.5) continue;
      const l = order(), behind = l.indexOf(p.id) / Math.max(1, l.length - 1), r = Math.random();
      X.send('kbox', { i, a: p.id, k: l[0] === p.id ? r < .7 ? 'peel' : 'boost' : r < .25 + behind * .25 ? 'boost' : r < .8 ? 'rocket' : 'peel' });
      break;
    }
  }
  // what flies and what lies about
  for (const m of S.rockets) {
    const v = car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 3.2) X.send('khit', { i: m.n, b: m.b, k: 'rocket' });
  }
  for (const m of S.peels) for (const p of people) {
    const v = car(p.id);
    if (!v || v.dead || p.id === m.a && G.time - m.at < 1.5 || v.p.distanceTo(m.p) > 2.4) continue;
    X.send('khit', { i: m.n, b: p.id, k: 'peel' });
    break;
  }
  if (G.online && (S.tick -= dt) <= 0) {
    S.tick = .5;
    const l = [...S.car.keys()].slice(0, 8), v = [];
    for (const id of l) v.push(S.car.get(id), S.prog.get(id) ?? 0);
    X.send('ks', { l, v, n: S.level });
  }
}
function onState(d) {
  if (!S || X.host || !Array.isArray(d.l) || !Array.isArray(d.v)) return;
  S.car.clear();
  d.l.forEach((id, j) => {
    const k = d.v[j * 2], q = num(d.v[j * 2 + 1]);
    if (!Number.isInteger(k) || k < 0 || k > 7) return;
    S.car.set(id, k);
    if (Math.abs((S.prog.get(id) ?? 1e9) - q) > 4) S.prog.set(id, q);
  });
  if (d.n > S.level) fall(Math.min(2, d.n), true);
}
function onFin(d) {
  if (!S || S.fin.includes(d.a) || !P(d.a)) return;
  if (!S.fin.length) S.finAt = G.time;
  S.fin.push(d.a);
  X.say(d.a === G.me ? 'You finished' : P(d.a).name + ' finished', ORD[S.fin.length - 1]);
  play('win', P(d.a).p);
}
// pieces flash, then drop
function fall(level, now) {
  for (let n = S.level; n < level; n++) for (const h of S.holes[n]) S.falls.push({ i: h.i, keep: h.keep, t: now ? 9 : -2.5 - (h.i % 5) * .12, cut: false });
  S.level = level;
}
function onFall(d) {
  const n = Math.min(2, num(d.n) | 0);
  if (!S || n <= S.level) return;
  fall(n, false);
  X.say(n == 1 ? 'The track is breaking' : 'Last lap');
  G.audio?.play?.('countdown', { own: 1 });
}
function falling(dt) {
  for (let j = S.falls.length; j--;) {
    const f = S.falls[j];
    f.t += dt;
    const sides = f.keep == 0 ? [-1, 1] : [f.keep == 1 ? 1 : -1];
    if (f.t < 0) { for (const s of sides) tint(f.i, s, Math.sin(f.t * 18) > 0 ? '#ff4060' : '#ffb0b0'); continue; }
    if (!f.cut) {
      f.cut = true;
      S.mask[f.i] = f.keep;
      play('rebuild', S.seg[f.i].mid);
      for (let n = 0; n < 5; n++) G.fx?.puff?.({ p: S.seg[f.i].mid.clone().add(B.set(rr(-3, 3), 0, rr(-3, 3))), s: rr(.5, 1), c: '#fff6e8', c2: '#8f8296', life: rr(.4, .8) });
    }
    for (const s of sides) halfPiece(f.i, s, Math.min(41, 14 * f.t * f.t), f.t * s * 1.6);
    if (f.t > 1.75) { for (const s of sides) halfPiece(f.i, s, 50, 0); S.falls.splice(j, 1); }
  }
}

// ---------- items ----------
function onBox(d) {
  const b = S?.boxes[d.i];
  if (!b || !ITEMS.includes(d.k) || !P(d.a)) return;
  b.back = G.time + BOXBACK;
  S.hold.set(d.a, d.k);
  play('crate', b.p);
  G.fx?.confetti?.(b.p.clone().setY(b.p.y + 1), 14);
}
// host: somebody pressed the button
function use(d, from) {
  const p = P(d.a), k = p && S?.hold.get(p.id), v = k && car(p.id);
  if (!v || p.owner !== from || v.dead || G.time < GO) return;
  const msg = { a: p.id, k, i: ++S.shot };
  if (k == 'rocket') {
    const l = order(), at = l.indexOf(p.id), b = at > 0 ? l[at - 1] : l[1];
    if (b) msg.b = b;
  } else if (k == 'peel') msg.p = arr(B.set(v.p.x + Math.sin(v.yaw) * 4, v.p.y, v.p.z + Math.cos(v.yaw) * 4));
  X.send('kgo', msg);
}
function onGo(d) {
  const p = S && P(d.a), v = p && car(p.id);
  if (!p) return;
  S.hold.delete(p.id);
  if (!v) return;
  if (d.k == 'boost') { S.boost.set(p.id, 1.6); play('jet', v.p); }
  else if (d.k == 'rocket') {
    if (S.rockets.length >= S.rocketMesh.length) S.rockets.shift();
    const at = S.prog.get(p.id) ?? 0;
    S.rockets.push({ n: d.i, a: p.id, b: d.b ?? null, p: v.p.clone().setY(v.p.y + 1.4), at: ((at % S.N) + S.N) % S.N + 2, t: 0, d: V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)) });
    play('whistle', v.p);
  } else if (d.k == 'peel' && Array.isArray(d.p) && d.p.length == 3 && d.p.every(Number.isFinite)) {
    if (S.peels.length >= S.peelMesh.length) S.peels.shift();
    const m = { n: d.i, a: p.id, p: V().fromArray(d.p), at: G.time };
    m.p.y = ground(m.p.x, m.p.z, m.p.y + 1.5) || m.p.y;
    S.peels.push(m);
    play('drop', m.p);
  }
}
function onHit(d) {
  if (!S) return;
  const list = d.k == 'rocket' ? S.rockets : S.peels, j = list.findIndex(m => m.n === d.i);
  if (j < 0) return;
  const [m] = list.splice(j, 1), p = P(d.b), v = p && car(p.id);
  if (d.k == 'rocket') G.fx?.explode?.(m.p, 2.4);
  if (!v) return;
  play('boing', v.p);
  if (v.driver && G.mine(P(v.driver))) {
    v.v.multiplyScalar(.15); v.v.y = 9; v.ground = false; v.leanV += rr(-7, 7);
    S.boost.delete(p.id);
  }
  // no name: the host speaks for the buggy
  if (X.host) G.vehicles.hurt(v, d.k == 'rocket' ? 55 : 25, {});
  if (p.id === G.me) { G.fx?.shake?.(.35); G.input?.rumble?.(.8, 200); }
}
function flying(dt) {
  for (let j = S.rockets.length; j--;) {
    const m = S.rockets[j];
    m.t += dt;
    const v = m.b != null && car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 13) B.copy(v.p).y += 1.2;
    else {
      const s = S.seg[(m.at | 0) % S.N];
      if (v) { B.copy(s.mid).y += 1.4; if (m.p.distanceTo(B) < 4) m.at++; } else B.copy(m.p).addScaledVector(m.d, 10);
    }
    A.subVectors(B, m.p);
    const l = A.length() || 1;
    m.p.addScaledVector(A, Math.min(1, 52 * dt / l));
    m.d.copy(A).divideScalar(l);
    if (Math.random() < dt * 30) G.fx?.smoke?.({ p: m.p.clone(), v: V(0, 1, 0), s: .35, c: '#fff6e8', c2: '#8f8296', life: .4 });
    if (m.t > 6) { G.fx?.explode?.(m.p, 1.6); S.rockets.splice(j, 1); }
  }
  for (let j = S.peels.length; j--;) if (G.time - S.peels[j].at > 25) S.peels.splice(j, 1);
}

// ---------- driving ----------
// a bot at the wheel
function wheel(p, v, dt) {
  let b = S.bots.get(p.id);
  if (!b) S.bots.set(p.id, b = { lane: rr(-2.2, 2.2), wait: 0, o: { fwd: 0, strafe: 0, fire: false, boost: false } });
  const q = S.prog.get(p.id) ?? 0, i = ((q % S.N) + S.N) % S.N;
  let lane = b.lane, gap = false;
  for (let k = 5; k >= 0; k--) {
    const m = S.mask[(i + k) % S.N];
    if (m == 1) lane = -2.4; else if (m == 2) lane = 2.4; else if (!m) gap = true;
  }
  const s = S.seg[(i + 3) % S.N];
  B.copy(s.mid).addScaledVector(s.side, lane);
  const off = wrap(Math.atan2(v.p.x - B.x, v.p.z - B.z) - v.yaw), skill = HANDS[levelNow()];
  b.o.strafe = clamp(-off * 2.6, -1, 1);
  b.o.fwd = Math.abs(off) > 1 ? .45 : gap ? 1 : skill;
  let first = 0;
  for (const other of S.prog.values()) first = Math.max(first, other);
  b.o.boost = Math.abs(off) < .2 && (gap || first - q > 12);
  // shoots at whoever is just ahead
  b.o.fire = false;
  p.yaw = v.yaw; p.pitch = -.05;
  for (const [id] of S.car) {
    const t = id !== p.id && car(id);
    if (!t || t.dead) continue;
    const dx = t.p.x - v.p.x, dz = t.p.z - v.p.z, d = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz);
    if (d > 28 || Math.abs(wrap(yaw - v.yaw)) > .3 || Math.abs(t.p.y - v.p.y) > 4) continue;
    p.yaw = yaw; p.pitch = Math.atan2(t.p.y - v.p.y - 1, d);
    b.o.fire = G.time % 2.6 < skill - .35;
    break;
  }
  if (S.hold.has(p.id) && (b.wait += dt) > 1.5) { b.wait = -rr(0, 2); X.ask('kuse', { a: p.id }); }
  G.vehicles.drive(p, b.o);
}
function drivers(dt) {
  for (const [id] of S.car) {
    const p = P(id), v = p && car(id);
    if (!v || v.dead || v.driver !== id) continue;
    if (G.time >= GO) follow(id, v);
    if (!G.mine(p)) continue;
    // on the grid until it says go
    if (G.time < GO) { v.p.copy(v.home); v.v.set(0, 0, 0); v.yaw = v.homeYaw; continue; }
    const q = S.prog.get(id) ?? 0, i = ((q % S.N) + S.N) % S.N;
    if (v.ground && S.pads.some(j => Math.abs(j - i) < 2 && Math.hypot(v.p.x - S.seg[j].mid.x, v.p.z - S.seg[j].mid.z) < 2.8 && Math.abs(v.p.y - S.seg[j].mid.y) < 1.5)) {
      if (!S.boost.has(id)) play('jet', v.p);
      S.boost.set(id, Math.max(S.boost.get(id) || 0, .8));
    }
    const left = S.boost.get(id);
    if (left > 0) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), run = v.v.x * fx + v.v.z * fz;
      if (run < FAST) { v.v.x += fx * (FAST - run) * Math.min(1, dt * 6); v.v.z += fz * (FAST - run) * Math.min(1, dt * 6); }
      G.fx?.puff?.({ p: v.p.clone().add(B.set(-fx * 2.6, 1.4, -fz * 2.6)), s: rr(.3, .5), heat: 1.5, life: .2, c: '#ffb01f', c2: '#ff5a1f' });
      if (left - dt <= 0) S.boost.delete(id); else S.boost.set(id, left - dt);
    }
    if (p.bot) wheel(p, v, dt);
    // the second button, or get in and out, which has nothing else to do here
    else if (id === G.me && G.canPlay() && (G.input?.altHit || G.input?.useHit)) {
      G.input.altHit = G.input.useHit = false;
      if (S.hold.has(id)) X.ask('kuse', { a: id });
    }
  }
}
function looks() {
  const t = G.time;
  S.boxes.forEach((b, i) => put(S.cubes, i, b.p.x, b.p.y + 1.2 + Math.sin(t * 3 + i) * .2, b.p.z, t * 1.6 + i, .25, .15, b.back > t ? NONE : ONE));
  S.cubes.instanceMatrix.needsUpdate = true;
  S.rocketMesh.forEach((o, i) => { const m = S.rockets[i]; o.visible = !!m; if (m) { o.position.copy(m.p); o.lookAt(A.copy(m.p).add(m.d)); } });
  S.peelMesh.forEach((o, i) => { const m = S.peels[i]; o.visible = !!m; if (m) { o.position.copy(m.p); o.rotation.y = i * 2 + Math.sin(t * 3 + i) * .3; } });
  const q = S.prog.get(G.me) ?? 0, next = (Math.floor(Math.max(q, -1) / CP) + 1) % (S.N / CP);
  if (next !== S.next) {
    for (let g = 0; g < S.N / CP; g++) S.gates.setColorAt(g, COL.set(g == next ? '#ffcb1f' : '#ffffff'));
    S.gates.instanceColor.needsUpdate = true;
    S.next = next;
  }
}
function update(dt) {
  if (!S) return;
  G.vehicles.clear(CAR);
  if (!(dt > 0)) return;
  if (X.host) lead(dt);
  drivers(dt);
  falling(dt);
  flying(dt);
  looks();
  if (!S.went && G.time >= GO) { S.went = true; X.say('Go'); G.audio?.play?.('honk', { own: 1 }); }
}

// ---------- the rules ----------
function respawn(p) {
  if (!S) return undefined;
  const q = S.car.has(p.id) ? back(p.id) : { p: S.seg[S.N - 3].mid.clone(), yaw: S.seg[S.N - 3].yaw };
  q.p.y += .2;
  return { p: q.p, yaw: q.yaw };
}
// host: the first one home, once the others had a moment
function end(late) {
  if (!S) return late ? { win: [] } : null;
  const racers = X.people(), all = racers.length && racers.every(p => S.fin.includes(p.id));
  if (!late && !(S.fin.length && (all || G.time - S.finAt > WAIT))) return null;
  const l = order();
  if (!S.paid) { S.paid = true; l.forEach((id, i) => { if (!S.fin.includes(id)) X.add(id, Math.ceil((PRIZE[i] || 10) / 2)); }); }
  return { win: l.slice(0, 1) };
}
function bot(p) {
  if (!S) return null;
  const q = S.prog.get(p.id) ?? 0, s = S.seg[(((q + 4) % S.N) + S.N) % S.N];
  return { go: s.mid.clone(), at: null, fire: false, run: true };
}

// ---------- late joiners ----------
function snapshot() {
  if (!S) return null;
  return {
    car: [...S.car].slice(0, 8).map(([id, k]) => [id, k, S.prog.get(id) ?? 0, S.hold.get(id) ?? '']),
    fin: S.fin.slice(0, 8), finAt: +S.finAt.toFixed(1), level: S.level,
  };
}
function restore(s) {
  if (!S || !s || typeof s != 'object' || !Array.isArray(s.car)) return;
  S.car.clear(); S.prog.clear(); S.hold.clear();
  for (const e of s.car.slice(0, 8)) {
    if (!Array.isArray(e) || !P(e[0]) || !Number.isInteger(e[1]) || e[1] < 0 || e[1] > 7) continue;
    S.car.set(e[0], e[1]);
    S.prog.set(e[0], clamp(num(e[2]) | 0, -S.N, LAPS * S.N));
    if (ITEMS.includes(e[3])) S.hold.set(e[0], e[3]);
  }
  S.fin = (Array.isArray(s.fin) ? s.fin : []).filter(P).slice(0, 8);
  S.finAt = num(s.finAt);
  S.done = new Map([...S.prog].map(([id, q]) => [id, Math.floor(q / S.N)]));
  fall(clamp(num(s.level) | 0, 0, 2), true);
  S.went = G.time > GO;
}

// ---------- on the screen ----------
const svg = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  boost: svg('<path d="M3 4h6l8 8-8 8H3l8-8Zm9 0h4l8 8-8 8h-4l8-8Z"/>'),
  rocket: svg('<path d="M22 2c-6 0-11 3-13.500 8H5l-3 5 5 .5L8.500 17l.5 5 5-3v-3.500C19 13 22 8 22 2Zm-6 4.500a2 2 0 1 1-.01 0ZM2 18l4-1.500 1.500 1.500L6 22Z"/>'),
  peel: svg('<path d="M12 3c1.500 0 2 1.500 1.700 3 2.800 2.700 3.300 6 2.800 8.500L22 19c-3 2-6 1-8-2l-1 5h-2l-1-5c-2 3-5 4-8 2l5.500-4.500C7 12 7.500 8.700 10.300 6 10 4.500 10.500 3 12 3Z"/>'),
};
const ARROW = svg('<path stroke="#1c1230" stroke-width="1.5" stroke-linejoin="round" d="M12 2l9 10h-5v10H8V12H3Z"/>');
function makeHud(root) {
  const e = document.createElement('div');
  e.className = 'vk';
  e.innerHTML = `<div class="vk-top box"><b class="vk-place"></b><span class="vk-lap"></span><i class="vk-arrow">${ARROW}</i><i class="vk-item"></i></div><b class="vk-count" hidden></b>`;
  root.append(e);
  const q = s => e.querySelector(s);
  hud = { place: q('.vk-place'), lap: q('.vk-lap'), arrow: q('.vk-arrow'), item: q('.vk-item'), count: q('.vk-count') };
}
const write = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
function draw() {
  if (!hud || !S) return;
  const q = S.prog.get(G.me) ?? 0, at = order().indexOf(G.me);
  write(hud.place, ORD[at] || '');
  write(hud.lap, 'Lap ' + clamp(Math.floor(q / S.N) + 1, 1, LAPS) + '/' + LAPS);
  const item = S.hold.get(G.me) || '';
  if (hud.item._k !== item) { hud.item._k = item; hud.item.innerHTML = ICON[item] || ''; hud.item.className = 'vk-item' + (item ? ' has' : ''); }
  const me = G.self(), s = S.seg[((Math.floor(Math.max(q, -1) / CP) + 1) * CP) % S.N];
  if (me) {
    const a = Math.round(wrap(Math.atan2(me.p.x - s.p.x, me.p.z - s.p.z) - me.yaw) * 20) / 20;
    if (hud.arrow._a !== a) { hud.arrow._a = a; hud.arrow.style.transform = `rotate(${-a}rad)`; }
  }
  const n = G.time < GO && G.time > GO - 3 ? Math.ceil(GO - G.time) : 0;
  if (hud.count.hidden == !!n) hud.count.hidden = !n;
  if (n && hud.count._t !== n) {
    write(hud.count, n);
    G.audio?.play?.('countdown', { own: 1 });
    hud.count.style.animation = 'none'; void hud.count.offsetWidth; hud.count.style.animation = '';
  }
}

export default {
  locked: true, delay: 2,
  // only the buggies take the knocks
  allow: () => false,
  start, stop, update, respawn, over: end, bot, snapshot, restore, draw,
  hud: makeHud,
  asks: ['kuse'],
  on: { ks: onState, kfin: onFin, kfall: onFall, kbox: onBox, kgo: onGo, khit: onHit, kuse: use },
};
