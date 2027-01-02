// Things on a map that react the way you expect: m.props = [{ k, x, y, z, yaw?, c? }], y is the floor it stands on.
// Whatever hurts, breaks or gives something is the host's call: it says 'prop' {i, e, by, s, p, d}, a client that hit
// one says 'phit'. Light things (trash, cone, ball) and everything that only looks are worked out on each screen.
import * as THREE from 'three';
import { G, V, arr, vec, clamp, rr, rng } from '../core.ts';
import { Many, water, material } from './props.look.ts';

// w, h: size. r: how wide it is for bodies and shots, none for light things
export const KINDS = {
  pump: { w: 1.2, h: 2.4, r: 0.55 },
  gas: { w: 0.9, h: 1.3, r: 0.42 },
  barrel: { w: 1.1, h: 1.5, r: 0.55 },
  tire: { w: 1.6, h: 1.1, r: 0.8 },
  hydrant: { w: 0.8, h: 1.2, r: 0.34 },
  vend: { w: 1.4, h: 2.6, r: 0.68 },
  trash: { w: 1, h: 1.3 },
  cone: { w: 0.7, h: 0.9 },
  ball: { w: 1.4, h: 1.4 },
  glass: { w: 0.5, h: 0.5, r: 0.24 },
  bell: { w: 1, h: 1, r: 0.45 },
};
// what an explosion does: reach, harm at the middle, push, seconds from set off to bang
const BANG = {
  pump: { r: 5.5, dmg: 115, knock: 22, fuse: 1 },
  barrel: { r: 4.4, dmg: 95, knock: 17, fuse: 0.22 },
  gas: { r: 3.8, dmg: 80, knock: 16, fuse: 1.5 },
};
const BACK = 0,
  LIT = 1,
  BURST = 2,
  SHAKE = 3; // e of 'prop'
const RETURN = 40,
  CLEAR = 6,
  SPOUT = 12,
  TOUGH = 60,
  ZOMBIE = 2.5;

let root = null,
  mat = null,
  M = null,
  wet = null,
  wheels = null,
  cans = null,
  checkT = 0,
  clunkT = 0;
const list = [],
  shapes = [],
  rolling = [],
  flying = [],
  feet = new Map();
const X = new THREE.Matrix4(),
  Y = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  R = new THREE.Quaternion(),
  E = new THREE.Euler();
const A = V(),
  B = V(),
  C = V(),
  UP = V(0, 1, 0),
  ONE = V(1, 1, 1),
  S = V();

const light = (q) => !q.K.r;
/** what kind a hit thing is, for its sound */
export const kindAt = (hit): string => list[hit?.post?.prop]?.k || '';
const centre = (q, out = V()) => out.set(q.x, q.y + q.K.h / 2, q.z);
const play = (n, p, o?) => G.audio?.play?.(n, { p, ...o });
const fromHost = (from) => from === G.me || G.net?.hostId == null || !!G.net.rules?.(from);
const runs = () => G.isHost && !G.net?.settling;

// ---------- the map ----------
// solid ones are round posts of the map, so everybody bumps into them and shots stop there
function stand(q, on) {
  if (!M || light(q)) {
    return;
  }
  if (on && !q.post) {
    M.posts.push((q.post = { x: q.x, z: q.z, r: q.K.r, y: q.y, h: q.y + q.K.h, prop: q.i }));
  } else if (!on && q.post) {
    const i = M.posts.indexOf(q.post);
    if (i >= 0) {
      M.posts.splice(i, 1);
    }
    q.post = null;
  }
}
function wipe() {
  for (const q of list) {
    stand(q, false);
  }
  for (const s of shapes) {
    s.drop();
  }
  wet?.drop();
  wet = wheels = cans = null;
  list.length = shapes.length = rolling.length = flying.length = 0;
  feet.clear();
}
// the world says which map is in use
export function use(m) {
  wipe();
  M = m;
  M.posts = M.posts.filter((p) => p.prop == null);
  const sets = new Map(),
    num = Number.isFinite;
  for (const d of (m.props || []).slice(0, 255)) {
    if (!d || !Object.hasOwn(KINDS, d.k) || !num(d.x) || !num(d.z)) {
      continue;
    }
    const K = KINDS[d.k],
      y = num(d.y) ? d.y : 0;
    const q = {
      i: list.length,
      k: d.k,
      K,
      x: d.x,
      y,
      z: d.z,
      yaw: d.yaw || 0,
      c: typeof d.c === 'string' ? d.c : '',
      post: null,
    };
    const key = d.k + '|' + q.c;
    (sets.get(key) || sets.set(key, []).get(key)).push(q);
    list.push(q);
  }
  if (!list.length) {
    return;
  }
  const make = (kind, c, n) => {
    const s = new Many(root, kind, c, n, mat);
    shapes.push(s);
    return s;
  };
  let hydrants = 0,
    tires = 0,
    vends = 0;
  for (const all of sets.values()) {
    const { k, c } = all[0],
      full = make(k, c, all.length),
      stump = k == 'pump' || k == 'barrel' || k == 'hydrant' ? make(k + 'Stump', c, all.length) : null;
    all.forEach((q, at) => {
      q.mesh = full;
      q.stump = stump;
      q.at = at;
    });
    if (k == 'hydrant') {
      all.forEach((q) => {
        q.spout = hydrants++;
      });
    }
    if (k == 'tire') {
      tires += all.length;
    }
    if (k == 'vend') {
      vends += all.length;
    }
  }
  if (hydrants) {
    wet = water(root, hydrants);
  }
  if (tires) {
    wheels = { mesh: make('wheel', '', 12), next: 0 };
  }
  if (vends) {
    cans = { mesh: make('can', '', 24), next: 0 };
    for (let i = 0; i < 24; i++) {
      cans.mesh.tint(i, ['#4be1ff', '#ffcb1f', '#35c46a', '#ee2f78'][i % 4]);
    }
  }
  for (const q of list) {
    fresh(q);
  }
}
// as it was: everything stands again
function fresh(q) {
  q.s = 0;
  q.t = -99;
  q.by = null;
  q.n = 0;
  q.hp = TOUGH;
  q.last = -9;
  q.shake = q.squash = q.sv = 0;
  q.path = null;
  if (light(q)) {
    q.o = {
      p: V(q.x, q.y, q.z),
      v: V(),
      q: new THREE.Quaternion().setFromAxisAngle(UP, q.yaw),
      spin: V(),
      awake: false,
      moved: -99,
    };
  }
  q.mesh.tint(q.at, '#ffffff');
  stand(q, true);
  draw(q);
}
function all() {
  for (const q of list) {
    fresh(q);
  }
  rolling.length = flying.length = 0;
  for (let i = 0; i < 12; i++) {
    wheels?.mesh.hide(i);
  }
  for (let i = 0; i < 24; i++) {
    cans?.mesh.hide(i);
  }
  for (const q of list) {
    if (q.k == 'hydrant') {
      wet.set(q.spout, null);
    }
  }
}

