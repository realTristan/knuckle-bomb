// Prop hide: half of the people are things of the map, the others hunt them. Time to hide first, with the hunters' eyes
// shut, then the hunt. Things of the same kinds stand all over (from the seed, the same on every page), and a hunter
// who shoots one gets it in the face. A found hider joins the hunters, so nobody sits and watches. Hiders can make noise
// for bananas, hunters can shout Boo so that things jump, and the last hider runs faster and blows the hunters away.
// Sides swap every round.
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { KINDS } from '../world/props.ts';
import { Many, material } from '../world/props.look.ts';
import { Vinyl } from '../world/soft.ts';
import { mats } from '../world/build.ts';
import { icon } from '../icons.ts';
import { live } from '../weapons/shots.ts';
import { once } from '../hints.ts';

const ROUNDS = 4,
  HIDE = 12,
  HUNT = 75,
  PAUSE = 5,
  CHANGES = 3,
  SEATS = 8,
  HARM = 7;
const WHISTLE = 13,
  RUSH = 20,
  RUSH_WHISTLE = 6;
// seconds before a taunt, a blast and a boo are ready again, and how far the last two reach
const TAUNT_EVERY = 6,
  BLAST_EVERY = 7,
  BOO_EVERY = 16,
  BLAST_R = 9,
  BOO_R = 10;
// how long a hunter who blew up stays away, and what a find gives back
const DAZE = 4.4,
  HEAL = 35,
  LAST_PACE = 1.45,
  NEAR = 14;
const NOISES = ['chicken', 'duck', 'cuckoo', 'honk', 'pistol', 'boing', 'yell'];
const ALWAYS = ['crate', 'barrel', 'cone', 'trash'],
  FROM_MAP = ['gas', 'hydrant', 'vend', 'pump', 'bell', 'ball', 'tire'];
const NAMES = {
  crate: 'Crate',
  barrel: 'Barrel',
  cone: 'Cone',
  trash: 'Bin',
  gas: 'Gas bottle',
  hydrant: 'Hydrant',
  vend: 'Machine',
  pump: 'Pump',
  bell: 'Bell',
  ball: 'Ball',
  tire: 'Tyres',
};
const SIZE = (k) => (k == 'crate' ? { w: 1.2, h: 1.25 } : KINDS[k]);
const num = (x) => typeof x === 'number' && isFinite(x);
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

let X = null,
  S = null,
  world = null,
  hooked = false,
  E = null,
  blind = null,
  snapT = 0;
const EYE = V(),
  AIM = V(),
  used = new Set();
const A = V(),
  B = V(),
  C = V(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  R = new THREE.Quaternion(),
  UP = V(0, 1, 0),
  FWD = V(0, 0, 1),
  ONE = V(1, 1, 1);
// hide: who started the round as a thing, out: which of them are found. cool, back, hop: times by player
const fresh = () => ({
  round: 0,
  phase: 'wait',
  until: 0,
  hide: [],
  out: new Set(),
  forms: new Map(),
  wins: new Map(),
  last: null,
  rushed: false,
  anchor: new Map(),
  heard: new Map(),
  beat: new Map(),
  hurt: new Map(),
  shown: new Map(),
  cool: new Map(),
  back: new Map(),
  hop: new Map(),
  oops: new Map(),
});

const hider = (p) => !!S && S.hide.includes(p.id) && !S.out.has(p.id);
const hunting = () => S?.phase == 'hunt';
const spin = (p) => p.map((x) => +x.toFixed(2));
const ready = (id) => G.time >= (S.cool.get(id) ?? 0);

// ---------- the things ----------
function crates(n, mat) {
  const b = new Vinyl();
  b.cushion('#d9952f', 1.1, 1.1, 1.1, 0, 0.6, 0, { r: 0.08, puff: 0.02, seg: 4 });
  for (const y of [0.08, 1.14]) {
    b.cushion('#9a5f22', 1.22, 0.16, 1.22, 0, y, 0, { r: 0.05, puff: 0, seg: 3 });
  }
  for (const x of [-0.54, 0.54]) {
    for (const z of [-0.54, 0.54]) {
      b.cushion('#9a5f22', 0.17, 1.1, 0.17, x, 0.61, z, { r: 0.05, puff: 0, seg: 3 });
    }
  }
  for (const s of [1, -1]) {
    b.tube('#ffb52e', 0.07, [-0.45, 0.18, 0.57 * s], [0.45, 1.04, 0.57 * s], 0.025, 6);
    b.tube('#ffb52e', 0.07, [0.57 * s, 0.18, -0.45], [0.57 * s, 1.04, 0.45], 0.025, 6);
  }
  const o = b.mesh(mat),
    g = o.geometry,
    ink = o.children[0]?.geometry;
  const all = [new THREE.InstancedMesh(g, mat, n), ink && new THREE.InstancedMesh(ink, mats.ink, n)].filter(Boolean);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const t of all) {
    t.frustumCulled = false;
    t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    X.layer.add(t);
  }
  const m = {
    set(i, x) {
      for (const t of all) {
        t.setMatrixAt(i, x);
        t.instanceMatrix.needsUpdate = true;
      }
    },
    hide(i) {
      m.set(i, none);
    },
    drop() {
      for (const t of all) {
        t.removeFromParent();
        t.geometry.dispose();
        t.dispose();
      }
    },
  };
  for (let i = 0; i < n; i++) {
    m.hide(i);
  }
  return m;
}
// x, z, kind and turn follow from the seed alone, the height from what stands there now
function build() {
  drop();
  const f = X.rng(X.seed ^ 0x9a0b),
    W = G.world,
    b = W.bounds,
    starts = W.spawns;
  const kinds = [...new Set([...ALWAYS, ...(W.map.props || []).map((q) => q.k).filter((k) => FROM_MAP.includes(k))])];
  const list = [],
    n = clamp(Math.round((b.x * b.z * 4) / 100), 28, 64);
  for (let i = 0; i < n * 2 && list.length < n; i++) {
    const a = f(),
      c = f(),
      d = f(),
      e = f(),
      g = f();
    const s = starts[(c * starts.length) | 0],
      near = i % 2 == 0 && s;
    const x = clamp(near ? s.x + (d - 0.5) * 14 : (d * 2 - 1) * b.x, 2 - b.x, b.x - 2),
      z = clamp(near ? s.z + (e - 0.5) * 14 : (e * 2 - 1) * b.z, 2 - b.z, b.z - 2);
    if (list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7)) {
      continue;
    }
    list.push({
      k: kinds[(a * kinds.length) | 0],
      x,
      z,
      y: 0,
      y0: near ? s.y + 1.5 : [14, 3][+(c < 0.7)],
      yaw: g * 6.28,
      wob: 0,
      hop: 0,
      mesh: null,
      at: 0,
    });
  }
  const mat = material(),
    sets = new Map();
  for (const k of kinds) {
    const mine = list.filter((q) => q.k == k),
      mesh = k == 'crate' ? crates(mine.length + SEATS, mat) : new Many(X.layer, k, '', mine.length + SEATS, mat);
    sets.set(k, { mesh, base: mine.length });
    mine.forEach((q, i) => {
      q.mesh = mesh;
      q.at = i;
    });
  }
  world = { kinds, list, sets, mat };
  snapT = 0;
}
function drop() {
  if (!world) {
    return;
  }
  for (const s of world.sets.values()) {
    s.mesh.drop();
  }
  world.mat.dispose();
  world = null;
}
function pose(x, y, z, yaw, tilt = 0) {
  Q.setFromAxisAngle(UP, yaw);
  if (tilt) {
    Q.multiply(R.setFromAxisAngle(FWD, tilt));
  }
  return M.compose(A.set(x, y, z), Q, ONE);
}
const leap = (k) => Math.sin(clamp(k, 0, 1) * Math.PI) * 0.9;
function settle(dt) {
  const all = (snapT -= dt) < 0;
  if (all) {
    snapT = 0.6;
  }
  for (const q of world.list) {
    if (!all && !q.wob && !q.hop) {
      continue;
    }
    if (all) {
      q.y = G.world.ground(q.x, q.z, q.y0);
    }
    q.wob = Math.max(0, q.wob - dt * 2.5);
    q.hop = Math.max(0, q.hop - dt * 1.7);
    q.mesh.set(q.at, pose(q.x, q.y + leap(q.hop), q.z, q.yaw, Math.sin(q.wob * 18) * q.wob * 0.25));
  }
}
// every thing that is only a thing: ours and those of the map that still stand
function* things() {
  for (const q of world.list) {
    yield q;
  }
  for (const q of G.props?.list || []) {
    if (q.s || !SIZE(q.k)) {
      continue;
    }
    const at = q.o?.p || q;
    yield { k: q.k, x: at.x, y: at.y, z: at.z, real: true };
  }
}
// the nearest thing along a ray, { q, t }
function along(o, d, max, wide = 0, only = null) {
  let best = null,
    near = max;
  for (const q of things()) {
    const K = SIZE(q.k);
    B.set(q.x, q.y + K.h / 2, q.z).sub(o);
    const t = B.dot(d),
      r = Math.max(K.w, K.h) * 0.45 + wide;
    if (t < 0 || t > near || B.lengthSq() - t * t > r * r || (only && !only(q))) {
      continue;
    }
    near = t;
    best = q;
  }
  return best && { q: best, t: near };
}

