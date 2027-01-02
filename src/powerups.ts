import * as THREE from 'three';
import { G, V, clamp, rr } from './core.ts';
import { POWERS, KINDS } from './powers.ts';
import { icon } from './icons.ts';
import { Batch, mats } from './world/build.ts';
import { once } from './hints.ts';

// Power ups float about the map and work for a few seconds. The host says where they are and who got one ('pow').
// Everybody then runs the same clock: p.up = { kind: end time }, p.soak = what the shield still takes.
//
// Public (G.powers):
//   items -> Map slot -> { i, k, p, at }, there once G.time >= at       allowed() -> kinds the host may put down
//   has(p, kind)     hidden(p) -> nobody should aim at it from afar     haze(p) -> how much of the body to draw, 0..1
//   defend(target, by, dmg) -> [damage that gets through, shield left or undefined], for the owner of the target
const SOAK = 80,
  HEAL = 100,
  RAGE = 1.4,
  RAGE_TOP = 90; // rage alone never takes a full health player in one hit
const MOST = 5,
  BACK: [number, number] = [15, 25],
  STAYS = 45,
  REACH = 1.55,
  LOUD = 0.8;
let glow,
  shells,
  plates,
  spots = null,
  spotsOf = null,
  bag = [],
  hud = null,
  edge = null,
  label = 0;
const items = new Map(),
  meshes = [],
  A = V(),
  B = V(),
  X = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = V();
const P = (id) => G.players.get(id),
  arr = (p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];
// a match and Zombies hand them out the same way
const shared = () => G.mode == 'match' || G.mode == 'zombie';
const on = () => (shared() || G.mode == 'practice') && G.phase == 'play';
const play = (n, o) => G.audio?.play?.(n, o);

export const has = (p, k) => p.up?.[k] > G.time;
// what the bodies of players and bots ask for
export const run = (p) => {
  let picked;
  if (G.mode == 'horror') {
    picked = p.pace || 1;
  } else if (G.mode == 'zombie' && G.zombies.isDown(p)) {
    picked = 0.18;
  } else {
    picked = 1;
  }
  return (has(p, 'speed') ? 1.4 : 1) * picked * (G.variant?.pace?.(p) || 1);
};
export const spring = (p) => (has(p, 'jump') ? 1.55 : 1);
// shooting gives it away for a moment
const hidden = (p) => has(p, 'ghost') && !(G.time - p.loudT < LOUD);
const haze = (p) => p.haze ?? 1;

function defend(t, by, dmg) {
  if (by && by !== t && has(by, 'rage')) {
    dmg = Math.max(dmg, Math.min(RAGE_TOP, dmg * RAGE));
  }
  if (!has(t, 'shield')) {
    return [dmg, undefined];
  }
  const took = Math.min(t.soak, dmg);
  return [dmg - took, +(t.soak - took).toFixed(1)];
}

// the one close by, for the line on the HUD
function near(p) {
  let best = null,
    d = 8;
  if (on()) {
    for (const o of items.values()) {
      const l = Math.hypot(p.p.x - o.p.x, p.p.z - o.p.z);
      if (l < d && G.time >= o.at && Math.abs(p.p.y - o.p.y) < 6) {
        d = l;
        best = o;
      }
    }
  }
  return (
    best && {
      text:
        POWERS[best.k].n +
        ': ' +
        (best.k == 'heal' && p.hp >= p.maxHp ? 'you are full' : POWERS[best.k].d.toLowerCase()),
      key: '',
    }
  );
}