// ---------- drawing ----------
// at p, turned, squashed, about a point `mid` above the floor
function pose(p, turn, mid, sx = 1, sy = 1, sz = sx) {
  X.compose(A.set(p.x, p.y + mid, p.z), turn, S.set(sx, sy, sz));
  return X.multiply(Y.makeTranslation(0, -mid, 0));
}
function draw(q) {
  if (light(q)) {
    return q.mesh.set(q.at, pose(q.o.p, q.o.q, q.K.h / 2));
  }
  const t = G.time,
    gone = q.s == BURST;
  q.stump?.hide(q.at);
  if (gone && q.stump) {
    q.mesh.hide(q.at);
    return q.stump.set(q.at, pose(B.set(q.x, q.y, q.z), Q.setFromAxisAngle(UP, q.yaw), 0));
  }
  if (gone && q.k != 'vend') {
    return q.mesh.hide(q.at);
  }
  const w = q.shake,
    lit = q.s == LIT ? 1 : 0,
    beat = lit ? Math.abs(Math.sin((t - q.t) * (12 + (t - q.t) * 16))) : 0;
  let tx = Math.sin(t * 31 + q.i) * w * 0.12,
    tz = Math.cos(t * 27 + q.i) * w * 0.12;
  if (q.k == 'bell') {
    tz = Math.sin(t * 9) * w * 0.5;
    tx = 0;
  }
  if (gone) {
    tz = 0.13;
    tx = -0.06;
    q.mesh.tint(q.at, '#6a6478');
  }
  R.setFromEuler(E.set(tx, q.yaw, tz, 'YXZ'));
  const sq = q.squash,
    wide = 1 + sq * 0.3 + beat * 0.12;
  q.mesh.set(q.at, pose(B.set(q.x, q.y, q.z), R, q.k == 'bell' ? 0.9 : 0, wide, 1 - sq + beat * 0.1));
}

