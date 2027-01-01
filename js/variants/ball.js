// Monke ball: a giant beach ball and two goals. Explosions move it, bullets a little, punches and bodies a little.
// The host simulates it and says where it is a few times a second, the other pages glide after it.
import * as THREE from 'three';
import { G, V, arr, clamp, rr } from '../core.js';
import { Batch, mats } from '../world/build.js';
import { Vinyl } from '../world/soft.js';

const R = 2.5, WIDE = 11, HIGH = 7, DEEP = 3, WIN = 5, CHEER = 3.5, SEND = .12, MOST = 34, STILL = 7;
const num = x => typeof x == 'number' && isFinite(x);
const is3 = a => Array.isArray(a) && a.length >= 3 && num(a[0]) && num(a[1]) && num(a[2]);
const fromHost = from => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null, S = null, view = null, goals = [], mid = V(), hooked = false, E = null;
const A = V(), B = V(), C = V(), N = V(), Q = new THREE.Quaternion();

const fresh = () => ({ p: V(), v: V(), at: V(), av: V(), wait: 0, send: 0, still: 0, mark: V(), hop: 0, last: null, cheer: 0, into: -1, pop: 0, solidT: 2 });

// ---------- where things go ----------
const floor = (x, z, y = 1.2) => (G.world.float || ((a, b, c) => G.world.ground(a, b, c)))(x, z, y);
function cluttered(g) {
  let n = 0;
  const tx = -g.nz, tz = g.nx;
  for (let l = -6; l <= 6; l += 2) for (let d = -3; d <= 6; d += 1.5) for (const h of [.6, 2.4, 4.4, 6.2]) {
    if (G.world.solid(g.x + tx * l + g.nx * d, g.y + h, g.z + tz * l + g.nz * d)) n++;
  }
  return n;
}
// two goals facing each other, point mirrored, wherever the fewest blocks are
function place() {
  const b = G.world.bounds;
  let best = null, top = 1e9;
  // the way the two sides stand apart, team 0 at the low end as in js/variants.js
  const from = X.side(0), to = X.side(1), along = Math.abs(to.x - from.x) > Math.abs(to.z - from.z) ? 1 : 0;
  for (const axis of [0, 1]) {
    const half = axis ? b.x : b.z, wide = axis ? b.z : b.x;
    for (const u of [0, -5, 5, -10, 10, -15, 15]) for (const d of [3.6, 5, 7, 10, 13]) {
      if (Math.abs(u) + WIDE / 2 + 1 > wide) continue;
      const pair = [-1, 1].map(s => {
        const x = axis ? s * (half - d) : s * u, z = axis ? s * u : s * (half - d);
        return { x, y: floor(x, z), z, nx: axis ? -s : 0, nz: axis ? 0 : -s };
      });
      const cost = cluttered(pair[0]) + cluttered(pair[1]) + Math.abs(u) * .2 + (d - 3.6) * .4 + (axis != along ? 6 : 0);
      if (cost < top) { top = cost; best = pair; }
    }
  }
  return best;
}
// the open place nearest the middle
function middle() {
  for (let r = 0; r < 24; r += 2.5) for (let i = 0; i < (r ? 10 : 1); i++) {
    const x = Math.cos(i * .628) * r, z = Math.sin(i * .628) * r, y = floor(x, z, 40);
    if (y > 3) continue;
    let open = true;
    for (let h = 1; h < 12 && open; h += 2) for (const [a, c] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) if (G.world.solid(x + a, y + h, z + c)) { open = false; break; }
    if (open) return V(x, y + R, z);
  }
  return V(0, floor(0, 0, 60) + R, 0);
}

