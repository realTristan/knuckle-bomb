// Buggy, tank and helicopter.
// The client that owns the driver moves the vehicle, the host moves empty ones. The host alone decides who gets in,
// when one blows up and when it comes back.
// 'veh' event, k: ask exit own s(tate) hurt hp die smash gun, or a kind name (this vehicle now stands here, brand new).
import * as THREE from 'three';
import { V, arr, clamp, lerp, rr, rng } from './core.js';
import { toon } from './toon.js';

const PI = Math.PI, TAU = PI * 2, RESPAWN = 20, REACH = 4.6, RATE = 1 / 12;
// size: mesh scale. len, rad: two upright cylinders at +-len. seat: where the rider's feet go, in metres
export const KINDS = {
  buggy: { hp: 260, size: 1.25, r: 2.2, h: 3.5, len: 1.3, rad: 1.5, seat: [0, .6, -.55], cam: [9.5, 5], armor: .6,
    top: 23, boost: 36, back: 10, acc: 24, turn: 2.5, grip: 7, drift: 1.5 },
  tank: { hp: 650, size: 1.1, r: 2.5, h: 3.2, len: .9, rad: 2, seat: [0, 1.5, -.8], cam: [11, 5.6], armor: .15,
    top: 10, boost: 10, back: 7, acc: 16, turn: 1.7, grip: 12, drift: 12 },
  chopper: { hp: 300, size: 1.2, r: 2.3, h: 3.6, len: 0, rad: 1.9, seat: [0, .5, .3], cam: [13, 5], armor: .3, hide: true,
    top: 21, rise: 11, acc: 2.6, ceil: 46 },
};
// used when the map names no spots
const SPOTS = { buggy: V(-12, 0, 26), tank: V(13, 0, 4), chopper: V(27, 0, 27) };
// stand in until the world module is there
const FLAT = {
  pads: [], ground: () => 0, solid: (x, y) => y < 0, collide: () => ({ ground: false, wallN: null, ceil: false }),
  ray: (o, d, max) => (d.y < 0 && -o.y / d.y <= max ? { t: -o.y / d.y, n: V(0, 1, 0), p: o.clone().addScaledVector(d, -o.y / d.y) } : null),
};

let G, W = FLAT, mode = 'menu', now = 0;
const list = [], shells = [], orders = new Map();
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), fwd = V(), side = V(), camAt = V(), Z = V(0, 0, 1);
const q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const P = id => G.players.get(id);
const ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const ahead = (yaw, out) => out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
const play = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });
const simulates = v => (v.driver ? G.mine(P(v.driver)) : G.isHost);
const of = id => { for (const v of list) if (v.driver === id && id != null) return v; return null; };
const say = (k, v, d = {}) => G.send('veh', { i: v.i, k, ...d });

export function init(g) {
  G = g;
  G.vehicles = {
    list, KINDS, of, hurt, drive, snapshot, restore,
    enter: p => ask(p), exit: p => leave(p),
    armor: id => { const v = of(id); return v ? KINDS[v.kind].armor : 1; },
    // host: put a new one somewhere. Gives back its index
    spawn(kind, p, yaw = 0) {
      if (!KINDS[kind] || !G.isHost || list.length > 11) return -1;
      const i = list.length ? Math.max(...list.map(v => v.i)) + 1 : 0;
      G.send('veh', { i, k: kind, p: arr(p), yaw });
      return i;
    },
  };
  G.on('veh', onVeh);
  G.on('die', d => unseat(d.id));
  G.on('renamed', d => { const v = of(d.from); if (v) v.driver = d.to; });
  G.on('gone', d => { orders.delete(d.id); unseat(d.id); });
}

// ---------- making and clearing ----------
function build(kind) {
  const A = G.assets, K = KINDS[kind], g = new THREE.Group(), m = { mat: toon(), ink: A.INK };
  const part = (k, parent, p) => { const o = A.mesh(k, m.mat, m.ink); if (p) o.position.set(...p); parent.add(o); return o; };
  const body = m.body = new THREE.Group();
  body.scale.setScalar(K.size);
  g.add(body);
  if (kind == 'buggy') {
    part('buggyB', body);
    m.wheels = [[1.18, .68, -1.2], [-1.18, .68, -1.2], [1.18, .62, 1.35], [-1.18, .62, 1.35]].map(([x, y, z], i) => {
      const hub = new THREE.Group(), w = part('buggyW', hub);
      hub.position.set(x, y, z);
      hub.scale.setScalar(i > 1 ? .91 : 1);
      if (x < 0) w.scale.x = -1;
      body.add(hub);
      return { hub, w, y, front: i > 1 };
    });
    m.gun = A.gun('minigun');
    m.gun.position.set(0, 3.2, -.75);
    m.gun.rotation.order = 'YXZ';
    m.gun.scale.setScalar(.72);
    body.add(m.gun);
  } else if (kind == 'tank') {
    part('tankB', body);
    m.turret = part('tankT', body, [0, 1.7, -.2]);
    m.turret.rotation.order = 'YXZ';
  } else {
    part('chopB', body);
    m.rotor = part('chopR', body, [0, 3.3, -.1]);
    m.tail = part('chopT', body, [.16, 2.78, -4.1]);
  }
  return Object.assign(m, { g });
}
function place(i, kind, p, yaw) {
  let v = list.find(q => q.i == i);
  if (v && v.kind != kind) { drop(v); v = null; }
  if (!v) {
    const K = KINDS[kind];
    v = { i, kind, K, p: V(), v: V(), home: V(), homeYaw: 0, r: K.r, maxHp: K.hp, m: build(kind), hits: new Map(), discs: [V(), V()] }; // the world remembers each disc between calls
    G.scene.add(v.m.g);
    list.push(v);
  }
  v.home.copy(p);
  v.homeYaw = yaw;
  fresh(v);
  return v;
}
function fresh(v) {
  v.p.copy(v.home);
  v.v.set(0, 0, 0);
  v.hits.clear();
  Object.assign(v, {
    yaw: v.homeYaw, hp: v.maxHp, driver: null, dead: false, backAt: 0, by: null, lastBy: null, lastByT: -99,
    steer: 0, pitch: 0, roll: 0, ground: true, climb: 0, fuel: 1, boosting: false, aimYaw: v.homeYaw, aimPitch: 0,
    seatYaw: v.kind == 'buggy' ? v.homeYaw : undefined, hideRider: !!v.K.hide,
    bounce: 0, bounceV: 0, lean: 0, leanV: 0, tilt: 0, kick: 0, spin: 0, roll0: 0, flash: 0, gunT: 0, bombT: 0, sndT: 0, smokeT: 0,
    smashT: 0, sendT: 0, restT: 0, hpT: 0, stuckT: 0, stuck: 0, stuckP: v.p.clone(), padT: 0, netT: -9, emptyT: now, age: 0, through: 0,
    to: v.p.clone(), toV: V(), toYaw: v.homeYaw, lastYaw: v.homeYaw, turnV: 0, vx: 0, vz: 0,
  });
  v.m.g.visible = true;
  pose(v, 0);
}
function drop(v) {
  const i = list.indexOf(v);
  if (i >= 0) list.splice(i, 1);
  G.scene.remove(v.m.g);
  v.m.mat.dispose();
}
export function reset(g, md) {
  mode = md;
  while (list.length) drop(list[0]);
  for (const s of shells) s.g.visible = s.on = false;
  orders.clear();
  cam.on = false;
  W = G.world?.ground ? G.world : FLAT;
  if (mode == 'menu') return;
  // the map marks them as buggy, buggy2, tank, chopper...
  let named = Object.entries(G.world?.spots || {}).filter(([n, p]) => p?.isVector3 && KINDS[n.replace(/\d+$/, '')]);
  if (!named.length) named = Object.entries(SPOTS);
  named.forEach(([n, at], i) => {
    const p = at.clone();
    p.y = W.ground(p.x, p.z, p.y + 1);
    place(i, n.replace(/\d+$/, ''), p, at.yaw || 0);
  });
}

