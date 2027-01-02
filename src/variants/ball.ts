// Monke ball: a giant beach ball, two goals and every gun there is. The host simulates the balls and says where they are a
// few times a second, the other pages glide after them. Each ball is also a thing in G.extra, so every weapon hits it: rockets
// burst on it, bees chase it, and the page that shot tells the host how hard.
import * as THREE from 'three';
import { G, V, arr, clamp, rr } from '../core.ts';
import { Batch, mats } from '../world/build.ts';
import { Vinyl } from '../world/soft.ts';
import { makeMark } from './mark.ts';

const R = 2.5,
  WIDE = 12,
  HIGH = 7,
  DEEP = 3,
  WIN = 5,
  CHEER = 2.6,
  KICK = 1.4,
  ROOM = 15,
  SEND = 0.11,
  MOST = 38,
  STILL = 5;
const GRAV = 21,
  BOUNCE = 0.68,
  LATE = 60,
  OVERTIME = 90,
  PUSH = 0.1;
const num = (x) => typeof x === 'number' && isFinite(x);
const is3 = (a) => Array.isArray(a) && a.length >= 3 && num(a[0]) && num(a[1]) && num(a[2]);
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null,
  S = null,
  view = null,
  goals = [],
  mid = V(),
  hooked = false,
  E = null,
  sign = null;
const NONE = V(),
  A = V(),
  B = V(),
  C = V(),
  N = V(),
  Q = new THREE.Quaternion();

// ---------- the balls ----------
// what the weapons see of a ball: a thing with one round body
function thing(b) {
  return {
    id: 'ball' + b.i,
    name: 'Ball',
    extra: true,
    ghost: true,
    ball: R,
    scale: R / 0.66,
    r: 0.62,
    h: 2.9,
    eye: 1.35,
    p: V(),
    v: b.v,
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    alive: false,
    owner: null,
    bot: false,
    dummy: false,
    king: false,
    safe: 0,
    st: {},
    look: { char: 0, fit: 0, skin: 0 },
    w: null,
    load: [],
    move: 'ground',
    firing: false,
    hit(dmg, o) {
      struck(b, dmg, o);
    },
  };
}
// ball 0 is the one that is always there, ball 1 the golden one that comes late
function makeBall(i) {
  const b = {
    i,
    on: false,
    p: V(),
    v: V(),
    at: V(),
    av: V(),
    mark: V(),
    push: V(),
    by: null,
    wait: 0,
    send: 0,
    still: 0,
    hop: 0,
    last: null,
    cheer: 0,
    into: -1,
    bump: 0,
    trail: 0,
    mine: 0,
    t: null as ReturnType<typeof thing> | null,
  };
  b.t = thing(b);
  return b;
}
const live = (b) => X && S && b.on && b.into < 0 && G.phase == 'play' && G.time >= b.wait;

// ---------- where things go ----------
const floor = (x, z, y = 1.2) => (G.world.float || ((a, b, c) => G.world.ground(a, b, c)))(x, z, y);
function cluttered(g) {
  let n = 0;
  const tx = -g.nz,
    tz = g.nx;
  for (let l = -6; l <= 6; l += 2) {
    for (let d = -3; d <= 12; d += 1.5) {
      for (const h of [0.6, 2.4, 4.4, 6.2]) {
        const x = g.x + tx * l + g.nx * d,
          y = g.y + h,
          z = g.z + tz * l + g.nz * d;
        // what can be broken is cleared away, a hard wall would stay in the goal
        if (G.world.solid(x, y, z)) {
          n += G.world.hard(x, y, z) ? 6 : 1;
        }
      }
    }
  }
  return n;
}
// two goals facing each other, point mirrored, wherever the fewest blocks are
function place() {
  const b = G.world.bounds;
  let best = null,
    top = 1e9;
  // the way the two sides stand apart, team 0 at the low end as in js/variants.js
  const from = X.side(0),
    to = X.side(1),
    along = Math.abs(to.x - from.x) > Math.abs(to.z - from.z) ? 1 : 0;
  for (const axis of [0, 1]) {
    const half = axis ? b.x : b.z,
      wide = axis ? b.z : b.x;
    for (const u of [0, -5, 5, -10, 10, -15, 15, -20, 20, -25, 25]) {
      // the train has its floor high up
      for (const d of [3.6, 5, 7, 10, 13]) {
        for (const up of [1.2, 4.5]) {
          if (Math.abs(u) + WIDE / 2 + 1 > wide) {
            continue;
          }
          const pair = [-1, 1].map((s) => {
            const x = axis ? s * (half - d) : s * u,
              z = axis ? s * u : s * (half - d);
            return { x, y: floor(x, z, up), z, nx: axis ? -s : 0, nz: axis ? 0 : -s };
          });
          const cost =
            cluttered(pair[0]) +
            cluttered(pair[1]) +
            Math.abs(u) * 0.2 +
            (d - 3.6) * 0.4 +
            (axis != along ? 6 : 0) +
            (up > 2 ? 3 : 0);
          if (cost < top) {
            top = cost;
            best = pair;
          }
        }
      }
    }
  }
  return best;
}
// room to play around both goals: nothing stands or parks in them or in front of them
const inGoal = (g, x, z) => {
  const d = (x - g.x) * g.nx + (z - g.z) * g.nz,
    l = Math.abs((x - g.x) * -g.nz + (z - g.z) * g.nx);
  return d > -DEEP - 1.5 && d < ROOM && l < WIDE / 2 + 3;
};
function makeRoom() {
  G.world.keepFree((x, y, z) => goals.some((g) => y > g.y && inGoal(g, x, z)));
  G.vehicles?.clear?.((p) => goals.some((g) => inGoal(g, p.x, p.z)));
}
function openAt(x, y, z) {
  for (let h = 1; h < 12; h += 2) {
    for (const [a, c] of [
      [0, 0],
      [R, 0],
      [-R, 0],
      [0, R],
      [0, -R],
    ]) {
      if (G.world.solid(x + a, y + h, z + c)) {
        return false;
      }
    }
  }
  return true;
}
// the open place nearest the middle
function middle() {
  for (let r = 0; r < 24; r += 2.5) {
    for (let i = 0; i < (r ? 10 : 1); i++) {
      const x = Math.cos(i * 0.628) * r,
        z = Math.sin(i * 0.628) * r,
        y = floor(x, z, 40);
      if (y <= 3 && openAt(x, y, z)) {
        return V(x, y + R, z);
      }
    }
  }
  return V(0, floor(0, 0, 60) + R, 0);
}