// ---------- places ----------
// the map's own, or good standing places far from each other, every third one up in the air
function places() {
  const W = G.world;
  if (spots && spotsOf === W.map) {
    return spots;
  }
  const own = W.spots.power;
  if (own?.length >= 6) {
    spotsOf = W.map;
    return (spots = own);
  }
  const open = (G.bots?.nav?.nodes || []).filter((n) => W.free(A.set(n.x, n.y + 0.05, n.z)));
  if (!open.length) {
    return own?.length ? own : W.crates || [];
  }
  const out = [],
    far = new Array(open.length).fill(1e9);
  let at = (Math.random() * open.length) | 0;
  for (let n = 0; n < 15; n++) {
    const q = open[at],
      p = V(q.x, q.y, q.z);
    if (n % 3 == 2 && W.free(A.set(q.x, q.y + 3, q.z)) && W.free(A.set(q.x, q.y + 5, q.z))) {
      p.y += 4;
    }
    out.push(p);
    let best = -1;
    open.forEach((o, i) => {
      far[i] = Math.min(far[i], Math.hypot(o.x - q.x, (o.y - q.y) * 1.3, o.z - q.z));
      if (far[i] > best) {
        best = far[i];
        at = i;
      }
    });
  }
  spotsOf = W.map;
  return (spots = out);
}
function deal() {
  const may = G.powers.allowed().filter((k) => Object.hasOwn(POWERS, k)),
    out = new Set([...items.values()].map((o) => o.k));
  bag = bag.filter((k) => may.includes(k));
  if (!bag.length) {
    bag = [...may].sort(() => Math.random() - 0.5);
  }
  // not two of a kind at once while there is another
  return bag.splice(
    Math.max(
      0,
      bag.findIndex((k) => !out.has(k)),
    ),
    1,
  )[0];
}
// host: slot i gets something new somewhere else. id took what was there
function next(i, wait, id = null) {
  // not under the lava of a map
  const over = G.world.map?.flood?.() || 0,
    old = items.get(i),
    list = places().filter((s) => s.y >= over),
    k = deal();
  if (!k || !list.length) {
    return;
  }
  let best = null,
    top = -1;
  for (let n = 0; n < 5; n++) {
    const s = list[(Math.random() * list.length) | 0];
    let d = 99;
    for (const o of items.values()) {
      d = Math.min(d, o.p.distanceTo(s));
    }
    if (d > top) {
      top = d;
      best = s;
    }
  }
  G.send('pow', { i, id, g: id ? old.k : null, k, p: arr(best), t: +wait.toFixed(1) });
}
// host: a broken machine gives one out. It is one of the usual ones, moved here
function drop(at) {
  if (!G.isHost || !shared() || G.phase != 'play') {
    return;
  }
  const k = deal();
  if (!k) {
    return;
  }
  let i = 0;
  while (i < MOST && items.has(i)) {
    i++;
  }
  if (i == MOST) {
    i = (Math.random() * MOST) | 0;
  }
  G.send('pow', { i, id: null, g: null, k, p: arr(at), t: 0.6 });
}
// host: item i goes to somebody who did not walk to it, a fetching monkey
function give(i, id) {
  const o = items.get(i),
    q = P(id);
  if (!G.isHost || !o || !q?.alive || G.time < o.at) {
    return;
  }
  if (G.mode == 'match') {
    next(i, rr(...BACK), id);
    G.rules?.addScore?.(id, 1, 'power');
  } else {
    grant(q, o.k);
    o.at = G.time + 3;
    o.t = 0;
  }
}
const touches = (q, p) =>
  q.alive &&
  Math.hypot(q.p.x - p.x, q.p.z - p.z) < REACH + q.r * q.scale &&
  p.y > q.p.y - 1.9 &&
  p.y < q.p.y + q.h * q.scale + 0.9;