// ---------- hiding a monke ----------
function disguise(p, on) {
  // dud: aim help leaves it alone, or it would pick the hider out of the things (js/aim.js)
  p.disguised = p.dud = on;
  const m = G.monkes?.get?.(p.id);
  if (!m) {
    return;
  }
  if (on && m.g.parent) {
    m.g.removeFromParent();
  } else if (!on && !m.g.parent) {
    G.scene.add(m.g);
  }
}
function looks(dt) {
  let mine = false;
  used.clear();
  for (const p of G.players.values()) {
    const i = S.hide.indexOf(p.id),
      form = S.forms.get(p.id),
      on = hider(p) && i < SEATS && !!form && p.alive && (S.phase == 'hide' || S.phase == 'hunt');
    if (!on) {
      if (p.disguised) {
        disguise(p, false);
      }
      S.shown.delete(p.id);
      continue;
    }
    disguise(p, true);
    // a thing does not drive
    if (G.mine(p) && G.vehicles?.of?.(p.id)) {
      G.vehicles.exit(p);
      if (p.id === G.me) {
        G.ui?.toast?.('Things do not drive', '#ffcb1f');
      }
    }
    const set = world.sets.get(form.k);
    if (!set) {
      continue;
    }
    p.scale = clamp(SIZE(form.k).h / 2.5, 0.4, 1);
    let v = S.shown.get(p.id);
    if (!v) {
      S.shown.set(p.id, (v = p.p.clone()));
    }
    if (G.mine(p) || v.distanceToSquared(p.p) > 30) {
      v.copy(p.p);
    } else {
      v.lerp(p.p, 1 - Math.exp(-dt * 20));
    }
    const pace = Math.min(1, Math.hypot(p.v.x, p.v.z) / 8),
      jump = 1 - (G.time - (S.hop.get(p.id) ?? -9)) * 1.7;
    const hop = (p.ground ? Math.abs(Math.sin(G.time * 11)) * pace * 0.14 : 0) + (jump > 0 ? leap(jump) : 0);
    set.mesh.set(
      set.base + i,
      pose(v.x, v.y + hop, v.z, (form.lock ?? p.yaw) + Math.PI, Math.sin(G.time * 11) * pace * 0.08),
    );
    used.add(form.k + i);
    if (p.id === G.me) {
      mine = true;
    }
  }
  for (const [k, s] of world.sets) {
    for (let i = 0; i < SEATS; i++) {
      if (!used.has(k + i)) {
        s.mesh.hide(s.base + i);
      }
    }
  }
  G.thirdPerson = mine;
}
// from behind, so you see what you are
function pull(cam) {
  const me = G.self();
  if (!X || !me?.disguised || !me.alive || G.photo?.on) {
    return;
  }
  B.set(0, 0, 1).applyQuaternion(cam.quaternion);
  C.set(me.p.x, me.p.y + 2.2, me.p.z);
  const room = () => {
    const hit = G.world.ray(C, B, 6.4);
    return hit ? Math.max(0.4, hit.t - 0.4) : 6;
  };
  let far = room();
  // the back against a wall: look down from above instead of from inside the thing
  if (far < 2.5) {
    const flat = Math.hypot(B.x, B.z) || 1,
      near = far,
      x = B.x / flat,
      z = B.z / flat;
    C.y -= 1;
    for (const up of [1.2, 2.5, 6]) {
      B.set(x, up, z).normalize();
      far = room();
      if (far >= 2.5) {
        break;
      }
    }
    if (far > near) {
      cam.position.copy(C).addScaledVector(B, far);
      cam.lookAt(C);
      return;
    }
  }
  cam.position.copy(C).addScaledVector(B, far);
  cam.position.y = Math.max(0.5, cam.position.y);
}
function hook() {
  if (hooked) {
    return;
  }
  hooked = true;
  const hidden = G.powers?.hidden;
  if (hidden) {
    G.powers.hidden = (p) => !!p?.disguised || hidden(p);
  }
  const camera = G.fx?.camera;
  if (camera) {
    G.fx.camera = (cam) => {
      pull(cam);
      camera.call(G.fx, cam);
    };
  }
  G.on('shot', onShot);
  G.on('boom', onBoom);
}