// ---------- getting in and out ----------
const near = (p, v, d) => Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) < d && Math.abs(p.p.y - v.p.y) < 4;
function ask(p) {
  if (!p?.alive || of(p.id)) return false;
  let best = null, d = REACH;
  for (const v of list) {
    const q = near(p, v, d) && !v.driver && !v.dead ? Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) : 99;
    if (q < d) { d = q; best = v; }
  }
  if (!best) return false;
  say('ask', best, { id: p.id });
  return true;
}
function leave(p) {
  const v = p && of(p.id);
  if (!v) return false;
  const out = freeSpot(v, p);
  say('exit', v, { id: p.id, p: arr(out) });
  return true;
}
// beside the door, else behind, else on the roof
function freeSpot(v, p) {
  const s = p.scale || 1, d = v.r + .9 * s;
  for (const a of [PI / 2, -PI / 2, PI, 0]) {
    ahead(v.yaw + a, a1);
    const x = clamp(v.p.x + a1.x * d, -edgeX(), edgeX()), z = clamp(v.p.z + a1.z * d, -edgeZ(), edgeZ());
    let y = W.ground(x, z, v.p.y + 1.4);
    if (v.p.y - y > 2) y = v.p.y;
    a2.set(x, y + .05, z);
    if (W.free ? W.free(a2, .62 * s, 2.9 * s) : ![.3, 1.4, 2.6].some(h => W.solid(x, y + h * s, z))) return a2.clone();
  }
  return V(v.p.x, v.p.y + v.K.h + .2, v.p.z);
}
function seat(v, id) {
  const old = of(id);
  if (old) old.driver = null;
  v.driver = id;
  v.restT = v.stuck = 0;
  v.stuckP.copy(v.p);
  v.fuel = 1;
  const p = P(id);
  if (!p) return;
  p.jet = p.firing = false;
  play('tap', v.p, 1, .7);
  if (id != G.me) return;
  p.yaw = v.yaw;
  p.pitch = v.kind == 'chopper' ? -.12 : -.16;
  cam.on = false;
  play(v.kind == 'buggy' ? 'honk' : 'engine', v.p, .8);
  G.input?.rumble?.(.3, 80);
}
function unseat(id) {
  const v = of(id);
  if (!v) return;
  v.driver = null;
  v.emptyT = now;
  v.sendT = v.restT = 0;
  if (id == G.me) cam.on = false;
}

// ---------- damage ----------
// called by the client that owns the shooter
function hurt(v, dmg, o = {}) {
  if (typeof v == 'number') v = list.find(q => q.i == v);
  if (!v || v.dead || !(dmg > 0) || G.phase != 'play') return;
  const by = typeof o.by == 'object' ? o.by?.id : o.by;
  say('hurt', v, { hp: Math.round(Math.min(dmg, 400)), by: by ?? null });
}
function wreck(v, d) {
  const p = v.p.clone(), rider = v.driver && P(v.driver), by = d.by ?? null;
  p.y += 1.2;
  v.dead = true;
  v.hp = 0;
  v.backAt = now + RESPAWN;
  v.m.g.visible = false;
  // everybody hurts the players they own, so this needs no extra messages
  if (rider) {
    unseat(rider.id);
    if (G.mine(rider)) {
      popOut(rider, p.clone().setY(p.y + 1), V(rr(-3, 3), 17, rr(-3, 3)), v.yaw);
      G.rules?.hit?.(rider, 45, { by, w: v.kind, dir: V(0, 1, 0), knock: 0 });
    }
  }
  for (const t of G.players.values()) {
    if (!t.alive || t === rider || !G.mine(t)) continue;
    a1.copy(t.p).sub(v.p);
    const far = a1.length();
    if (far > 6.5) continue;
    a1.y = Math.max(a1.y, 0) + 2;
    G.rules?.hit?.(t, 70 * (1 - far / 9), { by, w: v.kind, dir: a1.normalize().clone(), knock: 14 });
  }
  if (G.isHost) {
    if (G.weapons?.explode) G.weapons.explode(p, 5.5, 0, null, 'rpg');
    else G.send('boom', { p: arr(p), r: 5.5, w: 'rpg', by: null, s: Math.random() * 1e9 | 0 });
  }
  for (let i = 0; i < 18; i++) {
    G.fx?.cube?.({ p: p.clone(), v: V(rr(-11, 11), rr(6, 17), rr(-11, 11)), s: rr(.2, .6), c: [COLOUR[v.kind], '#231a3a', '#9aa2b8'][i % 3], life: rr(1, 2) });
  }
}
const COLOUR = { buggy: '#ff8a1e', tank: '#ee2f78', chopper: '#23a99b' };
function popOut(p, at, v, yaw) {
  if (p.id == G.me && G.player?.teleport) {
    G.player.teleport(at, p.yaw ?? yaw);
    G.player.knock?.(v);
  } else { p.p.copy(at); p.v.copy(v); p.ground = false; }
}

