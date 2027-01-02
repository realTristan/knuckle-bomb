// Golden banana heist: a base at each end of the map. Carry theirs home to score, while yours is still there.
// The host alone decides who holds which banana and which wall blocks stand. Everybody else just hears it.
import * as THREE from 'three';
import { V, arr, clamp } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { paint } from '../rules.ts';
import { thing } from '../world/build.ts';
import { teamBanana } from '../icons.ts';

const WIN = 3,
  BASE = 4.6,
  TAKE = 1.9,
  HOME = 0,
  HELD = 1,
  DOWN = 2,
  BACK = 15,
  WALLS = 45,
  SLOW = 7.5;
// seconds a dropped banana flies before anybody can grab it
const FLY = 0.7,
  SLAP = 40,
  SHOVE = 28;
// the vault: an L of three columns in every corner, two blocks high, so each side has a way in
const COLS = [];
for (const x of [-1, 1]) {
  for (const z of [-1, 1]) {
    COLS.push([3 * x, 3 * z], [3 * x, 2 * z], [2 * x, 3 * z]);
  }
}
const N = COLS.length * 2,
  HP = 4,
  FULL = 2 ** N - 1;
const tell = (t, mask) => X.send('hw', { i: t, v: [mask % 4096, Math.floor(mask / 4096)] }); // too wide for one number
const INK = '#1c1230';
const NANA = (c) => teamBanana(c);

let X,
  G,
  hud = null,
  marks = null,
  made = null,
  clock = 0,
  slapT,
  fixT,
  fixed,
  wallT = 0,
  placed = false;
let hinted = null,
  waveT = 0,
  sirenT = 0,
  trailT = 0,
  raidT = 0,
  lastMinute = false;
const base = [V(), V()];
const ban = [0, 1].map(() => ({ s: HOME, id: null, p: V(), t: 0, air: 0 }));
const wall = [0, 1].map(() => ({ mask: FULL, hp: new Array(N).fill(HP), posts: new Array(N).fill(null), cells: [] }));
const SLAP_HINT = { act: 'fire', text: 'Slap' },
  WALL_HINT = { key: 'E', text: 'Build walls' };
const wants = new Map(); // what each bot was told last, one object each
const held = new Map(); // what a carrier had in their hands
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = V(),
  T = V(),
  COL = new THREE.Color();

const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
const isPos = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => typeof x === 'number' && isFinite(x));
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// a tall can, so that jumping or jetting over a place still counts
const near = (p, q, r, up = 3) => flat(p, q) < r && p.y - q.y > -3 && p.y - q.y < up;
// which banana p carries: 0 or 1, -1 for none
const carried = (p) => [0, 1].find((t) => ban[t].s == HELD && ban[t].id === p.id) ?? -1;
const mineTeam = () => {
  const me = G.self(),
    t = me ? X.team(me) : -1;
  return t < 0 ? 0 : t;
};

// ---------- where the bases are ----------
// at the two ends of the map, where the teams come back. Nudged to the flattest ground close by, the same on every page
function rough(x, y, z) {
  let bad = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = x + Math.cos(a) * 3.4,
      pz = z + Math.sin(a) * 3.4;
    if (Math.abs(G.world.ground(px, pz, y + 1.2) - y) > 0.6) {
      bad++;
    }
    // a wall that never breaks can not be cleared away below
    if (G.world.hard?.(px, y + 1.5, pz)) {
      bad += 2;
    }
  }
  return bad;
}
function place() {
  const W = G.world,
    B = W.bounds;
  for (let t = 0; t < 2; t++) {
    const end = X.place(X.side(t));
    let best = end,
      top = rough(end.x, end.y, end.z) * 5;
    for (let r = 2; r <= 8; r += 2) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2,
          x = end.x + Math.cos(a) * r,
          z = end.z + Math.sin(a) * r,
          y = W.ground(x, z, end.y + 1.5);
        if (
          Math.abs(x) > B.x - 4 ||
          Math.abs(z) > B.z - 4 ||
          Math.abs(y - end.y) > 2 ||
          W.hazard?.(x, y, z) ||
          !W.free(T.set(x, y + 0.02, z), 1.4, 3)
        ) {
          continue;
        }
        const s = rough(x, y, z) * 5 + r * 0.4;
        if (s < top) {
          top = s;
          best = V(x, y, z);
        }
      }
    }
    base[t].copy(best);
  }
}

