// Golden banana heist: a base at each end of the map. Carry theirs home to score, while yours is still there.
// The host alone decides who holds which banana and which wall blocks stand. Everybody else just hears it.
import * as THREE from 'three';
import { V, arr, clamp } from '../core.js';
import { toon, inkMat } from '../toon.js';
import { paint } from '../rules.js';

const WIN = 3, BASE = 4.6, TAKE = 1.9, HOME = 0, HELD = 1, DOWN = 2, BACK = 20, WALLS = 45, SLOW = 7.5;
// the vault: an L of three columns in every corner, two blocks high, so each side has a way in
const COLS = [];
for (const x of [-1, 1]) for (const z of [-1, 1]) COLS.push([3 * x, 3 * z], [3 * x, 2 * z], [2 * x, 3 * z]);
const N = COLS.length * 2, HP = 6, FULL = 2 ** N - 1;
const tell = (t, mask) => X.send('hw', { i: t, v: [mask % 4096, Math.floor(mask / 4096)] });   // too wide for one number
const INK = '#1c1230';
const NANA = c => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l3 .5C9 10 13 14 21 13.500c-2 5-7 8-11.500 6.500C4.500 18.500 3 11 6 3Z" fill="#ffcb1f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M7.500 12c1.500 3.500 5 5.500 9 4.500" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/></svg>`;

let X, G, hud = null, marks = null, made = null, clock = 0, slapT, fixT, fixed, wallT = 0, hinted = false, placed = false;
const base = [V(), V()];
const ban = [0, 1].map(() => ({ s: HOME, id: null, p: V(), t: 0, lock: 0, locked: null }));
const wall = [0, 1].map(() => ({ mask: FULL, hp: new Array(N).fill(HP), posts: new Array(N).fill(null), cells: [] }));
const wants = new Map();                            // what each bot was told last, one object each
const held = new Map();                             // what a carrier had in their hands
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), T = V(), COL = new THREE.Color();

const num = x => (typeof x == 'number' && isFinite(x) ? x : 0);
const isPos = a => Array.isArray(a) && a.length == 3 && a.every(x => typeof x == 'number' && isFinite(x));
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (p, q, r) => flat(p, q) < r && Math.abs(p.y - q.y) < 3;
const carried = p => (ban[0].s == HELD && ban[0].id === p.id ? 0 : ban[1].s == HELD && ban[1].id === p.id ? 1 : -1);
const mineTeam = () => { const me = G.self(), t = me ? X.team(me) : -1; return t < 0 ? 0 : t; };

// ---------- where the bases are ----------
// at the two ends of the map, where the teams come back. Nudged to the flattest ground close by, the same on every page
function rough(x, y, z) {
  let bad = 0;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    if (Math.abs(G.world.ground(x + Math.cos(a) * 3.4, z + Math.sin(a) * 3.4, y + 1.2) - y) > .6) bad++;
  }
  return bad;
}
function place() {
  const W = G.world, B = W.bounds;
  for (let t = 0; t < 2; t++) {
    const end = X.place(X.side(t));
    let best = end, top = rough(end.x, end.y, end.z) * 5;
    for (let r = 2; r <= 8; r += 2) for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, x = end.x + Math.cos(a) * r, z = end.z + Math.sin(a) * r, y = W.ground(x, z, end.y + 1.5);
      if (Math.abs(x) > B.x - 4 || Math.abs(z) > B.z - 4 || Math.abs(y - end.y) > 2 || W.hazard?.(x, y, z) || !W.free(T.set(x, y + .02, z), 1.4, 3)) continue;
      const s = rough(x, y, z) * 5 + r * .4;
      if (s < top) { top = s; best = V(x, y, z); }
    }
    base[t].copy(best);
  }
}