// ---------- drawing ----------
function ballMesh(cols, cap) {
  const b = new Vinyl();
  cols.forEach((c, i) =>
    b.add(new THREE.SphereGeometry(R, 7, 22, (i * Math.PI) / 3, Math.PI / 3), c, b.at(0, 0, 0), 0.13),
  );
  for (const s of [1, -1]) {
    b.egg(cap, 0, s * (R - 0.06), 0, 0.62, 0.16, 0.62, 0.07);
  }
  return b.mesh(mats.decor, true);
}
function goalMesh(g, c) {
  const b = new Batch(),
    w = WIDE / 2,
    tx = -g.nz,
    tz = g.nx;
  const at = (l, y, d) => [g.x + tx * l - g.nx * d, g.y + y, g.z + tz * l - g.nz * d];
  for (const s of [-w, w]) {
    b.beam(c, 0.34, at(s, 0, 0), at(s, HIGH, 0), 0.07, 10);
    b.beam(c, 0.2, at(s, HIGH, 0), at(s, HIGH * 0.7, DEEP), 0.05, 8);
    b.beam(c, 0.2, at(s, HIGH * 0.7, DEEP), at(s, 0, DEEP), 0.05, 8);
    b.beam(c, 0.16, at(s, 0.15, 0), at(s, 0.15, DEEP), 0.04, 6);
    for (const y of [1.6, 3.2]) {
      b.beam('#fff6e6', 0.05, at(s, y, 0), at(s, y, DEEP), 0, 4);
    }
  }
  b.beam(c, 0.34, at(-w, HIGH, 0), at(w, HIGH, 0), 0.07, 10);
  b.beam(c, 0.2, at(-w, HIGH * 0.7, DEEP), at(w, HIGH * 0.7, DEEP), 0.05, 8);
  b.beam(c, 0.16, at(-w, 0.15, DEEP), at(w, 0.15, DEEP), 0.04, 6);
  // a wide stripe on the ground, so the mouth reads from far away
  b.beam(c, 0.18, at(-w, 0.06, -0.6), at(w, 0.06, -0.6), 0, 6);
  for (let l = -w + 1.1; l < w; l += 1.1) {
    b.beam('#fff6e6', 0.045, at(l, HIGH, 0), at(l, HIGH * 0.7, DEEP), 0, 4);
    b.beam('#fff6e6', 0.045, at(l, HIGH * 0.7, DEEP), at(l, 0, DEEP), 0, 4);
  }
  for (let y = 1; y < HIGH * 0.7; y += 1.2) {
    b.beam('#fff6e6', 0.045, at(-w, y, DEEP), at(w, y, DEEP), 0, 4);
  }
  return b.mesh(mats.decor, true);
}
function drop() {
  if (!view) {
    return;
  }
  for (const o of [...view.balls, ...view.rings, ...view.goals]) {
    o.removeFromParent();
    o.traverse((m) => m.geometry?.dispose());
  }
  for (const o of view.rings) {
    o.material.dispose();
  }
  view = null;
}
function build() {
  drop();
  if (!goals.length) {
    return;
  }
  const col = (t) => '#' + new THREE.Color(X.TEAMC[t]).getHexString();
  const ring = (c) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.1, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, depthWrite: false }),
    );
    m.visible = false;
    return m;
  };
  view = {
    balls: [
      ballMesh(['#e8333f', '#fff6e6', '#4be1ff', '#fff6e6', '#ffcb1f', '#fff6e6'], '#fff6e6'),
      ballMesh(['#ffcb1f', '#ffe680', '#ff9a1f', '#ffcb1f', '#ffe680', '#ff9a1f'], '#fff6e6'),
    ],
    rings: [ring('#fff6e6'), ring('#ffcb1f')],
    goals: goals.map((g, t) => goalMesh(g, col(t))),
  };
  for (const m of view.balls) {
    m.visible = false;
  }
  X.layer.add(...view.balls, ...view.rings, ...view.goals);
}