// ---------- looks ----------
function part(geo, mat, ink, into) {
  const m = new THREE.Mesh(geo.geo, mat);
  if (ink) {
    m.add(new THREE.Mesh(geo.ink, ink));
  }
  made.own.push(geo.geo, geo.ink);
  into.add(m);
  return m;
}
function blockShape() {
  const a = 0.41,
    s = new THREE.Shape();
  s.moveTo(-a, -a);
  s.lineTo(a, -a);
  s.lineTo(a, a);
  s.lineTo(-a, a);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.82,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
  }).translate(0, 0, -0.41);
  return paint([
    [g, '#ffffff'],
    [new THREE.BoxGeometry(0.56, 0.56, 1.03), '#cfc6e4'],
    [new THREE.BoxGeometry(1.03, 0.56, 0.56), '#cfc6e4'],
  ]);
}
function build() {
  drop();
  // nothing stands on a base: whatever was built there goes, so both can be walked and shot into
  G.world.keepFree?.((x, y, z) =>
    base.some((b) => y > b.y + 0.1 && y < b.y + 7 && Math.hypot(x - b.x, z - b.z) < BASE + 1),
  );
  const L = X.layer,
    body = toon(),
    ink = inkMat(0.05),
    own: { dispose(): void }[] = [body, ink];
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
  const beamGeo = new THREE.CylinderGeometry(0.45, 0.45, 34, 10, 1, true).translate(0, 17, 0);
  own.push(beamGeo);
  for (let t = 0; t < 2; t++) {
    const col = X.TEAMC[t],
      at = base[t],
      g = new THREE.Group();
    g.position.copy(at);
    L.add(g);
    part(
      paint([
        [new THREE.CylinderGeometry(BASE, BASE + 0.25, 0.12, 36), col, 0, 0.04, 0],
        [new THREE.CylinderGeometry(BASE * 0.68, BASE * 0.68, 0.13, 36), '#fff6e6', 0, 0.05, 0],
        [new THREE.CylinderGeometry(BASE * 0.54, BASE * 0.54, 0.14, 36), col, 0, 0.06, 0],
        [new THREE.CylinderGeometry(0.9, 1.15, 0.34, 20), INK, 0, 0.2, 0],
        [new THREE.CylinderGeometry(0.7, 0.8, 0.18, 20), '#ffcb1f', 0, 0.42, 0],
      ]),
      body,
      ink,
      g,
    ).receiveShadow = true;
    // the flag stands on the side that looks away from the other base
    const dx = at.x - base[1 - t].x,
      dz = at.z - base[1 - t].z,
      l = Math.hypot(dx, dz) || 1;
    const pole = new THREE.Group();
    pole.position.set((dx / l) * 2.1, 0, (dz / l) * 2.1);
    g.add(pole);
    part(
      paint([
        [new THREE.CylinderGeometry(0.11, 0.15, 6, 10), '#fff6e6', 0, 3, 0],
        [new THREE.CylinderGeometry(0.34, 0.45, 0.35, 12), INK, 0, 0.2, 0],
      ]),
      body,
      ink,
      pole,
    ).castShadow = true;
    const cloth = thing('common_flag', col),
      top = thing('common_flagtop');
    cloth.position.y = 5.2;
    top.position.y = 6;
    for (const o of [cloth, top]) {
      o.traverse((q) => {
        q.userData.shared = true;
      });
    }
    pole.add(cloth, top);
    // their banana: gold, with a ring in the team colour
    const nana = new THREE.Group(),
      name = G.assets?.geo.goldban ? 'goldban' : 'banana';
    const gold = G.assets?.geo[name] ? G.assets.mesh(name) : null;
    // its shape belongs to everybody, nobody may throw it away with the layer
    gold?.traverse((o) => {
      o.userData.shared = true;
    });
    if (gold) {
      nana.add(gold);
    }
    const ring = part(paint([[new THREE.TorusGeometry(0.85, 0.13, 8, 24).rotateX(Math.PI / 2), col]]), body, ink, nana);
    ring.position.y = -0.55;
    L.add(nana);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    own.push(mat);
    const beam = new THREE.Mesh(beamGeo, mat);
    L.add(beam);
    made.bases.push({ cloth, nana, beam, mat, glow: buildGlow(col), from: V(), fly: 0 });
    cells(t);
  }
  for (let t = 0; t < 2; t++) {
    setMask(t, wall[t].mask, true);
  }
}
// the shape of a thief, drawn only where something is in front of it, so walls do not hide them
function buildGlow(col) {
  const geo = new THREE.CapsuleGeometry(0.58, 1.5, 4, 12);
  const mat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.6,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    fog: false,
  });
  made.own.push(geo, mat);
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 11;
  m.visible = false;
  X.layer.add(m);
  return m;
}
function cells(t) {
  const W = G.world,
    at = base[t],
    C = wall[t].cells;
  C.length = 0;
  for (const [x, z] of COLS) {
    const wx = Math.floor(at.x + x) + 0.5,
      wz = Math.floor(at.z + z) + 0.5,
      y = W.ground(wx, wz, at.y + 1.2);
    // not where the map has no floor, or something already stands
    const ok = Math.abs(y - at.y) < 1.3 && !W.solid(wx, y + 0.5, wz) && !W.solid(wx, y + 1.5, wz);
    for (let h = 0; h < 2; h++) {
      C.push(ok ? V(wx, y + h + 0.5, wz) : null);
    }
  }
  for (let i = 0; i < N; i++) {
    const k = t * N + i;
    made.blocks.setColorAt(k, COL.set(X.TEAMC[t]).multiplyScalar(i % 4 < 2 ? 1 : 0.82));
  }
  made.blocks.instanceColor.needsUpdate = true;
}
function drawBlock(k, s) {
  const t = k < N ? 0 : 1,
    c = wall[t].cells[k % N];
  made.blocks.setMatrixAt(
    k,
    M4.compose(c || T.set(0, -99, 0), Q.identity(), S.setScalar(c ? Math.max(0.001, s) : 0.001)),
  );
  made.blocks.instanceMatrix.needsUpdate = true;
}
// which blocks stand: collision goes with the look
function setMask(t, mask, quiet) {
  const w = wall[t];
  if (!made) {
    w.mask = mask;
    return;
  }
  const posts = (made.map ||= G.world.map).posts;
  let built = 0,
    broke = null;
  for (let i = 0; i < N; i++) {
    const bit = 2 ** i,
      on = !!(mask & bit) && !!w.cells[i],
      c = w.cells[i];
    if (on && !w.posts[i]) {
      posts.push((w.posts[i] = { x: c.x, z: c.z, r: 0.56, y: c.y - 0.5, h: c.y + 0.5 }));
      w.hp[i] = HP;
      made.pop[t * N + i] = quiet ? 1 : -(i % 7) * 0.04;
      drawBlock(t * N + i, quiet ? 1 : 0);
      built++;
    } else if (!on) {
      if (w.posts[i]) {
        const j = posts.indexOf(w.posts[i]);
        if (j >= 0) {
          posts.splice(j, 1);
        }
        w.posts[i] = null;
        broke = c;
        if (!quiet) {
          crumble(t, c);
        }
      }
      made.pop[t * N + i] = 1;
      drawBlock(t * N + i, 0);
    }
  }
  w.mask = mask;
  if (!quiet && broke) {
    smash(broke);
  } else if (!quiet && built) {
    X.sound('rebuild', base[t]);
  }
}
const vel = V();
function crumble(t, c) {
  G.fx?.puff?.({ p: c, s: 0.8, c: '#fff3c0', c2: X.TEAMC[t], grow: 0.3, life: 0.45 });
  for (let i = 0; i < 6; i++) {
    vel.set(Math.random() * 12 - 6, 3 + Math.random() * 9, Math.random() * 12 - 6);
    G.fx?.cube?.({
      p: c,
      v: vel,
      s: 0.12 + Math.random() * 0.2,
      c: i % 3 ? X.TEAMC[t] : '#fff6e6',
      g: 24,
      b: 0.4,
      life: 1.4,
      fl: c.y - 1.4,
    });
  }
}
function smash(at) {
  X.sound('crack', at);
  G.fx?.ring?.(at, 2.6, 0.25, '#fff3c0', 0);
  const me = G.self();
  if (me && me.p.distanceTo(at) < 18) {
    G.fx?.shake?.(0.22);
  }
}
function unpost() {
  const posts = made?.map?.posts;
  for (const w of wall) {
    for (let i = 0; i < N; i++) {
      const j = w.posts[i] && posts ? posts.indexOf(w.posts[i]) : -1;
      if (j >= 0) {
        posts.splice(j, 1);
      }
      w.posts[i] = null;
    }
  }
}
function drop() {
  if (!made) {
    return;
  }
  unpost();
  for (const o of made.own) {
    o.dispose();
  }
  made.blocks.dispose();
  made.inks.dispose();
  X.layer.clear();
  made = null;
}