// ---------- looks ----------
function part(geo, mat, ink, into) {
  const m = new THREE.Mesh(geo.geo, mat);
  if (ink) m.add(new THREE.Mesh(geo.ink, ink));
  made.own.push(geo.geo, geo.ink);
  into.add(m);
  return m;
}
function blockShape() {
  const a = .41, s = new THREE.Shape();
  s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a);
  const g = new THREE.ExtrudeGeometry(s, { depth: .82, bevelThickness: .07, bevelSize: .07, bevelSegments: 2 }).translate(0, 0, -.41);
  return paint([[g, '#ffffff'], [new THREE.BoxGeometry(.56, .56, 1.03), '#cfc6e4'], [new THREE.BoxGeometry(1.03, .56, .56), '#cfc6e4']]);
}
function build() {
  drop();
  const L = X.layer, body = toon(), ink = inkMat(.05), own = [body, ink];
  made = { own, bases: [] };
  const cube = blockShape();
  made.blocks = new THREE.InstancedMesh(cube.geo, body, N * 2);
  made.inks = new THREE.InstancedMesh(cube.ink, ink, N * 2);
  made.inks.instanceMatrix = made.blocks.instanceMatrix;
  made.blocks.castShadow = true;
  made.blocks.frustumCulled = made.inks.frustumCulled = false;
  made.pop = new Float32Array(N * 2);
  own.push(cube.geo, cube.ink);
  L.add(made.blocks, made.inks);
  const beamGeo = new THREE.CylinderGeometry(.45, .45, 34, 10, 1, true).translate(0, 17, 0);
  own.push(beamGeo);
  for (let t = 0; t < 2; t++) {
    const col = X.TEAMC[t], at = base[t], g = new THREE.Group();
    g.position.copy(at);
    L.add(g);
    part(paint([
      [new THREE.CylinderGeometry(BASE, BASE + .25, .12, 36), col, 0, .04, 0],
      [new THREE.CylinderGeometry(BASE * .68, BASE * .68, .13, 36), '#fff6e6', 0, .05, 0],
      [new THREE.CylinderGeometry(BASE * .54, BASE * .54, .14, 36), col, 0, .06, 0],
      [new THREE.CylinderGeometry(.9, 1.15, .34, 20), INK, 0, .2, 0],
      [new THREE.CylinderGeometry(.7, .8, .18, 20), '#ffcb1f', 0, .42, 0],
    ]), body, ink, g).receiveShadow = true;
    // the flag stands on the side that looks away from the other base
    const dx = at.x - base[1 - t].x, dz = at.z - base[1 - t].z, l = Math.hypot(dx, dz) || 1;
    const pole = new THREE.Group();
    pole.position.set(dx / l * 2.1, 0, dz / l * 2.1);
    g.add(pole);
    part(paint([
      [new THREE.CylinderGeometry(.11, .15, 6, 10), '#fff6e6', 0, 3, 0],
      [new THREE.SphereGeometry(.26, 12, 9), '#ffcb1f', 0, 6.15, 0],
      [new THREE.CylinderGeometry(.34, .45, .35, 12), INK, 0, .2, 0],
    ]), body, ink, pole).castShadow = true;
    const f = new THREE.Shape();
    f.moveTo(0, .65); f.quadraticCurveTo(1.2, .95, 2.4, .6); f.lineTo(1.75, 0); f.lineTo(2.4, -.6); f.quadraticCurveTo(1.2, -.35, 0, -.65);
    const cloth = part(paint([
      [new THREE.ExtrudeGeometry(f, { depth: .06, bevelThickness: .04, bevelSize: .04, bevelSegments: 1 }), col, .1, 0, 0],
      [new THREE.CylinderGeometry(.3, .3, .2, 16).rotateX(Math.PI / 2), '#ffcb1f', .85, 0, .03],
    ]), body, ink, pole);
    cloth.position.y = 5.2;
    // their banana: gold, with a ring in the team colour
    const nana = new THREE.Group(), name = G.assets?.geo.goldban ? 'goldban' : 'banana';
    const gold = G.assets?.geo[name] ? G.assets.mesh(name) : null;
    // its shape belongs to everybody, nobody may throw it away with the layer
    gold?.traverse(o => { o.userData.shared = true; });
    if (gold) nana.add(gold);
    const ring = part(paint([[new THREE.TorusGeometry(.85, .13, 8, 24).rotateX(Math.PI / 2), col]]), body, ink, nana);
    ring.position.y = -.55;
    L.add(nana);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });
    own.push(mat);
    const beam = new THREE.Mesh(beamGeo, mat);
    L.add(beam);
    made.bases.push({ cloth, nana, beam });
    cells(t);
  }
  for (let t = 0; t < 2; t++) setMask(t, wall[t].mask, true);
}
function cells(t) {
  const W = G.world, at = base[t], C = wall[t].cells;
  C.length = 0;
  for (const [x, z] of COLS) {
    const wx = Math.floor(at.x + x) + .5, wz = Math.floor(at.z + z) + .5, y = W.ground(wx, wz, at.y + 1.2);
    // not where the map has no floor, or something already stands
    const ok = Math.abs(y - at.y) < 1.3 && !W.solid(wx, y + .5, wz) && !W.solid(wx, y + 1.5, wz);
    for (let h = 0; h < 2; h++) C.push(ok ? V(wx, y + h + .5, wz) : null);
  }
  for (let i = 0; i < N; i++) { const k = t * N + i; made.blocks.setColorAt(k, COL.set(X.TEAMC[t]).multiplyScalar(i % 4 < 2 ? 1 : .82)); }
  made.blocks.instanceColor.needsUpdate = true;
}
function drawBlock(k, s) {
  const t = k < N ? 0 : 1, c = wall[t].cells[k % N];
  made.blocks.setMatrixAt(k, M4.compose(c || T.set(0, -99, 0), Q.identity(), S.setScalar(c ? Math.max(.001, s) : .001)));
  made.blocks.instanceMatrix.needsUpdate = true;
}
// which blocks stand: collision goes with the look
function setMask(t, mask, quiet) {
  const w = wall[t];
  if (!made) { w.mask = mask; return; }
  const posts = (made.map ||= G.world.map).posts;
  let built = 0, broke = null;
  for (let i = 0; i < N; i++) {
    const bit = 2 ** i, on = !!(mask & bit) && !!w.cells[i], c = w.cells[i];
    if (on && !w.posts[i]) {
      posts.push(w.posts[i] = { x: c.x, z: c.z, r: .56, y: c.y - .5, h: c.y + .5 });
      w.hp[i] = HP;
      made.pop[t * N + i] = quiet ? 1 : -(i % 7) * .04;
      drawBlock(t * N + i, quiet ? 1 : 0);
      built++;
    } else if (!on) {
      if (w.posts[i]) {
        const j = posts.indexOf(w.posts[i]);
        if (j >= 0) posts.splice(j, 1);
        w.posts[i] = null;
        broke = c;
        if (!quiet) G.fx?.puff?.({ p: c.clone(), s: .7, c: X.TEAMC[t], c2: '#fff6e6' });
      }
      made.pop[t * N + i] = 1;
      drawBlock(t * N + i, 0);
    }
  }
  w.mask = mask;
  if (!quiet && broke) X.sound('crack', broke);
  else if (!quiet && built) X.sound('rebuild', base[t]);
}
function unpost() {
  const posts = made?.map?.posts;
  for (const w of wall) for (let i = 0; i < N; i++) {
    const j = w.posts[i] && posts ? posts.indexOf(w.posts[i]) : -1;
    if (j >= 0) posts.splice(j, 1);
    w.posts[i] = null;
  }
}
function drop() {
  if (!made) return;
  unpost();
  for (const o of made.own) o.dispose();
  made.blocks.dispose(); made.inks.dispose();
  X.layer.clear();
  made = null;
}