// ---------- drawing ----------
function ballMesh() {
  const b = new Vinyl(), cols = ['#e8333f', '#fff6e6', '#4be1ff', '#fff6e6', '#ffcb1f', '#fff6e6'];
  cols.forEach((c, i) => b.add(new THREE.SphereGeometry(R, 7, 22, i * Math.PI / 3, Math.PI / 3), c, b.at(0, 0, 0), .13));
  for (const s of [1, -1]) b.egg('#fff6e6', 0, s * (R - .06), 0, .62, .16, .62, .07);
  return b.mesh(mats.decor, true);
}
function goalMesh(g, c) {
  const b = new Batch(), w = WIDE / 2, tx = -g.nz, tz = g.nx;
  const at = (l, y, d) => [g.x + tx * l - g.nx * d, g.y + y, g.z + tz * l - g.nz * d];
  for (const s of [-w, w]) {
    b.beam(c, .34, at(s, 0, 0), at(s, HIGH, 0), .07, 10);
    b.beam(c, .2, at(s, HIGH, 0), at(s, HIGH * .7, DEEP), .05, 8);
    b.beam(c, .2, at(s, HIGH * .7, DEEP), at(s, 0, DEEP), .05, 8);
    b.beam(c, .16, at(s, .15, 0), at(s, .15, DEEP), .04, 6);
    for (const y of [1.6, 3.2]) b.beam('#fff6e6', .05, at(s, y, 0), at(s, y, DEEP), 0, 4);
  }
  b.beam(c, .34, at(-w, HIGH, 0), at(w, HIGH, 0), .07, 10);
  b.beam(c, .2, at(-w, HIGH * .7, DEEP), at(w, HIGH * .7, DEEP), .05, 8);
  b.beam(c, .16, at(-w, .15, DEEP), at(w, .15, DEEP), .04, 6);
  for (let l = -w + 1.1; l < w; l += 1.1) { b.beam('#fff6e6', .045, at(l, HIGH, 0), at(l, HIGH * .7, DEEP), 0, 4); b.beam('#fff6e6', .045, at(l, HIGH * .7, DEEP), at(l, 0, DEEP), 0, 4); }
  for (let y = 1; y < HIGH * .7; y += 1.2) b.beam('#fff6e6', .045, at(-w, y, DEEP), at(w, y, DEEP), 0, 4);
  return b.mesh(mats.decor, true);
}
function drop() {
  if (!view) return;
  for (const o of [view.ball, view.ring, ...view.goals]) {
    o.removeFromParent();
    o.traverse(m => m.geometry?.dispose());
  }
  view.ring.material.dispose();
  view = null;
}
function build() {
  drop();
  if (!goals.length) return;
  const col = t => '#' + new THREE.Color(X.TEAMC[t]).getHexString();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: .7, depthWrite: false }));
  view = { ball: ballMesh(), ring, goals: goals.map((g, t) => goalMesh(g, col(t))) };
  X.layer.add(view.ball, ring, ...view.goals);
}