// ---------- messages ----------
const host = from => from === G.me || from != null && from === G.net?.hostId;
function onVeh(d, from) {
  if (mode == 'menu' || !d) return;
  if (KINDS[d.k]) {
    if (!host(from) || !Array.isArray(d.p)) return;
    if (!list.some(v => v.i == d.i) && list.length > 11) return;
    const old = list.find(v => v.i == d.i);
    place(d.i, d.k, V(...d.p), d.yaw || 0);
    if (old) { G.fx?.ring?.(V(...d.p).setY(d.p[1] + .15), 4, .5, '#ffcb1f', true); play('crate', V(...d.p), .7); }
    return;
  }
  const v = list.find(q => q.i == d.i);
  if (!v) return;
  const who = d.id != null ? P(d.id) : null, own = who && (who.owner === from || from === G.me), h = host(from);
  const sim = h && !v.driver || v.driver && P(v.driver)?.owner === from || from === G.me;
  switch (d.k) {
    case 'ask': // two people at once: the host hears both, the first one gets it
      if (G.isHost && own && who.alive && !v.driver && !v.dead && !of(d.id) && near(who, v, REACH + 3)) say('own', v, { id: d.id });
      break;
    case 'own':
      if (h && who && !v.dead) seat(v, d.id);
      break;
    case 'exit':
      if (!(own || h) || v.driver !== d.id) break;
      unseat(d.id);
      if (who && G.mine(who) && d.p) popOut(who, V(...d.p), V(v.v.x * .6, Math.max(4, v.v.y * .5 + 4), v.v.z * .6), v.yaw);
      play('jump', v.p, .7);
      break;
    case 's':
      if (from === G.me || !sim || v.dead || !d.p || !d.v) break;
      v.to.set(...d.p);
      v.toV.set(...d.v);
      v.toYaw = d.yaw || 0;
      if (now - v.netT > 1.5 || v.to.distanceToSquared(v.p) > 200) { v.p.copy(v.to); v.yaw = v.toYaw; }
      v.netT = now;
      v.age = 0;
      v.boosting = d.pitch > 0;
      break;
    case 'hurt': {
      const by = d.by != null ? P(d.by) : null;
      if (v.dead || !(d.hp > 0) || d.hp > 400 || !h && by?.owner !== from) break;
      v.hp = Math.max(0, v.hp - d.hp);
      v.flash = 1;
      if (by) { v.lastBy = by.id; v.lastByT = now; }
      play('hit', v.p, .7, .7);
      if (by?.id == G.me) G.fx?.hitmark?.(false);
      if (G.isHost && v.hp <= 0) say('die', v, { by: P(v.lastBy) ? v.lastBy : null, p: arr(v.p) });
      break;
    }
    case 'hp':
      if (h && from !== G.me && !v.dead) v.hp = clamp(d.hp, 1, v.maxHp);
      break;
    case 'die':
      if (h && !v.dead) wreck(v, d);
      break;
    case 'smash':
      if (!sim || !d.p) break;
      a1.set(...d.p);
      if (a1.distanceTo(v.p) < 14) crash(a1.clone(), clamp(d.yaw || 1.5, .5, 3), d.hp | 0);
      break;
    case 'gun':
      if (own && v.driver === d.id && d.p && d.v) shoot(v, V(...d.p), V(...d.v), d.id);
  }
}
let broke = 0;
function crash(p, r, seed) {
  const n = W.blast?.(p, r, seed) || 0, k = rng(seed);
  broke = n;
  if (!n) return;
  play('rebuild', p, .9, .6);
  G.fx?.shake?.(clamp(.3 - G.cam.position.distanceTo(p) * .012, 0, .3));
  for (let i = 0; i < 6; i++) G.fx?.puff?.({ p: p.clone().add(a2.set(k() - .5, k() - .5, k() - .5).multiplyScalar(r)), v: V(rr(-4, 4), rr(1, 4), rr(-4, 4)), drag: 4, s: rr(.5, 1), c: '#fff6e8', c2: '#c9b199', life: rr(.4, .8), op: .8 });
}
function snapshot() {
  return { v: list.map(v => ({ i: v.i, k: v.kind, p: arr(v.p), y: +v.yaw.toFixed(2), h: arr(v.home), hy: +v.homeYaw.toFixed(2), hp: Math.round(v.hp), d: v.driver, w: v.dead ? +Math.max(0, v.backAt - now).toFixed(1) : 0 })) };
}
const nums = a => Array.isArray(a) && a.length == 3 && a.every(x => Number.isFinite(x) && Math.abs(x) < 200);
function restore(s) {
  if (!Array.isArray(s?.v) || s.v.length > 12 || mode == 'menu') return;
  const seen = new Set();
  const good = s.v.filter(o => o && Object.hasOwn(KINDS, o.k) && Number.isInteger(o.i) && o.i >= 0 && o.i < 64 && nums(o.p) && nums(o.h));
  if (!good.length) return;
  for (const o of good) {
    const v = place(o.i, o.k, V(...o.h), Number(o.hy) || 0);
    seen.add(o.i);
    v.p.set(...o.p);
    v.to.copy(v.p);
    v.yaw = v.toYaw = Number(o.y) || 0;
    v.hp = clamp(Number(o.hp) || 0, 0, v.maxHp);
    if (o.w > 0 || v.hp <= 0) { v.dead = true; v.m.g.visible = false; v.backAt = now + clamp(Number(o.w) || RESPAWN, 1, RESPAWN); }
    else if (typeof o.d == 'string' && P(o.d) && o.d != G.me) v.driver = o.d;
  }
  for (const v of [...list]) if (!seen.has(v.i)) drop(v);
}

// ---------- controls ----------
// for bots: call every think, orders fade after .4 s. aim with p.yaw and p.pitch
function drive(p, o) {
  let d = orders.get(p.id);
  if (!d) orders.set(p.id, d = {});
  Object.assign(d, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false }, o);
  d.t = now;
}
const IDLE = { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false }, mine = { ...IDLE };
function control(p) {
  if (!p) return IDLE;
  if (p.id != G.me) { const o = orders.get(p.id); return o && now - o.t < .4 ? o : IDLE; }
  const I = G.input;
  if (!I || !G.canPlay()) return IDLE;
  mine.fwd = I.fwd || 0;
  mine.strafe = I.strafe || 0;
  mine.up = (I.jump ? 1 : 0) - (I.slide ? 1 : 0);
  mine.fire = !!I.fire;
  mine.alt = !!I.alt;
  mine.boost = !!I.jump;
  mine.drift = !!I.slide;
  return mine;
}

export function update(g, dt) {
  if (mode == 'menu') return;
  W = G.world?.ground ? G.world : FLAT;
  const self = G.self(), raw = G.raw || dt;
  now += dt;
  if (self && G.input?.useHit && G.canPlay() && self.alive && !(self.stun > 0)) {
    if (of(G.me) ? leave(self) : ask(self)) G.input.useHit = false;
  }
  if (dt) {
    for (const v of list) step(v, dt);
    bump(dt);
    flyShells(dt);
  }
  for (const v of list) {
    if (v.dead) continue;
    pose(v, dt);
    ride(v);
  }
  const v = self?.alive && of(G.me);
  if (v) chase(v, self, raw);
  else cam.on = false;
}

function step(v, dt) {
  if (v.dead) {
    if (G.isHost && now > v.backAt) say(v.kind, v, { p: arr(v.home), yaw: v.homeYaw });
    return;
  }
  const p = v.driver ? P(v.driver) : null;
  if (v.driver && !p?.alive) { unseat(v.driver); return; }
  const o = control(p), local = simulates(v);
  v.aimYaw += turnTo(v.aimYaw, p ? p.yaw : v.yaw) * (1 - Math.exp(-(v.kind == 'tank' ? 9 : 16) * dt));
  v.aimPitch = ease(v.aimPitch, p ? p.pitch : 0, 14, dt);
  if (local) {
    v.vx = v.v.x; v.vz = v.v.z;
    if (v.kind == 'chopper') fly(v, p, o, dt); else roll(v, p, o, dt);
    guard(v, dt);
    if (p) { squash(v, p); trigger(v, p, o, dt); }
    report(v, dt);
  } else follow(v, dt);
  v.turnV = ease(v.turnV, turnTo(v.lastYaw, v.yaw) / dt, 12, dt);
  v.lastYaw = v.yaw;
  if (!local || v.kind != 'buggy') v.steer = clamp(v.turnV / -2, -1, 1);
  if (G.isHost && v.hp < v.maxHp && (v.hpT -= dt) < 0) { v.hpT = 1.5; if (G.online) say('hp', v, { hp: Math.ceil(v.hp) }); }
  noise(v, p, dt);
}
// other clients: glide towards the last report
function follow(v, dt) {
  if (now - v.netT > 3) { v.v.multiplyScalar(Math.exp(-4 * dt)); return; }
  v.age = Math.min(v.age + dt, .25);
  a1.copy(v.to).addScaledVector(v.toV, v.age);
  v.p.addScaledVector(v.toV, dt).lerp(a1, 1 - Math.exp(-12 * dt));
  v.vx = v.v.x; v.vz = v.v.z;
  v.v.lerp(v.toV, 1 - Math.exp(-14 * dt));
  v.yaw += turnTo(v.yaw, v.toYaw) * (1 - Math.exp(-12 * dt));
  if (v.kind != 'chopper') {
    const y = floorUnder(v);
    v.ground = v.p.y < y + .3;
    slope(v, v.ground, dt);
  }
}
function report(v, dt) {
  if (!G.online) return;
  const still = !v.driver && v.v.lengthSq() < .05;
  v.restT = still ? v.restT + dt : 0;
  if ((v.sendT -= dt) > 0) return;
  v.sendT = v.restT > .5 ? 2 : RATE;
  say('s', v, { id: v.driver, p: arr(v.p), v: arr(v.v), yaw: +v.yaw.toFixed(3), pitch: v.boosting ? 1 : 0 });
}

