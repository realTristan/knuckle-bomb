// What the zombies look like: loose sculpted parts (tools/zombies/, named in bodies/), one drawing for all parts of a sort,
// posed here from what each one is doing. Also their goo, dirt, rocks, the gates they come through, and when they are heard. Nothing here is known to the rules.
// Called by zombies.ts: init, update (every frame), clear. Reads the zombies and D, changes nothing of the rules.
// State: one instanced mesh per part (made once the models are there), a view per zombie (WeakMap), flying bits, gates.
// Careful: a part used by a body must be in NAMES (built from bodies/) or it is never drawn; counts are limited per mesh.
// Slow laptops: far and crowded zombies use the light models (see FAR, FULL, CLOSE).
import * as THREE from 'three';
import { V, clamp, lerp, rr, pick, skinOf, WEAPONS } from '../core.ts';
import * as Ends from '../skins/ends.ts';
import { toon, inkMat } from '../toon.ts';
import { KINDS } from './kinds.ts';
import { atOnce } from '../loading.ts';
import * as more from './look2.ts';
import { LOOKS, OWN } from './bodies/index.ts';

// past this many metres (as seen through an ordinary lens) the part with fewer triangles is drawn. So it is for all but the
// FULL nearest ones when it gets crowded, though never for one within CLOSE metres
// past NOINK metres they go without an outline
const PI = Math.PI,
  TAU = PI * 2,
  ZOMBIES = 48,
  GATES = 32,
  FAR = 20,
  FULL = 10,
  CLOSE = 15,
  NOINK = 35;
const VIEW = new THREE.Frustum(),
  BALL = new THREE.Sphere(),
  seen = [],
  order = [];