// ---------- the host ----------
function send(t, s, id, at) {
  X.send('hb', { i: t, n: s, ...id != null && { a: id }, p: arr(at) });
}
const goHome = t => send(t, HOME, null, base[t]);
function fall(t, at) {
  const b = ban[t], W = G.world;
  T.set(at.x, at.y, at.z);
  T.y = W.float(T.x, T.z, T.y + .6);
  b.locked = b.id;
  b.lock = 1.2;
  if (T.y < -5 || !isFinite(T.y) || W.hazard?.(T.x, T.y, T.z)) return goHome(t);
  send(t, DOWN, null, T);
}
// a wall block may not grow inside somebody
function taken(c) {
  for (const p of G.players.values()) if (p.alive && flat(p.p, c) < p.r + .6 && p.p.y < c.y + .5 && p.p.y + p.h > c.y - .5) return true;
  return false;
}
function fix(t, count) {
  const w = wall[t];
  let mask = w.mask;
  for (let i = 0; i < N && count > 0; i++) {
    // bottom row first
    const k = i < N / 2 ? i * 2 : (i - N / 2) * 2 + 1, c = w.cells[k];
    if (!c || mask & 2 ** k || taken(c)) continue;
    mask += 2 ** k;
    count--;
  }
  if (mask !== w.mask) tell(t, mask);
}
const missing = t => { const w = wall[t]; for (let i = 0; i < N; i++) if (w.cells[i] && !(w.mask & 2 ** i)) return true; return false; };
function hurtBlocks(t, list, dmg) {
  const w = wall[t];
  let mask = w.mask;
  for (let i of list) {
    // a column comes down from the top, nothing hangs in the air
    if (!(i & 1) && mask & 2 ** (i + 1)) i++;
    if (mask & 2 ** i && (w.hp[i] -= dmg) <= 0) mask -= 2 ** i;
  }
  if (mask !== w.mask) tell(t, mask);
}
// a bullet of anybody. Where it meets the first block of a wall, if nothing is in between
function onShot(d) {
  if (!made || !X.host || !isPos(d.o) || !isPos(d.d) || typeof d.x == 'string') return;
  const D = G.weapons.defs?.[d.w];
  if (!D) return;
  let bt = -1, bi = -1, best = Math.min(D.range || 40, 80);
  for (let t = 0; t < 2; t++) for (let i = 0; i < N; i++) {
    const c = wall[t].cells[i];
    if (!c || !(wall[t].mask & 2 ** i)) continue;
    let lo = 0, hi = best;
    for (let a = 0; a < 3; a++) {
      const o = d.o[a], v = d.d[a] || 1e-9, m = a == 0 ? c.x : a == 1 ? c.y : c.z, u = (m - .52 - o) / v, q = (m + .52 - o) / v;
      lo = Math.max(lo, Math.min(u, q));
      hi = Math.min(hi, Math.max(u, q));
    }
    if (lo < hi && lo < best) { best = lo; bt = t; bi = i; }
  }
  if (bt < 0) return;
  const h = G.world.ray(V(...d.o), V(...d.d).normalize(), best);
  if (h && h.t < best - .7) return;
  hurtBlocks(bt, [bi], D.batch ? clamp(d.x | 0, 1, 4) : 2);
}
function blastAt(a, r) {
  if (!made || !X.host || !isPos(a) || !(r > 0)) return;
  for (let t = 0; t < 2; t++) {
    if (Math.hypot(a[0] - base[t].x, a[2] - base[t].z) > r + 6) continue;
    const list = [];
    wall[t].cells.forEach((c, i) => { if (c && Math.hypot(c.x - a[0], c.y - a[1], c.z - a[2]) < r * .8 + .5) list.push(i); });
    hurtBlocks(t, list, HP);
  }
}
function run(dt) {
  if ((wallT += dt) > WALLS) { wallT = 0; fix(0, N); fix(1, N); }
  for (let t = 0; t < 2; t++) {
    const b = ban[t];
    b.lock -= dt;
    if (b.s == HELD) {
      const p = G.players.get(b.id);
      if (!p || !p.alive || X.team(p) != 1 - t) { fall(t, p ? p.p : b.p); continue; }
      const c = 1 - t;
      // home with it is enough, wherever your own banana is
      if (near(p.p, base[c], BASE)) {
        X.point(c, 1);
        X.add(p.id, 15, arr(p.p), 'capture');
        X.send('hscore', { i: c, a: p.id });
        goHome(t);
        wallT = 0; fix(0, N); fix(1, N);
      }
      continue;
    }
    if (b.s == DOWN && (b.t > BACK || G.world.hazard?.(b.p.x, b.p.y, b.p.z))) { goHome(t); continue; }
    for (const p of G.players.values()) {
      if (!p.alive || p.dummy || G.vehicles?.of?.(p.id) || !near(p.p, b.p, TAKE + p.r * p.scale - .6)) continue;
      const team = X.team(p);
      if (team == t && b.s == DOWN) { X.add(p.id, 3, arr(p.p), 'assist'); goHome(t); break; }
      if (team != 1 - t || carried(p) >= 0 || b.locked === p.id && b.lock > 0) continue;
      send(t, HELD, p.id, p.p);
      break;
    }
  }
}