// ---------- wheels and tracks ----------
const at = (v, f, s, out) => out.set(v.p.x + fwd.x * f + side.x * s, v.p.y, v.p.z + fwd.z * f + side.z * s);
// floor under the front and back axle. Things up to a block high are climbed
function floorUnder(v) {
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const L = v.len ?? (v.len = v.K.len + v.K.rad * .55), B = v.K.rad * .7, top = v.p.y + 1.25;
  let f = -99, b = -99;
  for (let s = -1; s < 2; s += 2) {
    at(v, L, s * B, a1); f = Math.max(f, W.ground(a1.x, a1.z, top));
    at(v, -L, s * B, a1); b = Math.max(b, W.ground(a1.x, a1.z, top));
  }
  v.gf = f; v.gb = b;
  return Math.max((f + b) / 2, W.ground(v.p.x, v.p.z, top));
}
function slope(v, ground, dt) {
  const L = v.len * 2, want = ground ? Math.atan2(clamp(v.gf - v.gb, -2, 2), L) : clamp(v.v.y * .022, -.45, .35);
  v.pitch = ease(v.pitch, want, ground ? 14 : 3, dt);
}
function roll(v, p, o, dt) {
  const K = v.K, tank = v.kind == 'tank', floor = floorUnder(v), grav = 27 * (G.grav ?? 1);
  let run = v.v.x * fwd.x + v.v.z * fwd.z, slip = v.v.x * side.x + v.v.z * side.z;

  // up and down
  if (v.ground && floor > v.p.y - .4 && v.v.y <= .5) {
    const y = v.p.y + clamp(floor - v.p.y, -12 * dt, (5 + Math.abs(run) * .55) * dt);
    v.climb = ease(v.climb, (y - v.p.y) / dt, 9, dt);
    v.p.y = y;
    v.v.y = 0;
  } else {
    if (v.ground) { v.ground = false; v.v.y = Math.max(v.v.y, clamp(v.climb * 1.15, 0, 11), clamp((Math.abs(run) - 12) * .2, 0, 4.5)); } // off the ramp
    v.v.y = Math.max(v.v.y - grav * dt, -40);
    v.p.y += v.v.y * dt;
    if (v.p.y <= floor && v.v.y <= 0) {
      const hard = -v.v.y;
      v.p.y = Math.max(v.p.y, floor - .6);
      v.ground = true;
      v.v.y = v.climb = 0;
      v.bounceV -= Math.min(hard * .32, 5);
      if (hard > 6) { play('land', v.p, clamp(hard / 18, .4, 1.2), .7); dust(v, 8); }
      if (hard > 9 && p?.id == G.me) { G.fx?.shake?.(clamp(hard * .014, 0, .35)); G.input?.rumble?.(.6, 120); }
    }
  }

  // engine and steering
  const boost = !tank && o.boost && v.fuel > 0 && (o.fwd > 0 || run > 6);
  v.boosting = !!boost;
  v.fuel = clamp(v.fuel + (boost ? -dt / 1.9 : dt / 3.5), 0, 1);
  if (!o.boost && v.fuel < .05) v.fuel = .05;
  const gas = boost ? 1 : o.fwd, grip = v.ground ? 1 : .12, icy = W.icy || W.slippery ? .35 : 1;
  if (gas > 0) { const top = boost ? K.boost : K.top * gas; if (run < top) run = Math.min(top, run + K.acc * (boost ? 1.9 : run < 0 ? 2.2 : 1) * grip * dt); else run = ease(run, top, 1.4, dt); }
  else if (gas < 0) run = Math.max(-K.back, run + gas * K.acc * (run > 0 ? 1.9 : .8) * grip * dt);
  else run = ease(run, 0, v.ground ? (p ? .9 : 2.5) : .05, dt);

  v.steer = ease(v.steer, o.strafe, 9, dt);
  const drifting = !tank && o.drift && Math.abs(run) > 6, pace = clamp(Math.abs(run) / 9, 0, 1);
  const bite = tank ? 1 : pace * lerp(1, .68, clamp((Math.abs(run) - 12) / 22, 0, 1));
  const turn = v.steer * K.turn * bite * (drifting ? 1.5 : 1) * (run < -.5 && !tank ? -1 : 1) * (v.ground ? 1 : .45);
  v.yaw -= turn * dt;
  if (v.ground) slip *= Math.exp(-(drifting ? K.drift : K.grip) * icy * dt);
  // the slide feeds the speed again, so long drifts are worth it
  if (drifting && v.ground) run += Math.sign(run) * Math.min(Math.abs(slip) * .35, 6) * dt;
  v.drift = drifting && v.ground && Math.abs(slip) > 3;
  v.v.x = fwd.x * run + side.x * slip;
  v.v.z = fwd.z * run + side.z * slip;

  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  slope(v, v.ground, dt);
  walls(v, run, gas, dt);

  if (v.drift && (v.smokeT -= dt) < 0) {
    v.smokeT = .05;
    dust(v, 2, true);
    play('slide', v.p, .35, .8);
  }
  if (boost) for (let s = -1; s < 2; s += 2) {
    at(v, -2.7, s * .55, a1);
    a1.y += 1.6;
    G.fx?.puff?.({ p: a1.clone(), v: V(v.v.x * .5 + rr(-1, 1), rr(0, 1), v.v.z * .5 + rr(-1, 1)), s: rr(.25, .45), heat: 1.5, life: .22, drag: 3, c: '#ffb01f', c2: '#ff5a1f' });
  }
}
// front and back cylinder against the blocks. What does not fit turns the car or gets knocked down
function walls(v, run, gas, dt) {
  const K = v.K, tank = v.kind == 'tank', speed = Math.hypot(v.v.x, v.v.z);
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  let twist = 0, n = null, end = 1;
  for (let s = 1; s > -2; s -= 2) {
    at(v, s * K.len, 0, a2);
    a2.y += .15; // the world itself lets things step up one block
    const disc = v.discs[s > 0 ? 0 : 1].copy(a2);
    a3.set(v.v.x, 0, v.v.z);
    const c = W.collide(disc, K.rad, K.h - .3, a3);
    const dx = clamp(disc.x - a2.x, -1, 1), dz = clamp(disc.z - a2.z, -1, 1);
    if (!dx && !dz) continue;
    v.p.x += dx;
    v.p.z += dz;
    twist += s * (dx * side.x + dz * side.z);
    const l = Math.hypot(dx, dz);
    if (l > .002) { n = a4.set(dx / l, 0, dz / l); end = s; if (c?.wallN) n.set(c.wallN.x, 0, c.wallN.z).normalize(); }
  }
  if (!n) return;
  const into = -(v.v.x * n.x + v.v.z * n.z);
  if (!tank) v.yaw -= clamp(twist * .5, -2.5 * dt, 2.5 * dt);
  if (into <= 0) return;
  const strong = tank ? Math.abs(gas) > .2 || speed > 2 : into > 12;
  if (strong && v.smashT < now) {
    v.smashT = now + (tank ? .14 : .3);
    at(v, end * (K.len + K.rad + .5), 0, a1);
    a1.y += tank ? 1.5 : 1.3;
    say('smash', v, { p: arr(a1), yaw: tank ? 2.8 : 1.9, hp: Math.random() * 4999 | 0 });
    if (broke) {
      const keep = tank ? .8 : .66;
      v.v.x *= keep;
      v.v.z *= keep;
      v.through = now + .2;
      return;
    }
    v.smashT = now + .8; // solid, no use ramming it again at once
  }
  if (v.through > now) return; // still falling apart, keep pushing
  const back = tank ? 1 : into > 5 ? 1.3 : 1;
  v.v.x += n.x * into * back;
  v.v.z += n.z * into * back;
  if (into > 7) {
    play('hit', v.p, clamp(into / 20, .3, 1), .5);
    v.leanV += rr(-2, 2);
    if (v.driver == G.me) G.fx?.shake?.(clamp(into * .012, 0, .3));
  }
}
const edgeX = () => (W.map?.bx ?? 36) - 1, edgeZ = () => (W.map?.bz ?? 36) - 1;