const A = V(),
  B = V(),
  S = V(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  K = new THREE.Color();
const ROOT = new THREE.Matrix4(),
  TORSO = new THREE.Matrix4(),
  HEAD = new THREE.Matrix4(),
  ARM = new THREE.Matrix4(),
  M = new THREE.Matrix4(),
  M2 = new THREE.Matrix4();

// how each kind is put together (how big it is comes from z.scale). tall: its height as sculpted, hip: where the legs hang,
// neck [up, forward], sh [out, up] of the shoulders. armL, armR, legR: a side that differs. on: what rides on the head
const walker = {
  tall: 2.9,
  body: 'a_body',
  skull: 'a_head',
  jaw: 'a_jaw',
  arm: 'a_arm',
  leg: 'a_leg',
  wide: [1, 1, 1],
  head: 1,
  neck: [1.02, 0.14],
  arms: [1, 1, 1],
  sh: [0.57, 0.9],
  hip: 0.95,
  legs: [1, 1, 1],
  tint: [1, 1, 1],
};
const full = (d) => ({ ...d, k: { ...walker, ...d.build } });
const STYLE = LOOKS.map((l) => ({ walker: full(l.walker), runner: full(l.runner), brute: full(l.brute) }));
const BUILD = Object.fromEntries(OWN.map((d) => [d.kind, full(d)]));
for (const k of ['walker', 'runner', 'brute']) {
  BUILD[k] = STYLE[0][k];
}

// odds of the three looks by wave
function mixOf(wave) {
  if (wave < 4) {
    return [1];
  }
  if (wave < 8) {
    return [0.65, 0.35];
  }
  return wave < 12 ? [0.4, 0.3, 0.3] : [1, 1, 1];
}
// which of the three looks: drawn from its number, so it is the same on every screen. Early waves are A, B joins from wave 4,
// C from wave 8, and later they are all mixed
function lookFor(z) {
  const wave = Z().wave,
    odds = mixOf(wave);
  let r = hash(z.n ?? z.seed % 997, 7.31) * odds.reduce((a, b) => a + b),
    i = 0;
  while (r > odds[i]) {
    r -= odds[i++];
  }
  return i;
}
// every mesh that can be asked for, by name without 'zombie_'
const NAMES = (() => {
  const all = new Set(['rock', 'goo']);
  for (const d of [...STYLE.flatMap((s) => Object.values(s)), ...OWN.map(full)]) {
    const k = d.k;
    for (const n of [
      k.body,
      k.skull,
      k.jaw,
      k.arm,
      k.armL,
      k.armR,
      k.leg,
      k.legR,
      ...(k.on || []),
      ...(d.parts || []),
    ]) {
      if (n) {
        all.add(n);
      }
    }
  }
  return [...all];
})();
// what a first wave is made of: the curtain fetches these, the rest follows by itself
atOnce.push((mode) => {
  if (mode != 'zombie') {
    return [];
  }
  for (const name of NAMES) {
    G.assets.want('zombie_' + name);
  }
  return Object.values(STYLE[0]).flatMap((d) => ['body', 'skull', 'jaw', 'arm', 'leg'].map((k) => 'zombie_' + d.k[k]));
});
const GOO = ['#8dff3c', '#c9ff5a', '#52c41a'],
  RED = ['#7a0f1d', '#520811'];

const mesh: Record<string, any> = {};
const flying = [];
let G,
  root,
  mat,
  lod = false,
  bare = false,
  farAt = FAR,
  unseen = false,
  ink,
  glowDisc,
  glowWall,
  bars,
  ready = false,
  spare,
  views = new WeakMap(),
  gates = [],
  rev;
const moans = [0, 0, 0];
let t = 0,
  moanT = 0,
  mist = 0,
  coming = 0,
  since = 0,
  tick = false,
  dying = -1,
  part = 0,
  seed = 0,
  floor = 0,
  map = null;
const HIT = V();

const Z = () => G.zombies.s;
const play = (name, o) => G.audio?.play?.(name, o);
const hash = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const wrap = (a) => a - TAU * Math.round(a / TAU);
const ease = (k) => k * k * (3 - 2 * k);
const find = (id) => G.zombies?.list.find((z) => z.id === id);
const vec = (p) => (Array.isArray(p) ? V(...p) : p);

// ---------- the drawings
function many(geo, m, n, shadow?) {
  const o: THREE.InstancedMesh & { ink?: any; lo?: any } = new THREE.InstancedMesh(geo, m, n);
  o.frustumCulled = false;
  o.count = 0;
  o.visible = false;
  o.castShadow = !!shadow;
  root.add(o);
  return o;
}
// one part, twice over: as sculpted and with fewer triangles for far away. Only what is in sight is drawn
function sculpt(name, n, m, line, order = 0) {
  const key = 'zombie_' + name.replace('~', ''),
    shadow = m === mat && /body|head|brute|pod/.test(name);
  const one = (geo, lines) => {
    const o = many(geo, m, n, shadow);
    // coloured from the start, so the material is never built a second time
    o.setColorAt(0, K.set('#fff'));
    o.renderOrder = order;
    if (line) {
      o.ink = many(lines, line, n);
      o.ink.instanceMatrix = o.instanceMatrix;
      o.ink.renderOrder = order && order + 1;
    }
    return o;
  };
  const o = one(G.assets.geo[key], G.assets.ink[key]),
    far = G.assets.light(key);
  o.lo = far && far[0] !== G.assets.geo[key] ? one(far[0], far[1]) : null;
  mesh[name] = o;
}
function put(o, m, c) {
  if (o.count >= o.instanceMatrix.count) {
    return;
  }
  o.setMatrixAt(o.count, m);
  if (c) {
    o.setColorAt(o.count, c);
  }
  o.count++;
  // the nearest are drawn first, so the outlines simply stop where the far ones begin
  if (!bare) {
    o.lined = o.count;
  }
}
function done(o) {
  o.visible = o.count > 0;
  o.instanceMatrix.needsUpdate = true;
  if (o.instanceColor) {
    o.instanceColor.needsUpdate = true;
  }
  if (o.ink) {
    o.ink.count = o.lined;
    o.ink.visible = o.lined > 0;
  }
}
// out = parent, then moved, turned (yaw first) and sized
function joint(out, parent, x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx) {
  M2.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
  return out.multiplyMatrices(parent, M2);
}
// one part of the zombie at hand. A dead one comes apart: every part flies its own way, bounces and shrinks to nothing
function piece(name, m) {
  part++;
  if (unseen) {
    return;
  }
  const o = (lod && mesh[name].lo) || mesh[name];
  if (dying < 0) {
    return put(o, m, K);
  }
  m.decompose(B, Q2, S);
  const a = hash(seed, part) * TAU,
    out = 1 + hash(part, seed) * 2.5,
    far = Math.min(dying, 0.9);
  let y = B.y,
    v = 2 + hash(seed + 5, part) * 5,
    left = dying;
  const ground = floor + 0.18;
  for (let i = 0; i < 3 && left > 0; i++) {
    const hit = (v + Math.sqrt(v * v + 36 * Math.max(0, y - ground))) / 18;
    if (left < hit) {
      y += v * left - 9 * left * left;
      left = 0;
      break;
    }
    left -= hit;
    v = (18 * hit - v) * 0.4;
    y = ground;
  }
  B.x += (Math.cos(a) * out + HIT.x * 3) * far;
  B.z += (Math.sin(a) * out + HIT.z * 3) * far;
  B.y = left > 0 ? ground : y;
  Q2.premultiply(
    Q.setFromAxisAngle(
      A.set(Math.sin(a), hash(part, 3) - 0.5, -Math.cos(a)).normalize(),
      Math.min(dying, 0.75) * (4 + out * 2),
    ),
  );
  S.multiplyScalar(clamp((1.6 - dying) / 0.45, 0, 1));
  put(o, M2.compose(B, Q2, S), K);
}
// a part that has come off a zombie still up, falling the same way. age: seconds since it did
function drop(name, m, age) {
  const was = dying;
  dying = age;
  piece(name, m);
  dying = was;
}

// ---------- one zombie
// how far off it seems, through the lens of the moment
const apart = (z) => (z.p.distanceTo(G.cam.position) * Math.tan((G.cam.fov * PI) / 360)) / 0.7;
const P = { y: 0, lean: 0, twist: 0, roll: 0, hx: 0, hy: 0, hz: 0, jaw: 0, aL: 0, aR: 0, oL: 0, oR: 0, lL: 0, lR: 0 };
function look(z, dt) {
  let v = views.get(z);
  if (!v) {
    views.set(
      z,
      (v = { x: z.p.x, z: z.p.z, speed: 0, ph: (z.seed % 100) / 16, hy: 0, act: '', actT: 0, flinch: -9, hp: z.hp }),
    );
  }
  const d = Math.hypot(z.p.x - v.x, z.p.z - v.z);
  v.x = z.p.x;
  v.z = z.p.z;
  if (dt > 0) {
    v.speed += (Math.min(12, d / dt) - v.speed) * Math.min(1, dt * 8);
  }
  if (v.act != z.act || v.actT != z.actT) {
    began(z, v);
  }
  // hits by others reach a client only as less health
  if (z.hp < v.hp) {
    v.flinch = G.time;
  }
  v.hp = z.hp;
  return v;
}
function began(z, v) {
  v.act = z.act;
  v.actT = z.actT;
  if (G.time - z.actT > 0.5) {
    return;
  }
  if (z.act == 'swing' && z.k != 'spitter' && z.k != 'popper') {
    play('zombie_swing', { p: z.p });
  } else if (z.act == 'run' && hash(z.seed, z.actT) < 0.5) {
    play('zombie_run', { p: z.p });
  }
}
// who it looks at: the nearest player still there
function stare(z) {
  let best = null,
    d = 900;
  for (const p of G.players.values()) {
    const q = p.alive && !p.dummy ? p.p.distanceToSquared(z.p) : d;
    if (q < d) {
      d = q;
      best = p;
    }
  }
  return best ? clamp(wrap(Math.atan2(best.p.x - z.p.x, best.p.z - z.p.z) - z.yaw - PI), -1.15, 1.15) : 0;
}
function pose(z, v, now, dt, d) {
  const s = z.seed % 997,
    at = now - z.actT,
    ph = v.ph,
    odd = hash(s, 1) < 0.5 ? 1 : -1,
    sway = Math.sin(t * 1.7 + s);
  P.y = 0;
  P.lean = 0.14;
  P.twist = 0;
  P.roll = sway * 0.04;
  P.hx = -0.08;
  P.hz = odd * 0.13 + sway * 0.06;
  P.jaw = 0.12 + Math.max(0, Math.sin(t * 2.3 + s)) * 0.16;
  P.aL = -0.2 + sway * 0.12;
  P.aR = -0.45 - sway * 0.1;
  P.oL = 0.12;
  P.oR = -0.12;
  P.lL = P.lR = 0;
  if (odd < 0) {
    [P.aL, P.aR] = [P.aR, P.aL];
  }
  const walk = Math.min(1, v.speed / 2),
    step = Math.sin(ph);
  if (z.act == 'run') {
    P.lean = 0.55;
    P.hx = -0.45;
    P.jaw = 0.5;
    P.lL = step * 0.95;
    P.lR = -step * 0.95;
    P.aL = -1.25 - step * 0.7;
    P.aR = -1.25 + step * 0.7;
    P.twist = step * 0.16;
    P.y = Math.abs(Math.cos(ph)) * 0.14;
  } else if (z.act == 'climb') {
    const c = Math.sin(t * 9 + s);
    P.lean = 0.22;
    P.hx = -0.5;
    P.aL = -2.65 + c * 0.5;
    P.aR = -2.65 - c * 0.5;
    P.lL = -0.6 + c * 0.6;
    P.lR = -0.6 - c * 0.6;
    P.roll = c * 0.1;
  } else {
    // one leg is lame: it steps short and the body drops onto it
    const lame = odd > 0 ? 1 : 0.5,
      other = odd > 0 ? 0.5 : 1;
    P.lL = step * 0.62 * lame * walk;
    P.lR = -step * 0.62 * other * walk;
    P.roll += step * 0.14 * walk;
    P.twist = step * 0.1 * walk;
    P.y = (Math.abs(Math.cos(ph)) * 0.08 - Math.max(0, step * odd) * 0.07) * walk;
    P.aL -= step * 0.24 * walk;
    P.aR += step * 0.24 * walk;
  }
  if (z.act == 'swing') {
    // both arms up, then down hard. The spitter only leans back and blows up, the popper shakes
    const k = at / KINDS[z.k].swing,
      up = ease(clamp(k / 0.4, 0, 1)),
      down = clamp((k - 0.42) / 0.13, 0, 1),
      back = ease(clamp((k - 0.7) / 0.3, 0, 1));
    if (z.k == 'spitter') {
      P.lean = lerp(-0.28, 0.4, down) * (1 - back) + 0.14 * back;
      P.hx = lerp(-0.35, 0.15, down);
      P.jaw = down > 0 ? 0.8 * (1 - back) : 0.05;
    } else if (z.k == 'popper') {
      P.roll = Math.sin(t * 47) * 0.09;
      P.aL = P.aR = -0.5;
      P.oL = 1.1;
      P.oR = -1.1;
      P.jaw = 0.7;
    } else {
      const a = lerp(lerp(P.aL, -2.9, up), -0.75, down);
      P.aL = lerp(a, P.aL, back);
      P.aR = lerp(lerp(lerp(P.aR, -2.9, up), -0.75, down), P.aR, back);
      P.lean = lerp(-0.18 * up + 0.68 * down, 0.14, back);
      P.jaw = 0.65 * (1 - back);
    }
  } else if (z.act == 'rise') {
    const k = clamp(at / (KINDS[z.k].boss ? 3 : 1.3), 0, 1);
    P.y = -(1 - ease(k)) * 2.8;
    P.aL = -2.8 + k * 0.9 + Math.sin(t * 11) * 0.3;
    P.aR = -2.8 + k * 0.9 - Math.sin(t * 11) * 0.3;
    P.hx = -0.4;
    P.roll = Math.sin(t * 8 + s) * 0.18 * (1 - k);
  }
  const flinch = clamp(1 - (now - v.flinch) / 0.28, 0, 1),
    stagger = z.act == 'hurt' ? Math.max(flinch, clamp(1 - at / 0.5, 0, 1)) : flinch * 0.6;
  if (stagger) {
    P.lean -= 0.5 * stagger;
    P.hx -= 0.45 * stagger;
    P.hz += odd * 0.3 * stagger;
    P.aL -= 0.5 * stagger;
    P.oL += 0.6 * stagger;
    P.oR -= 0.6 * stagger;
    P.jaw += 0.4 * stagger;
  }
  const k = d.k,
    dead = !z.alive || z.act == 'dead';
  P.lean += k.lean || 0;
  P.hx += k.hx || 0;
  P.oL += k.out || 0;
  P.oR -= k.out || 0;
  if (z.act == 'walk') {
    P.aL += k.hang || 0;
    P.aR += k.hang || 0;
  }
  if (d.pose) {
    const c = ctx(v, dead);
    c.step = step;
    c.walk = walk;
    c.sway = sway;
    d.pose(z, P, c);
  }
  more.pose(z, P, v, t, dead);
  v.hy += (stare(z) - v.hy) * Math.min(1, dt * 6);
  P.hy = v.hy - P.twist;
}
function draw(z, dt) {
  const v = look(z, dt),
    dead = !z.alive || z.act == 'dead',
    now = dead ? z.actT : G.time;
  if (dead && G.time - z.actT > 1.6) {
    return;
  }
  // z.style is only set by the picture scripts
  // one that has no body of its own yet borrows another's
  const as = BUILD[z.k] ? z.k : (KINDS[z.k].stand = KINDS[z.k].like || 'walker');
  const d = (BUILD[as] && !STYLE[0][as] ? BUILD[as] : STYLE[z.style ?? (v.style ??= lookFor(z))][as]) || BUILD.walker,
    k = d.k;
  const size = z.scale || 1,
    fuse =
      z.k == 'popper' && z.act == 'swing' && !dead ? clamp((G.time - z.actT) / (KINDS.popper.swing * 0.55), 0, 1) : 0;
  if (!dead) {
    v.ph += dt * (v.speed / size) * (z.act == 'run' ? 1.5 : 2.6);
  }
  const far = apart(z) / Math.max(1, size);
  lod = far > farAt;
  bare = far > NOINK;
  BALL.center.set(z.p.x, z.p.y + 1.7 * size, z.p.z);
  BALL.radius = (dead ? 6 : 4) * size;
  unseen = !VIEW.intersectsSphere(BALL);
  if (!dead && more.under(z, ctx())) {
    return;
  }
  if (!G.assets.has('zombie_' + k.body) || !G.assets.has('zombie_' + k.skull)) {
    if (!dead && !unseen) {
      put(spare, joint(M, M.identity(), z.p.x, z.p.y, z.p.z, 0, z.yaw + PI, 0, (size * k.tall) / 2.9), WHITE);
      if (z.hp < z.maxHp) {
        bar(z, size * k.tall, 1.6);
      }
    }
    return;
  }
  seed = z.seed | 0;
  part = 0;
  floor = z.p.y;
  dying = dead ? G.time - z.actT : -1;
  pose(z, v, now, dead ? 0 : dt, d);
  HIT.copy(z.hitDir || A.set(0, 0, 0));
  // its colour: a little its own, white for a blink when hit
  const vary = k.vary ?? 0.24,
    own = 1 - vary / 2 + hash(seed, 9) * vary,
    flash = !dead && G.time - Math.max(v.flinch, z.hitT ?? -9) < 0.09 ? 2.6 : 1;
  K.setRGB(k.tint[0] * own * flash, k.tint[1] * flash, k.tint[2] * (2 - own) * flash);
  if (fuse) {
    const g = fuse * (1.2 + Math.sin(t * (18 + fuse * 30)));
    K.r *= 1 + g * 1.4;
    K.g *= 1 + g * 0.35;
  }
  const off = k.off?.(z) || NONE;

  // four legs: a rig of their own (bodies/hound.ts)
  if (d.quad) {
    d.quad(z, ctx(v, dead), dying);
    if (!dead && z.k == 'wolf' && z.hp < z.maxHp) {
      bar(z, size * k.tall, 1.6);
    }
    return;
  }
  joint(ROOT, M.identity(), z.p.x, z.p.y + P.y * size, z.p.z, 0, z.yaw + PI, 0, size);
  const swell = 1 + fuse * 0.3 + more.swell(z, t) + (z.k == 'popper' ? Math.sin(t * 5 + seed) * 0.025 : 0);
  joint(TORSO, ROOT, 0, k.hip, 0, P.lean, P.twist, P.roll);
  show(
    z,
    off,
    'body',
    k.body,
    joint(M, TORSO, 0, 0, 0, 0, 0, 0, k.wide[0] * swell, k.wide[1] * swell, k.wide[2] * swell),
  );
  for (const side of SIDES) {
    const left = side > 0;
    joint(
      ARM,
      TORSO,
      side * k.sh[0] * swell,
      k.sh[1],
      0,
      (left ? P.aL : P.aR) - P.lean,
      0,
      left ? P.oL : P.oR,
      ...k.arms,
    );
    show(z, off, left ? 'armL' : 'armR', (left ? k.armL : k.armR) || k.arm, ARM);
    if (k.leg) {
      show(
        z,
        off,
        left ? 'legL' : 'legR',
        (!left && k.legR) || k.leg,
        joint(M, ROOT, side * 0.24 * k.legs[0], k.hip, 0, left ? P.lL : P.lR, 0, side * (k.stance || 0.04), ...k.legs),
      );
    }
  }
  joint(HEAD, TORSO, 0, k.neck[0] * swell, k.neck[1], P.hx - P.lean * 0.6, P.hy, P.hz - P.roll * 0.5, k.head);
  show(z, off, 'skull', k.skull, HEAD);
  if (k.jaw) {
    show(z, off, 'jaw', k.jaw, joint(M, HEAD, 0, 0.17, 0.14, P.jaw + (k.jawAdd || 0), 0, 0.07));
  }
  for (const name of k.on || NONE) {
    show(z, off, 'skull', name, HEAD);
  }
  // the chief carries a rock in his right hand, until he has thrown it (ARM is still the right one)
  if (z.k == 'chief' && !(z.act == 'swing' && G.time - z.actT > KINDS.chief.swing * 0.55)) {
    K.set('#fff');
    piece('rock', joint(M, ARM, -0.05, -1.5, 0.34, t * 0.1, seed, 0, 0.95));
  }

  d.extra?.(z, ctx(v, dead));
  if (d.kind) {
    more.extras(z, ctx(v, dead));
  }

  if (!dead && (z.k == 'brute' || z.k == 'tin' || KINDS[z.k].boss) && z.hp < z.maxHp) {
    bar(z, size * k.tall, KINDS[z.k].boss ? 2.4 : 1.6);
  }
  if (!dead) {
    effects(z, size, fuse);
  }
}
const NONE = [],
  WHITE = new THREE.Color('#fff'),
  SIDES = [1, -1];
function show(z, off, slot, name, m) {
  if (name && !off.includes(slot)) {
    piece(more.faded(z, name), m);
  }
}
// what the kinds draw with (look2.js, bodies/)
const C: Record<string, any> = {
  put,
  joint,
  piece,
  drop,
  bit,
  K,
  M: new THREE.Matrix4(),
  ROOT,
  TORSO,
  ARM,
  HEAD,
  P,
  Q: new THREE.Quaternion(),
  S: V(),
  spin: (a) => C.Q.setFromEuler(E.set(0, a, 0)),
};
function ctx(v?, dead?) {
  C.v = v;
  C.dead = dead;
  C.t = t;
  C.tick = tick;
  C.now = G.time;
  C.cam = G.cam.quaternion;
  C.speed = v?.speed;
  C.swing = KINDS.spitter.swing;
  return C;
}
function bar(z, h, w) {
  const share = clamp(z.hp / z.maxHp, 0, 1);
  A.set(1, 0, 0).applyQuaternion(G.cam.quaternion);
  B.set(z.p.x, z.p.y + h + 0.45, z.p.z).addScaledVector(A, -w / 2 - 0.06);
  put(bars, M.compose(B, G.cam.quaternion, S.set(w + 0.12, 0.26, 1)), K.set('#1c1230'));
  B.addScaledVector(A, 0.06).addScaledVector(A.set(0, 0, 1).applyQuaternion(G.cam.quaternion), 0.03);
  put(bars, M.compose(B, G.cam.quaternion, S.set(w * share, 0.14, 1)), K.set(share > 0.35 ? '#8dff3c' : '#ff5a3c'));
}

// ---------- dirt, goo, dust
const O = { p: V(), v: V(), s: 0.2, life: 0.6, c: '#fff', c2: undefined, g: 0, drag: 0, grow: 0, op: 1, fl: undefined };
function bit(kind, x, y, z, vx, vy, vz, s, life, c, g = 0, c2?, op = 1) {
  O.p.set(x, y, z);
  O.v.set(vx, vy, vz);
  O.s = s;
  O.life = life;
  O.c = c;
  O.c2 = c2;
  O.g = g;
  O.op = op;
  O.drag = kind == 'puff' ? 2.5 : 0;
  O.grow = kind == 'puff' ? 0.15 : 0;
  O.fl = kind == 'puff' ? undefined : y - 0.2;
  G.fx?.[kind]?.(O);
}
function effects(z, size, fuse) {
  if (!tick) {
    return;
  }
  const { x, y, z: w } = z.p;
  if (z.act == 'rise' && G.time - z.actT < 1) {
    for (let i = 0; i < 2; i++) {
      bit(
        'cube',
        x + rr(-0.6, 0.6),
        y + 0.15,
        w + rr(-0.6, 0.6),
        rr(-2, 2),
        rr(3, 6),
        rr(-2, 2),
        rr(0.1, 0.24),
        rr(0.4, 0.8),
        pick(['#6b4a2e', '#4e3522', '#8a6a44']),
        18,
      );
    }
    bit(
      'puff',
      x + rr(-0.7, 0.7),
      y + 0.2,
      w + rr(-0.7, 0.7),
      0,
      rr(0.5, 1.5),
      0,
      rr(0.3, 0.55),
      0.7,
      '#b39a76',
      0,
      '#6e5844',
      0.6,
    );
  }
  if ((z.k == 'spitter' || z.k == 'popper') && Math.random() < 0.12 + fuse) {
    bit(
      'cube',
      x + rr(-0.4, 0.4) * size,
      y + rr(1.2, 2) * size,
      w + rr(-0.4, 0.4) * size,
      rr(-0.5, 0.5),
      rr(-1, 1) + fuse * 4,
      rr(-0.5, 0.5),
      rr(0.07, 0.12),
      0.6,
      pick(GOO),
      14,
    );
  }
}
// a splash of goo: puffs, drops and a puddle. With blood on, some of it is dark red
function splash(p, y, n, size) {
  const red = G.save.data.set.blood;
  for (let i = 0; i < n; i++) {
    const a = rr(0, TAU),
      s = rr(1, 5) * size,
      c = pick(red && i % 3 == 0 ? RED : GOO);
    bit(
      'cube',
      p.x,
      p.y + y,
      p.z,
      Math.cos(a) * s,
      rr(1.5, 6),
      Math.sin(a) * s,
      rr(0.09, 0.2) * size,
      rr(0.4, 0.9),
      c,
      20,
    );
    if (i % 2 == 0) {
      bit(
        'puff',
        p.x,
        p.y + y,
        p.z,
        Math.cos(a) * s * 0.5,
        rr(0, 2),
        Math.sin(a) * s * 0.5,
        rr(0.25, 0.5) * size,
        rr(0.35, 0.6),
        c,
        0,
        red && i % 4 == 0 ? RED[1] : GOO[2],
        0.9,
      );
    }
  }
  A.set(p.x, p.y + 0.3, p.z);
  G.fx?.splat?.(A, '#6fd62a', 1.6 * size);
  if (red) {
    G.fx?.splat?.(A.set(p.x + rr(-0.6, 0.6), p.y + 0.3, p.z + rr(-0.6, 0.6)), RED[0], 1.2 * size);
  }
}
function dust(p, n, reach) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    bit(
      'puff',
      p.x + Math.cos(a),
      p.y + 0.3,
      p.z + Math.sin(a),
      Math.cos(a) * reach,
      rr(0.5, 2),
      Math.sin(a) * reach,
      rr(0.4, 0.8),
      rr(0.5, 0.9),
      '#cbb89a',
      0,
      '#7d6a58',
      0.8,
    );
  }
}