// ---------- heard by everybody ----------
function onBanana(d) {
  const t = d.i;
  if (t !== 0 && t !== 1 || !isPos(d.p) || ![HOME, HELD, DOWN].includes(d.n)) return;
  const b = ban[t], was = b.s, mine = t == mineTeam(), by = d.n == HELD ? G.players.get(d.a) : null;
  Object.assign(b, { s: d.n, id: d.n == HELD ? d.a ?? null : null, t: 0 });
  b.p.fromArray(d.p);
  if (d.n == HELD) {
    if (d.a === G.me) X.say('You got it', 'Run to your base');
    else if (mine) X.say('They have your banana', '');
    else if (by) X.say('Your team has theirs', 'Cover them');
    X.sound(mine ? 'siren' : 'crown', by ? by.p : b.p);
  } else if (d.n == DOWN) {
    X.say(mine ? 'Your banana dropped' : 'Their banana dropped', mine ? 'Touch it' : '');
    X.sound('clank', b.p);
  } else if (was == DOWN) {
    X.say(mine ? 'Your banana is back' : 'Their banana is back', '');
    X.sound('coin', b.p);
  }
}
function onScored(d) {
  const t = d.i;
  if (t !== 0 && t !== 1) return;
  const p = G.players.get(d.a), mine = t == mineTeam();
  X.say(d.a === G.me ? 'Banana stolen' : mine ? 'Your team scores' : 'They score', d.a === G.me ? '+1 for your team' : p?.name || '');
  if (d.a === G.me) { G.fx?.shake?.(.5); G.fx?.pop?.('Stolen', V(base[t].x, base[t].y + 4, base[t].z), 44, '#ffcb1f'); }
  G.fx?.confetti?.(V(base[t].x, base[t].y + 3, base[t].z), 90);
  G.fx?.ring?.(V(base[t].x, base[t].y + .3, base[t].z), 7, .5, X.TEAMC[t]);
  X.sound(mine ? 'win' : 'lose', base[t]);
}
// hold use at home, one block at a time
function onFix(d, from) {
  const p = G.players.get(d.a), t = d.i;
  if (!X.host || !p || p.owner !== from || !p.alive || X.team(p) !== t || !near(p.p, base[t], BASE + 2.5)) return;
  if (G.time < (fixed.get(p.id) || 0)) return;
  fixed.set(p.id, G.time + .3);
  fix(t, 1);
}