// ---------- helicopter ----------
function fly(v, p, o, dt) {
  const K = v.K;
  if (!p) {
    // nobody in it: sink down, turning
    const floor = W.ground(v.p.x, v.p.z, v.p.y + 1);
    v.v.x *= Math.exp(-1.2 * dt);
    v.v.z *= Math.exp(-1.2 * dt);
    if (v.p.y > floor + .05) { v.v.y = ease(v.v.y, -7, 1.5, dt); v.yaw += 1.6 * dt; v.ground = false; } else settle(v, floor);
  } else {
    ahead(p.yaw, fwd);
    side.set(-fwd.z, 0, fwd.x);
    const l = Math.max(1, Math.hypot(o.fwd, o.strafe)), f = o.fwd / l * K.top, s = o.strafe / l * K.top * .8;
    v.v.x = ease(v.v.x, fwd.x * f + side.x * s, K.acc, dt);
    v.v.z = ease(v.v.z, fwd.z * f + side.z * s, K.acc, dt);
    let up = o.up * K.rise;
    if (v.ground && !o.up) up = o.fwd || o.strafe ? 4 : 0;
    if (v.p.y > K.ceil) up = Math.min(up, (K.ceil - v.p.y) * 2);
    v.v.y = ease(v.v.y, up, 3.6, dt);
    v.yaw += turnTo(v.yaw, p.yaw) * (1 - Math.exp(-4.5 * dt));
  }
  v.p.addScaledVector(v.v, dt);
  const floor = W.ground(v.p.x, v.p.z, v.p.y + .9);
  if (v.p.y <= floor && v.v.y <= .5) settle(v, floor); else if (v.p.y > floor + .1) v.ground = false;
  a2.copy(v.p).y += .5;
  const disc = v.discs[0].copy(a2);
  a3.copy(v.v);
  W.collide(disc, K.rad, K.h - .6, a3);
  const dx = clamp(disc.x - a2.x, -1, 1), dz = clamp(disc.z - a2.z, -1, 1), dy = clamp(disc.y - a2.y, -1, 1), d = Math.hypot(dx, dz);
  v.p.x += dx;
  v.p.z += dz;
  if (dy < 0) { v.p.y += dy; v.v.y = Math.min(0, v.v.y); }
  if (d > .002) {
    const into = -(v.v.x * dx + v.v.z * dz) / d;
    if (into > 0) { v.v.x += dx / d * into * 1.6; v.v.z += dz / d * into * 1.6; }
    if (into > 9) {
      play('hit', v.p, .9, .6);
      v.leanV += rr(-4, 4);
      if (p) hurt(v, into * 1.5, { by: p.id });
      if (p?.id == G.me) G.fx?.shake?.(.3);
    }
  }
}
function settle(v, floor) {
  if (!v.ground && v.v.y < -5) { v.bounceV -= 3; play('land', v.p, .8, .7); dust(v, 8); }
  v.p.y = Math.max(v.p.y, floor);
  v.v.y = Math.max(0, v.v.y);
  v.v.x *= .9;
  v.v.z *= .9;
  v.ground = true;
}

// ---------- never stuck ----------
function guard(v, dt) {
  if (!isFinite(v.p.x + v.p.y + v.p.z + v.v.x + v.v.y + v.v.z + v.yaw)) { v.p.copy(v.home); v.v.set(0, 0, 0); v.yaw = v.homeYaw; }
  v.p.x = clamp(v.p.x, -edgeX(), edgeX());
  v.p.z = clamp(v.p.z, -edgeZ(), edgeZ());
  if (v.p.y < -1) { v.p.y = Math.max(0, W.ground(v.p.x, v.p.z, 2)); v.v.y = 0; }
  // covered by a wall that grew back or by rubble: move up until it fits
  if (v.kind != 'tank' && W.solid(v.p.x, v.p.y + 1.6, v.p.z)) { v.p.y += 9 * dt; v.v.y = Math.max(v.v.y, 0); }
  for (const q of W.pads || []) {
    if (v.padT > now || v.kind == 'chopper') break;
    if (Math.hypot(v.p.x - q.p.x, v.p.z - q.p.z) > q.r + .8 || Math.abs(v.p.y - q.p.y) > 1.3) continue;
    v.padT = now + .6;
    v.ground = false;
    v.p.y += .2;
    v.v.y = (q.up || 20) * (v.kind == 'tank' ? .6 : .85);
    v.bounceV += 3;
    play('jump', v.p, 1, .6);
  }
  const o = v.driver ? control(P(v.driver)) : IDLE;
  if (v.stuckP.distanceToSquared(v.p) > .8 || !o.fwd || v.kind == 'chopper') { v.stuckP.copy(v.p); v.stuck = 0; return; }
  v.stuck += dt;
  if (v.stuck < 1.3) return;
  v.stuck = .5;
  // turn towards the most open side, then hop
  let best = 0, far = -1;
  a1.copy(v.p).setY(v.p.y + 1.5);
  for (const a of [.8, -.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6]) {
    const w = W.ray(a1, ahead(v.yaw + a + (o.fwd < 0 ? PI : 0), a2), 14), t = (w ? w.t : 14) - Math.abs(a);
    if (t > far) { far = t; best = a; }
  }
  v.yaw += clamp(best, -1.3, 1.3);
  ahead(v.yaw, fwd);
  v.p.y += .2;
  v.v.set(-fwd.x * Math.sign(o.fwd) * 5, 9, -fwd.z * Math.sign(o.fwd) * 5);
  v.ground = false;
  say('smash', v, { p: arr(a1.copy(v.p).addScaledVector(fwd, Math.sign(o.fwd) * 2.4).setY(v.p.y + 1.6)), yaw: 2.2, hp: Math.random() * 4999 | 0 });
}
// vehicles push each other, parked ones push the people I move
function bump(dt) {
  for (const v of list) {
    if (v.dead) continue;
    if (simulates(v)) for (const u of list) {
      if (u === v || u.dead || Math.abs(u.p.y - v.p.y) > 3) continue;
      const dx = v.p.x - u.p.x, dz = v.p.z - u.p.z, l = Math.hypot(dx, dz) || .01, gap = v.r + u.r - l;
      if (gap <= 0) continue;
      const k = v.kind == 'tank' ? .25 : u.kind == 'tank' ? 1 : .55, into = -((v.v.x - u.v.x) * dx + (v.v.z - u.v.z) * dz) / l;
      v.p.x += dx / l * gap * k;
      v.p.z += dz / l * gap * k;
      if (into > 0) { v.v.x += dx / l * into * k * 1.3; v.v.z += dz / l * into * k * 1.3; if (into > 6) { play('hit', v.p, .9, .5); v.leanV += 2; } }
    }
    for (const t of G.players.values()) {
      if (!t.alive || !G.mine(t) || of(t.id)) continue;
      const y = t.p.y - v.p.y, R = v.r * .78 + t.r * (t.scale || 1);
      if (y < -2 || y > v.K.h - .6) continue;
      const dx = t.p.x - v.p.x, dz = t.p.z - v.p.z, l = Math.hypot(dx, dz) || .01;
      if (l >= R) continue;
      const k = Math.min(1, dt * 14) * (R - l) / l;
      if (W.solid(t.p.x + dx * k, t.p.y + 1, t.p.z + dz * k)) continue;
      t.p.x += dx * k;
      t.p.z += dz * k;
    }
  }
}
function squash(v, p) {
  const sp = Math.hypot(v.v.x, v.v.z), tank = v.kind == 'tank';
  if (v.kind == 'chopper' ? v.v.y > -6 && sp < 14 : sp < (tank ? 3 : 7)) return;
  ahead(v.yaw, fwd);
  for (const t of G.players.values()) {
    if (!t.alive || t === p || of(t.id) || t.safe > G.time || v.hits.get(t.id) > now) continue;
    a1.copy(t.p).sub(v.p);
    const f = a1.x * fwd.x + a1.z * fwd.z, s = a1.x * -fwd.z + a1.z * fwd.x, r = t.r * (t.scale || 1);
    if (Math.abs(f) > v.K.len + v.K.rad + r || Math.abs(s) > v.K.rad + .3 + r || a1.y > v.K.h - .8 || a1.y < -(t.h || 2.9) * (t.scale || 1) + .3) continue;
    if (a1.x * v.v.x + a1.z * v.v.z < -1) continue; // driving away from them
    v.hits.set(t.id, now + .7);
    a2.set(v.v.x / (sp || 1), .55, v.v.z / (sp || 1)).addScaledVector(side.set(-fwd.z, 0, fwd.x), Math.sign(s) * .35).normalize();
    G.rules?.hit?.(t, Math.round(tank ? 70 : clamp(sp * 4.2, 30, 110)), { by: p.id, w: v.kind, dir: a2.clone(), knock: 9 + sp * .5 });
    play('splat', t.p, .8, .8);
    v.bounceV += 2.5;
    if (p.id == G.me) { G.fx?.pop?.('Squash', V(t.p.x, t.p.y + 3.2, t.p.z), 34, '#ffcb1f', true); G.hitstop(.05); G.fx?.shake?.(.2); }
  }
}