// ---------- what flies: goo from spitters, rocks from the chief
function drawShots() {
  for (const f of flying) {
    f.seen = false;
  }
  for (const q of Z().shots || []) {
    let f = flying.find((f) => f.o === q);
    if (!f) {
      flying.push((f = { o: q, k: q.k, p: q.p.clone(), dir: V(0, 0, 1) }));
    }
    f.seen = true;
    A.subVectors(q.p, f.p);
    if (A.lengthSq() > 1e-6) {
      f.dir.copy(A).normalize();
    }
    f.p.copy(q.p);
    if (q.k == 'case') {
      put(mesh.porter_case, M.compose(q.p, Q.setFromEuler(E.set(t * 9, t * 4, 0)), S.set(1, 1, 1)), K.set('#fff'));
    } else if (q.k == 'rock') {
      put(mesh.rock, M.compose(q.p, Q.setFromEuler(E.set(t * 7, t * 3, 0)), S.set(1.25, 1.25, 1.25)), K.set('#fff'));
    } else if (q.k != 'car') {
      put(
        mesh.goo,
        M.compose(q.p, Q.setFromUnitVectors(A.set(0, 0, 1), f.dir), S.set(1, 1, 1.2 + Math.sin(t * 30) * 0.15)),
        K.set('#fff'),
      );
      if (tick) {
        bit('cube', q.p.x, q.p.y, q.p.z, rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(0.08, 0.14), 0.4, pick(GOO), 9);
      }
    }
  }
  for (let i = flying.length; i--;) {
    const f = flying[i];
    if (f.seen) {
      continue;
    }
    flying.splice(i, 1);
    f.p.y -= 0.3;
    if (f.k == 'rock' || f.k == 'case' || f.k == 'car') {
      dust(f.p, 8, f.k == 'car' ? 9 : 4);
    } else {
      splash(f.p, 0.3, 10, 1);
      play('zombie_splash', { p: f.p });
    }
  }
}