function host() {
  const match = shared();
  if (match) {
    const n = Math.min(MOST, Math.ceil(places().length * 0.6));
    for (let i = 0; i < n; i++) {
      if (!items.has(i)) {
        next(i, 3 + i * 1.5);
      }
    }
  }
  for (const o of [...items.values()]) {
    if (G.time < o.at) {
      continue;
    }
    // nobody can get there or wants it
    if (
      match &&
      (G.time - o.at > STAYS + o.i * 3 || (G.world.map?.flood && G.world.hazard(o.p.x, o.p.y, o.p.z, G.time)))
    ) {
      next(o.i, 1);
      continue;
    }
    A.copy(o.p).y += 1.2;
    for (const q of G.players.values()) {
      // a car picks one up for whoever drives it. A heart nobody needs stays
      const car = G.vehicles?.of?.(q.id);
      if (
        q.dummy ||
        G.zombies?.isDown(q) ||
        !(car
          ? q.alive && Math.hypot(car.p.x - A.x, car.p.z - A.z) < car.r + 1 && Math.abs(car.p.y - o.p.y) < 3
          : touches(q, A))
      ) {
        continue;
      }
      if (o.k == 'heal' && q.hp >= q.maxHp && !q.st?.burn) {
        continue;
      }
      if (match) {
        next(o.i, rr(...BACK), q.id);
        G.rules?.addScore?.(q.id, 1, 'power');
      } else {
        grant(q, o.k);
        o.at = G.time + 3;
        o.t = 0;
      }
      break;
    }
  }
}
// practice: one of each in a row, on free ground near the start and out of the way of everything else there
function stand() {
  const W = G.world,
    from = W.spawns[0] || V(),
    bx = W.bounds.x - 1.5,
    bz = W.bounds.z - 1.5,
    n = KINDS.length,
    GAP = 2.2,
    busy = [...W.spawns, ...W.crates, ...W.pads.map((p) => p.p)];
  for (const s of Object.values(W.spots)) {
    for (const q of Array.isArray(s) ? s : [s]) {
      busy.push(...(q.a ? [q.a, q.b] : [q.p || q]));
    }
  }
  const row = (x, z, dx, dz) => KINDS.map((_, i) => V(x + dx * GAP * i, 0, z + dz * GAP * i));
  const open = (p) =>
    Math.abs(p.x) > 7 &&
    Math.abs(p.x) < bx &&
    Math.abs(p.z) < bz &&
    W.free(A.set(p.x, 0.05, p.z), 1, 3) &&
    busy.every((q) => q.y > 3 || Math.hypot(q.x - p.x, q.z - p.z) > 3);
  let best = null,
    near = 1e9;
  for (let x = -bx; x < bx; x++) {
    for (let z = -bz; z < bz; z++) {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ]) {
        const l = Math.hypot(x + (dx * GAP * n) / 2 - from.x, z + (dz * GAP * n) / 2 - from.z);
        if (l < near) {
          const r = row(x, z, dx, dz);
          if (r.every(open)) {
            near = l;
            best = r;
          }
        }
      }
    }
  }
  // each on a little pedestal in its colour, all of them one mesh
  const b = new Batch();
  clearPlates();
  (best || (W.spots.power || W.crates).slice(0, n)).forEach((p, i) => {
    items.set(i, { i, k: KINDS[i], p: p.clone(), at: 0, t: 0 });
    b.thing('match_plate', p.x, p.y, p.z, 0, 1, POWERS[KINDS[i]].c);
  });
  G.scene.add((plates = b.mesh(mats.decor)));
}
function clearPlates() {
  if (!plates) {
    return;
  }
  plates.removeFromParent();
  plates.geometry.dispose();
  plates.children[0]?.geometry.dispose();
  plates = null;
}