// ---------- pushing ----------
function shove(b, x, y, z, by = null) {
  b.v.x += x;
  b.v.y += y;
  b.v.z += z;
  b.v.clampLength(0, MOST);
  if (by != null) {
    b.last = by;
  }
  b.still = Math.max(b.still, G.time);
}
// a weapon got it, on the page that shot
function struck(b, dmg, o) {
  if (!live(b) || !(dmg > 0) || o.w == 'slam') {
    return;
  }
  const by = o.by?.id ?? o.by ?? null,
    p = by != null && G.players.get(by);
  if (by != null ? !p || !G.mine(p) : !X.host) {
    return;
  }
  const f = Math.min(28, dmg * 0.1 + (o.knock || 0) * 0.7);
  if (o.dir?.isVector3) {
    C.copy(o.dir);
  } else if (is3(o.dir)) {
    C.fromArray(o.dir);
  } else {
    C.set(0, 1, 0);
  }
  C.normalize();
  C.y = Math.max(C.y, 0) + 0.2;
  C.multiplyScalar(f);
  if (by === G.me && G.time > b.mine) {
    b.mine = G.time + 0.08;
    G.fx?.hitmark?.(false);
    X.sound('prop_ball');
    A.copy(b.p).addScaledVector(B.copy(C).normalize(), -R);
    G.fx?.puff?.({ p: A.clone(), s: 0.3, grow: 0.12, c: '#ffffff', c2: '#ffcb1f', life: 0.22 });
  }
  if (X.host) {
    shove(b, C.x, C.y, C.z, by);
    b.hop = 0;
    return;
  }
  b.push.add(C);
  b.by = by;
}
// a guest sends what it did a few times a second, not once a bullet
let pushT = 0;
function flush(dt) {
  if ((pushT -= dt) > 0) {
    return;
  }
  pushT = PUSH;
  for (const b of S.balls) {
    if (!b.by || b.push.lengthSq() < 0.01) {
      continue;
    }
    b.push.clampLength(0, 30);
    X.ask('bpush', { a: b.by, i: b.i, v: [+b.push.x.toFixed(2), +b.push.y.toFixed(2), +b.push.z.toFixed(2)] });
    b.push.set(0, 0, 0);
    b.by = null;
  }
}
function onSlam(d) {
  if (!S || !X.host || !is3(d.p)) {
    return;
  }
  for (const b of S.balls) {
    if (!live(b)) {
      continue;
    }
    C.copy(b.p).sub(A.fromArray(d.p));
    const l = C.length() || 1;
    if (l <= R + 5) {
      shove(b, (C.x / l) * 10, 13, (C.z / l) * 10);
    }
  }
}