// ---------- the host ----------
function send(t, s, id, at) {
  X.send('hb', { i: t, n: s, ...(id != null && { a: id }), p: arr(at) });
}
const goHome = (t) => send(t, HOME, null, base[t]);
// it pops out of their hands and lands a few steps away: a scramble for both sides
function scatter(at) {
  const W = G.world,
    B = W.bounds,
    start = Math.random() * Math.PI * 2;
  for (let i = 0; i < 8; i++) {
    const a = start + (i * Math.PI) / 4,
      r = 2.5 + Math.random() * 2.5,
      x = at.x + Math.cos(a) * r,
      z = at.z + Math.sin(a) * r;
    const y = W.float(x, z, at.y + 1.5);
    if (
      Math.abs(x) < B.x - 1 &&
      Math.abs(z) < B.z - 1 &&
      Math.abs(y - at.y) < 2.5 &&
      !W.hazard?.(x, y, z) &&
      W.free(T.set(x, y + 0.02, z), 0.6, 1.5)
    ) {
      return T.set(x, y, z);
    }
  }
  return T.set(at.x, W.float(at.x, at.z, at.y + 0.6), at.z);
}
function fall(t, from) {
  const at = scatter(from);
  if (at.y < -5 || !isFinite(at.y) || G.world.hazard?.(at.x, at.y, at.z) || at.y < (G.world.map?.flood?.() || 0)) {
    return goHome(t);
  }
  ban[t].air = FLY;
  send(t, DOWN, null, at);
}
// a wall block may not grow inside somebody
function taken(c) {
  for (const p of G.players.values()) {
    if (p.alive && flat(p.p, c) < p.r + 0.6 && p.p.y < c.y + 0.5 && p.p.y + p.h > c.y - 0.5) {
      return true;
    }
  }
  return false;
}
function fix(t, count) {
  const w = wall[t];
  let mask = w.mask;
  for (let i = 0; i < N && count > 0; i++) {
    // bottom row first
    const k = i < N / 2 ? i * 2 : (i - N / 2) * 2 + 1,
      c = w.cells[k];
    if (!c || mask & (2 ** k) || taken(c)) {
      continue;
    }
    mask += 2 ** k;
    count--;
  }
  if (mask !== w.mask) {
    tell(t, mask);
  }
}
const missing = (t) => {
  const w = wall[t];
  for (let i = 0; i < N; i++) {
    if (w.cells[i] && !(w.mask & (2 ** i))) {
      return true;
    }
  }
  return false;
};
function hurtBlocks(t, list, dmg) {
  const w = wall[t];
  let mask = w.mask;
  for (let i of list) {
    // a column comes down from the top, nothing hangs in the air
    if (!(i & 1) && mask & (2 ** (i + 1))) {
      i++;
    }
    if (mask & (2 ** i) && (w.hp[i] -= dmg) <= 0) {
      mask -= 2 ** i;
    }
  }
  if (mask !== w.mask) {
    tell(t, mask);
  }
}
// a bullet of anybody. Where it meets the first block of a wall, if nothing is in between
function onShot(d) {
  if (!made || !X.host || !isPos(d.o) || !isPos(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons.defs?.[d.w];
  if (!D) {
    return;
  }
  let bt = -1,
    bi = -1,
    best = Math.min(D.range || 40, 80);
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < N; i++) {
      const c = wall[t].cells[i];
      if (!c || !(wall[t].mask & (2 ** i))) {
        continue;
      }
      let lo = 0,
        hi = best;
      for (let a = 0; a < 3; a++) {
        const o = d.o[a],
          v = d.d[a] || 1e-9,
          m = c.getComponent(a),
          u = (m - 0.52 - o) / v,
          q = (m + 0.52 - o) / v;
        lo = Math.max(lo, Math.min(u, q));
        hi = Math.min(hi, Math.max(u, q));
      }
      if (lo < hi && lo < best) {
        best = lo;
        bt = t;
        bi = i;
      }
    }
  }
  if (bt < 0) {
    return;
  }
  const h = G.world.ray(V(...d.o), V(...d.d).normalize(), best);
  if (h && h.t < best - 0.7) {
    return;
  }
  hurtBlocks(bt, [bi], D.batch ? clamp(d.x | 0, 1, 4) : 2);
}
function blastAt(a, r) {
  if (!made || !X.host || !isPos(a) || !(r > 0)) {
    return;
  }
  for (let t = 0; t < 2; t++) {
    if (Math.hypot(a[0] - base[t].x, a[2] - base[t].z) > r + 6) {
      continue;
    }
    const list = [];
    wall[t].cells.forEach((c, i) => {
      if (c && Math.hypot(c.x - a[0], c.y - a[1], c.z - a[2]) < r * 0.8 + 0.5) {
        list.push(i);
      }
    });
    hurtBlocks(t, list, HP);
  }
}
function run(dt) {
  if ((wallT += dt) > WALLS) {
    wallT = 0;
    fix(0, N);
    fix(1, N);
  }
  for (let t = 0; t < 2; t++) {
    const b = ban[t];
    b.air -= dt;
    if (b.s == HELD) {
      const p = G.players.get(b.id);
      if (!p || !p.alive || X.team(p) != 1 - t) {
        fall(t, p ? p.p : b.p);
        continue;
      }
      const c = 1 - t;
      // home with it is enough, wherever your own banana is
      if (near(p.p, base[c], BASE + 0.4, 12)) {
        X.point(c, 1);
        X.add(p.id, 15, arr(p.p), 'capture');
        X.send('hscore', { i: c, a: p.id });
        goHome(t);
        wallT = 0;
        fix(0, N);
        fix(1, N);
      }
      continue;
    }
    if (b.s == DOWN && (b.t > BACK || G.world.hazard?.(b.p.x, b.p.y, b.p.z) || b.p.y < (G.world.map?.flood?.() || 0))) {
      goHome(t);
      continue;
    }
    if (b.s == DOWN && b.air > 0) {
      continue;
    }
    for (const p of G.players.values()) {
      // from a ride too: own() makes them climb out
      if (!p.alive || p.dummy || !near(p.p, b.p, TAKE + p.r * p.scale - 0.6, 5)) {
        continue;
      }
      const team = X.team(p);
      if (team == t && b.s == DOWN) {
        X.add(p.id, 3, arr(p.p), 'assist');
        goHome(t);
        break;
      }
      if (team != 1 - t || carried(p) >= 0) {
        continue;
      }
      send(t, HELD, p.id, p.p);
      break;
    }
  }
}