// ---------- shooting the wrong thing ----------
// the hunter's own page takes the health, the host tells everybody about the bang
function pay(p, q, n) {
  if (G.time - (S.hurt.get(p.id) ?? -9) < 0.4) {
    return;
  }
  S.hurt.set(p.id, G.time);
  X.ask('poops', { a: p.id, k: q.k, p: spin([q.x, q.y, q.z]) });
  p.safe = 0;
  G.rules.hit(p, n, { by: p.id, w: 'spike' });
}
// the wrong guess goes off in their face and throws them on their back
function backfire(p, k, at) {
  const thing = world.list.find((q) => q.k == k && Math.hypot(q.x - at[0], q.z - at[2]) < 0.5);
  if (thing) {
    thing.wob = 1;
  }
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw),
    face = V(p.p.x + fx * 1.6, p.p.y + 2.3 * p.scale, p.p.z + fz * 1.6);
  G.fx?.explode?.(face, 1.6, { quiet: true });
  G.fx?.confetti?.(face, 24);
  G.fx?.pop?.(
    'Only a ' + NAMES[k].toLowerCase(),
    V(at[0], at[1] + SIZE(k).h + 0.8, at[2]),
    p.id == G.me ? 30 : 22,
    '#ff8a1e',
    p.id == G.me,
  );
  X.sound('boing', p);
  X.sound('boom', p);
  shove(p, V(-fx, 0, -fz), 9);
}
// throws somebody I run that way
function shove(p, dir, power) {
  if (!G.mine(p) || !p.alive) {
    return;
  }
  const v = V(dir.x, 0, dir.z)
    .setLength(power)
    .setY(power * 0.75);
  if (p.id == G.me) {
    G.player?.knock?.(v);
  } else {
    p.v.copy(v);
    p.ground = false;
  }
}

// ---------- noise, boo and the last one ----------
// a loud silly noise from where they stand: bananas, and more of them under a hunter's nose
function noise(p, n) {
  const at = V(p.p.x, p.p.y + 1.6, p.p.z);
  S.heard.set(p.id, { t: G.time, p: p.p.clone() });
  S.cool.set(p.id, G.time + TAUNT_EVERY);
  G.audio?.play?.(NOISES[n % NOISES.length], p.id == G.me ? { own: 1 } : { p: at, vol: 1.5 });
  for (const r of [2, 4, 6]) {
    G.fx?.ring?.(at, r, 0.25 + r * 0.07, '#ffcb1f', 0);
  }
  G.fx?.confetti?.(at, 12);
  G.fx?.pop?.('Yoo hoo', V(at.x, at.y + 1.4, at.z), 30, '#ffcb1f', true);
}
function blast(p) {
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  S.cool.set(p.id, G.time + BLAST_EVERY);
  S.heard.set(p.id, { t: G.time, p: p.p.clone() });
  G.fx?.explode?.(at, 5.5);
  G.fx?.ring?.(at, BLAST_R, 0.45, '#ee2f78', 0);
  G.fx?.confetti?.(at, 60);
  G.fx?.shake?.(clamp(1 - G.cam.position.distanceTo(at) / 30, 0, 0.8));
  G.audio?.play?.('bigboom', { p: at });
  for (const q of G.players.values()) {
    if (!hider(q) && q.p.distanceTo(p.p) < BLAST_R) {
      shove(q, V().subVectors(q.p, p.p), 20);
    }
  }
}
// everything near jumps with fright: hiders for sure, and some plain things so it proves nothing
function boo(p, seed) {
  const at = V(p.p.x, p.p.y + 0.2, p.p.z),
    f = X.rng(seed),
    spots = [];
  S.cool.set(p.id, G.time + BOO_EVERY);
  for (const r of [BOO_R * 0.5, BOO_R]) {
    G.fx?.ring?.(at, r, 0.5, '#4be1ff');
  }
  G.fx?.pop?.('Boo', V(at.x, at.y + 3.4, at.z), 40, '#4be1ff', true);
  X.sound('yell', p);
  const jump = (v, who, thing) => {
    spots.push({ at: v.clone(), who, thing });
    G.fx?.pop?.('Eek', V(v.x, v.y + 2, v.z), 22, '#fff');
    X.sound('boing', v);
  };
  for (const q of G.players.values()) {
    if (q.alive && hider(q) && q.p.distanceTo(p.p) < BOO_R) {
      S.hop.set(q.id, G.time);
      jump(q.p, q, null);
    }
  }
  let fakes = 3;
  for (const q of world.list) {
    if (Math.hypot(q.x - p.p.x, q.z - p.p.z) >= BOO_R || f() > 0.35 || fakes <= 0) {
      continue;
    }
    fakes--;
    q.hop = 1;
    jump(V(q.x, q.y, q.z), null, q);
  }
  // a hunting bot goes for something it saw jump, true or not
  if (!X.host || !p.bot) {
    return;
  }
  const seen = spots.filter((e) => ahead(p, e.at) > WIDE && sight(p, e.at));
  if (seen.length) {
    mind(p).check = seen[(Math.random() * seen.length) | 0];
  }
}
function lastOne(p) {
  S.last = p.id;
  S.cool.delete(p.id);
  if (G.mine(p)) {
    p.hp = p.maxHp;
  }
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  G.fx?.confetti?.(at, 60);
  X.say(p.id == G.me ? 'Last one standing' : 'One hider left', p.id == G.me ? 'Run and blast' : 'Get ' + p.name);
  X.sound('chaos');
}
// confetti, a bang and the name: being found is everybody's business
function found(p, by) {
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  G.fx?.explode?.(at, 3, { quiet: true });
  G.fx?.confetti?.(at, 70);
  G.fx?.pop?.('Found', V(at.x, at.y + 2, at.z), 44, '#ff8a1e', true);
  X.sound('pop', p.p);
  X.sound('siren');
  const left = S.hide.filter((id) => !S.out.has(id) && G.players.has(id)).length;
  const found = by?.id == G.me ? 'You found ' + p.name : p.name + ' is found';
  const title = p.id == G.me ? 'Found you' : found;
  const count = left ? left + ' left' : '';
  X.say(title, p.id == G.me ? 'Now you hunt' : count);
  if (!by) {
    return;
  }
  if (by.id == G.me) {
    G.fx?.shake?.(0.5);
  }
  if (G.mine(by) && by.alive) {
    by.hp = Math.min(by.maxHp, by.hp + HEAL);
  }
}
// the end of a round: whoever is still a thing pops out of it
function reveal(won) {
  for (const id of S.hide) {
    const p = G.players.get(id);
    if (!p?.alive || S.out.has(id)) {
      continue;
    }
    const at = V(p.p.x, p.p.y + 1, p.p.z);
    G.fx?.explode?.(at, 2.5, { quiet: true });
    G.fx?.confetti?.(at, won ? 90 : 30);
    X.sound('pop', p.p);
  }
}

// a hider in the way takes the shot instead of the thing behind
const shields = (o, d, t) =>
  S.hide.some((id) => {
    const p = G.players.get(id);
    if (!p?.alive || !hider(p)) {
      return false;
    }
    B.copy(p.p).y += 1.1 * p.scale;
    B.sub(o);
    const u = B.dot(d);
    return u > 0 && u < t + 0.6 && B.lengthSq() - u * u < 0.8;
  });