// ---------- my own players ----------
// the banana takes both hands, on every screen. Afterwards they get back what they had
function hands() {
  for (const p of G.players.values()) {
    if (carried(p) >= 0) {
      if (p.w) { held.set(p.id, p.w); p.w = ''; }
    } else if (p.w === '') p.w = held.get(p.id) || p.load[0];
  }
}
function slap(p) {
  if (G.time < (slapT.get(p.id) || 0) || p.stun > 0 || p.st.ice > G.time || p.st.bubble > G.time) return;
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  let best = null, far = 3.6;
  for (const q of G.players.values()) {
    if (!q.alive || !X.foe(p, q)) continue;
    const dx = q.p.x - p.p.x, dz = q.p.z - p.p.z, l = Math.hypot(dx, dz);
    if (l < far && Math.abs(q.p.y - p.p.y) < 2.6 && (p.bot || l < 1.4 || (dx * fx + dz * fz) / l > .35)) { far = l; best = q; }
  }
  if (!best && p.bot) return;
  slapT.set(p.id, G.time + .8);
  X.sound('land', p.p);
  if (!best) return;
  const l = far || 1;
  G.rules.hit(best, 34, { by: p, w: 'slam', dir: [(best.p.x - p.p.x) / l, .5, (best.p.z - p.p.z) / l], knock: 20 });
  G.send('slap', { p: arr(best.p) });
}
function own(dt) {
  const I = G.input, me = G.self();
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p) || carried(p) < 0) continue;
    if (G.vehicles?.of?.(p.id)) G.vehicles.exit(p);
    p.fuel = Math.min(p.fuel, .35);
    if (p.bot || p === me && I?.fire && G.canPlay()) slap(p);
  }
  const t = me ? X.team(me) : -1, home = t >= 0 && me.alive && near(me.p, base[t], BASE + 1.5) && carried(me) < 0 && missing(t);
  if (home && I?.use && G.canPlay()) {
    if ((fixT -= dt) <= 0) { fixT = .35; X.ask('hfix', { a: G.me, i: t }); X.sound('tap', me.p); }
  } else fixT = 0;
  if (home && !hinted) { G.ui.hint = { key: 'E', text: 'Build walls' }; hinted = true; }
  else if (!home && hinted) { G.ui.hint = null; hinted = false; }
}