// ---------- the host ----------
function bodies(b) {
  for (const p of G.players.values()) {
    if (!p.alive) {
      continue;
    }
    const s = p.scale || 1;
    A.set(p.p.x, clamp(b.p.y, p.p.y + 0.5 * s, p.p.y + 2.3 * s), p.p.z);
    C.copy(b.p).sub(A);
    const l = C.length() || 1,
      over = R + 0.65 * s - l;
    if (over <= 0) {
      continue;
    }
    C.divideScalar(l);
    const into = (p.v.x - b.v.x) * C.x + (p.v.y - b.v.y) * C.y + (p.v.z - b.v.z) * C.z;
    // a running start sends it flying, standing in the way only nudges
    const f = Math.max(into, 0) * 0.7 + over * 1.4 + 0.3;
    shove(b, C.x * f, Math.max(0, C.y) * f + Math.max(into, 0) * 0.2, C.z * f, p.id);
    b.hop = 0;
  }
  // and it bounces off cars, tanks and mechs, not only off who sits in them
  for (const v of G.vehicles?.list || []) {
    if (v.dead) {
      continue;
    }
    const r = v.r || 1.5;
    A.set(v.p.x, clamp(b.p.y, v.p.y + 0.5, v.p.y + r + 1), v.p.z);
    C.copy(b.p).sub(A);
    const l = C.length() || 1,
      over = R + r - l;
    if (over <= 0) {
      continue;
    }
    C.divideScalar(l);
    const s = v.v || NONE,
      into = (s.x - b.v.x) * C.x + (s.y - b.v.y) * C.y + (s.z - b.v.z) * C.z,
      f = Math.max(into, 0) * 0.7 + over * 1.4 + 0.3;
    shove(b, C.x * f, Math.max(0, C.y) * f + Math.max(into, 0) * 0.2, C.z * f, v.driver || null);
    b.hop = 0;
  }
}
const DIRS = [];
for (let y = -1; y <= 1; y++) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      c = y ? 0.72 : 1;
    DIRS.push(V(Math.cos(a) * c, y * 0.7, Math.sin(a) * c).normalize());
  }
}
DIRS.push(V(0, 1, 0));
const crumble = (p, r) => G.send('boom', { p: arr(p), r, w: 'suck', by: null, s: (Math.random() * 1e9) | 0 });
function blocks(b) {
  N.set(0, 0, 0);
  let n = 0;
  const bd = G.world.bounds;
  for (const d of DIRS) {
    A.copy(b.p).addScaledVector(d, R * 0.96);
    if (A.y > 0.2 && Math.abs(A.x) < bd.x && Math.abs(A.z) < bd.z && G.world.solid(A.x, A.y, A.z)) {
      N.sub(d);
      n++;
    }
  }
  if (!n || N.lengthSq() < 1e-4) {
    return;
  }
  N.normalize();
  const into = b.v.dot(N);
  if (into < 0) {
    // hit hard: the wall gives
    if (into < -14) {
      crumble(A.copy(b.p).addScaledVector(N, -R), 2.4);
    }
    b.v.addScaledVector(N, -into * (1 + BOUNCE));
  }
  b.p.addScaledVector(N, 0.08);
}
// the floor under a round thing
function rest(b) {
  let y = floor(b.p.x, b.p.z, b.p.y) + R;
  for (const o of [R * 0.55, R * 0.85]) {
    const up = Math.sqrt(R * R - o * o);
    for (const [a, c] of [
      [o, 0],
      [-o, 0],
      [0, o],
      [0, -o],
    ]) {
      y = Math.max(y, floor(b.p.x + a, b.p.z + c, b.p.y - up * 0.6) + up);
    }
  }
  return y;
}
const depth = (g, p) => -((p.x - g.x) * g.nx + (p.z - g.z) * g.nz);
const side = (g, p) => (p.x - g.x) * -g.nz + (p.z - g.z) * g.nx;
function posts(b, g) {
  for (const s of [-WIDE / 2, WIDE / 2]) {
    const x = g.x - g.nz * s,
      z = g.z + g.nx * s,
      dx = b.p.x - x,
      dz = b.p.z - z,
      l = Math.hypot(dx, dz) || 1;
    if (l >= R + 0.34 || b.p.y > g.y + HIGH + R) {
      continue;
    }
    const nx = dx / l,
      nz = dz / l,
      into = b.v.x * nx + b.v.z * nz;
    b.p.x = x + nx * (R + 0.34);
    b.p.z = z + nz * (R + 0.34);
    if (into < 0) {
      b.v.x -= nx * into * 1.8;
      b.v.z -= nz * into * 1.8;
      if (into < -5) {
        X.sound('prop_ball', b.p);
      }
    }
  }
}
// the net and the roof are solid from outside, so the only way in is through the mouth
function net(b, g) {
  const d = depth(g, b.p),
    l = side(g, b.p),
    y = b.p.y - g.y,
    pad = R * 0.8;
  if (d <= 0.3 || d >= DEEP + pad || Math.abs(l) >= WIDE / 2 + pad || y >= HIGH + pad) {
    return;
  }
  const top = HIGH + pad - y,
    flank = WIDE / 2 + pad - Math.abs(l),
    back = DEEP + pad - d;
  const bd = G.world.bounds,
    roomBehind = Math.abs(b.p.x - g.nx * back) < bd.x - R && Math.abs(b.p.z - g.nz * back) < bd.z - R;
  if (top <= flank && (!roomBehind || top <= back)) {
    b.p.y += top;
    b.v.y = Math.abs(b.v.y) * BOUNCE + 4;
  } else if (roomBehind && back < flank) {
    b.p.x -= g.nx * back;
    b.p.z -= g.nz * back;
    const into = b.v.x * g.nx + b.v.z * g.nz;
    if (into > 0) {
      b.v.x -= g.nx * into * 1.7;
      b.v.z -= g.nz * into * 1.7;
    }
  } else {
    const s = Math.sign(l) || 1,
      tx = -g.nz * s,
      tz = g.nx * s,
      into = b.v.x * tx + b.v.z * tz;
    b.p.x += tx * flank;
    b.p.z += tz * flank;
    if (into < 0) {
      b.v.x -= tx * into * 1.7;
      b.v.z -= tz * into * 1.7;
    }
  }
}
function hopHome(b) {
  const up = 22,
    grav = GRAV * G.grav,
    t = (2 * up) / grav;
  b.v.set((mid.x - b.p.x) / t, up, (mid.z - b.p.z) / t);
  b.hop = G.time + t * 0.85;
  b.still = G.time;
  X.sound('jump', b.p);
}
// the arena walls: a fast ball rides up them, a slow one rolls back off so nobody has to dig it out of a corner
function walls(b, h) {
  const bd = G.world.bounds;
  for (const a of ['x', 'z']) {
    const edge = bd[a] - R * 0.8,
      s = Math.sign(b.p[a]);
    if (Math.abs(b.p[a]) > edge) {
      b.p[a] = s * edge;
      const out = b.v[a] * s;
      if (out > 0) {
        b.v[a] *= -0.75;
        if (out > 9) {
          b.v.y += out * 0.3;
        }
      }
    } else if (Math.abs(b.p[a]) > edge - 1.2 && b.v.lengthSq() < 20) {
      b.v[a] -= s * 5 * h;
    }
  }
}
function simulate(b, dt) {
  const n = Math.max(1, Math.ceil((dt * b.v.length()) / 0.5)),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    const d0 = depth(goals[0], b.p),
      d1 = depth(goals[1], b.p);
    b.v.y -= GRAV * G.grav * h;
    b.v.multiplyScalar(Math.exp(-(b.hop ? 0 : 0.2) * h));
    b.p.addScaledVector(b.v, h);
    walls(b, h);
    if (b.p.y > 45) {
      b.p.y = 45;
      b.v.y = Math.min(b.v.y, 0);
    }
    // on its way home it flies over everything
    if (!b.hop || (b.v.y < 0 && G.time > b.hop)) {
      blocks(b);
      b.hop = 0;
    }
    const y = rest(b);
    if (b.p.y <= y) {
      b.p.y += (y - b.p.y) * Math.min(1, h * 25);
      if (b.v.y < -4) {
        b.v.y *= -BOUNCE;
      } else if (b.v.y < 0) {
        b.v.y = 0;
      }
      const k = Math.exp(-0.65 * h);
      b.v.x *= k;
      b.v.z *= k;
    }
    for (let t = 0; t < 2; t++) {
      const g = goals[t],
        was = t ? d1 : d0;
      posts(b, g);
      if (was <= 0.3 && depth(g, b.p) > 0.3 && Math.abs(side(g, b.p)) < WIDE / 2 - 0.4 && b.p.y - g.y < HIGH) {
        return scored(b, t);
      }
      net(b, g);
    }
  }
}
// t: whose goal it went into
function scored(b, t) {
  const team = 1 - t,
    last = G.players.get(b.last),
    worth = b.i ? 2 : 1;
  X.point(team, worth);
  for (const p of X.teams[team]) {
    X.add(p.id, 5, arr(p.p));
  }
  if (last && X.team(last) == team) {
    X.add(last.id, 10 * worth, arr(last.p));
  }
  X.send('bgoal', { i: t, a: last?.id, n: Math.round((G.time + CHEER) * 10), p: arr(b.p), v: [b.i, worth] });
}
const decided = () => X.score[0] != X.score[1] && (S.ot || Math.max(...X.score) >= WIN);
// back to the middle. all: everybody starts again from their own goal
function kickoff(b, all) {
  A.copy(mid);
  // the golden one drops beside the other
  if (b.i && openAt(mid.x + 6, mid.y - R, mid.z)) {
    A.x += 6;
  }
  X.send('bkick', { i: b.i, p: arr(A), n: Math.round((G.time + KICK) * 10), k: all ? 'all' : 'one' });
}
function never(b, dt) {
  // never stuck: one that has not gone anywhere for a while breaks what holds it and flies home
  if (b.p.distanceToSquared(b.mark) > 6) {
    b.mark.copy(b.p);
    b.still = G.time;
  } else if (G.time - b.still > STILL) {
    crumble(b.p, 3.5);
    if (Math.hypot(b.p.x - mid.x, b.p.z - mid.z) > 5) {
      hopHome(b);
    } else {
      shove(b, rr(-8, 8), 14, rr(-8, 8));
      b.still = G.time;
    }
  }
  if (!num(b.p.x + b.p.y + b.p.z)) {
    b.p.copy(mid);
    b.v.set(0, 0, 0);
  } else if (G.world.solid(b.p.x, b.p.y, b.p.z)) {
    b.p.y += 20 * dt;
  }
}
function tell(b) {
  X.send('bat', { i: b.i, p: arr(b.p), v: [+b.v.x.toFixed(1), +b.v.y.toFixed(1), +b.v.z.toFixed(1)] });
}
function collide() {
  const [a, b] = S.balls;
  if (!live(a) || !live(b)) {
    return;
  }
  C.copy(b.p).sub(a.p);
  const l = C.length() || 1,
    over = R * 2 - l;
  if (over <= 0) {
    return;
  }
  C.divideScalar(l);
  const into = Math.max(0, (a.v.x - b.v.x) * C.x + (a.v.y - b.v.y) * C.y + (a.v.z - b.v.z) * C.z);
  const f = into * 0.9 + over * 3;
  shove(a, -C.x * f, -C.y * f, -C.z * f);
  shove(b, C.x * f, C.y * f, C.z * f);
}
let clutterT = 2;
function run(dt) {
  // the last minute brings the golden one, worth two
  if (!S.balls[1].on && G.endsAt - G.time < LATE && !decided()) {
    X.send('bgold', {});
    kickoff(S.balls[1], false);
  }
  for (const b of S.balls) {
    if (!b.on) {
      continue;
    }
    if (b.into >= 0) {
      // with both balls in play nobody is sent home, it just goes on
      if (G.time >= b.cheer && !decided()) {
        kickoff(b, !S.balls[1].on);
      }
    } else if (G.time >= b.wait) {
      bodies(b);
      simulate(b, Math.min(dt, 0.05));
      if (b.into >= 0) {
        continue;
      }
      never(b, dt);
    }
    if ((b.send -= dt) < 0) {
      b.send = b.v.lengthSq() > 0.1 ? SEND : 0.7;
      tell(b);
    }
  }
  collide();
  // blocks that grew back into a goal go again
  if ((clutterT -= dt) < 0) {
    clutterT = 3;
    for (const g of goals) {
      if (cluttered(g) > 2) {
        crumble(A.set(g.x + g.nx, g.y + 3.5, g.z + g.nz), 6);
      }
    }
  }
}