// ---------- the host ----------
function shove(x, y, z, by = null) {
  S.v.x += x; S.v.y += y; S.v.z += z;
  S.v.clampLength(0, MOST);
  if (by != null) S.last = by;
}
const live = () => X && S && X.host && G.phase == 'play' && G.time >= S.wait && S.into < 0;
function onBoom(d) {
  if (!live() || d.w == 'suck' || !is3(d.p) || !(d.r > 0)) return;
  C.copy(S.p).sub(A.fromArray(d.p));
  const l = C.length() || 1, gap = Math.max(0, l - R), r = Math.min(d.r, 12);
  if (gap > r) return;
  const k = 1 - gap / (r + .5), f = Math.min(30, r * 3.4) * k;
  C.divideScalar(l);
  shove(C.x * f, C.y * f + k * 5, C.z * f, d.by);
  S.hop = 0;
}
// how far along the ray it meets the ball, -1 not at all
function meets(o, d) {
  C.copy(S.p).sub(o);
  const t = C.dot(d), q = C.lengthSq() - t * t, rr2 = R * R;
  return t < 0 || q > rr2 ? -1 : Math.max(0, t - Math.sqrt(rr2 - q));
}
function onShot(d) {
  if (!X || !S || !is3(d.o) || !is3(d.d) || typeof d.x == 'string') return;
  const D = G.weapons?.defs?.[d.w];
  if (!D || !D.melee && D.speed != Infinity) return;   // what flies ends in a bang of its own
  A.fromArray(d.o); B.fromArray(d.d).normalize();
  const t = meets(A, B), reach = D.melee ? 5 : Math.min(D.range || 40, 90);
  if (t < 0 || t > reach) return;
  const wall = G.world.ray(A, B, t);
  if (wall && wall.t < t - .3) return;
  C.copy(B).multiplyScalar(t).add(A);
  G.fx?.puff?.({ p: C.clone(), s: .22, grow: .1, c: '#ffffff', c2: '#ffcb1f', life: .25 });
  if (!live()) return;
  const f = D.melee ? 9 : clamp((D.hit || 8) * .045 * (num(d.x) ? clamp(d.x, 1, 4) : 1), .35, 5);
  shove(B.x * f, Math.max(B.y, 0) * f + f * .25, B.z * f, d.id);
}
function onSlam(d) {
  if (!live() || !is3(d.p)) return;
  C.copy(S.p).sub(A.fromArray(d.p));
  const l = C.length() || 1;
  if (l > R + 5) return;
  shove(C.x / l * 10, 8, C.z / l * 10);
}
function bodies() {
  for (const p of G.players.values()) {
    if (!p.alive) continue;
    const s = p.scale || 1;
    A.set(p.p.x, clamp(S.p.y, p.p.y + .5 * s, p.p.y + 2.3 * s), p.p.z);
    C.copy(S.p).sub(A);
    const l = C.length() || 1, over = R + .65 * s - l;
    if (over <= 0) continue;
    C.divideScalar(l);
    const into = (p.v.x - S.v.x) * C.x + (p.v.y - S.v.y) * C.y + (p.v.z - S.v.z) * C.z;
    const f = Math.max(into, 0) * .55 + over * 1.4 + .3;
    shove(C.x * f, Math.max(0, C.y) * f + Math.max(into, 0) * .12, C.z * f, p.id);
    S.hop = 0;
  }
}
const DIRS = [];
for (let y = -1; y <= 1; y++) for (let i = 0; i < 8; i++) {
  const a = i * Math.PI / 4, c = y ? .72 : 1;
  DIRS.push(V(Math.cos(a) * c, y * .7, Math.sin(a) * c).normalize());
}
DIRS.push(V(0, 1, 0));
function blocks() {
  N.set(0, 0, 0);
  let n = 0;
  for (const d of DIRS) {
    A.copy(S.p).addScaledVector(d, R * .96);
    if (A.y > .2 && Math.abs(A.x) < G.world.bounds.x && Math.abs(A.z) < G.world.bounds.z && G.world.solid(A.x, A.y, A.z)) { N.sub(d); n++; }
  }
  if (!n || N.lengthSq() < 1e-4) return;
  N.normalize();
  const into = S.v.dot(N);
  if (into < 0) {
    // hit hard: the wall gives
    if (into < -17) G.send('boom', { p: arr(A.copy(S.p).addScaledVector(N, -R)), r: 2.2, w: 'suck', by: null, s: Math.random() * 1e9 | 0 });
    S.v.addScaledVector(N, -into * 1.65);
  }
  S.p.addScaledVector(N, .08);
}
// the floor under a round thing
function rest() {
  let y = floor(S.p.x, S.p.z, S.p.y) + R;
  for (const o of [R * .55, R * .85]) {
    const up = Math.sqrt(R * R - o * o);
    for (const [a, c] of [[o, 0], [-o, 0], [0, o], [0, -o]]) y = Math.max(y, floor(S.p.x + a, S.p.z + c, S.p.y - up * .6) + up);
  }
  return y;
}
function posts() {
  for (const g of goals) for (const s of [-WIDE / 2, WIDE / 2]) {
    const x = g.x - g.nz * s, z = g.z + g.nx * s, dx = S.p.x - x, dz = S.p.z - z, l = Math.hypot(dx, dz) || 1;
    if (l >= R + .34 || S.p.y > g.y + HIGH + R) continue;
    const nx = dx / l, nz = dz / l, into = S.v.x * nx + S.v.z * nz;
    S.p.x = x + nx * (R + .34); S.p.z = z + nz * (R + .34);
    if (into < 0) { S.v.x -= nx * into * 1.7; S.v.z -= nz * into * 1.7; if (into < -5) X.sound('tap', S.p); }
  }
}
const depth = (g, p) => -((p.x - g.x) * g.nx + (p.z - g.z) * g.nz);
const side = (g, p) => (p.x - g.x) * -g.nz + (p.z - g.z) * g.nx;
function hopHome() {
  const up = 21, grav = 16 * G.grav, t = 2 * up / grav;
  S.v.set((mid.x - S.p.x) / t, up, (mid.z - S.p.z) / t);
  S.hop = G.time + t * .85;
  S.still = G.time;
  X.sound('jump', S.p);
}
function simulate(dt) {
  const n = Math.max(1, Math.ceil(dt * S.v.length() / .5)), h = dt / n, b = G.world.bounds;
  for (let i = 0; i < n; i++) {
    const before = goals.map(g => depth(g, S.p));
    S.v.y -= 16 * G.grav * h;
    S.v.multiplyScalar(Math.exp(-(S.hop ? 0 : .22) * h));
    S.p.addScaledVector(S.v, h);
    for (const a of ['x', 'z']) {
      const edge = b[a] - R * .8;
      if (Math.abs(S.p[a]) > edge) { S.p[a] = Math.sign(S.p[a]) * edge; if (S.v[a] * S.p[a] > 0) S.v[a] *= -.7; }
    }
    if (S.p.y > 45) { S.p.y = 45; S.v.y = Math.min(S.v.y, 0); }
    // on its way home it flies over everything
    if (!S.hop || S.v.y < 0 && G.time > S.hop) { blocks(); S.hop = 0; }
    posts();
    const y = rest();
    if (S.p.y <= y) {
      S.p.y += (y - S.p.y) * Math.min(1, h * 25);
      if (S.v.y < -4) { X.sound('tap', S.p); S.v.y *= -.62; } else if (S.v.y < 0) S.v.y = 0;
      const k = Math.exp(-.7 * h);
      S.v.x *= k; S.v.z *= k;
    }
    for (let t = 0; t < goals.length; t++) {
      const g = goals[t], d = depth(g, S.p);
      if (before[t] <= .3 && d > .3 && Math.abs(side(g, S.p)) < WIDE / 2 - .6 && S.p.y - g.y < HIGH) return scored(t);
    }
  }
}
// t: whose goal it went into
function scored(t) {
  const team = 1 - t, last = G.players.get(S.last);
  X.point(team, 1);
  for (const p of X.teams[team]) X.add(p.id, 5, arr(p.p));
  if (last && X.team(last) == team) X.add(last.id, 10, arr(last.p));
  X.send('bgoal', { i: t, a: last ? last.id : undefined, n: Math.round((G.time + CHEER) * 10), p: arr(S.p) });
}
function tell() {
  X.send('bat', { p: arr(S.p), v: [+S.v.x.toFixed(1), +S.v.y.toFixed(1), +S.v.z.toFixed(1)] });
}
function run(dt) {
  if (S.into >= 0) {
    // in the net: it slows and stays there while they cheer
    const g = goals[S.into];
    if (depth(g, S.p) > 1.1) S.v.x = S.v.z = 0;
    S.v.y -= 16 * G.grav * dt;
    S.p.addScaledVector(S.v, dt);
    S.p.y = Math.max(S.p.y, g.y + R);
    S.v.multiplyScalar(Math.exp(-3 * dt));
    if (G.time >= S.cheer && Math.max(X.score[0], X.score[1]) < WIN) X.send('bkick', { p: arr(mid), n: Math.round((G.time + 2) * 10) });
  } else if (G.time >= S.wait) {
    bodies();
    simulate(Math.min(dt, .05));
    if (S.into >= 0) return;
    // never stuck
    if (S.p.distanceToSquared(S.mark) > 2.5 || G.time < S.still) { S.mark.copy(S.p); S.still = G.time; }
    else if (G.time - S.still > STILL) {
      if (Math.hypot(S.p.x - mid.x, S.p.z - mid.z) > 3) hopHome();
      else { shove(rr(-7, 7), 12, rr(-7, 7)); S.still = G.time; }
    }
    if (G.world.solid(S.p.x, S.p.y, S.p.z) || !num(S.p.x + S.p.y + S.p.z)) { if (!num(S.p.x + S.p.y + S.p.z)) { S.p.copy(mid); S.v.set(0, 0, 0); } else S.p.y += 20 * dt; }
    // blocks that grew back into a goal go again
    if ((S.solidT -= dt) < 0) {
      S.solidT = 3;
      for (const g of goals) if (cluttered(g) > 2) G.send('boom', { p: [+(g.x + g.nx).toFixed(2), +(g.y + 3.5).toFixed(2), +(g.z + g.nz).toFixed(2)], r: 6, w: 'suck', by: null, s: Math.random() * 1e9 | 0 });
    }
  }
  if ((S.send -= dt) < 0) { S.send = S.v.lengthSq() > .1 ? SEND : .7; tell(); }
}