// ---------- bots ----------
function foeNear(b, at, r) {
  let best, far = r;                                // nobody close: the bot looks for its own
  for (const q of G.players.values()) {
    if (!q.alive || q.dummy || !X.foe(b, q)) continue;
    const l = flat(q.p, at);
    if (l < far) { far = l; best = q; }
  }
  return best;
}
function bot(b) {
  const t = X.team(b);
  if (t < 0 || !placed) return null;
  let w = wants.get(b.id);
  if (!w) wants.set(b.id, w = { go: V(), at: null, fire: undefined, run: false });
  let n = 0, i = 0;
  for (const p of G.players.values()) if (p.bot && !p.dummy && X.team(p) === t) { if (p === b) i = n; n++; }
  const theirs = ban[1 - t], ours = ban[t], guard = n > 1 && i % 3 == 1;
  w.fire = undefined;
  w.run = false;
  if (theirs.s == HELD && theirs.id === b.id) {
    w.go.copy(base[t]);
    w.at = null; w.fire = false; w.run = true;
    return w;
  }
  const thief = ours.s == HELD ? G.players.get(ours.id) : null, friend = theirs.s == HELD ? G.players.get(theirs.id) : null;
  if (thief && (guard || i % 2 == 0 || flat(b.p, thief.p) < 25)) {
    w.go.copy(thief.p); w.at = thief; w.run = true;
  } else if (ours.s == DOWN && (guard || flat(b.p, ours.p) < 30)) {
    w.go.copy(ours.p); w.at = foeNear(b, b.p, 14); w.run = true;
  } else if (friend) {
    const a = i * 2.4;
    w.go.set(friend.p.x + Math.sin(a) * 3.5, friend.p.y, friend.p.z + Math.cos(a) * 3.5);
    w.at = foeNear(b, friend.p, 20);
    w.run = flat(b.p, friend.p) > 8;
  } else if (guard) {
    const a = Math.floor(G.time / 4 + i) * 2.4;
    w.go.set(base[t].x + Math.sin(a) * 5.5, base[t].y, base[t].z + Math.cos(a) * 5.5);
    w.at = foeNear(b, base[t], 18);
  } else {
    w.go.copy(theirs.p);
    w.at = foeNear(b, b.p, 13);
    w.run = flat(b.p, theirs.p) < 9;
  }
  return w;
}