// ---------- what bots want ----------
const want = new Map();
function botWant(b) {
  if (!S || !goals.length) {
    return null;
  }
  const t = X.team(b);
  if (t < 0) {
    return null;
  }
  const mates = X.teams[t],
    nr = mates.indexOf(b),
    keeper = mates.length > 2 && nr == 0;
  const both = S.balls.filter((q) => q.on && q.into < 0),
    mine = goals[t],
    theirs = goals[1 - t];
  if (!both.length) {
    return null;
  }
  // the keeper minds whatever is nearest its goal, the others share the balls between them
  const q = keeper
    ? both.reduce((a, c) =>
        Math.hypot(c.p.x - mine.x, c.p.z - mine.z) < Math.hypot(a.p.x - mine.x, a.p.z - mine.z) ? c : a,
      )
    : both[nr % both.length];
  // somebody right in the face comes first, unless the ball is here too
  if (b.p.distanceTo(q.p) > 12) {
    for (const e of X.teams[1 - t]) {
      if (e.alive && e.p.distanceToSquared(b.p) < 36) {
        return null;
      }
    }
  }
  let o = want.get(b.id);
  if (!o) {
    want.set(b.id, (o = { go: V(), at: null, fire: false, run: true }));
  }
  A.set(theirs.x - q.p.x, 0, theirs.z - q.p.z).normalize();
  B.set(q.p.x - b.p.x, 0, q.p.z - b.p.z);
  const d = B.length(),
    behind = B.normalize().dot(A);
  if (keeper && Math.hypot(q.p.x - mine.x, q.p.z - mine.z) > 22) {
    o.go.set(mine.x + (q.p.x - mine.x) * 0.25, mine.y, mine.z + (q.p.z - mine.z) * 0.25);
  } else {
    // each comes in from its own angle, so they do not queue up
    const back = behind > 0.6 ? 1.5 : R + 5,
      wide = ((nr % 3) - 1) * (behind > 0.6 ? 0.5 : 3);
    o.go.set(q.p.x - A.x * back - A.z * wide, 0, q.p.z - A.z * back + A.x * wide);
    // round it, not through it
    if (behind < 0 && d < 10) {
      const s = nr & 1 ? 6 : -6;
      o.go.x += -A.z * s;
      o.go.z += A.x * s;
    }
    const bd = G.world.bounds;
    o.go.x = clamp(o.go.x, 1 - bd.x, bd.x - 1);
    o.go.z = clamp(o.go.z, 1 - bd.z, bd.z - 1);
    o.go.y = floor(o.go.x, o.go.z, q.p.y);
  }
  // shoot only when the push goes the right way, never into the own goal
  const shoot = G.time >= q.wait && d < 30 && d > R + 2 && behind > 0.2;
  o.at = shoot ? q.t : null;
  o.fire = shoot;
  return o;
}