// ---------- the gates: they glow faintly, and mist spills out while a wave comes
function drawGates(raw) {
  const s = Z(),
    on = s.phase == 'wave' && s.todo > 0;
  coming += ((on ? 1 : 0) - coming) * Math.min(1, raw * 1.5);
  const puff = on && (mist += raw) > 0.16;
  if (puff) {
    mist = 0;
  }
  for (let i = 0; i < gates.length; i++) {
    const p = gates[i].p,
      k = 0.16 + coming * (0.5 + Math.sin(t * 3 + i * 1.7) * 0.1);
    put(glowDisc, M.makeTranslation(p.x, p.y + 0.07, p.z), K.set('#6dff4a').multiplyScalar(k));
    put(glowWall, M.makeTranslation(p.x, p.y, p.z), K.multiplyScalar(0.55));
    // one gate in three each time, so it stays thin
    if (puff && (i + ((t * 6) | 0)) % 3 == 0) {
      bit(
        'puff',
        p.x + rr(-1, 1),
        p.y + 0.3,
        p.z + rr(-1, 1),
        -p.x * 0.06 + rr(-0.3, 0.3),
        rr(0.1, 0.6),
        -p.z * 0.06 + rr(-0.3, 0.3),
        rr(0.5, 0.9),
        rr(1.4, 2.2),
        '#b8e6a8',
        0,
        '#5f7a6a',
        0.35,
      );
    }
  }
}