// ---------- guns ----------
const MG = { buggy: [.1, 7], chopper: [.085, 7] }, muzzle = V(), aim = V(), target = V();
// where the driver is looking, from the camera for me and from the eyes for others
function look(v, p) {
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  if (p.id == G.me && cam.on) a1.copy(G.cam.position).addScaledVector(aim, cam.far);
  else a1.copy(v.p).setY(v.p.y + 2.5);
  const w = W.ray(a1, aim, 140), h = body(a1, aim, w ? w.t : 140, p, v);
  target.copy(a1).addScaledVector(aim, h ? h.t : w ? w.t : 140);
}
// nearest player or vehicle on a line
const found = { t: 0, pl: null, veh: null, head: false };
function body(o, d, max, p, v) {
  found.t = max;
  found.pl = found.veh = null;
  for (const t of G.players.values()) {
    if (!t.alive || t === p || of(t.id)) continue;
    const s = t.scale || 1;
    for (let i = 0; i < 2; i++) {
      const r = (i ? .8 : .75) * s, y = t.p.y + (i ? 2.15 : .95) * s;
      const x = t.p.x - o.x, q = y - o.y, z = t.p.z - o.z, k = x * d.x + q * d.y + z * d.z;
      if (k < 0 || k > found.t + r) continue;
      const l = x * x + q * q + z * z - k * k;
      if (l > r * r) continue;
      const u = k - Math.sqrt(r * r - l);
      if (u < found.t) { found.t = Math.max(0, u); found.pl = t; found.head = !!i; found.veh = null; }
    }
  }
  for (const u of list) {
    if (u === v || u.dead) continue;
    const x = u.p.x - o.x, y = u.p.y + u.r * .7 - o.y, z = u.p.z - o.z, k = x * d.x + y * d.y + z * d.z;
    if (k < 0 || k > found.t + u.r) continue;
    const l = x * x + y * y + z * z - k * k;
    if (l > u.r * u.r) continue;
    const t = Math.max(0, k - Math.sqrt(u.r * u.r - l));
    if (t < found.t) { found.t = t; found.veh = u; found.pl = null; }
  }
  return found.pl || found.veh ? found : null;
}
function muzzleAt(v, n) {
  const K = v.K.size;
  if (v.kind == 'tank') {
    v.m.turret.updateWorldMatrix(true, false);
    return muzzle.set(0, .32, 4.1).applyMatrix4(v.m.turret.matrixWorld);
  }
  if (v.kind == 'buggy') {
    v.m.gun.updateWorldMatrix(true, false);
    return muzzle.set(0, .12, 2.7).applyMatrix4(v.m.gun.matrixWorld);
  }
  return muzzle.set((n % 2 ? 1 : -1) * 1.35 * K, 1.15 * K, 1.3 * K).applyQuaternion(v.m.body.quaternion).applyQuaternion(v.m.g.quaternion).add(v.p);
}
function trigger(v, p, o, dt) {
  v.gunT -= dt;
  v.bombT -= dt;
  const mg = MG[v.kind];
  p.firing = !!(mg && o.fire);
  if (mg && o.fire && v.gunT <= 0) {
    v.gunT = Math.max(v.gunT + mg[0], 0);
    bullet(v, p, mg[1]);
  }
  if (v.kind == 'tank' && o.fire && v.gunT <= 0) {
    v.gunT = 1.25;
    look(v, p);
    muzzleAt(v, 0);
    a2.copy(target).sub(muzzle);
    const far = a2.length(), sp = 62;
    a2.divideScalar(far || 1);
    if (a2.dot(aim) < .2) a2.copy(aim);
    a2.multiplyScalar(sp);
    a2.y += Math.min(far / sp, 1.2) * SHELL_G / 2; // aim a little high so it lands on the crosshair
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
    v.v.addScaledVector(ahead(v.aimYaw, a3), -3.5);
  }
  if (v.kind == 'chopper' && o.alt && v.bombT <= 0) {
    v.bombT = .9;
    look(v, p);
    muzzle.set(v.p.x, v.p.y + .4, v.p.z);
    a2.copy(target).sub(muzzle).normalize().multiplyScalar(30).addScaledVector(v.v, .4);
    a2.y += 1.5;
    say('gun', v, { id: p.id, p: arr(muzzle), v: arr(a2) });
  }
}
// one bullet of the mounted gun. real: I own the driver, so it hurts
function bullet(v, p, dmg, real = true) {
  look(v, p);
  muzzleAt(v, v.shots = (v.shots | 0) + 1);
  a2.copy(target).sub(muzzle).normalize();
  if (a2.dot(aim) < .1) a2.copy(aim);
  a2.x += rr(-.014, .014); a2.y += rr(-.014, .014); a2.z += rr(-.014, .014);
  a2.normalize();
  const w = W.ray(muzzle, a2, 130), h = body(muzzle, a2, w ? w.t : 130, p, v), end = muzzle.clone().addScaledVector(a2, h ? h.t : w ? w.t : 130);
  G.fx?.tracer?.(muzzle.clone(), end, '#ffe45c', .06);
  G.fx?.muzzle?.(muzzle.clone(), a2.clone(), 1);
  play('minigun', v.p, .8, .9);
  if (h?.pl) { if (real) G.rules?.hit?.(h.pl, dmg * (h.head ? 1.5 : 1), { by: p.id, w: v.kind, head: h.head, dir: a2.clone(), knock: 1 }); }
  else if (h?.veh) { if (real) hurt(h.veh, dmg * 1.3, { by: p.id }); }
  else if (w) W.chip?.(w, dmg * 1.5, real);
}
const SHELL_G = 14, zero = V();
function shoot(v, p, d, by) {
  let s = shells.find(q => !q.on);
  if (!s) {
    if (shells.length > 15) return;
    s = { g: G.assets.mesh('nukeB'), p: V(), v: V() };
    G.scene.add(s.g);
    shells.push(s);
  }
  const tank = v.kind == 'tank';
  Object.assign(s, { on: true, by, tank, t: 0, from: v, real: G.mine(P(by)), puffT: 0 });
  s.p.copy(p);
  s.v.copy(d.clampLength(0, 90));
  s.g.visible = true;
  s.g.scale.setScalar(tank ? .42 : .5);
  if (tank) {
    v.kick = 1;
    v.leanV += 1.5;
    play('cannon', p, 1);
    G.fx?.muzzle?.(p.clone(), d.clone().normalize(), 3);
    for (let i = 0; i < 6; i++) G.fx?.puff?.({ p: p.clone(), v: d.clone().multiplyScalar(rr(.03, .16)).add(a3.set(rr(-3, 3), rr(-2, 3), rr(-3, 3))), s: rr(.4, .8), heat: i < 3 ? 1.5 : 0, life: rr(.25, .5), drag: 5, c: '#fff6e8', c2: '#9a8f86' });
    if (by == G.me) { G.fx?.shake?.(.35); G.input?.rumble?.(.9, 140); }
  } else play('whistle', p, .6);
}
function flyShells(dt) {
  for (const s of shells) {
    if (!s.on) continue;
    s.t += dt;
    s.v.y -= SHELL_G * (G.grav ?? 1) * dt;
    const len = s.v.length() * dt;
    a1.copy(s.v).normalize();
    const w = W.ray(s.p, a1, len + .3), h = body(s.p, a1, w ? w.t : len + .3, P(s.by), s.from);
    s.p.addScaledVector(a1, h ? h.t : w ? Math.max(0, w.t - .1) : len);
    if (h || w || s.t > 5 || s.p.y < -2) {
      s.on = s.g.visible = false;
      if (s.real && P(s.by)) boom(s, h);
      continue;
    }
    s.g.position.copy(s.p);
    s.g.quaternion.setFromUnitVectors(Z, a1);
    if ((s.puffT -= dt) < 0) { s.puffT = .03; G.fx?.smoke?.({ p: s.p.clone(), v: zero.clone(), s: .28, life: .5, c: '#fff6e8', c2: '#c9b199', op: .8 }); }
  }
}
function boom(s, h) {
  const r = s.tank ? 5 : 4.2, dmg = s.tank ? 100 : 80, w = s.tank ? 'tank' : 'chopper';
  if (G.weapons?.explode) { G.weapons.explode(s.p, r, dmg, s.by, w, { direct: h?.pl?.id }); return; }
  for (const t of G.players.values()) {
    const d = a2.copy(t.p).setY(t.p.y + 1.4).sub(s.p).length();
    if (t.alive && d < r) G.rules?.hit?.(t, dmg * (1 - d / r * .6), { by: s.by, w, dir: a2.setY(a2.y + 1).normalize().clone(), knock: 13 });
  }
  for (const v of list) if (!v.dead && v.p.distanceTo(s.p) < r + v.r) hurt(v, dmg, { by: s.by });
  G.send('boom', { p: arr(s.p), r, w, by: s.by, s: Math.random() * 1e9 | 0 });
}