// ---------- the screen ----------
const BALL =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff6e6" stroke="#1c1230" stroke-width="2"/><path d="M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z" fill="#e8333f" stroke="#1c1230" stroke-width="1.6"/></svg>';
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-ball';
  box.innerHTML = `<div class="m3-score"><b></b><span>${BALL}</span><b></b></div><em class="m3-tag" hidden></em>`;
  root.append(box);
  E = { box, n: box.querySelectorAll('b'), tag: box.querySelector('em') };
  sign ||= makeMark(BALL, '#e8333f');
  E.n.forEach((b, t) => {
    b.style.background = '#' + new THREE.Color(X.TEAMC[t]).getHexString();
  });
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
function draw() {
  if (!E || !X || !S) {
    return;
  }
  const me = G.self(),
    t = X.team(me);
  E.n.forEach((b, i) => {
    set(b, String(X.score[i] || 0));
    b.classList.toggle('m3-mine', i == t);
  });
  const gold = S.balls[1].on ? 'Gold counts 2' : '';
    const tag = S.ot ? 'Next goal wins' : gold;
  set(E.tag, tag);
  if (E.tag.hidden == !!tag) {
    E.tag.hidden = !tag;
  }
  // which way the nearest ball is
  let q = null;
  for (const b of S.balls) {
    if (b.on && b.into < 0 && (!q || b.p.distanceToSquared(me.p) < q.p.distanceToSquared(me.p))) {
      q = b;
    }
  }
  if (q) {
    sign.at(q.p, 2.5);
  } else {
    sign.off();
  }
}

// ---------- everybody ----------
function bang(p, r, c) {
  G.fx?.explode?.(p, r, { c, c2: '#3a2d44' });
  G.fx?.ring?.(p, r * 2.4, 0.6, c, 0);
}
function look(b, dt) {
  if (!view) {
    return;
  }
  const m = view.balls[b.i],
    ring = view.rings[b.i],
    seen = b.on && b.into < 0;
  m.visible = ring.visible = seen;
  b.t.alive = seen && G.time >= b.wait;
  if (!seen) {
    return;
  }
  const was = m.userData.vy || 0;
  if (!X.host) {
    // carry on the way it went, and pull towards what was said
    if (G.time >= b.wait && Math.abs(b.av.y) > 0.5) {
      b.av.y -= GRAV * G.grav * dt;
    }
    b.at.addScaledVector(b.av, dt);
    b.at.y = Math.max(b.at.y, R);
    if (b.p.distanceToSquared(b.at) > 120) {
      b.p.copy(b.at);
    } else {
      b.p.addScaledVector(b.av, dt);
      b.p.lerp(b.at, 1 - Math.exp(-dt * 12));
    }
    b.v.copy(b.av);
  }
  b.t.p.set(b.p.x, b.p.y - 1.35 * b.t.scale, b.p.z);
  m.position.copy(b.p);
  const s = Math.hypot(b.v.x, b.v.z);
  if (s > 0.1) {
    m.quaternion.premultiply(Q.setFromAxisAngle(C.set(b.v.z / s, 0, -b.v.x / s), (s * dt) / R));
  }
  const y = floor(b.p.x, b.p.z, b.p.y);
  // a hard bounce: it swells, dust flies and whoever is near feels it
  if (was < -9 && b.v.y > 2) {
    b.bump = 1;
    X.sound('prop_ball', b.p);
    G.fx?.ring?.(A.set(b.p.x, y + 0.15, b.p.z), 3 + Math.min(4, -was * 0.15), 0.4, '#fff6e6', true);
    G.fx?.shake?.(clamp(0.3 - G.cam.position.distanceTo(b.p) * 0.01, 0, 0.25));
  }
  m.userData.vy = b.v.y;
  b.bump = Math.max(0, b.bump - dt * 5);
  m.scale.setScalar(1 + Math.sin(b.bump * Math.PI) * 0.09);
  ring.position.set(b.p.x, y + 0.08, b.p.z);
  ring.scale.setScalar(1 + clamp((b.p.y - y - R) * 0.06, 0, 1));
  // fast ones leave a streak, the golden one always glitters
  const fast = b.v.lengthSq() > 300;
  if (dt > 0 && (fast || b.i) && (b.trail -= dt) <= 0) {
    b.trail = fast ? 0.04 : 0.2;
    A.copy(b.p);
    if (!fast) {
      A.add(B.set(rr(-R, R), rr(0, R), rr(-R, R)));
    }
    G.fx?.puff?.({
      p: A.clone(),
      s: fast ? 0.8 : 0.25,
      grow: 0.1,
      c: b.i ? '#ffcb1f' : '#fff6e6',
      c2: b.i ? '#ff9a1f' : '#b9a9d6',
      op: 0.7,
      life: 0.35,
    });
  }
}
// everybody near a goal that goes off is thrown away from it
function blowAway(at) {
  for (const p of G.players.values()) {
    if (!p.alive || !G.mine(p)) {
      continue;
    }
    const dx = p.p.x - at.x,
      dz = p.p.z - at.z,
      d = Math.hypot(dx, dz) || 1;
    if (d > 22) {
      continue;
    }
    const f = 30 * (1 - d / 26),
      v = V((dx / d) * f, 7 + f * 0.35, (dz / d) * f);
    if (p.id == G.me && G.player?.knock) {
      G.player.knock(v);
    } else {
      p.v.add(v);
      p.ground = false;
    }
  }
}
function cheers(dt) {
  for (const b of S.balls) {
    if (b.into < 0 || (b.trail -= dt) > 0 || G.time > b.cheer) {
      continue;
    }
    b.trail = 0.28;
    const g = goals[b.into],
      l = rr(-WIDE / 2, WIDE / 2),
      at = V(g.x - g.nz * l, g.y + rr(2, HIGH + 2), g.z + g.nx * l);
    G.fx?.confetti?.(at, 22);
    bang(at, rr(1.5, 2.6), X.TEAMC[1 - b.into]);
  }
}
function clear() {
  if (!S) {
    return;
  }
  for (const b of S.balls) {
    b.t.alive = false;
    const i = G.extra.indexOf(b.t);
    if (i >= 0) {
      G.extra.splice(i, 1);
    }
  }
}