// ---------- the host ----------
function say(q, e, by = null, more = {}) {
  G.send('prop', { i: q.i, e, by: by != null && G.players.has(by) ? by : null, s: (Math.random() * 1e9) | 0, ...more });
}
// how hard it was hit. blast: by an explosion, going the way of dir
function harm(q, dmg, by, blast = false, dir = null) {
  if (!runs() || q.s != 0 || light(q) || G.phase != 'play') {
    return;
  }
  const t = G.time,
    k = q.k;
  if (k == 'pump') {
    if ((q.hp -= blast ? TOUGH : Math.min(dmg, 25)) <= 0) {
      say(q, LIT, by);
    }
  } else if (k == 'gas') {
    say(q, LIT, by);
  } else if (k == 'barrel') {
    if (blast) {
      say(q, LIT, by);
    } else {
      burst(q, by);
    }
  } else if (k == 'tire') {
    if (blast) {
      burst(q, by, dir);
    }
  } else if (k == 'vend') {
    if (t - q.last < 0.6 && t >= q.last) {
      return;
    }
    q.last = t;
    if (q.n >= 2) {
      burst(q, by);
      G.powers?.drop?.(V(q.x + Math.sin(q.yaw) * 1.4, q.y, q.z + Math.cos(q.yaw) * 1.4));
    } else {
      say(q, SHAKE, by, { s: q.n + 1 });
    }
  } else if (k == 'bell') {
    if (t - q.last > 0.3 || t < q.last) {
      say(q, SHAKE, by);
    }
  } else {
    burst(q, by);
  } // hydrant, glass
}
function burst(q, by, dir = null) {
  const p = q.path ? q.path[q.path.length - 1] : centre(q);
  say(q, BURST, by, { p: arr(p), ...(dir && { d: arr(dir) }) });
}
// a bang sets off what is near
function chain(at, r, by) {
  for (const o of list) {
    if (o.s != 0 || light(o)) {
      continue;
    }
    centre(o, C).sub(at);
    const l = C.length();
    if (l > r + o.K.w / 2) {
      continue;
    }
    harm(o, 99, by, true, V(C.x, 0, C.z).normalize());
  }
}
function lead() {
  const t = G.time;
  for (const q of list) {
    if (q.s == LIT && t - q.t >= BANG[q.k].fuse) {
      burst(q, q.by);
    } else if (q.s == BURST && t - q.t > RETURN && free(q)) {
      say(q, BACK);
    }
  }
}
function free(q) {
  for (const p of G.targets()) {
    if (p.alive && Math.hypot(p.p.x - q.x, p.p.y - q.y, p.p.z - q.z) < CLEAR) {
      return false;
    }
  }
  return true;
}