// ---------- heard by everybody ----------
const matchPoint = (t) => (X.score[t] | 0) == WIN - 1;
function onTaken(t, id, by) {
  const mine = t == mineTeam(),
    at = by ? by.p : ban[t].p;
  if (id === G.me) {
    X.say('You got it', 'Run home');
  } else if (mine) {
    X.say(matchPoint(1 - t) ? 'Stop them!' : 'They have your banana', 'Chase the thief');
  } else if (by) {
    X.say('Your team has theirs', 'Cover them');
  }
  X.sound(mine ? 'siren' : 'crown');
  G.fx?.ring?.(V(at.x, at.y + 0.3, at.z), 5, 0.4, X.TEAMC[1 - t]);
  sirenT = 0;
}
function onDropped(t, from) {
  const o = made?.bases[t],
    mine = t == mineTeam();
  if (o) {
    o.from.copy(from);
    o.fly = FLY;
  }
  X.say(mine ? 'Your banana is loose' : 'Their banana is loose', mine ? 'Touch it!' : 'Grab it!');
  X.sound('clank', from);
  X.sound('pop', from);
  G.fx?.confetti?.(V(from.x, from.y + 1, from.z), 30);
  G.fx?.ring?.(V(from.x, from.y + 1.5, from.z), 4, 0.3, '#ffcb1f', 0);
}
function onBanana(d) {
  const t = d.i;
  if ((t !== 0 && t !== 1) || !isPos(d.p) || ![HOME, HELD, DOWN].includes(d.n)) {
    return;
  }
  const b = ban[t],
    was = b.s,
    from = V().copy(b.p),
    by = d.n == HELD ? G.players.get(d.a) : null;
  Object.assign(b, { s: d.n, id: d.n == HELD ? (d.a ?? null) : null, t: 0 });
  b.p.fromArray(d.p);
  if (d.n == HELD) {
    onTaken(t, d.a, by);
  } else if (d.n == DOWN) {
    onDropped(t, from);
  } else if (was != HOME) {
    X.say(t == mineTeam() ? 'Your banana is back' : 'Their banana is back', '');
    X.sound('coin', b.p);
  }
}
function scoreWords(c, p, id) {
  const ours = c == mineTeam();
  if (matchPoint(0) && matchPoint(1)) {
    return X.say('Next one wins', '');
  }
  if (matchPoint(c)) {
    return X.say('Match point', ours ? 'One more!' : 'Guard your banana');
  }
  const team = ours ? 'Your team scores' : 'They score';
  X.say(id === G.me ? 'Banana stolen' : team, id === G.me ? '+1 for your team' : p?.name || '');
}
function onScored(d) {
  const c = d.i;
  if (c !== 0 && c !== 1) {
    return;
  }
  const at = base[c],
    ours = c == mineTeam();
  // it is home already: the message that follows says nothing more
  ban[1 - c].s = HOME;
  waveT = G.time;
  scoreWords(c, G.players.get(d.a), d.a);
  if (d.a === G.me) {
    G.fx?.pop?.('Stolen!', V(at.x, at.y + 4, at.z), 44, '#ffcb1f', 1);
  }
  G.fx?.shake?.(0.5);
  G.fx?.explode?.(V(at.x, at.y + 7, at.z), 4.5, { c: X.TEAMC[c], c2: '#ffcb1f' });
  G.fx?.confetti?.(V(at.x, at.y + 3, at.z), 110);
  G.fx?.ring?.(V(at.x, at.y + 0.3, at.z), 9, 0.6, X.TEAMC[c]);
  X.sound(ours ? 'win' : 'lose');
}
// the slap of a thief, seen by everybody
function onSlap(d) {
  const by = G.players.get(d.by),
    at = G.players.get(d.id);
  if (d.w != 'slam' || !by || !at || carried(by) < 0 || !isPos(d.p)) {
    return;
  }
  const p = V(d.p[0], d.p[1] + 1.8, d.p[2]);
  G.fx?.pop?.('Smack!', V(p.x, p.y + 1, p.z), 34, '#ffcb1f', 1);
  G.fx?.ring?.(p, 3.5, 0.25, '#fff', 0);
  G.fx?.puff?.({ p, s: 1, c: '#fff3c0', c2: '#ff9a1f', grow: 0.3, life: 0.35 });
  X.sound('head', p);
  if (d.id === G.me || d.by === G.me) {
    G.fx?.shake?.(0.5);
  }
}
// hold use at home, one block at a time
function onFix(d, from) {
  const p = G.players.get(d.a),
    t = d.i;
  if (!X.host || !p || p.owner !== from || !p.alive || X.team(p) !== t || !near(p.p, base[t], BASE + 2.5)) {
    return;
  }
  if (G.time < (fixed.get(p.id) || 0)) {
    return;
  }
  fixed.set(p.id, G.time + 0.3);
  fix(t, 1);
}