export default {
  plain: false,
  delay: 2,
  asks: ['bpush'],
  start(x) {
    X = x;
    S = { balls: [makeBall(0), makeBall(1)], ot: false };
    for (const b of S.balls) {
      G.extra.push(b.t);
    }
    want.clear();
    goals = place();
    makeRoom();
    mid = middle();
    const b = S.balls[0];
    b.on = true;
    b.p.copy(mid).y += 6;
    b.at.copy(b.p);
    b.mark.copy(b.p);
    b.wait = G.time + 3;
    b.still = b.wait;
    build();
    const t = X.team(G.self());
    X.say('Monke ball', t < 0 ? 'Blast the ball in' : 'Blast it into ' + X.TEAMN[1 - t]);
    if (!hooked) {
      hooked = true;
      G.on('slam', onSlam);
    }
  },
  stop() {
    drop();
    clear();
    E?.box.remove();
    E = X = S = null;
    sign?.remove();
    sign = null;
    goals = [];
    want.clear();
  },
  update(dt) {
    if (!S || !goals.length) {
      return;
    }
    if (dt > 0 && G.phase == 'play') {
      if (X.host) {
        run(dt);
      } else {
        flush(dt);
      }
      cheers(dt);
    }
    if (S) {
      for (const b of S.balls) {
        look(b, dt);
      }
    }
  },
  // everybody starts in front of the goal they look after
  respawn(p) {
    const t = X.team(p),
      g = goals[t];
    if (!g) {
      return;
    }
    for (let i = 0; i < 30; i++) {
      const l = rr(-9, 9),
        d = rr(3, 9 + i * 0.4),
        x = g.x - g.nz * l + g.nx * d,
        z = g.z + g.nx * l + g.nz * d;
      const at = V(x, floor(x, z, g.y + 2 + i * 0.5) + 0.02, z);
      if (G.world.free(at) && (!S || at.distanceTo(S.balls[0].p) > R + 2)) {
        return { p: at, yaw: Math.atan2(-g.nx, -g.nz) };
      }
    }
  },
  // nobody walks through it
  move(p, v, dt) {
    if (!S || !p.alive) {
      return;
    }
    const s = p.scale || 1;
    for (const b of S.balls) {
      if (!b.on || b.into >= 0) {
        continue;
      }
      const y = clamp(b.p.y, p.p.y + 0.5 * s, p.p.y + 2.3 * s),
        dx = p.p.x - b.p.x,
        dy = y - b.p.y,
        dz = p.p.z - b.p.z,
        l = Math.hypot(dx, dy, dz) || 1,
        over = R + 0.6 * s - l;
      if (over <= 0) {
        continue;
      }
      const nx = dx / l,
        nz = dz / l,
        into = v.x * nx + v.z * nz;
      if (into < 0) {
        v.x -= nx * into;
        v.z -= nz * into;
      }
      v.x += nx * over * 60 * dt;
      v.z += nz * over * 60 * dt;
    }
  },
  over(last) {
    if (!X || !S) {
      return last ? { win: [] } : null;
    }
    const [a, b] = X.score,
      team = Math.sign(a - b) ? +(b > a) : -1;
    if (S.balls.some((q) => q.into >= 0 && G.time < q.cheer)) {
      return null;
    }
    if (!last && !decided()) {
      return null;
    }
    if (team < 0 && !S.ot) {
      X.send('bover', { n: Math.round((G.time + OVERTIME) * 10) });
      for (const q of S.balls) {
        if (q.on) {
          kickoff(q, !q.i);
        }
      }
      return null;
    }
    return team < 0 ? { win: [], team } : { win: X.teams[team].map((p) => p.id), team };
  },
  bot: botWant,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      g: goals.map((g) => [g.x, g.y, g.z, g.nx, g.nz]),
      m: arr(mid),
      ot: S.ot,
      b: S.balls.map((q) => ({
        on: q.on,
        p: arr(q.p),
        v: arr(q.v),
        wait: q.wait,
        cheer: q.cheer,
        into: q.into,
        last: q.last,
      })),
    };
  },
  restore(s) {
    if (!S || !s) {
      return;
    }
    if (Array.isArray(s.g) && s.g.length == 2 && s.g.every((g) => Array.isArray(g) && g.length == 5 && g.every(num))) {
      goals = s.g.map(([x, y, z, nx, nz]) => ({ x, y, z, nx, nz }));
      makeRoom();
      build();
    }
    if (is3(s.m)) {
      mid.fromArray(s.m);
    }
    S.ot = s.ot === true;
    S.balls.forEach((q, i) => {
      const o = s.b?.[i];
      if (!o) {
        return;
      }
      q.on = o.on === true;
      if (is3(o.p)) {
        q.p.fromArray(o.p);
        q.at.copy(q.p);
        q.mark.copy(q.p);
      }
      if (is3(o.v)) {
        q.v.fromArray(o.v).clampLength(0, MOST);
        q.av.copy(q.v);
      }
      q.wait = num(o.wait) ? o.wait : 0;
      q.cheer = num(o.cheer) ? o.cheer : 0;
      q.into = o.into === 0 || o.into === 1 ? o.into : -1;
      q.last = typeof o.last === 'string' ? o.last : null;
      q.still = G.time;
    });
  },
  on: {
    bat(d, from) {
      const b = S?.balls[d.i];
      if (!b || X.host || !fromHost(from) || !is3(d.p) || !is3(d.v)) {
        return;
      }
      b.at.fromArray(d.p);
      b.av.fromArray(d.v).clampLength(0, MOST);
    },
    bpush(d, from) {
      const b = S?.balls[d.i],
        p = G.players.get(d.a);
      if (!b || !p || p.owner !== from || !is3(d.v) || !live(b)) {
        return;
      }
      C.fromArray(d.v).clampLength(0, 30);
      shove(b, C.x, C.y, C.z, p.id);
      b.hop = 0;
    },
    bgoal(d, from) {
      const g = goals[d.i],
        b = S?.balls[d.v?.[0]];
      if (!g || !b || !fromHost(from) || !is3(d.p)) {
        return;
      }
      const team = 1 - d.i,
        who = G.players.get(d.a),
        own = who && X.team(who) != team;
      b.into = d.i;
      b.cheer = (d.n || 0) / 10;
      b.v.set(0, 0, 0);
      b.t.alive = false;
      const at = V().fromArray(d.p);
      bang(at, 9, X.TEAMC[team]);
      blowAway(at);
      const mt = X.team(G.self()),
        mineOrTheirs = mt == team ? 'Your team scores' : 'They score';
      const title = mt < 0 ? X.TEAMN[team] + ' scores' : mineOrTheirs;
      const scorer = who ? who.name : '';
      const by = own ? 'Own goal by ' + who.name : scorer;
      X.say(title, d.v[1] > 1 ? 'Gold counts 2' + (by ? ', ' + by : '') : by);
      X.sound('win');
      X.sound('boom', at);
      G.fx?.shake?.(0.8);
      G.fx?.flash?.(X.TEAMC[team], 0.35);
      for (const l of [-WIDE / 2, 0, WIDE / 2]) {
        const q = V(g.x - g.nz * l, g.y + HIGH, g.z + g.nx * l);
        G.fx?.confetti?.(q, 40);
        G.fx?.ring?.(q, 5, 0.6, '#ffcb1f', 0);
      }
    },
    bgold(d, from) {
      if (!S || !fromHost(from) || S.balls[1].on) {
        return;
      }
      S.balls[1].on = true;
      X.say('Golden ball', 'Worth 2');
      X.sound('crown');
    },
    bover(d, from) {
      if (!S || !fromHost(from) || !d.n) {
        return;
      }
      S.ot = true;
      G.endsAt = d.n / 10;
      X.say('Overtime', 'Next goal wins');
      X.sound('siren');
    },
    bkick(d, from) {
      const b = S?.balls[d.i];
      if (!b || !fromHost(from) || !is3(d.p)) {
        return;
      }
      b.on = true;
      b.p.fromArray(d.p).y += 7;
      b.at.copy(b.p);
      b.mark.copy(b.p);
      b.v.set(0, 0, 0);
      b.av.set(0, 0, 0);
      b.push.set(0, 0, 0);
      b.into = -1;
      b.last = null;
      b.hop = 0;
      b.wait = (d.n || 0) / 10;
      b.still = b.wait;
      X.sound('whistle');
      G.fx?.ring?.(A.fromArray(d.p), 5, 0.6, b.i ? '#ffcb1f' : '#fff6e6', true);
      if (d.k == 'all') {
        for (const p of G.players.values()) {
          if (G.mine(p) && !p.dummy) {
            G.rules.respawn(p);
          }
        }
      }
    },
  },
};