// ---------- getting and losing ----------
const TUNE = { heal: 1.12, speed: 1.26, jump: 1.34, shield: 0.84, fuel: 0.94, rage: 0.7, ghost: 1 };
function grant(p, k) {
  const D = POWERS[k],
    me = p.id == G.me;
  if (k == 'heal') {
    p.hp = Math.min(p.maxHp, p.hp + HEAL);
    delete p.st.burn;
  } else {
    (p.up ||= {})[k] = G.time + D.secs;
    if (k == 'shield') {
      p.soak = SOAK;
    }
  }
  A.copy(p.p).y += 1.4 * p.scale;
  burst(A, D.c, me);
  play('power', me ? { own: true, pitch: TUNE[k] } : { p: A, pitch: TUNE[k] });
  if (me) {
    name(k);
  }
}
function burst(p, c, me) {
  const fx = G.fx;
  if (!fx) {
    return;
  }
  fx.ring(p, 3.2, 0.4, c, 0);
  fx.ring(p, 2.2, 0.3, '#fff', 1);
  for (let i = me ? 9 : 16; i--;) {
    const a = rr(0, 6.28),
      v = V(Math.cos(a) * 8, rr(-2, 8), Math.sin(a) * 8);
    fx.spark({ p, v, s: rr(0.5, 1.1), c: i % 3 ? c : '#fff', life: rr(0.2, 0.45), g: 10, line: 0.7 });
    if (i % 3 == 0) {
      fx.cube({
        p,
        v: v.multiplyScalar(0.7),
        s: rr(0.12, 0.22),
        c: i % 2 ? c : '#fff',
        life: rr(0.5, 1),
        g: 16,
        b: 0.4,
        fl: p.y - 1.3,
      });
    }
  }
}
function clear(p) {
  if (p) {
    p.up = {};
    p.soak = 0;
    p.haze = 1;
  }
}
function onPow(d, from) {
  if ((from !== G.me && from !== G.net?.hostId) || !on()) {
    return;
  }
  const old = items.get(d.i),
    p = P(d.id);
  if (old && !p && G.time >= old.at) {
    A.copy(old.p).y += 1.2;
    G.fx?.puff?.({ p: A, s: 0.7, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
  }
  items.set(d.i, { i: d.i, k: d.k, p: V(...d.p), at: G.time + d.t, t: 0 });
  if (p?.alive && d.g) {
    grant(p, d.g);
  }
}
function onHurt(d) {
  const p = P(d.id);
  if (!p || d.s == null || !has(p, 'shield')) {
    return;
  }
  p.soak = Math.min(p.soak, d.s);
  p.shockT = 1;
  A.copy(p.p).y += 1.5 * p.scale;
  const o = p.id == G.me ? { own: true } : { p: A };
  if (p.soak > 0) {
    return play('clank', o);
  }
  delete p.up.shield;
  play('crack', o);
  G.fx?.ring?.(A, 3.4, 0.35, '#bfe0ff', 0);
  for (let i = 16; i--;) {
    const a = rr(0, 6.28);
    G.fx?.cube?.({
      p: A,
      v: B.set(Math.cos(a) * rr(3, 8), rr(1, 8), Math.sin(a) * rr(3, 8)),
      s: rr(0.14, 0.3),
      c: i % 3 ? '#4b9bff' : '#e4f2ff',
      life: rr(0.5, 1),
      g: 18,
      b: 0.4,
      fl: p.p.y,
    });
  }
}

// ---------- late joiners ----------
function snapshot() {
  if (!shared()) {
    return null;
  }
  const up = [];
  for (const p of G.players.values()) {
    for (const k in p.up) {
      if (has(p, k)) {
        up.push([p.id, k, p.up[k] - G.time, p.soak || 0]);
      }
    }
  }
  return { items: [...items.values()].map((o) => [o.i, o.k, o.p.x, o.p.y, o.p.z, o.at - G.time]), up };
}
function restore(s) {
  if (G.isHost || !shared() || !s || typeof s !== 'object') {
    return;
  }
  const num = Number.isFinite,
    list = (x) => (Array.isArray(x) ? x.slice(0, 64).filter(Array.isArray) : []),
    kind = (k) => typeof k === 'string' && Object.hasOwn(POWERS, k);
  items.clear();
  for (const [i, k, x, y, z, t] of list(s.items)) {
    if (Number.isInteger(i) && i >= 0 && i < MOST && kind(k) && [x, y, z, t].every(num)) {
      items.set(i, { i, k, p: V(x, y, z), at: G.time + clamp(t, -99, 60), t: 0 });
    }
  }
  for (const [id, k, t, soak] of list(s.up)) {
    const p = P(id);
    if (!p?.alive || !kind(k) || !num(t) || t <= 0) {
      continue;
    }
    (p.up ||= {})[k] = G.time + Math.min(t, POWERS[k].secs);
    if (k == 'shield') {
      p.soak = clamp(num(soak) ? soak : 0, 0, SOAK);
    }
  }
}

// ---------- looks ----------
// one draw call for all soft glows, and one for all shields
function buildLooks() {
  const many = (geo, mat, n, order) => {
    const o = new THREE.InstancedMesh(geo, mat, n);
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const glow = o as THREE.InstancedMesh & { k?: THREE.InstancedBufferAttribute };
    geo.setAttribute('k', (glow.k = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)));
    o.frustumCulled = false;
    o.count = 0;
    o.renderOrder = order;
    G.scene.add(o);
    return o;
  };
  glow = many(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float k; varying vec2 U; varying vec3 C; varying float K;
      void main() {
        U = position.xy; C = instanceColor; K = k;
        vec4 m = viewMatrix * vec4(instanceMatrix[3].xyz, 1.);
        m.xy += position.xy * instanceMatrix[0].x; m.z -= .9;
        gl_Position = projectionMatrix * m;
      }`,
      fragmentShader: `varying vec2 U; varying vec3 C; varying float K;
      void main() {
        float r = length(U);
        if (r > 1.) discard;
        gl_FragColor = vec4(mix(C, vec3(1.), (1. - smoothstep(0., .45, r)) * .55), pow(1. - r, 1.6) * K);
      }`,
    }),
    24,
    5,
  );
  shells = many(
    new THREE.SphereGeometry(1.95, 28, 20),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: `attribute float k; varying vec3 N, W, L; varying float K;
      void main() {
        vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; W = m.xyz; L = position / 1.95; K = k;
        gl_Position = projectionMatrix * m;
      }`,
      // K: whole part 0 to 10 = just hit, the rest = strength left. A honeycomb that fades as it gets weaker
      fragmentShader: `uniform float t; varying vec3 N, W, L; varying float K;
      float hex(vec2 p) { p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
      void main() {
        float shock = floor(K) / 10., left = fract(K), e = 1. - abs(dot(normalize(N), normalize(-W)));
        vec2 u = vec2(atan(L.z, L.x) * 2.3873, L.y * 4.6), r = vec2(1., 1.7320508), h = r * .5;
        vec2 a = mod(u, r) - h, b = mod(u - h, r) - h, c = dot(a, a) < dot(b, b) ? a : b;
        float line = smoothstep(.41, .47, hex(c)) * (1. - abs(L.y) * .8), rim = smoothstep(.62, .68, e);
        float wave = 1. - smoothstep(0., .12, abs(fract(t * .45) * 2.4 - 1.2 - L.y));
        float o = mix(.05, .1, left) + line * mix(.2, .42, left) + rim * mix(.28, .72, left) + wave * .22 + shock * .5;
        gl_FragColor = vec4(mix(vec3(.22, .55, 1.), vec3(.86, .95, 1.), clamp(line * .5 + rim * .3 + shock + wave * .3, 0., 1.)), min(.92, o));
      }`,
    }),
    16,
    6,
  );
}
function put(o, x, y, z, s, c, k) {
  if (o.count >= o.instanceMatrix.count) {
    return;
  }
  const i = o.count++;
  o.setMatrixAt(i, X.compose(S.set(x, y, z), Q, B.setScalar(s)));
  o.instanceColor.setXYZ(i, c.r, c.g, c.b);
  o.k.setX(i, k);
}
const sent = (o) => {
  o.visible = o.count > 0;
  if (o.visible) {
    o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.k.needsUpdate = true;
  }
};
// these shaders write straight to the screen, so the colours go in as they are seen
const COL = Object.fromEntries(KINDS.map((k) => [k, new THREE.Color(POWERS[k].c).convertLinearToSRGB()]));
const bounceIn = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
function thing() {
  const m = G.assets.mesh('pwHeal');
  m.castShadow = false;
  G.scene.add(m);
  return m;
}
function spark(x, y, z, vx, vy, vz, s, c, life, line) {
  G.fx?.spark?.({ p: S.set(x, y, z), v: B.set(vx, vy, vz), s, c, life, g: 0, line });
}
function draw(dt, raw) {
  const t = G.time;
  let n = 0;
  glow.count = shells.count = 0;
  if (on()) {
    for (const o of items.values()) {
      if (t < o.at) {
        continue;
      }
      const D = POWERS[o.k],
        m = (meshes[n] ||= thing());
      if (!o.t && t > 1) {
        A.copy(o.p).y += 1.2;
        G.fx?.ring?.(A, 1.8, 0.3, D.c, 0);
      }
      o.t += raw;
      const s = bounceIn(Math.min(1, o.t * 2.6)),
        y = o.p.y + 1.25 + Math.sin(t * 2.1 + o.i * 1.7) * 0.16;
      n++;
      if (m.k != o.k) {
        G.assets.swap(m, D.mesh);
        m.k = o.k;
      }
      m.visible = true;
      m.position.set(o.p.x, y, o.p.z);
      m.rotation.set(Math.sin(t * 1.3 + o.i) * 0.1, t * 1.5 + o.i, 0);
      m.scale.setScalar(1.25 * s);
      put(glow, o.p.x, y, o.p.z, (1.75 + Math.sin(t * 3 + o.i) * 0.12) * s, COL[o.k], 0.8);
      if (dt && Math.random() < raw * 5) {
        spark(o.p.x + rr(-0.8, 0.8), y + rr(-0.9, 0.2), o.p.z + rr(-0.8, 0.8), 0, rr(1, 2.4), 0, 0.28, D.c, 0.5, 0.35);
      }
    }
  }
  for (; n < meshes.length; n++) {
    meshes[n].visible = false;
  }
  if (on()) {
    for (const p of G.players.values()) {
      if (p.alive && p.up) {
        aura(p, dt, raw);
      }
    }
  }
  sent(glow);
  sent(shells);
  shells.material.uniforms.t.value = t;
}
// what others see on somebody who has one
function aura(p, dt, raw) {
  const t = G.time,
    want = hidden(p) ? 0.13 + 0.05 * Math.sin(t * 5) : 1,
    was = haze(p);
  p.haze = Math.abs(was - want) < 0.01 ? want : was + (want - was) * Math.min(1, raw * 8);
  p.shockT = Math.max(0, (p.shockT || 0) - raw * 5);
  const m = G.monkes?.get(p.id);
  if (p.id == G.me && !m?.g.visible) {
    return;
  }
  const { x, y, z } = m?.vis || p.p,
    sc = p.scale || 1,
    some = (k) => dt && Math.random() < raw * k;
  if (has(p, 'shield')) {
    const end = p.up.shield - t,
      blink = end < 2 && (t * 6) % 1 < 0.4 ? 0.3 : 1;
    put(
      shells,
      x,
      y + 1.5 * sc,
      z,
      sc * (1 + 0.05 * p.shockT),
      COL.shield,
      Math.round(p.shockT * 10) + clamp((p.soak / SOAK) * blink, 0.02, 0.98),
    );
  }
  if (hidden(p)) {
    return;
  }
  if (has(p, 'rage')) {
    put(glow, x, y + 1.5 * sc, z, sc * (2.9 + 0.3 * Math.sin(t * 11)), COL.rage, 0.85);
    if (some(22)) {
      spark(
        x + rr(-0.9, 0.9),
        y + rr(0.3, 2.6),
        z + rr(-0.9, 0.9),
        0,
        rr(3, 6),
        0,
        rr(0.4, 0.8),
        Math.random() < 0.4 ? '#ffb02e' : '#ff4438',
        0.35,
        0.6,
      );
    }
  }
  if (has(p, 'speed') && Math.hypot(p.v.x, p.v.z) > 5 && some(34)) {
    spark(
      x + rr(-0.6, 0.6),
      y + rr(0.3, 2.5),
      z + rr(-0.6, 0.6),
      p.v.x * -0.25,
      0,
      p.v.z * -0.25,
      rr(0.9, 1.7),
      Math.random() < 0.3 ? '#fff' : '#ffcb1f',
      0.28,
      0.5,
    );
  }
  if (has(p, 'fuel')) {
    put(glow, x, y + 1.7 * sc, z, sc * (p.jet ? 2 : 1.5), COL.fuel, 0.7);
    if (dt && p.jet) {
      A.set(x, y + 1.2 * sc, z);
      G.fx?.trail?.('flame', A);
    }
  }
  if (has(p, 'jump')) {
    put(glow, x, y + 0.25, z, sc * 1.35, COL.jump, 0.8);
    if (p.v.y > 9 && some(24)) {
      G.fx?.ring?.(A.set(x, y + 0.1, z), 0.9, 0.3, '#3fe06a', 1);
    }
  }
}

// ---------- on screen ----------
// which drawing of js/icons.js each power up wears
const ICON = {
  speed: 'bolt',
  jump: 'jump',
  shield: 'shield',
  rage: 'rage',
  fuel: 'flame',
  ghost: 'disguise',
  heal: 'heal',
};
function buildHud() {
  const low = document.querySelector('#hud .h-low');
  if (!low) {
    return;
  }
  hud = { el: document.createElement('div'), k: {}, key: null };
  hud.el.id = 'pows';
  hud.el.hidden = true;
  hud.el.innerHTML =
    '<b hidden></b><div>' +
    KINDS.map((k) => `<i data-k="${k}" style="--c:${POWERS[k].c}" hidden>${icon(ICON[k], '')}</i>`).join('') +
    '</div>';
  low.append(hud.el);
  for (const i of hud.el.querySelectorAll('i')) {
    hud.k[i.dataset.k] = i;
  }
  hud.name = hud.el.firstChild;
  edge = document.createElement('div');
  edge.id = 'powedge';
  document.getElementById('hud').prepend(edge);
}
function name(k) {
  if (!hud) {
    return;
  }
  hud.name.textContent = POWERS[k].n;
  hud.name.style.color = POWERS[k].c;
  // what it does, the first time
  if (once('pow_' + k)) {
    const line = document.createElement('small');
    line.textContent = POWERS[k].d;
    line.style.cssText = 'display:block;font-size:.55em';
    hud.name.append(line);
  }
  hud.name.style.animation = 'none';
  void hud.name.offsetWidth;
  hud.name.style.animation = '';
  label = performance.now() + 1600;
  hud.last = k;
}
function drawHud() {
  const p = G.self(),
    named = performance.now() < label;
  let n = 0,
    top = null;
  for (const k of KINDS) {
    const e = hud.k[k],
      left = p?.alive && p.up?.[k] ? p.up[k] - G.time : 0,
      show = left > 0 || (k == 'heal' && named && hud.last == k);
    if (e.hidden == show) {
      e.hidden = !show;
    }
    if (!show) {
      continue;
    }
    n++;
    if (left > 0 && (!top || p.up[k] > p.up[top])) {
      top = k;
    }
    // the ring of the shield shows time or strength, whichever is nearer its end
    const f = k == 'heal' ? 1 : Math.min(left / POWERS[k].secs, k == 'shield' ? p.soak / SOAK : 1),
      q = (Math.ceil(f * 90) / 90).toFixed(3);
    if (e.f != q) {
      e.f = q;
      e.style.setProperty('--k', q);
    }
    const end = left > 0 && left < 2;
    if (e.end != end) {
      e.end = end;
      e.classList.toggle('end', end);
    }
  }
  if (hud.name.hidden == named) {
    hud.name.hidden = !named;
  }
  const none = !n && !named;
  if (hud.el.hidden != none) {
    hud.el.hidden = none;
  }
  if (hud.key != top) {
    hud.key = top;
    edge.className = top ? 'on' : '';
    if (top) {
      edge.style.setProperty('--c', POWERS[top].c);
    }
  }
}

// ---------- module ----------
export function init() {
  G.powers = {
    items,
    near,
    drop,
    give,
    has,
    hidden,
    haze,
    defend,
    snapshot,
    restore,
    allowed: () => G.rules?.powers?.() ?? KINDS,
  };
  buildLooks();
  buildHud();
  G.on('pow', onPow);
  G.on('hurt', onHurt);
  G.on('shot', (d) => {
    const p = P(d.id);
    if (p) {
      p.loudT = G.time;
    }
  });
  for (const e of ['die', 'spawn']) {
    G.on(e, (d) => clear(P(d.id)));
  }
  G.on('over', over);
}
function over() {
  items.clear();
  for (const p of G.players.values()) {
    clear(p);
  }
  label = 0;
}
export function reset(_, mode) {
  over();
  bag = [];
  spots = spotsOf = null;
  clearPlates();
  if (mode == 'practice') {
    stand();
  }
}
export function update(_, dt) {
  for (const p of G.players.values()) {
    for (const k in p.up) {
      if (G.time < p.up[k]) {
        if (k == 'fuel') {
          p.fuel = 1;
        }
        continue;
      }
      delete p.up[k];
      if (p.alive) {
        play('powerend', p.id == G.me ? { own: true } : { p: p.p, vol: 0.5 });
      }
    }
  }
  if (on() && G.isHost && dt) {
    host();
  }
  draw(dt, G.raw || 0);
  if (hud) {
    drawHud();
  }
}