// ---------- looks ----------
function dust(v, n, wheels) {
  for (let i = 0; i < n; i++) {
    const q = rr(0, TAU);
    ahead(v.yaw, a1);
    const back = wheels ? -1.7 : 0, out = wheels ? 0 : v.r * .8, sx = wheels ? (i % 2 ? 1.4 : -1.4) : 0;
    G.fx?.puff?.({
      p: V(v.p.x + a1.x * back - a1.z * sx + Math.cos(q) * out, v.p.y + .25, v.p.z + a1.z * back + a1.x * sx + Math.sin(q) * out),
      v: V(Math.cos(q) * 3, rr(.6, 2), Math.sin(q) * 3), drag: 4, s: rr(.35, .7), grow: .08, c: '#fff6e8', c2: '#c9b199', op: .75, life: rr(.35, .6),
    });
  }
}
function pose(v, dt) {
  const m = v.m, K = v.K, sp = Math.hypot(v.v.x, v.v.z), chop = v.kind == 'chopper';
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  // springy body
  for (let left = dt; left > 0; left -= 1 / 90) {
    const t = Math.min(left, 1 / 90);
    v.bounceV += (-190 * v.bounce - 15 * v.bounceV) * t; v.bounce += v.bounceV * t;
    v.leanV += (-130 * v.lean - 10 * v.leanV) * t; v.lean += v.leanV * t;
  }
  v.bounce = clamp(v.bounce, -.5, .6);
  v.lean = clamp(v.lean, -.5, .5);
  const ax = dt ? (v.v.x - v.vx) / dt : 0, az = dt ? (v.v.z - v.vz) / dt : 0, run = v.v.x * fwd.x + v.v.z * fwd.z;
  const push = clamp((ax * fwd.x + az * fwd.z) * .0035, -.12, .12);
  let pitch, rollA;
  if (chop) {
    pitch = clamp(-run * .018, -.38, .38);
    rollA = clamp((v.v.x * side.x + v.v.z * side.z) * .02 - v.turnV * .1, -.45, .45);
    if (v.ground && sp < 1) pitch = rollA = 0;
  } else {
    pitch = v.pitch + push;
    rollA = clamp(v.turnV * run * (v.kind == 'tank' ? .002 : .0045), -.2, .2);
  }
  v.tilt = ease(v.tilt, pitch, chop ? 5 : 16, dt);
  v.roll = ease(v.roll, rollA, chop ? 5 : 9, dt);
  v.kick = ease(v.kick, 0, 7, dt);
  m.g.position.copy(v.p);
  m.g.rotation.y = v.yaw + PI;
  // the model looks along +z, so positive x rotation points the nose down
  m.body.rotation.set(-v.tilt - (v.kind == 'tank' ? v.kick * .09 : 0), 0, v.roll + v.lean * .25);
  m.body.position.y = v.bounce + (chop && !v.ground ? Math.sin(now * 2.3) * .08 : 0);
  m.body.scale.set(K.size * (1 - v.bounce * .25), K.size * (1 + v.bounce * .4), K.size * (1 - v.bounce * .25));
  if (v.driver) v.seatYaw = v.kind == 'buggy' ? v.yaw : undefined;

  v.flash = Math.max(0, v.flash - dt * 8);
  const low = v.hp < v.maxHp * .25 ? .18 + .18 * Math.sin(now * 14) : 0;
  const u = m.mat.userData.u;
  u.uF.value = Math.max(v.flash * .8, low);
  u.uC.value.set(v.flash > low ? '#ffffff' : '#ff3a20');
  if (m.wheels) {
    v.spin += run * dt / .85;
    for (const w of m.wheels) {
      w.w.rotation.x = v.spin % TAU;
      w.hub.rotation.y = w.front ? -v.steer * .45 : 0;
      w.hub.position.y = w.y - v.bounce * .7;
    }
    m.gun.rotation.set(-v.aimPitch - v.tilt, turnTo(v.yaw, v.aimYaw), 0);
    const firing = !!P(v.driver)?.firing;
    v.roll0 = ease(v.roll0, firing ? 30 : 0, 6, dt);
    if (m.gun.spin) m.gun.spin.rotation.z += v.roll0 * dt;
  }
  if (m.turret) {
    const back = v.kick * .35, y = turnTo(v.yaw, v.aimYaw);
    m.turret.rotation.set(-clamp(v.aimPitch, -.14, .32), y, 0);
    m.turret.position.set(-Math.sin(y) * back, 1.7, -.2 - Math.cos(y) * back);
  }
  if (m.rotor) {
    v.spin = ease(v.spin, v.driver ? 26 : v.ground ? 0 : 15, v.driver ? 2 : .8, dt);
    m.rotor.rotation.y += v.spin * dt;
    m.tail.rotation.x += v.spin * 1.3 * dt;
  }
  // smoke when it is hurt, fire when it is nearly gone
  const bad = 1 - v.hp / v.maxHp;
  if (dt && bad > .5 && (v.sootT = (v.sootT || 0) - dt) < 0) {
    v.sootT = lerp(.22, .06, (bad - .5) * 2);
    a1.set(rr(-.4, .4), 2 * K.size, chop ? -.6 : rr(-.5, .8)).applyQuaternion(m.g.quaternion).add(v.p);
    G.fx?.smoke?.({ p: a1.clone(), v: V(rr(-.5, .5), rr(2, 4), rr(-.5, .5)), s: rr(.35, .7), life: rr(.7, 1.2), drag: 1, c: bad > .75 ? '#6d6478' : '#b9aebc', c2: '#3a2d44', op: .85 });
    if (bad > .75) G.fx?.puff?.({ p: a1.clone(), v: V(0, 3, 0), s: rr(.3, .55), heat: 1.5, life: .3 });
  }
}
// the rider moves with the seat on every client
function ride(v) {
  const p = v.driver && P(v.driver);
  if (!p) return;
  const s = v.K.seat;
  a1.set(s[0], s[1] + v.bounce, s[2]);
  if (v.kind == 'tank') a1.applyAxisAngle(a2.set(0, 1, 0), turnTo(v.yaw, v.aimYaw)); // stands in the hatch
  p.p.copy(a1.applyQuaternion(q1.setFromEuler(e1.set(-v.tilt, v.yaw + PI, 0)))).add(v.p);
  if (!G.mine(p)) return;
  p.v.copy(v.v);
  p.ground = p.jet = false;
  p.grab = null;
  p.move = 'ride';
  p.steer = v.steer;
}
function noise(v, p, dt) {
  if (!p || (v.sndT -= dt) > 0) { remoteFire(v, p, dt); return; }
  const sp = v.v.length(), d = G.cam.position.distanceTo(v.p);
  v.sndT = .115;
  if (d < 40) {
    const pitch = v.kind == 'chopper' ? 1.5 + v.v.y * .02 : v.kind == 'tank' ? .55 + sp * .03 : .8 + sp * .04;
    play('engine', v.p, (v.kind == 'tank' ? .7 : .5) * (v.driver == G.me ? .7 : 1), pitch + (v.boosting ? .4 : 0));
  }
  remoteFire(v, p, dt);
}
// guns of other people are drawn from their firing flag, no messages needed
function remoteFire(v, p, dt) {
  const mg = MG[v.kind];
  if (!p || !mg || G.mine(p) || !p.firing) return;
  if ((v.gunT -= dt) > 0) return;
  v.gunT = mg[0];
  bullet(v, p, 0, false);
}