// ---------- my own players ----------
// the banana takes both hands, on every screen. Afterwards they get back what they had
function hands() {
  for (const p of G.players.values()) {
    if (carried(p) >= 0) {
      if (p.w) {
        held.set(p.id, p.w);
        p.w = '';
      }
    } else if (p.w === '') {
      p.w = held.get(p.id) || p.load[0];
    }
  }
}
function slap(p) {
  if (G.time < (slapT.get(p.id) || 0) || p.stun > 0 || p.st.ice > G.time || p.st.bubble > G.time) {
    return;
  }
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  let best = null,
    far = 3.6;
  for (const q of G.players.values()) {
    if (!q.alive || !X.foe(p, q)) {
      continue;
    }
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z,
      l = Math.hypot(dx, dz);
    if (l < far && Math.abs(q.p.y - p.p.y) < 2.6 && (p.bot || l < 1.4 || (dx * fx + dz * fz) / l > 0.35)) {
      far = l;
      best = q;
    }
  }
  if (!best && p.bot) {
    return;
  }
  slapT.set(p.id, G.time + 0.8);
  X.sound('land', p.p);
  if (!best) {
    return;
  }
  const l = far || 1;
  G.rules.hit(best, SLAP, {
    by: p,
    w: 'slam',
    dir: [(best.p.x - p.p.x) / l, 0.6, (best.p.z - p.p.z) / l],
    knock: SHOVE,
  });
  G.send('slap', { p: arr(best.p) });
}
function own(dt) {
  const I = G.input,
    me = G.self();
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p) || carried(p) < 0) {
      continue;
    }
    if (G.vehicles?.of?.(p.id)) {
      G.vehicles.exit(p);
      if (p === me) {
        G.ui?.toast?.('No driving with the banana', '#ffcb1f');
      }
    }
    p.fuel = Math.min(p.fuel, 0.35);
    if (p.bot || (p === me && I?.fire && G.canPlay())) {
      slap(p);
    }
  }
  homeWork(me, dt);
}
// hold use at home to put walls back. One hint at a time, and only mine is ever taken away
function homeWork(me, dt) {
  const t = me ? X.team(me) : -1,
    has = me?.alive && carried(me) >= 0;
  const home = t >= 0 && me.alive && !has && near(me.p, base[t], BASE + 1.5) && missing(t);
  if (home && G.input?.use && G.canPlay()) {
    if ((fixT -= dt) <= 0) {
      fixT = 0.35;
      X.ask('hfix', { a: G.me, i: t });
      X.sound('clank', me.p);
    }
  } else {
    fixT = 0;
  }
  const wall = home ? WALL_HINT : null;
  hint(has ? SLAP_HINT : wall);
}
function hint(h) {
  if (h === hinted || !G.ui) {
    return;
  }
  if (h || G.ui.hint === hinted) {
    G.ui.hint = h;
  }
  hinted = h;
}