// ---------- what everybody does ----------
function onProp(d, from) {
  const q = list[d.i];
  if (!q || !fromHost(from) || light(q)) {
    return;
  }
  if (d.e == BACK) {
    if (!q.s) {
      return;
    }
    fresh(q);
    q.squash = -0.25;
    for (let i = 5; i--;) {
      G.fx?.puff?.({
        p: V(q.x + rr(-0.6, 0.6), q.y + rr(0.1, q.K.h), q.z + rr(-0.6, 0.6)),
        s: 0.25,
        grow: 0.08,
        c: '#ffffff',
        c2: '#c8f2ff',
        life: 0.35,
      });
    }
    return;
  }
  if (q.s == BURST) {
    return;
  }
  const at = centre(q);
  q.by = d.by ?? null;
  if (d.e == LIT) {
    if (q.s == LIT || !BANG[q.k]) {
      return;
    }
    q.s = LIT;
    q.t = G.time;
    if (q.k == 'gas') {
      stand(q, false);
      q.path = route(q, d.s | 0);
      play('prop_gas', at);
    } else if (q.k == 'pump') {
      play('prop_hiss', at);
    }
    return;
  }
  if (d.e == SHAKE) {
    q.shake = 1;
    q.last = G.time;
    if (q.k == 'vend') {
      q.n = d.s | 0;
      play('prop_rattle', at);
      for (let i = 3; i--;) {
        can(q);
      }
      // how far along, for whoever is shooting it
      if (q.by === G.me) {
        G.fx?.pop?.(q.n + ' of 3', V(q.x, q.y + q.K.h + 0.4, q.z), 28, '#ffcb1f', true);
      }
    } else if (q.k == 'bell') {
      play('prop_bell', at);
      G.fx?.ring?.(at, 2.4, 0.35, '#ffe27a', 0);
    }
    return;
  }
  const p = d.p ? vec(d.p) : at;
  q.s = BURST;
  q.t = G.time;
  q.shake = 0;
  stand(q, false);
  if (BANG[q.k]) {
    bang(q, p, d.s | 0);
  } else if (q.k == 'tire') {
    const dir = d.d ? vec(d.d) : V(0, 0, 1);
    for (let i = 0; i < 3; i++) {
      roll(q, i, dir);
    }
    play('prop_tire', at);
  } else if (q.k == 'hydrant') {
    play('prop_water', at);
    for (let i = 10; i--;) {
      G.fx?.cube?.({
        p: at,
        v: V(rr(-6, 6), rr(5, 13), rr(-6, 6)),
        s: rr(0.1, 0.25),
        c: i % 3 ? '#4be1ff' : '#ffb01f',
        life: rr(0.6, 1.1),
        g: 20,
        fl: q.y,
      });
    }
  } else if (q.k == 'vend') {
    play('prop_break', at);
    for (let i = 8; i--;) {
      can(q);
    }
    G.fx?.confetti?.(at, 24);
  } else if (q.k == 'glass') {
    play('prop_glass', at);
    for (let i = 14; i--;) {
      G.fx?.spark?.({
        p: at,
        v: V(rr(-7, 7), rr(-3, 7), rr(-7, 7)),
        c: i % 2 ? '#8dffb0' : '#ffffff',
        s: rr(0.5, 1.1),
        line: 0.8,
        life: rr(0.15, 0.45),
        g: 16,
      });
    }
  }
  draw(q);
}
// every page works the harm out for the players it runs, as when a car blows up. The host also does zombies and cars
function bang(q, p, seed) {
  const T = BANG[q.k],
    by = G.players.has(q.by) ? q.by : null,
    zombie = G.mode == 'zombie';
  play('prop_' + q.k, p);
  G.fx?.explode?.(p, T.r * 0.85);
  G.fx?.blast?.(p, T.r * 0.85);
  const n = G.world.blast(p, T.r * (q.k == 'pump' ? 0.65 : 0.5), seed);
  if (n && by) {
    G.rules?.smashed?.(by, n);
  }
  if (q.k == 'pump') {
    for (let i = 6; i--;) {
      G.fx?.smoke?.({
        p: V(q.x + rr(-0.4, 0.4), q.y + 0.5, q.z + rr(-0.4, 0.4)),
        v: V(0, rr(1, 2.5), 0),
        s: rr(0.3, 0.6),
        grow: 0.25,
        c: '#6d6478',
        c2: '#2a2233',
        op: 0.55,
        life: rr(1.2, 2.4),
      });
    }
  }
  push(p, T.r);
  if (G.mode != 'horror') {
    const hit = (t, mult) => {
      if (!t.alive) {
        return;
      }
      const s = t.scale || 1,
        y = clamp(p.y, t.p.y + 0.5 * s, t.p.y + 2.3 * s),
        g = Math.max(0, Math.hypot(p.x - t.p.x, p.y - y, p.z - t.p.z) - 0.66 * s);
      if (g > T.r) {
        return;
      }
      const k = 1 - (g / T.r) * 0.65,
        dir = V(t.p.x - p.x, t.p.y + 1.35 * s - p.y, t.p.z - p.z).normalize();
      dir.y = Math.max(dir.y, 0) + 0.45;
      G.rules?.hit?.(t, T.dmg * k * mult, { by, w: q.k, dir: dir.normalize(), knock: T.knock * (0.45 + 0.55 * k) });
    };
    // in Zombies it does nothing to friends, and throws only the one who did it
    for (const t of G.players.values()) {
      if (G.mine(t) && !G.vehicles?.of?.(t.id) && (!zombie || t.id === by)) {
        hit(t, t.id === by ? 0.5 : 1);
      }
    }
    if (zombie && runs()) {
      for (const z of [...G.zombies.list]) {
        hit(z, ZOMBIE);
      }
    }
    if (runs()) {
      for (const v of G.vehicles?.list || []) {
        if (!v.p || v.dead) {
          continue;
        }
        const g = Math.max(0, v.p.distanceTo(p) - (v.r || 1.4));
        if (g < T.r) {
          G.vehicles.hurt(v, T.dmg * (1 - (g / T.r) * 0.65), { by: null, w: q.k });
        }
      }
    }
  }
  chain(p, T.r, by);
}
// the wild way of a loose bottle, the same on every page: 30 places, one each twentieth of a second
function route(q, seed) {
  const f = rng(seed),
    p = centre(q),
    v = V(f() - 0.5, 1.6, f() - 0.5)
      .normalize()
      .multiplyScalar(13),
    out = [p.clone()];
  for (let i = 1; i <= 30; i++) {
    if (i % 4 == 0) {
      v.add(B.set(f() - 0.5, f() - 0.55, f() - 0.5).multiplyScalar(22)).setLength(14);
    }
    const l = v.length() * 0.05,
      h = G.world.ray(p, C.copy(v).normalize(), l + 0.4);
    if (h) {
      v.reflect(h.n);
      p.addScaledVector(h.n, 0.2);
    } else {
      p.addScaledVector(v, 0.05);
    }
    p.x = clamp(p.x, -G.world.bounds.x + 0.5, G.world.bounds.x - 0.5);
    p.z = clamp(p.z, -G.world.bounds.z + 0.5, G.world.bounds.z - 0.5);
    if (p.y < 0.4) {
      p.y = 0.4;
      v.y = Math.abs(v.y);
    }
    out.push(p.clone());
  }
  return out;
}
function fly(q, dt) {
  const k = clamp((G.time - q.t) / 0.05, 0, 29.99),
    i = k | 0,
    a = q.path[i],
    b = q.path[i + 1];
  B.lerpVectors(a, b, k - i);
  C.subVectors(b, a).normalize();
  R.setFromUnitVectors(UP, C);
  X.compose(B, R, ONE).multiply(Y.makeTranslation(0, -0.65, 0));
  q.mesh.set(q.at, X);
  if (dt > 0 && Math.random() < dt * 40) {
    A.copy(B).addScaledVector(C, -0.7);
    G.fx?.smoke?.({ p: A.clone(), s: 0.22, grow: 0.12, c: '#ffffff', c2: '#c9bfd8', op: 0.55, life: 0.5 });
    G.fx?.spark?.({ p: A.clone(), v: C.clone().multiplyScalar(-9), c: '#ffb01f', s: 1, line: 1, life: 0.15 });
  }
}
// about to go: sparks, flame and a growing shake
function flare(q, dt) {
  const u = clamp((G.time - q.t) / BANG[q.k].fuse, 0, 1);
  q.shake = 0.25 + u * 0.75;
  if (dt > 0 && Math.random() < dt * (18 + u * 40)) {
    const a = rr(0, 6.28),
      p = V(q.x + Math.cos(a) * q.K.r, q.y + rr(0.4, q.K.h), q.z + Math.sin(a) * q.K.r);
    G.fx?.puff?.({
      p,
      v: V(Math.cos(a) * 2, rr(1.5, 4), Math.sin(a) * 2),
      s: rr(0.12, 0.28),
      grow: 0.06,
      c: '#ffcb1f',
      c2: '#ff5a1f',
      heat: 1.4,
      life: rr(0.15, 0.35),
    });
  }
}