// ---------- chase camera ----------
const cam = { on: false, d: 8, far: 9, y: 0, quiet: 0, fov: 0, p: V() };
const RAD = PI / 180;
function chase(v, p, raw) {
  const C = G.cam, I = G.input, K = v.K, M = calm.matches ? 0 : 1, sp = Math.hypot(v.v.x, v.v.z);
  if (!cam.on) { cam.on = true; cam.d = 3; cam.p.copy(v.p); cam.quiet = 0; cam.fov = 0; }
  // the view swings back behind the buggy when the mouse rests
  const moved = Math.abs(I?.lookX || 0) + Math.abs(I?.lookY || 0) > .0005;
  cam.quiet = moved || I?.fire ? 0 : cam.quiet + raw;
  if (v.kind == 'buggy' && cam.quiet > .6 && sp > 4) {
    const run = v.v.x * -Math.sin(v.yaw) + v.v.z * -Math.cos(v.yaw);
    if (run > 2) {
      p.yaw += turnTo(p.yaw, v.yaw) * (1 - Math.exp(-3.2 * raw));
      p.pitch = ease(p.pitch, -.17, 1.5, raw);
    }
  }
  p.pitch = clamp(p.pitch, -1.25, v.kind == 'chopper' ? .6 : .75);
  // follow closely sideways, softly up and down so bumps do not shake the picture
  cam.p.x = v.p.x;
  cam.p.z = v.p.z;
  cam.p.y = Math.abs(cam.p.y - v.p.y) > 5 ? v.p.y : ease(cam.p.y, v.p.y, 10, raw);
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  camAt.copy(cam.p).setY(cam.p.y + K.cam[1]);
  const want = K.cam[0] + sp * .05, top = W.ray(a1.copy(v.p).setY(v.p.y + 1.8), a2.set(0, 1, 0), K.cam[1]);
  if (top) camAt.y = Math.min(camAt.y, v.p.y + 1.8 + Math.max(0, top.t - .4));
  const hit = W.ray(camAt, a2.copy(aim).negate(), want + .5), far = hit && hit.kind != 'bound' ? Math.max(1.2, hit.t - .5) : want; // the map edge does not stop the camera
  cam.d = far < cam.d ? far : ease(cam.d, far, 5, raw);
  cam.far = cam.d + .5; // my aim starts in front of the vehicle, not behind it
  C.position.copy(camAt).addScaledVector(aim, -cam.d);
  C.position.y = Math.max(C.position.y, W.ground(C.position.x, C.position.z, C.position.y + .5) + .35);
  C.rotation.set(p.pitch, p.yaw, v.kind == 'chopper' ? -v.roll * .25 * M : 0, 'YXZ');
  cam.fov = ease(cam.fov, (clamp((sp - 12) / 24, 0, 1) * 12 + (v.boosting ? 6 : 0)) * M, 5, raw);
  const set = clamp(G.save.data.set.fov || 85, 50, 120);
  let f = 2 * Math.atan(Math.tan(set * RAD / 2) * .75) / RAD;
  if (C.aspect < 1) f = Math.min(92, f / Math.sqrt(C.aspect));
  f = Math.min(f + cam.fov, 110);
  if (Math.abs(f - C.fov) > .01) { C.fov = f; C.updateProjectionMatrix(); }
  G.fx?.camera?.(C);
}