// ---------- bots ----------
function foeNear(b, at, r) {
  let best,
    far = r; // nobody close: the bot looks for its own
  for (const q of G.players.values()) {
    if (!q.alive || q.dummy || !X.foe(b, q)) {
      continue;
    }
    const l = flat(q.p, at);
    if (l < far) {
      far = l;
      best = q;
    }
  }
  return best;
}
// a point on the way from base a to base b, a bit to the side so that they do not queue
function between(w, a, b, k, side) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1;
  const x = a.x + dx * k - (dz / l) * side,
    z = a.z + dz * k + (dx / l) * side;
  w.go.set(x, G.world.ground(x, z, Math.max(a.y, b.y) + 6), z);
}
// 0 raids early, 1 guards, 2 holds the middle, 3 raids later. A bot alone raids
const ROLE_GO = [5, Infinity, 22, 12];
function circle(w, at, i, r) {
  const a = Math.floor(G.time / 4 + i) * 2.4;
  w.go.set(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r);
}
// our banana is in their hands: run them down, or get there first
function chase(w, b, t, i, thief) {
  const far = flat(b.p, thief.p) > 14;
  if (far && i % 2) {
    between(w, thief.p, base[1 - t], 0.55, 0);
  } else {
    w.go.copy(thief.p);
  }
  w.at = thief;
  w.run = true;
}
function escort(w, b, i, friend) {
  const a = i * 2.4;
  w.go.set(friend.p.x + Math.sin(a) * 3.5, friend.p.y, friend.p.z + Math.cos(a) * 3.5);
  w.at = foeNear(b, friend.p, 20);
  w.run = flat(b.p, friend.p) > 8;
}
// nothing on fire: do the job of the role
function job(w, b, t, i, role, theirs) {
  if (role == 1) {
    circle(w, base[t], i, 6);
    w.at = foeNear(b, base[t], 20);
  } else if (G.time - waveT < ROLE_GO[role]) {
    between(w, base[t], base[1 - t], role == 2 ? 0.42 : 0.3, (i % 2 ? 1 : -1) * (4 + i * 2));
    w.at = foeNear(b, b.p, 18);
  } else {
    w.go.copy(theirs.p);
    w.at = foeNear(b, b.p, 12);
    w.run = flat(b.p, theirs.p) < 12;
  }
}
function decideBot(w, b, t, i, n) {
  const theirs = ban[1 - t],
    ours = ban[t],
    role = n > 1 ? i % 4 : 0;
  if (theirs.s == HELD && theirs.id === b.id) {
    w.go.copy(base[t]);
    w.at = null;
    w.fire = false;
    w.run = true;
    w.busy = true; // no detours while carrying
    return;
  }
  const thief = ours.s == HELD ? G.players.get(ours.id) : null,
    friend = theirs.s == HELD ? G.players.get(theirs.id) : null;
  if (thief && (role == 1 || role == 2 || flat(b.p, thief.p) < 22)) {
    chase(w, b, t, i, thief);
  } else if (ours.s == DOWN && (role == 1 || flat(b.p, ours.p) < 25)) {
    w.go.copy(ours.p);
    w.at = foeNear(b, b.p, 14);
    w.run = true;
  } else if (theirs.s == DOWN && flat(b.p, theirs.p) < 25) {
    w.go.copy(theirs.p);
    w.at = foeNear(b, b.p, 12);
    w.run = true;
  } else if (friend && (role != 1 || n < 3)) {
    escort(w, b, i, friend);
  } else {
    job(w, b, t, i, role, theirs);
  }
}
function bot(b) {
  const t = X.team(b);
  if (t < 0 || !placed) {
    return null;
  }
  let w = wants.get(b.id);
  if (!w) {
    wants.set(b.id, (w = { go: V(), at: null, fire: undefined, run: false }));
  }
  let n = 0,
    i = 0;
  for (const p of G.players.values()) {
    if (p.bot && !p.dummy && X.team(p) === t) {
      if (p === b) {
        i = n;
      }
      n++;
    }
  }
  w.fire = undefined;
  w.run = w.busy = false;
  decideBot(w, b, t, i, n);
  return w;
}