// ---------- moans: from those around, three at most at once
function moan(raw) {
  if ((moanT -= raw) > 0) {
    return;
  }
  moanT = rr(0.35, 1);
  const i = moans.findIndex((end) => end < t),
    list = G.zombies.list;
  if (i < 0 || !list.length) {
    return;
  }
  const z = list[(Math.random() * list.length) | 0];
  if (!z.alive || z.act == 'rise' || z.p.distanceToSquared(G.cam.position) > 900) {
    return;
  }
  moans[i] = t + rr(1.4, 2.4);
  if (KINDS[z.k].hound) {
    return play('zombie_growl', { p: z.p, pitch: z.k == 'wolf' ? 0.75 : rr(1.1, 1.35), vol: rr(0.6, 0.9) });
  }
  play('zombie_moan', {
    p: z.p,
    vol: rr(0.7, 1),
    pitch: (() => {
      if (z.k == 'brute' || KINDS[z.k].boss) {
        return 0.7;
      }
      return z.k == 'runner' ? 1.3 : rr(0.9, 1.12);
    })(),
  });
}

// ---------- what happens to them and to us
function events() {
  const who = (id) => ({ p: G.players.get(id)?.p, own: id === G.me });
  G.on('zhurt', (d) => {
    const z = find(d.id);
    if (!z) {
      return;
    }
    const v = views.get(z);
    if (v) {
      v.flinch = G.time;
    }
    if (KINDS[z.k].hound) {
      play('zombie_whimper', { p: z.p, pitch: z.k == 'wolf' ? 0.65 : 1.15 });
    } else {
      play('zombie_hurt', { p: z.p });
    }
    for (let i = d.head ? 5 : 2; i--;) {
      bit(
        'cube',
        z.p.x,
        z.p.y + z.h * z.scale * (d.head ? 0.85 : 0.55),
        z.p.z,
        rr(-3, 3),
        rr(1, 5),
        rr(-3, 3),
        rr(0.07, 0.13),
        0.5,
        pick(GOO),
        20,
      );
    }
  });
  G.on('zdie', (d) => {
    // a popper has its own end
    if (d.k == 'popper') {
      return;
    }
    const z = find(d.id),
      p = vec(d.p) || z?.p,
      size = (() => {
        if (KINDS[d.k].boss) {
          return 2;
        }
        return d.k == 'brute' ? 1.5 : 1;
      })();
    if (!p) {
      return;
    }
    splash(p, 1.3 * size, (10 * size) | 0, size);
    if (KINDS[d.k].hound) {
      play('zombie_yelp', { p, pitch: d.k == 'wolf' ? 0.6 : 1.1 });
    } else {
      play('zombie_die', { p, pitch: 1 / Math.sqrt(size) });
    }
    // the skin of the gun that did it sends them off its own way
    const by = G.players.get(d.by),
      skin = by?.look && Object.hasOwn(WEAPONS, d.w) ? skinOf(by.look, d.w) : 0;
    if (skin) {
      Ends.light(skin, p, size);
    }
  });
  G.on('zpop', (d) => {
    const p = vec(d.p);
    splash(p, 1.2, 28, 1.7);
    G.fx?.ring?.(A.set(p.x, p.y + 0.2, p.z), 5, 0.4, '#b6ff3c');
    play('zombie_pop', { p });
  });
  G.on('zstomp', (d) => {
    const p = vec(d.p);
    dust(p, 16, 9);
    G.fx?.ring?.(A.set(p.x, p.y + 0.15, p.z), 7, 0.45, '#cbb89a');
    G.fx?.shake?.(clamp(0.6 - p.distanceTo(G.cam.position) / 40, 0, 0.5));
    play('zombie_stomp', { p });
  });
  G.on('zspit', (d) => play(d.rock ? 'zombie_swing' : 'zombie_spit', { p: vec(d.p) }));
  G.on('zwave', () => play('zombie_wave', { own: true }));
  G.on('zbreak', (d) => {
    if (d.n > 1) {
      play('zombie_break', { own: true });
    }
  });
  G.on('zdown', (d) => play('zombie_down', who(d.id)));
  G.on('zup', (d) => play('zombie_lift', who(d.id)));
  G.on('zover', () => play('zombie_over', { own: true }));
}