const guilty = (p) => X && S && world && hunting() && G.phase == 'play' && p && G.mine(p) && p.alive && !hider(p);
function onShot(d) {
  const p = G.players.get(d.id);
  if (!guilty(p) || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons?.defs?.[d.w];
  if (!D || (!D.melee && D.speed != Infinity)) {
    return;
  }
  const o = V().fromArray(d.o),
    dir = V().fromArray(d.d).normalize(),
    reach = D.melee ? 4.5 : Math.min(D.range || 40, 70);
  const found = along(o, dir, reach, D.melee ? 0.4 : 0);
  if (!found) {
    return;
  }
  const wall = G.world.ray(o, dir, found.t);
  if (wall && wall.t < found.t - 0.8 && !wall.post?.prop) {
    return;
  }
  if (!shields(o, dir, found.t)) {
    pay(p, found.q, HARM);
  }
}
// slow shots: follow mine while they fly, and charge once for each that reaches a thing
const charged = new WeakMap(),
  touched = new Map();
function probes(dt) {
  if (!(dt > 0)) {
    return;
  }
  for (const s of live) {
    if (s.done || !s.mine || charged.get(s) === s.seed || !s.v || s.v.lengthSq() < 25) {
      continue;
    }
    const p = G.players.get(s.by);
    if (!guilty(p)) {
      continue;
    }
    const step = s.v.length() * dt,
      dir = V().copy(s.v).normalize(),
      o = V().copy(s.p).addScaledVector(dir, -step);
    const found = along(o, dir, step * 2, 0.15);
    if (!found || shields(o, dir, found.t)) {
      continue;
    }
    charged.set(s, s.seed);
    touched.set(p.id, G.time);
    pay(p, found.q, HARM);
  }
}
function onBoom(d) {
  const p = G.players.get(d.by);
  if (!guilty(p) || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') {
    return;
  }
  // the same shot already cost them on its way in
  if (G.time - (touched.get(p.id) ?? -9) < 0.4) {
    return;
  }
  const at = V().fromArray(d.p),
    r = Math.min(d.r, 10);
  if (X.people().some((q) => hider(q) && q.alive && at.distanceTo(q.p) < r + 0.5)) {
    return;
  }
  for (const q of things()) {
    if (Math.hypot(q.x - at.x, q.y + 0.6 - at.y, q.z - at.z) < r * 0.7) {
      return pay(p, q, HARM * 2);
    }
  }
}

// rounds won, mine and the best of the others: what decides the match
function standing() {
  let best = 0;
  for (const [id, n] of S.wins) {
    if (id != G.me && G.players.has(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = S.wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}

// ---------- rounds, the host ----------
function sides(round) {
  const ids = X.people()
      .map((p) => p.id)
      .sort(),
    f = X.rng(X.seed ^ 0x51de);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = (f() * (i + 1)) | 0;
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  // each round takes up where the last one stopped, so an odd one out is not the same every time
  const n = ids.length,
    half = Math.max(1, Math.floor(n / 2)),
    from = (round - 1) * half;
  return ids.slice(0, Math.min(half, SEATS)).map((_, i) => ids[(from + i) % n]);
}
function phase(k, secs, n = 0) {
  X.send('pphase', { i: S.round, k, n: Math.round((G.time + secs) * 10), v: [n] });
}
function run() {
  if (!S.round || (S.phase == 'end' && G.time >= S.until && S.round < ROUNDS)) {
    if (G.time > 0.6 && X.people().length > 1) {
      X.send('pround', { i: S.round + 1, n: Math.round((G.time + HIDE) * 10), l: sides(S.round + 1) });
    }
    return;
  }
  if (S.phase == 'hide') {
    if (G.time >= S.until) {
      phase('hunt', HUNT);
    }
    return;
  }
  if (S.phase != 'hunt') {
    return;
  }
  const all = X.people(),
    hidden = all.filter(hider),
    hunters = all.filter((p) => !S.hide.includes(p.id));
  if (hidden.length == 1 && !S.last && (S.hide.length > 1 || S.until - G.time < RUSH + 5)) {
    X.send('plast', { a: hidden[0].id });
  }
  let won = null;
  if (!hidden.length) {
    won = 0;
  } else if (G.time >= S.until) {
    won = 1;
  }
  if (won === null) {
    return;
  }
  if (won) {
    for (const p of hidden) {
      X.add(p.id, 25, spin([p.p.x, p.p.y, p.p.z]));
    }
  } else {
    for (const p of hunters) {
      X.add(p.id, 15);
    }
  }
  phase('end', PAUSE, won);
}
function over(late) {
  if (!S) {
    return late ? { win: [] } : null;
  }
  if (!late && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.until)) {
    return null;
  }
  let top = -1,
    win = [];
  for (const p of X.people()) {
    // most rounds, then most bananas
    const n = (S.wins.get(p.id) || 0) * 1e4 + (p.score || 0);
    if (n > top) {
      top = n;
      win = [p.id];
    } else if (n == top) {
      win.push(p.id);
    }
  }
  return { win };
}

// ---------- everybody ----------
// what a hider looks at: a thing close by of another kind
function wanted(p) {
  const form = S.forms.get(p.id);
  if (!form) {
    return null;
  }
  AIM.set(0, 0, -1).applyQuaternion(G.cam.quaternion);
  const found = along(
    EYE.copy(G.cam.position),
    AIM,
    16,
    0.25,
    (q) => q.k != form.k && world.sets.has(q.k) && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 9,
  );
  return found?.q || null;
}
const lockNow = (p) => {
  const f = S.forms.get(p.id);
  if (f) {
    X.ask('pfix', { a: p.id, i: f.lock == null ? 1 : 0, n: Math.round((((p.yaw % 6.2832) + 6.2832) % 6.2832) * 100) });
  }
};
// locked: the thing stays where it is, and only the view moves
const still = (p) => !!p && hider(p) && p.alive && S?.forms.get(p.id)?.lock != null;
function become(p) {
  const q = wanted(p);
  if (q && S.forms.get(p.id).left > 0) {
    X.ask('pbe', { a: p.id, k: q.k });
  }
}
// every hider gives a little sound away now and then, more often towards the end
function whistles() {
  const start = S.until - HUNT,
    gap = S.until - G.time < RUSH ? RUSH_WHISTLE : WHISTLE;
  S.hide.forEach((id, i) => {
    const p = G.players.get(id);
    if (!p?.alive || S.out.has(id)) {
      return;
    }
    const at = S.beat.get(id) ?? start + 5 + i * 1.7;
    if (G.time < at) {
      S.beat.set(id, Math.min(at, G.time + gap));
      return;
    }
    S.beat.set(id, G.time + gap);
    S.heard.set(id, { t: G.time, p: p.p.clone() });
    X.sound('whistle', p.p);
    G.fx?.ring?.(V(p.p.x, p.p.y + 1.4, p.p.z), 1.6, 0.4, '#fff', 0);
  });
}
function rush() {
  const left = Math.ceil(S.until - G.time);
  if (left > RUSH) {
    return;
  }
  if (!S.rushed) {
    S.rushed = true;
    X.say('Hurry', '');
    X.sound('siren');
  }
  if (left <= 5 && left > 0 && left !== S.tick) {
    S.tick = left;
    X.sound('countdown');
  }
}
// a ring under the thing E would turn me into
let aimT = 0,
  aimed = null;
function point(me, dt) {
  if ((aimT -= dt) > 0) {
    return;
  }
  aimT = 0.25;
  const form = S.forms.get(me.id),
    q = form?.left > 0 && wanted(me);
  aimed = q || null;
  if (q) {
    G.fx?.ring?.(B.set(q.x, q.y + 0.12, q.z), 1.4, 0.3, '#ffcb1f');
  }
}
// what my keys do right now
function act(me, k) {
  if (!me?.alive || !S || !world || !G.canPlay()) {
    return;
  }
  const mine = hider(me);
  // a press that can not do it says why
  const no = (why) => {
    G.audio?.ui?.('error');
    G.ui?.toast?.(why);
  };
  const cooling = (mine ? k == 'taunt' : k == 'boo') && !ready(me.id);
  if (cooling && hunting()) {
    no('Ready in ' + wait(me.id));
  }
  if (mine && (S.phase == 'hide' || S.phase == 'hunt')) {
    if (k == 'copy') {
      const form = S.forms.get(me.id);
      if (!form?.left) {
        no('No changes left');
      } else if (!wanted(me)) {
        no('Aim at a thing nearby');
      }
    }
    if (k == 'taunt' && !hunting()) {
      no('Taunt once they hunt');
    }
    if (k == 'lock') {
      lockNow(me);
    }
    if (k == 'copy') {
      become(me);
    }
    if (k == 'taunt' && hunting() && ready(me.id)) {
      X.ask('ptaunt', { a: me.id });
    }
  } else if (!mine && hunting() && k == 'boo' && ready(me.id)) {
    X.ask('phoot', { a: me.id });
  }
}
function update(dt) {
  if (!S || !world) {
    return;
  }
  settle(dt);
  looks(dt);
  probes(dt);
  const me = G.self(),
    I = G.input;
  if (hunting()) {
    whistles();
    rush();
  }
  if (me && I) {
    if (hider(me)) {
      // on a pad X copies, so lock has the zoom trigger, which a thing without a gun does not need
      if (I.pad ? I.altHit : I.reloadHit) {
        act(me, 'lock');
      }
      if (I.useHit) {
        act(me, 'copy');
      }
      if (I.emoteHit) {
        act(me, 'taunt');
      }
      if (me.alive && (S.phase == 'hide' || S.phase == 'hunt')) {
        point(me, dt);
      }
    } else if (I.useHit) {
      act(me, 'boo');
    }
  }
  // the last one never runs out of jetpack
  const last = S.last && G.players.get(S.last);
  if (last && hunting() && G.mine(last)) {
    last.fuel = 1;
  }
  if (X.host) {
    run();
  }
}
function cover(on, secs) {
  if (on && !blind) {
    blind = document.createElement('div');
    blind.className = 'm3-blind';
    blind.innerHTML =
      '<svg viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="#fff6e6" stroke-width="7" stroke-linecap="round"><path d="M10 24q18 20 38 0M72 24q18 20 38 0"/><path d="M16 35l-6 9M29 39v11M42 35l6 9M78 35l-6 9M91 39v11M104 35l6 9"/></g></svg><b></b><span>They are hiding</span>';
    document.getElementById('hud')?.prepend(blind);
  }
  if (blind) {
    blind.hidden = !on;
    if (on) {
      const n = String(secs),
        b = blind.querySelector('b');
      if (b.textContent != n) {
        b.textContent = n;
        X.sound('countdown');
      }
    }
  }
}
const CLOCK = icon('clock', '', '#4be1ff');
const TIPS = {
  lock: 'Hold still, so you can look around without moving',
  Unlock: 'Move again',
  copy: 'Look at a thing to become it',
  taunt: 'Make noise for bananas',
  Blast: 'Blow the hunters away',
  boo: 'Nearby hiders jump',
};
const clock = (s) => ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0');
const BUTTONS = [
  ['lock', 'ink', 'press'],
  ['copy', 'yel', 'equip'],
  ['taunt', 'white', 'start'],
  ['boo', 'yel', 'start'],
];
function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-props';
  box.innerHTML =
    '<div class="m3-pill"><span class="m3-role"></span><span class="m3-when">' +
    CLOCK +
    '<b></b></span><i></i><em hidden></em></div><div class="m3-btns">' +
    BUTTONS.map(
      ([k, c, snd]) =>
        `<button type="button" class="btn ${c} m3-${k}" data-snd="${snd}" hidden><span></span><kbd></kbd></button>`,
    ).join('') +
    '</div><small></small>';
  root.append(box);
  const q = (s) => box.querySelector(s);
  E = {
    box,
    role: q('.m3-role'),
    when: q('.m3-when'),
    time: q('b'),
    left: q('i'),
    wins: q('em'),
    soon: q('small'),
    btn: {},
  };
  for (const [k] of BUTTONS) {
    const b = q('.m3-' + k);
    E.btn[k] = { e: b, text: b.querySelector('span'), key: b.querySelector('kbd') };
    // let go of it, or the next jump on Space would press it again
    b.onclick = () => {
      b.blur();
      act(G.self(), k);
    };
  }
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const show = (e, v) => {
  if (e.hidden == v) {
    e.hidden = !v;
  }
};
// one button: what it says, which key, and whether it can be pressed now
function button(k, on, text, key, can = true, tip = TIPS[k]) {
  const b = E.btn[k];
  show(b.e, on);
  if (!on) {
    return;
  }
  set(b.text, text);
  if (b.e.dataset.tip !== tip) {
    b.e.dataset.tip = tip;
  }
  b.e.setAttribute('aria-disabled', !can);
  set(b.key, G.input?.keyOf?.(G.input.pad && k == 'lock' ? 'zoom' : key) || '');
  b.e.classList.toggle('m3-off', !can);
}
const wait = (id) => Math.max(0, Math.ceil((S.cool.get(id) ?? 0) - G.time));
// the word on the left of the box on top
function roleWord(waiting, back, mine) {
  if (waiting) {
    return X.people().length < 2 ? 'Waiting for players' : 'Get ready';
  }
  if (back) {
    return 'Back in';
  }
  if (S.phase == 'end') {
    return 'Next round';
  }
  return mine ? 'Hide' : 'Hunt';
}
function draw() {
  if (!E || !S || !world) {
    return;
  }
  const me = G.self(),
    mine = !!me && hider(me),
    t = Math.max(0, Math.ceil(S.until - G.time)),
    form = me && S.forms.get(me.id);
  const playing = !!me?.alive && G.phase == 'play' && (S.phase == 'hide' || S.phase == 'hunt'),
    thing = playing && mine && !!form;
  const hunter = playing && !mine && hunting();
  cover(!!me && !mine && S.phase == 'hide' && G.phase == 'play', t);
  // a thing holds no gun, so the weapon boxes go (variants3.css)
  E.box.classList.toggle('m3-hiding', thing);
  const back = me && !me.alive ? Math.max(0, Math.ceil((S.back.get(me.id) ?? 0) - G.time)) : 0;
  const waiting = S.phase == 'wait';
  set(E.role, roleWord(waiting, back, mine));
  show(E.when, !waiting);
  set(E.time, clock(back || t));
  set(E.left, S.round ? S.hide.filter((id) => !S.out.has(id) && G.players.has(id)).length + ' still hidden' : '');
  const tally = S.phase == 'hide' || S.phase == 'hunt' ? '' : standing();
  set(E.wins, tally);
  show(E.wins, !!tally);
  const last = thing && S.last === me.id,
    cd = me ? wait(me.id) : 0,
    what = thing && form.left > 0 ? aimed : null;
  button(
    'lock',
    thing,
    form?.lock == null ? 'Hold still' : 'Move',
    'reload',
    true,
    form?.lock == null ? TIPS.lock : TIPS.Unlock,
  );
  button('copy', thing, (what ? 'Be ' + NAMES[what.k] : 'Copy') + ', ' + form?.left + ' left', 'use', !!what);
  button(
    'taunt',
    thing && hunting(),
    (last ? 'Blast' : 'Taunt') + (cd ? ' ' + cd + 's' : ''),
    'emote',
    !cd,
    last ? TIPS.Blast : TIPS.taunt,
  );
  button('boo', hunter, 'Boo' + (cd ? ' ' + cd + 's' : ''), 'use', !cd);
  // how it goes, for the first round of each side. After that the buttons say it
  const hunts = hunter ? 'props_hunt' : '';
  const side = thing ? 'props_hide' : hunts;
  if (side && S.taught?.[side] === undefined) {
    (S.taught ||= {})[side] = once(side) ? S.round : -1;
  }
  let note = '';
  if (side && S.taught[side] === S.round) {
    const hide = form?.lock == null ? 'Copy a thing, hold still' : 'Look around freely';
    note = thing ? hide : 'Wrong things explode';
  }
  set(E.soon, note);
}

// ---------- bots ----------
const minds = new Map();
function mind(b) {
  let o = minds.get(b.id);
  if (!o) {
    minds.set(b.id, (o = { go: V(), last: V(), at: null, fire: false, run: true, round: -1, swapped: false }));
  }
  if (o.round != S.round) {
    Object.assign(o, {
      round: S.round,
      try: G.time + HIDE + 6 + Math.random() * 6,
      spot: null,
      next: 0,
      saw: null,
      sawT: -9,
      still: 0,
      sus: new Map(),
      check: null,
      taunt: G.time + HIDE + Math.random() * 15,
      boo: G.time + HIDE + 5 + Math.random() * 12,
    });
  }
  return o;
}
// from the eyes of a to a point, up = how high above it to look
function sight(a, at, up = 0.8) {
  C.set(at.x - a.p.x, at.y + up - a.p.y - 2.3 * a.scale, at.z - a.p.z);
  const d = C.length() || 1;
  return !G.world.ray(V(a.p.x, a.p.y + 2.3 * a.scale, a.p.z), C.divideScalar(d), d - 0.8);
}
const clear = (a, b) => sight(a, b.p, b.scale);
function hideBot(b, o) {
  let near = null,
    far = 9;
  for (const p of X.people()) {
    if (!hider(p) && p.alive) {
      const d = p.p.distanceTo(b.p);
      if (d < far) {
        far = d;
        near = p;
      }
    }
  }
  if (hunting() && G.time > o.taunt) {
    const last = S.last === b.id;
    // the last one keeps its blast for company, the others show off when nobody is close
    if (ready(b.id) && (last ? far < BLAST_R - 2 : far > 10)) {
      X.ask('ptaunt', { a: b.id });
      o.taunt = G.time + (last ? 1 : 10 + Math.random() * 18);
    } else {
      o.taunt = G.time + 1;
    }
  }
  // found out: off to another place
  const chased = hunting() && near && G.time > o.still && (G.time - (b.hurtT ?? -9) < 3 || far < 4);
  if (!o.spot || chased) {
    let best = null,
      top = -1e9;
    for (let i = 0; i < 8; i++) {
      const q = world.list[(Math.random() * world.list.length) | 0];
      const s =
        Math.random() * 8 -
        Math.hypot(q.x - b.p.x, q.z - b.p.z) * 0.2 +
        (near ? Math.hypot(q.x - near.p.x, q.z - near.p.z) * 0.5 : 0);
      if (s > top) {
        top = s;
        best = q;
      }
    }
    o.spot = best;
    o.still = G.time + 6;
    o.swapped = false;
    o.next = G.time + (hunting() ? 7 : HIDE);
  }
  const q = o.spot,
    dx = q.x + 1.5,
    dz = q.z + 0.4,
    there = Math.hypot(b.p.x - dx, b.p.z - dz) < 2.2 || (G.time > o.next && !chased);
  if (there) {
    o.go.copy(b.p);
    o.run = false;
    const f = S.forms.get(b.id);
    // look like the neighbour and hold still
    if (X.host && f) {
      if (!o.swapped && f.left > 0 && f.k != q.k && Math.hypot(q.x - b.p.x, q.z - b.p.z) < 6) {
        o.swapped = true;
        X.ask('pbe', { a: b.id, k: q.k });
      }
      if (f.lock == null) {
        X.ask('pfix', { a: b.id, i: 1, n: Math.round(q.yaw * 100) % 628 });
      }
    }
  } else {
    o.go.set(dx, G.world.ground(dx, dz, q.y + 1.5), dz);
    o.run = true;
  }
  o.at = null;
  o.fire = false;
  if (!o.run) {
    resting(b);
  }
  return o;
}
// or js/bots.js takes standing still for being stuck
const resting = (b) => {
  const m = G.bots.brain?.(b.id);
  if (m) {
    m.idle = G.time + 0.5;
  }
};
// A hunter knows nothing it could not see. A thing that moves in front of it gets more and more suspicious, one that
// stands still never does. Whistles only tell roughly where. The rest is guessing: it walks up to a thing and hits it,
// and a wrong guess costs it health like anybody's.
const LOOK = 0.4,
  SIGHT = 26,
  WIDE = 0.35,
  LOSE = 2.5,
  GUESS = { easy: 0.35, medium: 0.55, hard: 0.8 },
  REST = { easy: 10, medium: 7, hard: 5 },
  KEEN = { easy: 0.5, medium: 1, hard: 1.5 };
const ahead = (b, p) =>
  (-Math.sin(b.yaw) * (p.x - b.p.x) - Math.cos(b.yaw) * (p.z - b.p.z)) / (Math.hypot(p.x - b.p.x, p.z - b.p.z) || 1);
const skill = (k) => k[G.net?.level || G.save.data.set.bots] || k.medium;
function watch(b, o) {
  for (const p of X.people()) {
    if (!hider(p) || !p.alive) {
      continue;
    }
    const d = p.p.distanceTo(b.p),
      pace = Math.hypot(p.v.x, p.v.z),
      was = o.sus.get(p.id) || 0;
    const moves = pace > 0.8 && d < SIGHT && (d < 3 || ahead(b, p.p) > WIDE) && clear(b, p);
    const now = moves
      ? was + LOOK * skill(KEEN) * Math.min(1, pace / 5) * (1.1 - d / SIGHT)
      : Math.max(0, was - LOOK * 0.2);
    o.sus.set(p.id, now);
    if (now >= 1) {
      o.sus.set(p.id, 0);
      o.saw = p;
      o.sawT = G.time;
      o.last.copy(p.p);
      return;
    }
  }
}
// something close by to try: a real thing or a hider, all the same to it
function pick(b) {
  const l = [];
  for (const q of things()) {
    const d = Math.hypot(q.x - b.p.x, q.z - b.p.z);
    if (d < 11 && Math.abs(q.y - b.p.y) < 4) {
      l.push(q);
    }
  }
  for (const p of X.people()) {
    if (hider(p) && p.alive && Math.hypot(p.p.x - b.p.x, p.p.z - b.p.z) < 11 && Math.abs(p.p.y - b.p.y) < 4) {
      l.push(p);
    }
  }
  const q = l[(Math.random() * l.length) | 0];
  if (!q) {
    return null;
  }
  // only where it stands now: if it walks off, the bot does not know where to
  return q.p ? { at: q.p.clone(), who: q, thing: null } : { at: V(q.x, q.y, q.z), who: null, thing: q };
}
// a whack at the place it picked. A hider who is still there is caught, a thing is paid for
function strike(b, o) {
  const { at, who, thing } = o.check;
  o.check = null;
  const mid = V(at.x, at.y + 0.8, at.z);
  G.fx?.ring?.(mid, 1.4, 0.2, '#fff', 0);
  X.sound('tap', mid);
  if (who) {
    if (!who.alive || !hider(who) || Math.hypot(who.p.x - at.x, who.p.z - at.z) > 1.5 || !clear(b, who)) {
      return;
    }
    o.saw = who;
    o.sawT = G.time;
    o.last.copy(who.p);
    G.fx?.pop?.('Bonk', mid, 30, '#ffcb1f', true);
    G.rules.hit(who, 20, { by: b.id, w: 'spike' });
  } else if (X.host) {
    pay(b, thing, HARM);
  }
}
// the newest noise it could hear from here, and where that came from
function heard(b) {
  let call = null,
    last = G.time - 6;
  for (const p of X.people()) {
    const n = S.heard.get(p.id);
    if (hider(p) && p.alive && n && n.t > last && n.p.distanceTo(b.p) < 35) {
      last = n.t;
      call = n.p;
    }
  }
  return call;
}
function huntBot(b, o) {
  o.at = null;
  o.fire = false;
  o.run = true;
  if (S.phase != 'hunt') {
    o.go.copy(b.p);
    o.run = false;
    resting(b);
    return o;
  }
  if (G.time > o.boo && ready(b.id)) {
    o.boo = G.time + 3 + Math.random() * 6;
    const call = heard(b);
    if ((call && call.distanceTo(b.p) < BOO_R) || Math.random() < 0.25) {
      X.ask('phoot', { a: b.id });
    }
  }
  if (G.time > o.still) {
    o.still = G.time + LOOK;
    if (!o.saw) {
      watch(b, o);
    }
  }
  const p = o.saw;
  if (p?.alive && hider(p) && G.time - o.sawT < LOSE) {
    o.at = p;
    o.fire = clear(b, p);
    o.check = null;
    // out of sight it only knows where that one was last
    if (o.fire) {
      o.sawT = G.time;
      o.last.copy(p.p);
    }
    o.go.copy(o.last);
    return o;
  }
  if (p) {
    o.saw = null;
    o.next = G.time + 3;
    o.go.copy(o.last);
  }
  if (o.check) {
    const { at } = o.check;
    o.go.copy(at);
    if (Math.hypot(at.x - b.p.x, at.z - b.p.z) < 3.2) {
      strike(b, o);
    } else if (G.time > o.next) {
      o.check = null;
    }
    return o;
  }
  // round the things, and towards where a noise came from, roughly
  if (G.time > o.next || Math.hypot(o.go.x - b.p.x, o.go.z - b.p.z) < 2.5) {
    o.next = G.time + 7;
    // one try at a thing, then a good while just looking: or it would whack everything round it in one go
    if (b.hp > 35 && G.time > o.try) {
      o.try = G.time + skill(REST) + Math.random() * 4;
      if (Math.random() < skill(GUESS) && (o.check = pick(b))) {
        return o;
      }
    }
    const call = heard(b),
      c = call || world.list[(Math.random() * world.list.length) | 0],
      turn = Math.random() * 6.28,
      off = call ? 5 + Math.random() * 7 : 2;
    o.go.set(c.x + Math.sin(turn) * off, c.y, c.z + Math.cos(turn) * off);
  }
  return o;
}
function bot(b) {
  if (!S || !world || S.phase == 'wait' || S.phase == 'end') {
    return null;
  }
  return hider(b) ? hideBot(b, mind(b)) : huntBot(b, mind(b));
}

// what a new round gives every hider, the same on every page
function deal() {
  const f = X.rng(X.seed ^ Math.imul(S.round, 7919));
  S.forms = new Map(
    S.hide.map((id) => [id, { k: world.kinds[(f() * world.kinds.length) | 0], left: CHANGES, lock: null }]),
  );
}
const owns = (d, from) => G.players.get(d.a)?.owner === from;

export default {
  plain: false,
  still,
  hider,
  noRide: (p) => (hider(p) ? 'No rides while hiding' : ''),
  asks: ['pbe', 'pfix', 'ptaunt', 'phoot', 'poops'],
  start(x) {
    X = x;
    S = fresh();
    minds.clear();
    touched.clear();
    build();
    hook();
  },
  stop() {
    for (const p of G.players.values()) {
      if (p.disguised) {
        disguise(p, false);
        p.scale = 1;
      }
    }
    G.thirdPerson = false;
    drop();
    blind?.remove();
    E?.box.remove();
    E = blind = X = S = null;
    minds.clear();
  },
  update,
  onDie(d) {
    if (!S?.round || S.phase == 'end') {
      return;
    }
    const p = G.players.get(d.id),
      by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (!p) {
      return;
    }
    // a hunter is only away for a moment
    if (!hider(p)) {
      S.back.set(p.id, (p.respawnAt = G.time + DAZE));
      return;
    }
    disguise(p, false);
    S.out.add(p.id);
    found(p, by);
    if (by && X.host) {
      X.add(by.id, 10, d.p);
    }
  },
  // nothing hurts while they hide, and only hunters hurt, only hiders
  allow(to, by) {
    return hunting() && hider(to) && !hider(by);
  },
  weapon(p) {
    if (S && (S.phase == 'hide' || (hider(p) && S.phase != 'wait'))) {
      return '';
    }
    // handed back here, as handing it to js/variants.js would leave them that one gun only
    if (!p.w) {
      p.w = p.load[0];
    }
    return null;
  },
  respawn(p) {
    if (S && S.phase == 'hunt' && G.time < (S.back.get(p.id) ?? 0)) {
      return false;
    }
  },
  delay: 1,
  soon: (p) => !!S && G.time < (S.back.get(p.id) ?? 0),
  deadText: (p) => (S && G.time < (S.back.get(p.id) ?? 0) ? 'Back in ' + Math.ceil(S.back.get(p.id) - G.time) : ''),
  pace: (p) => (S && hunting() && S.last === p.id && hider(p) ? LAST_PACE : 1),
  // the hunters wait where they are
  move(p, v) {
    if (!S || S.phase != 'hide' || hider(p) || !p.alive) {
      return;
    }
    let a = S.anchor.get(p.id);
    if (!a || Math.hypot(a.x - p.p.x, a.z - p.p.z) > 4) {
      S.anchor.set(p.id, (a = p.p.clone()));
    }
    p.p.x = a.x;
    p.p.z = a.z;
    v.x = v.z = 0;
    v.y = Math.min(v.y, 0);
  },
  over,
  tally: (id) => S?.wins.get(id) || 0,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      r: S.round,
      ph: S.phase,
      until: S.until,
      hide: S.hide,
      out: [...S.out],
      last: S.last,
      forms: [...S.forms].map(([id, f]) => [id, f.k, f.left, f.lock]),
      wins: [...S.wins],
    };
  },
  restore(s) {
    if (!S || !world || !s) {
      return;
    }
    const ids = (l) => (Array.isArray(l) ? l.filter((k) => typeof k === 'string') : []);
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'hide', 'hunt', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.until = num(s.until) ? s.until : G.time;
    S.hide = ids(s.hide).slice(0, SEATS);
    S.out = new Set(ids(s.out));
    S.last = typeof s.last === 'string' ? s.last : null;
    S.forms = new Map();
    for (const e of Array.isArray(s.forms) ? s.forms : []) {
      if (Array.isArray(e) && typeof e[0] === 'string' && world.sets.has(e[1])) {
        S.forms.set(e[0], { k: e[1], left: clamp(e[2] | 0, 0, CHANGES), lock: num(e[3]) ? e[3] : null });
      }
    }
    S.wins = new Map(
      (Array.isArray(s.wins) ? s.wins : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && num(e[1])),
    );
  },
  on: {
    pround(d, from) {
      if (!S || !world || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS) || !Array.isArray(d.l)) {
        return;
      }
      Object.assign(S, { round: d.i, phase: 'hide', until: (d.n || 0) / 10, hide: d.l.slice(0, SEATS) });
      for (const m of [S.out, S.anchor, S.beat, S.heard, S.hurt, S.cool, S.back, S.hop, S.oops]) {
        m.clear();
      }
      Object.assign(S, { last: null, rushed: false, tick: 0 });
      deal();
      const me = G.self();
      if (me) {
        X.say(hider(me) ? 'Hide' : 'Hunt', 'Round ' + d.i + ' of ' + ROUNDS);
      }
      for (const p of G.players.values()) {
        if (G.mine(p) && !p.dummy) {
          G.rules.respawn(p);
        }
      }
    },
    pphase(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || (d.k != 'hunt' && d.k != 'end') || d.k == S.phase) {
        return;
      }
      S.phase = d.k;
      S.until = (d.n || 0) / 10;
      const me = G.self();
      if (d.k == 'hunt') {
        X.say(me && hider(me) ? 'Hold still' : 'Find them', '');
        X.sound('siren');
        return;
      }
      const won = d.v?.[0] === 1;
      // the ones who were found do not win with anybody
      for (const p of X.people()) {
        if (won ? hider(p) : !S.hide.includes(p.id)) {
          S.wins.set(p.id, (S.wins.get(p.id) || 0) + 1);
        }
      }
      reveal(won);
      X.say(won ? 'Hiders win' : 'Hunters win', standing());
      X.sound(me && S.hide.includes(me.id) == won ? 'win' : 'crown');
    },
    // a hider asks
    pbe(d, from) {
      if (!X.host || !S || !world || !owns(d, from) || !world.sets.has(d.k)) {
        return;
      }
      const p = G.players.get(d.a),
        f = S.forms.get(d.a);
      if (!p.alive || !hider(p) || !f || f.left <= 0 || f.k == d.k || (S.phase != 'hide' && S.phase != 'hunt')) {
        return;
      }
      for (const q of things()) {
        if (q.k == d.k && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 11) {
          return X.send('pform', { a: p.id, k: d.k, n: f.left - 1 });
        }
      }
    },
    // a taunt, or for the last one the blast
    ptaunt(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !ready(d.a)) {
        return;
      }
      const p = G.players.get(d.a);
      if (!p.alive || !hider(p)) {
        return;
      }
      if (S.last === p.id) {
        return X.send('pblast', { a: p.id });
      }
      const near = X.people().some((q) => q.alive && !hider(q) && q.p.distanceTo(p.p) < NEAR);
      X.add(p.id, near ? 5 : 2, spin([p.p.x, p.p.y, p.p.z]));
      X.send('pnoise', { a: p.id, i: (Math.random() * 1e6) | 0 });
    },
    phoot(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !ready(d.a)) {
        return;
      }
      const p = G.players.get(d.a);
      if (p.alive && !hider(p)) {
        X.send('pboo', { a: p.id, i: (Math.random() * 1e6) | 0 });
      }
    },
    // a hunter says what they just shot that was only a thing
    poops(d, from) {
      if (!X.host || !S || !hunting() || !owns(d, from) || !Object.hasOwn(NAMES, d.k) || !Array.isArray(d.p)) {
        return;
      }
      if (G.time - (S.oops.get(d.a) ?? -9) < 0.8) {
        return;
      }
      S.oops.set(d.a, G.time);
      X.send('poof', { a: d.a, k: d.k, p: d.p });
    },
    poof(d, from) {
      const p = G.players.get(d.a);
      if (S && world && p && fromHost(from) && Object.hasOwn(NAMES, d.k) && Array.isArray(d.p)) {
        backfire(p, d.k, d.p);
      }
    },
    pnoise(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from)) {
        noise(p, d.i | 0);
      }
    },
    pboo(d, from) {
      const p = G.players.get(d.a);
      if (S && world && p && fromHost(from)) {
        boo(p, d.i | 0);
      }
    },
    plast(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from) && S.last !== p.id) {
        lastOne(p);
      }
    },
    pblast(d, from) {
      const p = G.players.get(d.a);
      if (S && p && fromHost(from)) {
        blast(p);
      }
    },
    pfix(d, from) {
      if (X.host && S && owns(d, from) && S.forms.has(d.a)) {
        X.send('plock', { a: d.a, i: d.i ? 1 : 0, n: clamp(d.n | 0, 0, 628) });
      }
    },
    pform(d, from) {
      const f = S?.forms.get(d.a),
        p = G.players.get(d.a);
      if (!f || !p || !world?.sets.has(d.k) || !fromHost(from)) {
        return;
      }
      f.k = d.k;
      f.left = clamp(d.n | 0, 0, CHANGES);
      for (let i = 7; i--;) {
        G.fx?.puff?.({
          p: V(p.p.x + Math.random() - 0.5, p.p.y + Math.random() * 1.6, p.p.z + Math.random() - 0.5),
          s: 0.3,
          grow: 0.1,
          c: '#ffffff',
          c2: '#c9b199',
          life: 0.35,
        });
      }
      X.sound('pop', p.p);
    },
    plock(d, from) {
      const f = S?.forms.get(d.a),
        p = G.players.get(d.a);
      if (!f || !p || !fromHost(from)) {
        return;
      }
      f.lock = d.i ? (d.n || 0) / 100 : null;
      if (d.a === G.me) {
        X.sound('tap');
      }
    },
  },
};