// ---------- loose things that only roll about ----------
function kick(q, vx, vy, vz, quiet?) {
  const o = q.o;
  o.v.x += vx;
  o.v.y = Math.max(o.v.y, vy);
  o.v.z += vz;
  o.v.clampLength(0, 24);
  o.spin.set(vz, rr(-2, 2), -vx).multiplyScalar(1 / (q.K.h * 0.6));
  o.awake = true;
  o.moved = G.time;
  if (!quiet && G.time - clunkT > 0.09) {
    clunkT = G.time;
    play(q.k == 'ball' ? 'prop_ball' : 'prop_clunk', o.p);
  }
}
// something that falls, bounces off floor and walls. Gives how fast it came down
function step(o, r, dt, bounce) {
  const W = G.world;
  let came = 0;
  o.v.y -= 24 * G.grav * dt;
  for (const a of ['x', 'z']) {
    const to = o.p[a] + o.v[a] * dt,
      edge = W.bounds[a] - r,
      ahead = to + Math.sign(o.v[a]) * r;
    if (Math.abs(to) > edge || W.solid(a == 'x' ? ahead : o.p.x, o.p.y + 0.35, a == 'z' ? ahead : o.p.z)) {
      o.v[a] *= -0.6;
    } else {
      o.p[a] = to;
    }
  }
  o.p.y += o.v.y * dt;
  const floor = W.float(o.p.x, o.p.z, o.p.y + 0.8);
  if (o.p.y <= floor) {
    o.p.y = floor;
    came = -o.v.y;
    o.v.y = came > 3 ? came * bounce : 0;
    const k = Math.exp(-(o.v.y ? 3 : 1.6 / bounce) * dt);
    o.v.x *= k;
    o.v.z *= k;
  }
  return came;
}
function loose(q, dt, about) {
  const o = q.o,
    r = q.K.w / 2;
  // whoever walks into it sends it off
  if (about) {
    for (const p of about) {
      if (!p.alive || p.move == 'ride') {
        continue;
      }
      const dx = o.p.x - p.p.x,
        dz = o.p.z - p.p.z,
        R2 = r + p.r * (p.scale || 1);
      if (dx * dx + dz * dz > R2 * R2 || o.p.y > p.p.y + 2.6 || o.p.y + q.K.h < p.p.y) {
        continue;
      }
      const l = Math.hypot(dx, dz) || 1,
        into = (p.v.x * dx + p.v.z * dz) / l - (o.v.x * dx + o.v.z * dz) / l;
      const s = Math.max(into, 0) * (q.k == 'ball' ? 1.3 : 0.9) + 2.5;
      o.p.x = p.p.x + (dx / l) * R2;
      o.p.z = p.p.z + (dz / l) * R2;
      kick(q, (dx / l) * s, q.k == 'ball' ? s * 0.35 : s * 0.2, (dz / l) * s, into < 3);
    }
  }
  if (!o.awake) {
    // back home when it has been gone long enough and nobody is near
    if (o.moved > -99 && (G.time - o.moved > RETURN || G.time < o.moved) && free(q)) {
      fresh(q);
    }
    return;
  }
  const came = step(o, r, dt, q.k == 'ball' ? 0.75 : 0.45);
  if (came > 7) {
    play(q.k == 'ball' ? 'prop_ball' : 'prop_clunk', o.p, { vol: 0.6 });
  }
  const sp = o.spin.length();
  if (sp > 0.01) {
    o.q.premultiply(Q.setFromAxisAngle(C.copy(o.spin).divideScalar(sp), sp * dt));
  }
  if (!o.v.y && came < 3) {
    if (q.k == 'ball') {
      o.spin.set(o.v.z, 0, -o.v.x).multiplyScalar(1 / r);
    } else {
      o.spin.multiplyScalar(Math.exp(-8 * dt));
      o.q.slerp(R.setFromAxisAngle(UP, q.yaw), 1 - Math.exp(-5 * dt));
    }
    if (o.v.lengthSq() < 0.04 && (q.k == 'ball' || o.q.angleTo(R.setFromAxisAngle(UP, q.yaw)) < 0.03)) {
      o.awake = false;
      o.v.set(0, 0, 0);
      o.spin.set(0, 0, 0);
    }
  }
  draw(q);
}
// a blast throws the light ones and shakes the others
function push(at, r) {
  for (const q of list) {
    const p = light(q) ? q.o.p : B.set(q.x, q.y, q.z),
      dx = p.x - at.x,
      dy = p.y + q.K.h / 2 - at.y,
      dz = p.z - at.z,
      l = Math.hypot(dx, dy, dz);
    if (l > r + 2) {
      continue;
    }
    if (!light(q)) {
      if (q.s == 0) {
        q.shake = Math.max(q.shake, 1 - l / (r + 2));
      }
      continue;
    }
    const s = (1 - l / (r + 2)) * 22,
      flat = Math.hypot(dx, dz) || 1;
    kick(q, (dx / flat) * s, s * 0.6 + 2, (dz / flat) * s, true);
  }
}
// a tyre off the stack
function roll(q, i, dir) {
  if (!wheels) {
    return;
  }
  const at = wheels.next++ % 12,
    a = Math.atan2(dir.x, dir.z) + (i - 1) * 0.7 + rr(-0.25, 0.25),
    s = rr(7, 12);
  const old = rolling.findIndex((w) => w.at == at);
  if (old >= 0) {
    rolling.splice(old, 1);
  }
  rolling.push({
    at,
    t: 0,
    turn: 0,
    a,
    p: V(q.x, q.y + 0.2 + i * 0.5, q.z),
    v: V(Math.sin(a) * s, 6 + i * 2.5, Math.cos(a) * s),
  });
}
function can(q) {
  if (!cans) {
    return;
  }
  const at = cans.next++ % 24,
    fx = Math.sin(q.yaw),
    fz = Math.cos(q.yaw),
    old = flying.findIndex((w) => w.at == at);
  if (old >= 0) {
    flying.splice(old, 1);
  }
  flying.push({
    at,
    t: 0,
    turn: rr(0, 6),
    a: rr(0, 6),
    p: V(q.x + fx * 0.6, q.y + 0.6, q.z + fz * 0.6),
    v: V(fx * rr(3, 7) + rr(-2, 2), rr(3, 8), fz * rr(3, 7) + rr(-2, 2)),
  });
}
// tyres and cans: fly, bounce, shrink away
function debris(L, mesh, r, lift, life, dt) {
  for (let i = L.length; i--;) {
    const w = L[i];
    w.t += dt;
    if (w.t > life) {
      mesh.hide(w.at);
      L.splice(i, 1);
      continue;
    }
    step(w, r, dt, 0.55);
    w.turn += (Math.hypot(w.v.x, w.v.z) * dt) / r;
    R.setFromEuler(E.set(w.turn, w.a, 0, 'YXZ'));
    const s = Math.min(1, (life - w.t) * 2);
    X.compose(B.set(w.p.x, w.p.y + lift, w.p.z), R, S.set(s, s, s));
    mesh.set(w.at, X);
  }
}