// ---------- on the screen ----------
function buildHud(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="hv-heist">${[0, 1].map(() => '<div class="hv-side"><span class="hv-ico"></span><div><span class="hv-pips"><i></i><i></i><i></i></span><b></b></div></div>').join('')}</div>`;
  hud = { root, sides: [...root.querySelectorAll('.hv-side')].map(d => ({ d, ico: d.querySelector('.hv-ico'), pips: [...d.querySelectorAll('.hv-pips i')], say: d.querySelector('b'), t: -1, n: -1, k: '' })) };
}
function buildMarks() {
  const e = document.createElement('div');
  e.className = 'hv-marks';
  e.innerHTML = [0, 1].map(() => '<div class="hv-mark" hidden><i></i><span></span><b></b></div>').join('');
  document.querySelector('#hud').append(e);
  marks = { e, list: [...e.children].map(d => ({ d, arrow: d.querySelector('i'), ico: d.querySelector('span'), dist: d.querySelector('b'), x: -1, y: -1, m: -1, a: 999, t: -1 })) };
}
function draw() {
  if (!hud || !placed) return;
  const us = mineTeam(), me = G.self();
  for (let n = 0; n < 2; n++) {
    const s = hud.sides[n], t = n ? 1 - us : us, b = ban[t], sc = X.score[t] | 0;
    if (s.t != t) {
      s.t = t; s.n = -1; s.k = '';
      s.d.style.setProperty('--team', X.TEAMC[t]);
      s.ico.innerHTML = NANA(X.TEAMC[t]);
    }
    if (s.n != sc) {
      s.pips.forEach((p, i) => p.classList.toggle('on', i < sc));
      s.n = sc;
    }
    const k = b.s == HOME ? 'Home' : b.s == HELD ? (b.id === G.me ? 'You' : 'Taken') : 'Down ' + Math.max(0, Math.ceil(BACK - b.t));
    if (s.k != k) { s.say.textContent = s.k = k; s.d.classList.toggle('hv-out', b.s != HOME); }
  }
  if (!marks) return;
  const cam = G.cam, W = G.W, H = G.H;
  for (let t = 0; t < 2; t++) {
    const m = marks.list[t], b = ban[t], mine = b.s == HELD && b.id === G.me;
    // the one I carry: the marker shows the way home
    const at = mine ? base[1 - t] : b.p;
    const hide = !me || G.phase != 'play' || !!G.screen;
    if (m.d.hidden != hide) m.d.hidden = hide;
    if (hide) continue;
    if (m.t != t) { m.t = t; m.d.style.setProperty('--team', X.TEAMC[t]); m.ico.innerHTML = NANA(X.TEAMC[t]); }
    T.set(at.x, at.y + (b.s == HELD && !mine ? 5 : 3.2), at.z).applyMatrix4(cam.matrixWorldInverse);
    const behind = T.z > 0;
    T.applyMatrix4(cam.projectionMatrix);
    let dx = T.x * (behind ? -1 : 1), dy = T.y * (behind ? -1 : 1);
    const side = Math.min(54, W * .1), top = H < 520 ? 96 : 170, low = H < 520 ? 100 : 170;
    let x = (dx + 1) / 2 * W, y = (1 - dy) / 2 * H;
    const off = behind || x < side || x > W - side || y < top || y > H - low;
    let a = 999;
    if (off) {
      // out of sight: on the edge of the free middle, pointing there
      let vx = dx * W, vy = -dy * H;
      if (behind && Math.abs(vx) < 1) vy = H;
      const k = 1 / (Math.max(Math.abs(vx) / (W / 2 - side), Math.abs(vy) / (H / 2 - Math.max(top, low))) || 1);
      x = W / 2 + vx * k; y = H / 2 + vy * k;
      a = Math.round(Math.atan2(vy, vx) * 20) / 20;
    }
    const px = Math.round(x), py = Math.round(y), far = Math.round(me.p.distanceTo(at));
    if (m.x != px || m.y != py) { m.x = px; m.y = py; m.d.style.transform = `translate3d(${px}px,${py}px,0)`; }
    if (m.a != a) { m.a = a; m.arrow.hidden = a == 999; if (a != 999) m.arrow.style.transform = `rotate(${a}rad)`; }
    if (m.m != far) { m.m = far; m.dist.textContent = far + ' m'; }
  }
}

// ---------- the mode ----------
let hooked = null;
function hook() {
  if (hooked === G) return;
  hooked = G;
  const on = () => G.variant === mode && made;
  G.on('shot', d => { if (on()) onShot(d); });
  G.on('boom', d => { if (on()) blastAt(d.p, Math.min(num(d.r), 12)); });
  G.on('slam', d => { if (on()) blastAt(d.p, 3); });
}
function reset() {
  for (let t = 0; t < 2; t++) {
    Object.assign(ban[t], { s: HOME, id: null, t: 0, lock: 0, locked: null });
    ban[t].p.copy(base[t]);
    wall[t].mask = FULL;
  }
}
function look(dt) {
  clock += dt;
  for (let t = 0; t < 2; t++) {
    const b = ban[t], o = made.bases[t], p = b.s == HELD ? G.players.get(b.id) : null;
    if (b.s == DOWN) b.t += dt;
    if (p) b.p.copy(p.p);
    else if (b.s == HOME) b.p.copy(base[t]);
    o.cloth.rotation.y = Math.sin(clock * 2.6 + t * 3) * .35;
    o.cloth.scale.x = 1 + Math.sin(clock * 5.2 + t) * .06;
    const scale = p ? 1.25 : b.s == DOWN ? 1.8 : 2.8;
    o.nana.scale.setScalar(scale * (p ? p.scale : 1));
    // over the head of who carries it
    const y = p ? p.h * p.scale + 1 : b.s == DOWN ? 1.3 : 2.4;
    o.nana.position.set(b.p.x, b.p.y + y + Math.sin(clock * (p ? 9 : 2.4) + t) * .15, b.p.z);
    o.nana.rotation.y = p ? p.yaw + Math.PI / 2 : clock * 1.3;
    // my own screen: not in front of my eyes
    o.nana.visible = !(p && p.id === G.me);
    o.beam.visible = !p;
    o.beam.position.copy(b.p);
  }
  for (let k = 0; k < N * 2; k++) {
    let q = made.pop[k];
    if (q >= 1) continue;
    q = made.pop[k] = Math.min(1, q + dt * 3.5);
    const u = q - 1;
    drawBlock(k, q <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u);
  }
}

const mode = {
  delay: 3,
  asks: ['hfix'],
  // nobody comes back inside the giant banana
  avoid: q => placed && base.some(b => flat(b, q) < 6.5),
  start(x) {
    X = x; G = x.G;
    hook();
    slapT = new Map(); fixed = new Map(); wants.clear(); held.clear();
    wallT = 0; fixT = 0; hinted = false; clock = 0;
    place();
    placed = true;
    reset();
    build();
    buildMarks();
    X.say('Banana heist', 'First to ' + WIN);
  },
  stop() {
    for (const b of ban) b.s = HOME;
    hands();
    drop();
    marks?.e.remove();
    hud?.root.replaceChildren();
    marks = hud = null;
    placed = false;
    wants.clear();
    if (hinted && G?.ui) G.ui.hint = null;
    hinted = false;
  },
  update(dt) {
    if (!made || !dt) return;
    // the map can arrive after us
    if (made.map && made.map !== G.world.map) { unpost(); made.map = null; place(); reset(); build(); }
    look(dt);
    if (G.phase != 'play') return;
    own(dt);
    if (X.host) run(dt);
    hands();
  },
  onDie(d) {
    if (!X.host) return;
    for (let t = 0; t < 2; t++) if (ban[t].s == HELD && ban[t].id === d.id) fall(t, isPos(d.p) ? V(...d.p) : ban[t].p);
    const p = G.players.get(d.id), k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (p && k && !p.dummy && X.foe(k, p)) X.add(k.id, 3, d.p);
  },
  move(p, v, dt) {
    if (carried(p) < 0) return;
    const h = Math.hypot(v.x, v.z);
    if (h <= SLOW) return;
    // a fling still throws them, but not for long
    const k = h > 14 ? Math.exp(-3 * dt) : SLOW / h;
    v.x *= k; v.z *= k;
    if (v.y > 12) v.y = 12;
  },
  over(late) {
    const a = X.score[0] | 0, b = X.score[1] | 0;
    if (!late && a < WIN && b < WIN) return null;
    let d = a - b;
    // level: the team with more bananas
    if (!d) for (const p of G.players.values()) { const t = X.team(p); if (t >= 0 && !p.dummy) d += t ? -p.score : p.score; }
    return { team: !d ? -1 : d > 0 ? 0 : 1 };
  },
  bot,
  hud: buildHud,
  draw,
  snapshot() {
    return {
      c: [...arr(base[0]), ...arr(base[1])],
      b: ban.map(b => [b.s, b.id, ...arr(b.p), +b.t.toFixed(1)]),
      w: wall.map(w => w.mask), r: +wallT.toFixed(1),
    };
  },
  restore(s) {
    if (!s || !made) return;
    const c = s.c;
    if (Array.isArray(c) && c.length == 6 && c.every(x => typeof x == 'number' && Math.abs(x) < 200)) {
      const moved = flat(base[0], { x: c[0], z: c[2] }) > .1 || flat(base[1], { x: c[3], z: c[5] }) > .1;
      if (moved) { base[0].set(c[0], c[1], c[2]); base[1].set(c[3], c[4], c[5]); reset(); build(); }
    }
    for (let t = 0; t < 2; t++) {
      const q = s.b?.[t], b = ban[t];
      if (Array.isArray(q) && [HOME, HELD, DOWN].includes(q[0]) && isPos(q.slice(2, 5))) {
        Object.assign(b, { s: q[0], id: q[0] == HELD && typeof q[1] == 'string' ? q[1] : null, t: clamp(num(q[5]), 0, BACK) });
        b.p.set(q[2], q[3], q[4]);
      }
      if (Number.isInteger(s.w?.[t])) setMask(t, clamp(s.w[t], 0, FULL), true);
    }
    wallT = clamp(num(s.r), 0, WALLS);
  },
  on: {
    hb: onBanana,
    hscore: onScored,
    hw(d) {
      const [lo, hi] = Array.isArray(d.v) ? d.v : [];
      if ((d.i === 0 || d.i === 1) && [lo, hi].every(x => Number.isInteger(x) && x >= 0 && x < 4096)) setMask(d.i, hi * 4096 + lo, false);
    },
    hfix: onFix,
  },
};
export default mode;