// ---------- what bots want ----------
const want = new Map();
// bots only aim at monkes by themselves, so their shots at the ball are pulled here
function gunners() {
  for (const [id, o] of want) {
    const p = G.players.get(id);
    if (!p?.alive || !o.shoot || G.time < o.next) continue;
    if (G.time > o.until) { o.until = G.time + rr(.4, 1); o.next = o.until + rr(.5, 1.6); continue; }
    A.set(S.p.x - p.p.x + rr(-1, 1), S.p.y - p.p.y - p.eye * (p.scale || 1) + rr(-1, 1), S.p.z - p.p.z + rr(-1, 1)).normalize();
    p.yaw = Math.atan2(-A.x, -A.z);
    p.pitch = Math.asin(clamp(A.y, -1, 1));
    G.weapons.fire?.(p, A.clone());
  }
}
function botWant(b) {
  if (!S || !goals.length) return null;
  const t = X.team(b);
  if (t < 0) return null;
  for (const q of X.teams[1 - t]) if (q.alive && q.p.distanceToSquared(b.p) < 40) { const w = want.get(b.id); if (w) w.shoot = false; return null; }   // somebody in the face
  let o = want.get(b.id);
  if (!o) want.set(b.id, o = { go: V(), at: null, fire: false, run: true, shoot: false, next: 0, until: 0 });
  const mine = goals[t], theirs = goals[1 - t], keeper = X.teams[t].length > 2 && X.teams[t].indexOf(b) == 0;
  // the way it should go
  A.set(theirs.x - S.p.x, 0, theirs.z - S.p.z).normalize();
  B.set(S.p.x - b.p.x, 0, S.p.z - b.p.z);
  const d = B.length(), behind = B.normalize().dot(A);
  if (keeper && Math.hypot(S.p.x - mine.x, S.p.z - mine.z) > 22) o.go.set(mine.x + (S.p.x - mine.x) * .25, mine.y, mine.z + (S.p.z - mine.z) * .25);
  else {
    const back = behind > .6 ? 1.5 : R + 5;
    o.go.set(S.p.x - A.x * back, 0, S.p.z - A.z * back);
    // round it, not through it
    if (behind < 0 && d < 10) { const s = (b.id.charCodeAt(b.id.length - 1) & 1) ? 6 : -6; o.go.x += -A.z * s; o.go.z += A.x * s; }
    const bd = G.world.bounds;
    o.go.x = clamp(o.go.x, 1 - bd.x, bd.x - 1); o.go.z = clamp(o.go.z, 1 - bd.z, bd.z - 1);
    o.go.y = floor(o.go.x, o.go.z, S.p.y);
  }
  o.shoot = G.time >= S.wait && S.into < 0 && d < 26 && d > R + 2 && behind > .35;
  return o;
}