// how many of one part may be drawn at once
function drawnMost(name) {
  if (/arm|fist|leg|ember/.test(name)) {
    return ZOMBIES * 2;
  }
  return name == 'rock' ? 24 : ZOMBIES;
}

// ---------- called from src/zombies.ts ----------
/** Once: takes G and makes what can be made before the models are there. */
export function init(g) {
  G = g;
  root = new THREE.Group();
  root.visible = false;
  G.scene.add(root);
  mat = toon();
  ink = inkMat(0.028);
  // the ghost has materials of its own: solid enough to hide its insides, and nearly gone while it fades
  const veil = (op, depth) => {
    const m = toon({ op });
    m.depthWrite = depth;
    return m;
  };
  const thin = veil(0.8, true),
    faint = veil(0.22, false),
    line = inkMat(0.028);
  line.transparent = true;
  line.opacity = 0.45;
  for (const name of NAMES) {
    const n = drawnMost(name);
    if (name.startsWith('ghost_')) {
      sculpt(name, n, thin, line, 2);
      sculpt(name + '~', n, faint, null, 2);
    } else if (name == 'glow_puddle') {
      sculpt(name, n, veil(0.72, false), null, 1);
    } else {
      sculpt(name, n, mat, /goo|puddle|zap|zees|ember/.test(name) ? null : ink);
    }
  }
  // light that fades away, which is nothing where it is added black
  const light = (geo, f, n) => {
    const p = geo.attributes.position,
      c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const o = many(
      geo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      n,
    );
    o.setColorAt(0, K.set('#fff'));
    return o;
  };
  glowDisc = light(
    new THREE.RingGeometry(0, 2.2, 24, 4).rotateX(-PI / 2),
    (x, y, z) => (1 - Math.min(1, Math.hypot(x, z) / 2.2)) ** 1.3,
    GATES,
  );
  glowWall = light(
    new THREE.CylinderGeometry(1.1, 1.6, 2.4, 20, 4, true).translate(0, 1.2, 0),
    (x, y) => 0.5 * Math.max(0, 1 - y / 2.4) ** 2,
    GATES,
  );
  bars = many(
    new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0),
    new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false }),
    ZOMBIES,
  );
  bars.setColorAt(0, K.set('#fff'));
  bars.renderOrder = 9;
  // the stand in: a green lump with two eyes, made here so that it is always there
  const part = (g, c, x, y, z = 0) => {
      const n = g.translate(x, y, z).toNonIndexed(),
        col = new THREE.Color(c),
        list = new Float32Array(n.attributes.position.count * 3);
      for (let i = 0; i < list.length; i += 3) {
        col.toArray(list, i);
      }
      n.deleteAttribute('uv');
      n.setAttribute('color', new THREE.BufferAttribute(list, 3));
      return n;
    },
    parts = [
      part(new THREE.CapsuleGeometry(0.5, 0.7, 4, 12), '#6fae3a', 0, 0.9),
      part(new THREE.SphereGeometry(0.5, 14, 10), '#8dd34a', 0, 2.25),
      part(new THREE.SphereGeometry(0.13, 8, 6), '#ffe93a', -0.19, 2.34, 0.44),
      part(new THREE.SphereGeometry(0.13, 8, 6), '#ffe93a', 0.19, 2.34, 0.44),
    ],
    lump = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    lump.setAttribute(
      k,
      new THREE.Float32BufferAttribute(
        parts.flatMap((g) => [...g.attributes[k].array]),
        3,
      ),
    );
  }
  spare = many(lump, new THREE.MeshLambertMaterial({ vertexColors: true }), ZOMBIES);
  spare.setColorAt(0, K.set('#fff'));
  more.init(mesh);
  events();
}
// a new game, or none: the meshes are sent for
export function clear() {
  more.clear();
  views = new WeakMap();
  flying.length = 0;
  moans.fill(0);
  coming = mist = moanT = 0;
  root.visible = false;
  map = null;
  if (G.mode == 'zombie') {
    for (const name of NAMES) {
      G.assets.want('zombie_' + name);
    }
  }
}
/** Every frame: poses and draws all zombies, shots, gates; moans. */
export function update(dt) {
  root.visible = !!G.zombies?.on;
  if (!root.visible) {
    return;
  }
  // the shaders are built on the side as soon as the meshes are here, not when the first one climbs out. Nothing
  // waits for that: a zombie whose body is still on its way is drawn as a stand in
  if (!ready && NAMES.every((name) => G.assets.has('zombie_' + name))) {
    ready = true;
    G.gl.compileAsync(root, G.cam, G.scene).catch(() => {});
  }
  // areas that open bring new gates
  if (map !== G.world.map || rev !== map.rev) {
    map = G.world.map;
    rev = map.rev;
    gates = (map.gates || []).slice(0, GATES).map((q) => ({ p: vec(q.p) }));
  }
  const raw = G.raw || 0;
  t += raw;
  // dirt and drips come in steps, not with every frame
  tick = (since += raw) > 0.07;
  if (tick) {
    since = 0;
  }
  for (const o of root.children) {
    o.count = o.lined = 0;
  }
  G.cam.updateMatrixWorld();
  VIEW.setFromProjectionMatrix(M.multiplyMatrices(G.cam.projectionMatrix, G.cam.matrixWorldInverse));
  seen.length = 0;
  for (const z of G.zombies.list) {
    if (z.alive) {
      seen.push(apart(z));
    }
  }
  farAt = clamp(seen.sort((a, b) => a - b)[FULL] ?? FAR, CLOSE, FAR);
  // nearest first, see put()
  order.length = 0;
  for (const z of G.zombies.list) {
    z.away = z.p.distanceToSquared(G.cam.position);
    order.push(z);
  }
  order.sort((a, b) => a.away - b.away);
  for (const z of order) {
    draw(z, dt);
  }
  unseen = lod = bare = false;
  more.drawPuddles(ctx());
  drawShots();
  drawGates(raw);
  moan(raw);
  for (const o of root.children) {
    done(o);
  }
}