// ---------- on the screen ----------
function buildHud(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="hv-heist">${[0, 1].map((n) => '<div class="hv-side"><span class="hv-ico"></span><div><small>' + (n ? 'Them' : 'Us') + '</small><span class="hv-pips"><i></i><i></i><i></i></span><b></b></div></div>').join('')}</div>`;
  hud = {
    root,
    sides: [...root.querySelectorAll('.hv-side')].map((d) => ({
      d,
      ico: d.querySelector('.hv-ico'),
      pips: [...d.querySelectorAll('.hv-pips i')],
      say: d.querySelector('b'),
      t: -1,
      n: -1,
      k: '',
    })),
  };
}
function buildMarks() {
  const e = document.createElement('div');
  e.className = 'hv-marks';
  e.innerHTML = [0, 1].map(() => '<div class="hv-mark" hidden><i></i><span></span><b></b></div>').join('');
  document.querySelector('#hud').append(e);
  marks = {
    e,
    list: [...e.children].map((d) => ({
      d,
      arrow: d.querySelector('i'),
      ico: d.querySelector('span'),
      dist: d.querySelector('b'),
      x: -1,
      y: -1,
      m: -1,
      a: 999,
      t: -1,
    })),
  };
}
// the word next to a banana in the box on top: nothing while it is at home
function whereIs(b) {
  if (b.s == HOME) {
    return '';
  }
  if (b.s == HELD) {
    return b.id === G.me ? 'You' : 'Taken';
  }
  return 'Loose ' + Math.max(0, Math.ceil(BACK - b.t)) + 's';
}
function draw() {
  if (!hud || !placed) {
    return;
  }
  const us = mineTeam(),
    me = G.self();
  for (let n = 0; n < 2; n++) {
    const s = hud.sides[n],
      t = n ? 1 - us : us,
      b = ban[t],
      sc = X.score[t] | 0;
    if (s.t != t) {
      s.t = t;
      s.n = -1;
      s.k = '';
      s.d.style.setProperty('--team', X.TEAMC[t]);
      s.ico.innerHTML = NANA(X.TEAMC[t]);
    }
    if (s.n != sc) {
      s.pips.forEach((p, i) => p.classList.toggle('on', i < sc));
      s.d.classList.toggle('hv-point', sc == WIN - 1);
      s.n = sc;
    }
    // the word only when something is wrong
    const k = whereIs(b);
    if (s.k != k) {
      s.say.textContent = s.k = k;
      s.d.classList.toggle('hv-out', b.s != HOME);
    }
  }
  if (!marks) {
    return;
  }
  const cam = G.cam,
    W = G.W,
    H = G.H;
  // one arrow: home when I carry, else to mine when it is away, else to theirs
  const carry = me ? carried(me) : -1,
    away = ban[us].s != HOME ? us : 1 - us,
    want = carry >= 0 ? carry : away;
  for (let t = 0; t < 2; t++) {
    const m = marks.list[t],
      b = ban[t],
      mine = b.s == HELD && b.id === G.me;
    // the one I carry: the marker shows the way home
    const at = mine ? base[1 - t] : b.p;
    const hide = !me || G.phase != 'play' || !!G.screen || t != want;
    if (m.d.hidden != hide) {
      m.d.hidden = hide;
    }
    if (hide) {
      continue;
    }
    if (m.t != t) {
      m.t = t;
      m.d.style.setProperty('--team', X.TEAMC[t]);
      m.ico.innerHTML = NANA(X.TEAMC[t]);
    }
    T.set(at.x, at.y + (b.s == HELD && !mine ? 5 : 3.2), at.z).applyMatrix4(cam.matrixWorldInverse);
    const behind = T.z > 0;
    T.applyMatrix4(cam.projectionMatrix);
    const dx = T.x * (behind ? -1 : 1),
      dy = T.y * (behind ? -1 : 1);
    const side = Math.min(54, W * 0.1),
      top = H < 520 ? 96 : 170,
      low = H < 520 ? 100 : 170;
    let x = ((dx + 1) / 2) * W,
      y = ((1 - dy) / 2) * H;
    const off = behind || x < side || x > W - side || y < top || y > H - low;
    let a = 999;
    if (off) {
      // out of sight: on the edge of the free middle, pointing there
      const vx = dx * W;
      let vy = -dy * H;
      if (behind && Math.abs(vx) < 1) {
        vy = H;
      }
      const k = 1 / (Math.max(Math.abs(vx) / (W / 2 - side), Math.abs(vy) / (H / 2 - Math.max(top, low))) || 1);
      x = W / 2 + vx * k;
      y = H / 2 + vy * k;
      a = Math.round(Math.atan2(vy, vx) * 20) / 20;
    }
    const px = Math.round(x),
      py = Math.round(y),
      far = Math.round(me.p.distanceTo(at));
    if (m.x != px || m.y != py) {
      m.x = px;
      m.y = py;
      m.d.style.transform = `translate3d(${px}px,${py}px,0)`;
    }
    if (m.a != a) {
      m.a = a;
      m.arrow.hidden = a == 999;
      if (a != 999) {
        m.arrow.style.transform = `rotate(${a}rad)`;
      }
    }
    if (m.m != far) {
      m.m = far;
      m.dist.textContent = far + ' m';
    }
  }
}

// ---------- the mode ----------
let hooked = null;
function hook() {
  if (hooked === G) {
    return;
  }
  hooked = G;
  const on = () => G.variant === mode && made;
  G.on('shot', (d) => {
    if (on()) {
      onShot(d);
    }
  });
  G.on('boom', (d) => {
    if (on()) {
      blastAt(d.p, Math.min(num(d.r), 12));
    }
  });
  G.on('slam', (d) => {
    if (on()) {
      blastAt(d.p, 3);
    }
  });
}
function reset() {
  for (let t = 0; t < 2; t++) {
    Object.assign(ban[t], { s: HOME, id: null, t: 0, air: 0 });
    ban[t].p.copy(base[t]);
    wall[t].mask = FULL;
  }
}
function drawBanana(t, dt) {
  const b = ban[t],
    o = made.bases[t],
    p = b.s == HELD ? G.players.get(b.id) : null;
  if (b.s == DOWN) {
    b.t += dt;
  }
  if (p) {
    b.p.copy(p.p);
  } else if (b.s == HOME) {
    b.p.copy(base[t]);
  }
  o.cloth.rotation.y = Math.sin(clock * 2.6 + t * 3) * 0.35;
  o.cloth.scale.x = 1 + Math.sin(clock * 5.2 + t) * 0.06;
  const down = b.s == DOWN;
    const scale = p ? 1.25 : [2.8, 1.8][+down];
  o.nana.scale.setScalar(scale * (p ? p.scale : 1));
  // over the head of who carries it
  const y = p ? p.h * p.scale + 1 : [2.4, 1.3][+down];
  o.nana.position.set(b.p.x, b.p.y + y + Math.sin(clock * (p ? 9 : 2.4) + t) * 0.15, b.p.z);
  if (b.s == DOWN && o.fly > 0) {
    // on its way to where it lands, in a high arc
    const u = 1 - (o.fly = Math.max(0, o.fly - dt)) / FLY;
    o.nana.position.lerpVectors(o.from, b.p, u).y += 1.3 + Math.sin(u * Math.PI) * 4;
  }
  o.nana.rotation.y = p ? p.yaw + Math.PI / 2 : clock * (o.fly > 0 ? 14 : 1.3);
  // my own screen: not in front of my eyes
  o.nana.visible = !(p && p.id === G.me);
  // only the side that was robbed sees the thief through walls
  o.glow.visible = !!p && p.id !== G.me && mineTeam() == t;
  if (o.glow.visible) {
    o.glow.position.set(p.p.x, p.p.y + p.h * p.scale * 0.5, p.p.z);
    o.glow.scale.setScalar(p.scale);
  }
  beam(t, o, p);
}
// over the banana, and over the robbed base it flashes as an alarm
function beam(t, o, carrier) {
  const flash = Math.abs(Math.sin(clock * 6));
  o.beam.position.copy(carrier ? base[t] : ban[t].p);
  o.beam.scale.x = o.beam.scale.z = carrier ? 2 + flash * 2 : 1;
  o.mat.opacity = carrier ? 0.1 + flash * 0.3 : 0.22;
}
// sirens, ground rings and the gold a thief leaves behind
function noise(dt) {
  const ring = (sirenT -= dt) <= 0,
    trail = (trailT -= dt) <= 0;
  if (ring) {
    sirenT = 2.4;
  }
  if (trail) {
    trailT = 0.12;
  }
  for (let t = 0; t < 2; t++) {
    const p = ban[t].s == HELD ? G.players.get(ban[t].id) : null;
    if (!p) {
      continue;
    }
    if (ring) {
      X.sound('siren', base[t]);
      G.fx?.ring?.(T.set(base[t].x, base[t].y + 0.3, base[t].z), 8, 0.8, X.TEAMC[t]);
    }
    if (trail && p.id !== G.me) {
      G.fx?.puff?.({ p: T.set(p.p.x, p.p.y + 1, p.p.z), s: 0.25, c: '#fff3c0', c2: '#ffcb1f', life: 0.6 });
    }
  }
}
// somebody sneaks into my base while the banana still sits there
function raiders(dt) {
  const me = G.self(),
    t = mineTeam();
  if ((raidT -= dt) > 0 || !me?.alive || ban[t].s != HOME || near(me.p, base[t], BASE + 10, 12)) {
    return;
  }
  for (const q of G.players.values()) {
    if (!q.alive || q.dummy || !X.foe(me, q) || !near(q.p, base[t], BASE + 4, 6)) {
      continue;
    }
    raidT = 15;
    G.ui?.toast?.('Raiders at your base', '#ff4d5e');
    X.sound('siren', me.p);
    return;
  }
}
function clockWords() {
  if (lastMinute || !(G.endsAt - G.time < 60) || G.time < 5) {
    return;
  }
  lastMinute = true;
  X.say('Last minute', 'Steal one now');
}
function look(dt) {
  clock += dt;
  for (let t = 0; t < 2; t++) {
    drawBanana(t, dt);
  }
  for (let k = 0; k < N * 2; k++) {
    let q = made.pop[k];
    if (q >= 1) {
      continue;
    }
    q = made.pop[k] = Math.min(1, q + dt * 3.5);
    const u = q - 1;
    drawBlock(k, q <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u);
  }
}

const mode = {
  delay: 3,
  noRide: (p) => (carried(p) >= 0 ? 'No rides with the banana' : ''),
  asks: ['hfix'],
  // nobody comes back inside the giant banana
  avoid: (q) => placed && base.some((b) => flat(b, q) < 6.5),
  start(x) {
    X = x;
    G = x.G;
    hook();
    slapT = new Map();
    fixed = new Map();
    wants.clear();
    held.clear();
    wallT = 0;
    fixT = 0;
    hinted = null;
    clock = 0;
    waveT = G.time;
    sirenT = trailT = raidT = 0;
    lastMinute = false;
    place();
    placed = true;
    reset();
    build();
    buildMarks();
    X.say('Banana heist', 'Steal theirs, first to ' + WIN);
  },
  stop() {
    for (const b of ban) {
      b.s = HOME;
    }
    hands();
    drop();
    marks?.e.remove();
    hud?.root.replaceChildren();
    marks = hud = null;
    placed = false;
    wants.clear();
    hint(null);
  },
  update(dt) {
    if (!made || !dt) {
      return;
    }
    // the map can arrive after us
    if (made.map && made.map !== G.world.map) {
      unpost();
      made.map = null;
      place();
      reset();
      build();
    }
    look(dt);
    if (G.phase != 'play') {
      return;
    }
    noise(dt);
    raiders(dt);
    clockWords();
    own(dt);
    if (X.host) {
      run(dt);
    }
    hands();
  },
  onDie(d) {
    if (!X.host) {
      return;
    }
    for (let t = 0; t < 2; t++) {
      if (ban[t].s == HELD && ban[t].id === d.id) {
        fall(t, isPos(d.p) ? V(...d.p) : ban[t].p);
      }
    }
    const p = G.players.get(d.id),
      k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (p && k && !p.dummy && X.foe(k, p)) {
      X.add(k.id, 3, d.p);
    }
  },
  move(p, v, dt) {
    if (carried(p) < 0) {
      return;
    }
    const h = Math.hypot(v.x, v.z);
    if (h <= SLOW) {
      return;
    }
    // a fling still throws them, but not for long
    const k = h > 14 ? Math.exp(-3 * dt) : SLOW / h;
    v.x *= k;
    v.z *= k;
    if (v.y > 12) {
      v.y = 12;
    }
  },
  over(late) {
    const a = X.score[0] | 0,
      b = X.score[1] | 0;
    if (!late && a < WIN && b < WIN) {
      return null;
    }
    let d = a - b;
    // level: the team with more bananas
    if (!d) {
      for (const p of G.players.values()) {
        const t = X.team(p);
        if (t >= 0 && !p.dummy) {
          d += t ? -p.score : p.score;
        }
      }
    }
    return { team: d ? +(d < 0) : -1 };
  },
  bot,
  onHurt: onSlap,
  hud: buildHud,
  draw,
  snapshot() {
    return {
      c: [...arr(base[0]), ...arr(base[1])],
      b: ban.map((b) => [b.s, b.id, ...arr(b.p), +b.t.toFixed(1)]),
      w: wall.map((w) => w.mask),
      r: +wallT.toFixed(1),
    };
  },
  restore(s) {
    if (!s || !made) {
      return;
    }
    const c = s.c;
    if (Array.isArray(c) && c.length == 6 && c.every((x) => typeof x === 'number' && Math.abs(x) < 200)) {
      const moved = flat(base[0], { x: c[0], z: c[2] }) > 0.1 || flat(base[1], { x: c[3], z: c[5] }) > 0.1;
      if (moved) {
        base[0].set(c[0], c[1], c[2]);
        base[1].set(c[3], c[4], c[5]);
        reset();
        build();
      }
    }
    for (let t = 0; t < 2; t++) {
      const q = s.b?.[t],
        b = ban[t];
      if (Array.isArray(q) && [HOME, HELD, DOWN].includes(q[0]) && isPos(q.slice(2, 5))) {
        Object.assign(b, {
          s: q[0],
          id: q[0] == HELD && typeof q[1] === 'string' ? q[1] : null,
          t: clamp(num(q[5]), 0, BACK),
        });
        b.p.set(q[2], q[3], q[4]);
      }
      if (Number.isInteger(s.w?.[t])) {
        setMask(t, clamp(s.w[t], 0, FULL), true);
      }
    }
    wallT = clamp(num(s.r), 0, WALLS);
  },
  on: {
    hb: onBanana,
    hscore: onScored,
    hw(d) {
      const [lo, hi] = Array.isArray(d.v) ? d.v : [];
      if ((d.i === 0 || d.i === 1) && [lo, hi].every((x) => Number.isInteger(x) && x >= 0 && x < 4096)) {
        setMask(d.i, hi * 4096 + lo, false);
      }
    },
    hfix: onFix,
  },
};
export default mode;