// ---------- everybody ----------
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-score';
  box.innerHTML = '<b></b><span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff6e6" stroke="#1c1230" stroke-width="2"/><path d="M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z" fill="#e8333f" stroke="#1c1230" stroke-width="1.6"/></svg></span><b></b>';
  root.append(box);
  E = { box, n: box.querySelectorAll('b') };
  E.n.forEach((b, t) => { b.style.background = '#' + new THREE.Color(X.TEAMC[t]).getHexString(); });
}
function draw() {
  if (!E || !X) return;
  E.n.forEach((b, t) => { const s = String(X.score[t] || 0); if (b.textContent != s) b.textContent = s; });
  const me = X.team(G.self());
  E.n.forEach((b, t) => b.classList.toggle('m3-mine', t == me));
}
function look(dt) {
  if (!view) return;
  const m = view.ball;
  if (X.host) m.position.copy(S.p);
  else {
    // carry on the way it went, and pull towards what was said
    S.av.y -= 16 * G.grav * dt * (Math.abs(S.av.y) > .5 ? 1 : 0);
    S.at.addScaledVector(S.av, dt);
    S.at.y = Math.max(S.at.y, R);
    if (S.p.distanceToSquared(S.at) > 120) S.p.copy(S.at);
    else { S.p.addScaledVector(S.av, dt); S.p.lerp(S.at, 1 - Math.exp(-dt * 12)); }
    S.v.copy(S.av);
    m.position.copy(S.p);
  }
  const s = Math.hypot(S.v.x, S.v.z);
  if (s > .1) m.quaternion.premultiply(Q.setFromAxisAngle(C.set(S.v.z / s, 0, -S.v.x / s), s * dt / R));
  view.ring.position.set(S.p.x, floor(S.p.x, S.p.z, S.p.y) + .08, S.p.z);
}
function cheers(dt) {
  if (S.into < 0 || (S.pop -= dt) > 0 || G.time > S.cheer) return;
  S.pop = .28;
  const g = goals[S.into], l = rr(-WIDE / 2, WIDE / 2);
  G.fx?.confetti?.(V(g.x - g.nz * l, g.y + rr(2, HIGH + 2), g.z + g.nx * l), 22);
}