// ---------- hits ----------
// a bullet, a swing or a flying thing reached a solid one (src/world.ts chip, src/weapons/shots.ts). Only the
// shooter's page gets here. hit.o: where the ray came from, to tell which of my players it was
export function struck(hit, dmg = 10, by = null) {
  const q = list[hit?.post?.prop];
  if (!q || q.s != 0) {
    return;
  }
  if (by == null) {
    let best = 1e9;
    for (const p of G.players.values()) {
      if (!G.mine(p)) {
        continue;
      }
      const d = hit.o ? Math.hypot(p.p.x - hit.o.x, p.p.y + 2 - hit.o.y, p.p.z - hit.o.z) : 99;
      if (d < best) {
        best = d;
        by = p.id;
      }
    }
  }
  tell(q, dmg, by);
}
function tell(q, dmg, by) {
  q.shake = Math.max(q.shake, 0.6);
  if (G.isHost) {
    harm(q, dmg, by);
  } else if (by != null) {
    G.net?.broadcast('phit', { id: by, i: q.i, dmg: +clamp(dmg, 0, 400).toFixed(1) });
  }
}
function onHit(d, from) {
  const q = list[d.i],
    p = G.players.get(d.id);
  if (q && from !== G.me && p && p.owner === from) {
    harm(q, d.dmg, d.id);
  }
}
// every shot is seen on every page: loose things jump, tyres wobble. Flames, clubs and the like have no ray of
// their own that ends on a thing, so for those the shooter looks what is in front
function onShot(d) {
  if (!list.length || typeof d.x === 'string' || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  const D = G.weapons?.defs?.[d.w],
    p = G.players.get(d.id);
  if (!D || !p) {
    return;
  }
  const o = vec(d.o),
    dir = vec(d.d).normalize();
  if (!Number.isFinite(o.x + o.y + o.z + dir.x + dir.y + dir.z)) {
    return;
  }
  const range = Math.min(D.range || 30, 80),
    wall = G.world.ray(o, dir, range),
    max = wall ? wall.t : range;
  const short = !!D.melee || (D.speed == Infinity && range <= 16),
    wide = short ? 0.6 : 0.15;
  for (const q of list) {
    const at = light(q) ? C.copy(q.o.p) : C.set(q.x, q.y, q.z);
    at.y += q.K.h / 2;
    at.sub(o);
    const t = at.dot(dir),
      r = Math.max(q.K.w, q.K.h) / 2 + wide;
    if (t < 0 || t > max + q.K.w || at.lengthSq() - t * t > r * r) {
      continue;
    }
    if (light(q)) {
      kick(q, dir.x * 9, 4, dir.z * 9);
    } else if (q.k == 'tire' && q.s == 0) {
      q.shake = 1;
    }
  }
  if (!short || !G.mine(p)) {
    return;
  }
  let best = null,
    top = range + 0.6;
  for (const q of list) {
    if (light(q) || q.s != 0) {
      continue;
    }
    centre(q, A).sub(o);
    const l = A.length(),
      near = l - q.K.r;
    if (near >= top || A.dot(dir) < l * (near < 1 ? 0.3 : 0.8)) {
      continue;
    }
    A.divideScalar(l || 1);
    const w = G.world.ray(o, A, l);
    if (w && w.post !== q.post && w.t < near - 0.3) {
      continue;
    }
    best = q;
    top = near;
  }
  if (best) {
    tell(best, D.hit || 15, p.id);
  }
}
function onBoom(d) {
  if (!list.length || d.w == 'suck' || d.w == 'zsmash' || !Array.isArray(d.p) || !(d.r > 0)) {
    return;
  }
  const p = vec(d.p),
    r = Math.min(d.r, 12);
  push(p, r);
  chain(p, r * 0.9, d.by ?? null);
}

// ---------- bots ----------
// something about to go near p
export function danger(p) {
  for (const q of list) {
    if (q.s != LIT) {
      continue;
    }
    const at = q.path ? q.path[q.path.length - 1] : q;
    if (Math.hypot(at.x - p.x, at.z - p.z) < BANG[q.k].r + 1 && Math.abs(q.y - p.y) < 4) {
      return at;
    }
  }
  return null;
}
// a pump or barrel worth shooting: the foe stands next to it, I do not
export function bait(p, foe) {
  for (const q of list) {
    if (q.s != 0 || (q.k != 'pump' && q.k != 'barrel')) {
      continue;
    }
    if (
      Math.hypot(q.x - foe.p.x, q.z - foe.p.z) < 3.2 &&
      Math.abs(q.y - foe.p.y) < 2.5 &&
      Math.hypot(q.x - p.p.x, q.z - p.p.z) > BANG[q.k].r + 1.5
    ) {
      return centre(q);
    }
  }
  return null;
}

// ---------- late joiners ----------
function snapshot() {
  const l = [];
  for (const q of list) {
    if (!light(q) && (q.s || q.n)) {
      l.push([q.i, q.s, +(G.time - q.t).toFixed(2), q.n]);
    }
  }
  return l.length ? l : null;
}
function restore(l) {
  if (G.isHost || !Array.isArray(l)) {
    return;
  }
  for (const e of l) {
    if (!Array.isArray(e)) {
      continue;
    }
    const [i, s, age, n] = e,
      q = list[i];
    if (!q || light(q) || !Number.isFinite(age)) {
      continue;
    }
    q.n = clamp(n | 0, 0, 3);
    q.s = s == BURST || (s == LIT && BANG[q.k]) ? s : 0;
    q.t = G.time - clamp(age, 0, RETURN);
    // a bottle in flight is not drawn for a late one, its bang comes all the same
    stand(q, q.s == 0 || (q.s == LIT && q.k != 'gas'));
    if (q.s == LIT && q.k == 'gas') {
      q.mesh.hide(q.at);
    } else {
      draw(q);
    }
  }
}

// ---------- module: src/world.ts calls these ----------
export function init() {
  root = new THREE.Group();
  G.scene.add(root);
  mat = material();
  // a magnet drags the loose things in
  const tug = (at, r, dt) => {
    for (const q of list) {
      if (!light(q)) {
        continue;
      }
      const p = q.o.p,
        dx = at.x - p.x,
        dz = at.z - p.z,
        l = Math.hypot(dx, dz);
      if (l > r || l < 0.6 || Math.abs(p.y - at.y) > r) {
        continue;
      }
      const f = (34 * dt) / l;
      kick(q, dx * f, p.y < at.y + 0.8 ? 2 : 0, dz * f, true);
    }
  };
  G.props = {
    struck,
    danger,
    bait,
    snapshot,
    restore,
    tug,
    get list() {
      return list;
    },
  };
  G.on('prop', onProp);
  G.on('phit', onHit);
  G.on('shot', onShot);
  G.on('boom', onBoom);
  for (const e of ['duelround', 'hround', 'rematch']) {
    G.on(e, all);
  }
  G.on('renamed', ({ from, to }) => {
    for (const q of list) {
      if (q.by === from) {
        q.by = to;
      }
    }
  });
}
// tyres throw you up, water holds you up
function bodies(dt) {
  for (const p of G.players.values()) {
    const was = feet.get(p.id) ?? 0;
    feet.set(p.id, p.v.y);
    if (!p.alive || p.move == 'ride') {
      continue;
    }
    const mine = G.mine(p);
    for (const q of list) {
      if (q.k == 'tire' && q.s == 0) {
        if (
          was > -3 ||
          !p.ground ||
          Math.abs(p.p.y - q.y - q.K.h) > 0.4 ||
          Math.hypot(p.p.x - q.x, p.p.z - q.z) > q.K.r + 0.45
        ) {
          continue;
        }
        q.squash = clamp(-was / 50, 0.2, 0.42);
        q.shake = 0.5;
        play('prop_tire', p.p, p.id === G.me ? { own: true } : {});
        if (mine) {
          p.v.y = clamp(10 - was * 0.6, 14, 23);
          p.ground = false;
          p.fuel = 1;
          feet.set(p.id, p.v.y);
        }
      } else if (q.k == 'hydrant' && q.s == BURST && G.time - q.t < SPOUT) {
        if (Math.hypot(p.p.x - q.x, p.p.z - q.z) > 1.2 || p.p.y < q.y - 0.5 || p.p.y > q.y + 7) {
          continue;
        }
        if (mine) {
          p.v.y = Math.max(p.v.y, Math.min(p.v.y + 75 * dt, 10));
          p.ground = false;
          if (p.st.burn > G.time) {
            delete p.st.burn;
            G.send('status', { id: p.id, k: 'burn', t: 0 });
          }
        }
      }
    }
  }
  if (G.mode == 'zombie' && runs()) {
    for (const q of list) {
      if (q.k == 'hydrant' && q.s == BURST && G.time - q.t < SPOUT) {
        for (const z of G.zombies.list) {
          if (Math.hypot(z.p.x - q.x, z.p.z - q.z) < 1.3) {
            delete z.st.burn;
          }
        }
      }
    }
  }
  if (feet.size > 40) {
    for (const id of feet.keys()) {
      if (!G.players.has(id)) {
        feet.delete(id);
      }
    }
  }
}
function spout(q, dt) {
  const age = G.time - q.t;
  if (age >= SPOUT) {
    wet.set(q.spout, null);
    return;
  }
  const k = Math.min(1, age * 4) * Math.min(1, (SPOUT - age) * 0.8),
    w = 1 + Math.sin(G.time * 17) * 0.07;
  X.compose(
    A.set(q.x, q.y + 0.2, q.z),
    R.setFromAxisAngle(UP, G.time * 3),
    S.set(w * (0.4 + 0.6 * k), Math.max(0.01, k * (5.4 + Math.sin(G.time * 11) * 0.25)), w * (0.4 + 0.6 * k)),
  );
  wet.set(q.spout, X);
  if (dt > 0 && Math.random() < dt * 22) {
    G.fx?.cube?.({
      p: V(q.x, q.y + 0.2 + k * 5.4, q.z),
      v: V(rr(-4, 4), rr(0, 4), rr(-4, 4)),
      s: rr(0.08, 0.16),
      c: '#bff1ff',
      life: rr(0.5, 0.9),
      g: 18,
      fl: q.y,
    });
  }
}
/** Each frame: everything that moves or waits among the props. */
// only what the camera can see is drawn
export function cull(view, eye, far) {
  for (const s of shapes) {
    s.cull(view, eye, far);
  }
}
export function tick(dt) {
  if (!list.length) {
    return;
  }
  if (dt > 0) {
    bodies(dt);
    if (runs() && G.mode != 'menu' && G.phase == 'play' && (checkT += dt) > 0.05) {
      checkT = 0;
      lead();
    }
  }
  if (wet) {
    wet.mesh.visible = list.some((q) => q.k == 'hydrant' && q.s == BURST && G.time - q.t < SPOUT);
  }
  let about = null;
  for (const q of list) {
    if (light(q)) {
      // one list for all of them: G.targets() gives a walk that can only be done once
      about ||= dt > 0 ? [...G.targets()] : null;
      loose(q, dt, about);
      continue;
    }
    if (q.k == 'hydrant' && q.s == BURST) {
      spout(q, dt);
    }
    if (q.s == LIT) {
      if (q.k == 'gas') {
        if (q.path) {
          fly(q, dt);
        }
        continue;
      }
      flare(q, dt);
    }
    if (q.shake || q.squash) {
      draw(q);
      q.shake = q.shake > 0.02 ? q.shake * Math.exp(-dt * (q.k == 'bell' ? 1.2 : 5)) : 0;
      // springs back past its shape and settles
      if (dt > 0) {
        q.sv = (q.sv || 0) + (-q.squash * 220 - (q.sv || 0) * 9) * Math.min(dt, 0.033);
        q.squash += q.sv * Math.min(dt, 0.033);
        if (Math.abs(q.squash) < 0.004 && Math.abs(q.sv) < 0.05) {
          q.squash = q.sv = 0;
        }
      }
      if (!q.shake && !q.squash) {
        draw(q);
      }
    }
  }
  if (wheels) {
    debris(rolling, wheels.mesh, 0.6, 0.75, 4, dt);
  }
  if (cans) {
    debris(flying, cans.mesh, 0.16, 0.14, 3, dt);
  }
}