export default {
  plain: false,
  start(x) {
    X = x; S = fresh();
    want.clear();
    mid = middle();
    goals = place();
    S.p.copy(mid).y += 6; S.at.copy(S.p);
    S.wait = G.time + 3;
    build();
    if (!hooked) { hooked = true; G.on('boom', onBoom); G.on('shot', onShot); G.on('slam', onSlam); }
  },
  stop() {
    drop();
    E?.box.remove();
    E = X = S = null;
    goals = [];
    want.clear();
  },
  update(dt) {
    if (!S || !goals.length) return;
    if (dt > 0 && G.phase == 'play') { if (X.host) { run(dt); gunners(); } cheers(dt); }
    if (S) look(dt);
  },
  // everybody starts in front of the goal they look after
  respawn(p) {
    const t = X.team(p), g = goals[t];
    if (!g) return;
    for (let i = 0; i < 30; i++) {
      const l = rr(-9, 9), d = rr(3, 9 + i * .4), x = g.x - g.nz * l + g.nx * d, z = g.z + g.nx * l + g.nz * d;
      const at = V(x, floor(x, z, g.y + 2 + i * .5) + .02, z);
      if (G.world.free(at) && (!S || at.distanceTo(S.p) > R + 2)) return { p: at, yaw: Math.atan2(-g.nx, -g.nz) };
    }
  },
  // nobody walks through it
  move(p, v, dt) {
    if (!S || !p.alive) return;
    const s = p.scale || 1;
    const y = clamp(S.p.y, p.p.y + .5 * s, p.p.y + 2.3 * s), dx = p.p.x - S.p.x, dy = y - S.p.y, dz = p.p.z - S.p.z, l = Math.hypot(dx, dy, dz) || 1, over = R + .6 * s - l;
    if (over <= 0) return;
    const nx = dx / l, nz = dz / l, into = v.x * nx + v.z * nz;
    if (into < 0) { v.x -= nx * into; v.z -= nz * into; }
    v.x += nx * over * 60 * dt; v.z += nz * over * 60 * dt;
  },
  over(last) {
    if (!X || !S) return last ? { win: [] } : null;
    const [a, b] = X.score, team = a > b ? 0 : b > a ? 1 : -1;
    if (!last && (Math.max(a, b) < WIN || G.time < S.cheer)) return null;
    return team < 0 ? { win: [] } : { win: X.teams[team].map(p => p.id), team };
  },
  bot: botWant,
  hud,
  draw,
  snapshot() {
    if (!S) return null;
    return { g: goals.map(g => [g.x, g.y, g.z, g.nx, g.nz]), m: arr(mid), p: arr(S.p), v: arr(S.v), wait: S.wait, cheer: S.cheer, into: S.into, last: S.last };
  },
  restore(s) {
    if (!S || !s) return;
    if (Array.isArray(s.g) && s.g.length == 2 && s.g.every(g => Array.isArray(g) && g.length == 5 && g.every(num))) {
      goals = s.g.map(([x, y, z, nx, nz]) => ({ x, y, z, nx, nz }));
      build();
    }
    if (is3(s.m)) mid.fromArray(s.m);
    if (is3(s.p)) { S.p.fromArray(s.p); S.at.copy(S.p); }
    if (is3(s.v)) { S.v.fromArray(s.v).clampLength(0, MOST); S.av.copy(S.v); }
    S.wait = num(s.wait) ? s.wait : 0;
    S.cheer = num(s.cheer) ? s.cheer : 0;
    S.into = s.into === 0 || s.into === 1 ? s.into : -1;
    S.last = typeof s.last == 'string' ? s.last : null;
  },
  on: {
    bat(d, from) {
      if (!S || X.host || !fromHost(from) || !is3(d.p) || !is3(d.v)) return;
      S.at.fromArray(d.p);
      S.av.fromArray(d.v).clampLength(0, MOST);
    },
    bgoal(d, from) {
      const g = goals[d.i];
      if (!S || !g || !fromHost(from)) return;
      S.into = d.i;
      S.cheer = (d.n || 0) / 10;
      S.v.multiplyScalar(.4);
      const who = G.players.get(d.a);
      X.say('Goal', who ? who.name : '');
      X.sound('win', V(g.x, g.y + 3, g.z));
      G.fx?.shake?.(.5);
      for (const l of [-WIDE / 2, 0, WIDE / 2]) { const at = V(g.x - g.nz * l, g.y + HIGH, g.z + g.nx * l); G.fx?.confetti?.(at, 30); G.fx?.ring?.(at, 4, .5, '#ffcb1f', 0); }
    },
    bkick(d, from) {
      if (!S || !fromHost(from) || !is3(d.p)) return;
      mid.fromArray(d.p);
      S.p.copy(mid).y += 7; S.at.copy(S.p);
      S.v.set(0, 0, 0); S.av.set(0, 0, 0); S.mark.copy(S.p);
      S.into = -1; S.last = null; S.hop = 0;
      S.wait = (d.n || 0) / 10;
      S.still = S.wait;
      X.sound('whistle', S.p);
      for (const p of G.players.values()) if (G.mine(p) && !p.dummy) G.rules.respawn(p);
    },
  },
};
