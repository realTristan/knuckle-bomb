import * as THREE from 'three';
import type { Vector3 } from 'three';
import type { Game } from './types/game.ts';
import type { Rules, HitInfo, Golden, Crate } from './types/net.ts';
import { V, arr, clamp, pick, WEAPONS, GUNS, PAL, big } from './core.ts';
import { toughOf } from './upgrades.ts';
import { toon, inkMat } from './toon.ts';
import { thing } from './world/build.ts';
import * as duel from './duel.ts';
import * as fights from './fights.ts';
import { MORE, specials } from './guns/index.ts';
import * as road from './road.ts';
import { makeMark } from './variants/mark.ts';
import { icon } from './icons.ts';
import { once } from './hints.ts';

// The match: damage, splats, score, golden banana, crates, banana meter, end and rematch.
// The owner of a player decides its hp and death. The host alone decides score, crates and the golden banana.
// The score is bananas, and what you collect is what you take home: pay() puts it in the save, road.js opens things with it.
// Every client keeps the whole state, so any of them can become host at any moment.

let G: Game, R: Rules;
const NANA = icon('banana', '', '#ffcb1f');
const SAFE = 1.5,
  CREDIT = 5,
  REGEN_WAIT = 5,
  REGEN = 20,
  RESULTS = 12;
const GOLD_AT = 20,
  GOLD_HOME = 15,
  CRATE_EVERY = 20,
  MAX_CRATES = 4,
  CRATE_STAYS = 50;
const BOUND = 34.5;
// how much bigger or smaller than usual a player is drawn and hit
const GIANT = 4.2,
  KING_SIZE = 2.2,
  TINY = 0.5,
  ADV_BIG = 1.35;
// Small things that pay in a match, besides 5 for a splat, 2 for the head, 10 for the crown and the Golden Banana.
// Breaking things stops paying after a while
const PAY = { double: 2, streak: 3, assist: 2, crate: 1 },
  HELPED = 25,
  SMASH = 40,
  SMASHES = 5;
// Only for you, when it is over. Somebody who stood around, or came for the last seconds, did not play it.
const END = 10,
  PLACE = [40, 25, 15],
  ROUND_WON = 10,
  ROUND = 3,
  DUEL = 30,
  MODE_WON = 40,
  PLAYED = 40,
  TRIED = 5,
  MOST = 250;
// what you collected, again on top of it, for stronger bots
export const BONUS = { easy: 0, medium: 0.25, hard: 0.5 };
export const levelNow = () => {
  const l = G.net?.level || G.save.data.set.bots;
  return l in BONUS ? l : 'medium';
};
export const KING_HP = 500;

// most damage one hit may do, whatever a client claims
const MAX_DMG = {
  minigun: 60,
  rpg: 150,
  shotgun: 200,
  sniper: 250,
  glove: 150,
  boomerang: 120,
  jam: 150,
  bees: 50,
  flame: 50,
  freeze: 90,
  toaster: 120,
  bubble: 90,
  plunger: 100,
  boombox: 120,
  disco: 120,
  piano: 500,
  blackhole: 250,
  nuke: 999,
  fall: 999,
  lava: 60,
  shark: 30,
  magma: 30,
  void: 30,
  croc: 30,
  spike: 30,
  boulder: 50,
  icicle: 30,
  meteor: 200,
  fling: 120,
  slam: 120,
  train: 60,
  rails: 30,
  tunnel: 30,
};
const DMG_DEFAULT = 200;
// longest time each status may last
const STATUS = { ice: 4, bubble: 5, dance: 5, shrink: 10, burn: 6, lift: 3.5 };
const STUNS = { ice: 1, bubble: 1, dance: 1 };
const STREAKS = Object.keys(WEAPONS).filter((k) => WEAPONS[k].power);
for (const k in MORE) {
  MAX_DMG[k] = Math.max(MORE[k].most, MORE[k].total || 0);
}
// room for weapon upgrades
for (const k of GUNS) {
  MAX_DMG[k] *= 1.4;
}
const FUN = Object.keys(WEAPONS).filter(
  (k) => !WEAPONS[k].power && !MORE[k] && !['minigun', 'rpg', 'shotgun', 'sniper'].includes(k),
);

const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const isPos = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => typeof x === 'number' && isFinite(x));
const P = (id) => G.players.get(id);
const inMatch = () => G.mode == 'match';
const normal = () => inMatch() && G.variants.normal;
const inDuel = () => G.mode == 'duel';
const inHorror = () => G.mode == 'horror'; // js/horror.js says who gets hurt and who is put where
const inZombie = () => G.mode == 'zombie'; // js/zombies.js: down instead of splatted, everybody on one side
const playing = () => G.mode != 'menu' && G.phase == 'play';
// did this message come from someone allowed to say it
const fromOwner = (p, from) => from === G.me || p.owner === from;
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

// ---------- small painted meshes ----------
// parts: [geometry, colour, x, y, z]. Gives one cel shaded geometry and a smooth one for the ink outline.
export function paint(parts) {
  const pos = [],
    nor = [],
    col = [],
    c = new THREE.Color();
  for (const [g0, colour, x = 0, y = 0, z = 0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    c.set(colour);
    const a = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z);
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    if (g !== g0) {
      g.dispose();
    }
    g0.dispose();
  }
  const make = (normals) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4));
    return g;
  };
  // corners share one averaged normal, so the outline has no gaps
  const sum = new Map(),
    smooth = [],
    key = (i) => [0, 1, 2].map((k) => Math.round(pos[i + k] * 200)).join();
  for (let i = 0; i < pos.length; i += 3) {
    const s = sum.get(key(i)) || [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      s[k] += nor[i + k];
    }
    sum.set(key(i), s);
  }
  for (let i = 0; i < pos.length; i += 3) {
    const s = sum.get(key(i)),
      l = Math.hypot(...s) || 1;
    smooth.push(s[0] / l, s[1] / l, s[2] / l);
  }
  return { geo: make(nor), ink: make(smooth) };
}

const crateMeshes: (THREE.Group & { chute?: THREE.Object3D; beam?: THREE.Object3D })[] = [];
let gold: THREE.Group & { body?: THREE.Object3D; beam?: THREE.Object3D } = null,
  sign = null;
function buildMeshes() {
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const wood = paint([
    [box(1.5, 1.3, 1.5), PAL.orange, 0, 0.7, 0],
    [box(1.62, 0.22, 1.62), PAL.purple, 0, 0.16, 0],
    [box(1.62, 0.22, 1.62), PAL.purple, 0, 1.24, 0],
    [box(0.34, 1.2, 1.6), PAL.yel, 0, 0.7, 0],
    [box(1.6, 1.2, 0.34), PAL.yel, 0, 0.7, 0],
  ]);
  const body = toon(),
    ink = inkMat(0.045);
  const beamGeo = new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true).translate(0, 20, 0);
  const beam = (colour, op) =>
    new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: op,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
  const mesh = (g, m) => {
    const o = new THREE.Mesh(g.geo, m);
    o.castShadow = true;
    o.add(new THREE.Mesh(g.ink, ink));
    return o;
  };
  for (let i = 0; i < MAX_CRATES + 1; i++) {
    const o = new THREE.Group() as (typeof crateMeshes)[number];
    o.add(
      G.assets?.geo.crate ? G.assets.mesh('crate') : mesh(wood, body),
      (o.chute = thing('match_chute')),
      (o.beam = beam(PAL.cyan, 0.22)),
    );
    o.chute.position.y = 1.47;
    o.visible = false;
    G.scene.add(o);
    crateMeshes.push(o);
  }
  gold = new THREE.Group();
  if (G.assets?.geo.goldban) {
    gold.add((gold.body = G.assets.mesh('goldban')));
  } else if (G.assets?.geo.banana) {
    gold.add((gold.body = G.assets.mesh('banana')));
  }
  gold.add((gold.beam = beam(PAL.yel, 0.3)));
  gold.visible = false;
  G.scene.add(gold);
}

// ---------- state ----------
const freshGold = (): Golden => ({ state: 'off', id: null, p: V(), t: 0, acc: 0, y: 0 });
function freshMatch() {
  R.golden = freshGold();
  R.crates.clear();
  R.nextCrate = CRATE_EVERY;
  R.feed.length = 0;
  R.results = null;
  R.resT = 0;
  R.shown = false;
  R.take = { got: 0, t: 0 };
  for (const m of crateMeshes) {
    m.visible = false;
    m.userData.id = null;
  }
  if (gold) {
    gold.visible = false;
  }
  sign?.off();
}
function freshPlayer(p) {
  Object.assign(p, {
    score: 0,
    splats: 0,
    deaths: 0,
    streak: 0,
    multi: 0,
    multiT: -99,
    meter: 0,
    crown: false,
    golden: false,
    nemesis: null,
    lastHit: null,
    lastHitT: -99,
    hurtT: -99,
    power: null,
    king: false,
    st: {},
    stEnd: {},
    harm: {},
    grudge: {},
    smash: 0,
    hp: 100,
    maxHp: 100,
    scale: 1,
    safe: 0,
    respawnAt: 0,
    stun: 0,
  });
}

// ---------- damage ----------
const TRICKS = ['freeze', 'bubble', 'disco', 'confetti', 'hotwash', 'clawhammer', 'shrinkray', 'upgun'];
let tooBig = 0;
// The one true damage call. o: {by, w, head, dir, knock}. by is a player or an id.
const dirV = V();
function hit(target, dmg: number, o: HitInfo = {}) {
  const t = typeof target === 'string' ? P(target) : target;
  if (!t || !t.alive || !playing() || !duel.live() || G.mode == 'den') {
    return;
  } // nobody gets hurt in a hideout
  if (inHorror()) {
    return G.horror.hit(t, dmg, o);
  }
  if (t.zombie) {
    return G.zombies.hit(t, dmg, o);
  }
  // what ices, shrinks or lifts only stings a boss or a statue
  if (t.extra && TRICKS.includes(o.w) && G.variants.id == 'adventure' && G.time > tooBig) {
    tooBig = G.time + 2.5;
    say('Too big!', V(t.p.x, t.p.y + 2.5, t.p.z), 28, '#4be1ff', true);
  }
  // Rage counts against the boss and the ball too
  if (t.extra) {
    return t.hit(G.powers?.defend(t, P(o.by?.id ?? o.by), dmg)[0] ?? dmg, o);
  }
  const by: string | null = o.by && typeof o.by === 'object' ? o.by.id : ((o.by as string) ?? null);
  if (inZombie()) {
    if (o.w == 'fall') {
      if (G.mine(t)) {
        G.zombies.putBack(t);
      }
      return;
    }
    // friends can not hurt each other. Your own blast still throws you, which is half the fun
    if (G.zombies.isDown(t) || (by && by !== t.id)) {
      return;
    }
    if (by) {
      dmg = 0;
    }
  }
  const k: any = o.knock ?? 0;
  let dir = null;
  if ((o.dir as Vector3)?.isVector3) {
    dirV.copy(o.dir as Vector3);
  } else if (isPos(o.dir)) {
    dirV.fromArray(o.dir as number[]);
  } else {
    dirV.set(0, 0, 0);
  }
  if (dirV.lengthSq() > 1e-6 && isFinite(dirV.lengthSq())) {
    dir = arr(dirV.normalize());
  }
  const d = {
    to: t.id,
    by,
    dmg: +num(dmg).toFixed(1),
    w: o.w || null,
    head: !!o.head,
    dir,
    k: k.isVector3 ? arr(k) : plainKnock(k),
  };
  G.local('hit', d);
  if (!G.online || G.mine(t) || !by || by == t.id) {
    return;
  }
  d.dmg = Math.min(d.dmg, 400);
  G.net?.to?.(t.owner, 'hit', d);
}
const plainKnock = (k) => (isPos(k) ? k : num(k));
const knockV = V();
function applyKnock(t, d) {
  if (isPos(d.k)) {
    knockV.fromArray(d.k);
  } else if (isPos(d.dir) && num(d.k)) {
    knockV.fromArray(d.dir).setLength(d.k);
  } else {
    return 0;
  }
  knockV.clampLength(0, 45);
  if (big(t)) {
    knockV.multiplyScalar(0.25);
  }
  if (t.id == G.me && G.player?.knock) {
    G.player.knock(knockV.clone());
  } else {
    t.v.add(knockV);
  }
  return knockV.length();
}
function onHit(d, from) {
  const t = P(d.to);
  if (!t || !G.mine(t) || !t.alive || !playing() || !duel.live()) {
    return;
  }
  const by = d.by != null ? P(d.by) : null;
  // other clients may only speak for players they own
  if (from !== G.me && (!by || by.owner !== from)) {
    return;
  }
  if (G.time < t.safe && by !== t) {
    return;
  }
  const raw = Number(d.dmg);
  if (!isFinite(raw) || raw < 0) {
    return;
  }
  if (G.variant && !G.variants.allow(t, by, d)) {
    return;
  }
  // a vehicle takes most of it. The open buggy protects least
  const ride = G.vehicles?.of?.(t.id),
    full =
      Math.min(Math.max(0, num(d.dmg)), Object.hasOwn(MAX_DMG, d.w) ? MAX_DMG[d.w] : DMG_DEFAULT) *
      (ride ? G.vehicles.armor(t.id) : 1);
  const [dmg, soak] = G.powers?.defend(t, by, full * (by !== t ? toughOf(t) : 1)) || [
    full * (by !== t ? toughOf(t) : 1),
  ];
  const other = by && by !== t;
  if (other) {
    t.lastHit = by.id;
    t.lastHitT = G.time;
  }
  const force = ride ? 0 : applyKnock(t, d);
  if (!full) {
    return;
  }
  const hp = Math.max(0, t.hp - dmg);
  G.send('hurt', {
    id: t.id,
    by: by?.id ?? null,
    dmg: +dmg.toFixed(1),
    head: !!d.head,
    hp: +hp.toFixed(1),
    p: arr(t.p),
    w: d.w,
    s: soak,
  });
  if (hp > 0 || !t.alive || inZombie()) {
    return;
  }
  let credit = other ? by.id : null;
  if (!credit && t.lastHit && G.time - t.lastHitT <= CREDIT && P(t.lastHit)) {
    credit = t.lastHit;
  }
  G.send('die', {
    id: t.id,
    by: credit,
    w: d.w,
    head: !!d.head && other,
    p: arr(t.p),
    dir: isPos(d.dir) ? d.dir : null,
    f: +force.toFixed(1),
  });
}
function onHurt(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !fromOwner(p, from)) {
    return;
  }
  p.hp = clamp(num(d.hp, p.hp), 0, p.maxHp);
  p.hurtT = G.time;
  const by = d.by !== d.id && P(d.by);
  if (!by) {
    return;
  }
  if (by.id === G.me && TRAPS[d.w] && big(p) && !(p.noT > G.time)) {
    p.noT = G.time + 1.5;
    G.fx?.pop?.('No effect', V(p.p.x, p.p.y + 3.2 * p.scale, p.p.z), 26, '#fff6e6', true);
  }
  addMeter(by, clamp(num(d.dmg), 0, 100) * 0.25);
  (p.harm ||= {})[by.id] = (p.harm[by.id] || 0) + clamp(num(d.dmg), 0, 100);
}

// guns that freeze, float or make dance: none of it works on the big ones
const TRAPS = { freeze: 1, bubble: 1, disco: 1, upgun: 1 };

// ---------- places that bite: deep water, lava, open space ----------
// hp it costs, and how hard it throws you back up. Worked out by whoever owns the player, everybody sees the 'hurt' it sends
const BITE = {
  shark: [14, 17],
  magma: [15, 14],
  void: [18, 17],
  croc: [14, 17],
  spike: [16, 13],
  boulder: [28, 15],
  icicle: [24, 5, 1.5],
  train: [55, 16],
  rails: [14, 18],
}; // harm, up, and how far to the side
function tickHazard(p, dt) {
  p.biteT = (p.biteT || 0) - dt;
  const k = p.biteT <= 0 && !G.vehicles?.of?.(p.id) && G.world?.hazard?.(p.p.x, p.p.y, p.p.z, G.time);
  if (!k || (lavaOn() && p.p.y < 0.5)) {
    return;
  }
  p.biteT = 0.7;
  const [dmg, up, far = 9] = BITE[k];
  if (G.time >= p.safe) {
    hit(p, dmg, { w: k });
  }
  if (!p.alive) {
    return;
  }
  // towards the nearest place to stand, not one that the lava has
  const over = G.world.map?.flood?.() || 0;
  let to = null,
    near = 1e9;
  for (const s of G.world.spawns) {
    const d = Math.hypot(s.x - p.p.x, s.z - p.p.z);
    if (d < near && s.y >= over) {
      near = d;
      to = s;
    }
  }
  // fallen again so soon: the throw did not get there
  if (k == 'void') {
    const again = G.time - (p.voidT ?? -99) < 3;
    p.voidT = again ? -99 : G.time;
    if (again && to) {
      return rescue(p, to);
    }
  }
  knockV
    .set(to ? to.x - p.p.x : 0, 0, to ? to.z - p.p.z : 0)
    .setLength(Math.min(near, far))
    .setY(up * Math.sqrt(G.air));
  p.v.set(0, 0, 0);
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(knockV.clone());
  } else {
    p.v.copy(knockV);
    p.ground = false;
  }
  p.fuel = 1;
  // nothing under me: say that the jets are full again
  if (k == 'void' && p.id === G.me && !p.voidTold) {
    p.voidTold = true;
    G.ui?.toast?.('Hold jump to fly', PAL.yel);
  }
}
// off into the sky a throw may never get back: a puff, and you pop up on the nearest island
function rescue(p, to) {
  const puff = () => G.fx?.puff?.({ p: V(p.p.x, p.p.y + 1, p.p.z), s: 1.4, grow: 0.2, c: '#fff6e8', c2: '#c9b199' });
  puff();
  p.p.copy(to);
  p.v.set(0, 0, 0);
  knockV.set(0, 13 * Math.sqrt(G.air), 0);
  if (p.id == G.me && G.player?.teleport) {
    G.player.teleport(p.p.clone(), p.yaw);
    G.player.knock(knockV.clone());
  } else {
    p.v.copy(knockV);
    p.ground = false;
  }
  puff();
  G.audio?.play?.('boing', p.id == G.me ? { own: true } : { p: p.p });
  p.fuel = 1;
}

// ---------- statuses ----------
function setStatus(t, k, time, by) {
  if (!Object.hasOwn(STATUS, k) || !t.alive) {
    return;
  }
  // no endless freezing: a short break after every stun
  if (STUNS[k] && (t.st[k] > G.time || G.time - (t.stEnd?.[k] ?? -99) < 3)) {
    return;
  }
  G.send('status', { id: t.id, k, t: clamp(num(time, 2), 0, STATUS[k]), by: by?.id ?? null });
}
// k = ice | bubble | dance | shrink | burn, time in seconds. Called by the owner of the target
function status(target, k, time, by) {
  const t = typeof target === 'string' ? P(target) : target;
  if (!t || t.extra || !t.alive || !playing() || !duel.live() || inHorror()) {
    return;
  }
  const src = by && typeof by === 'object' ? by : P(by);
  if (t.zombie) {
    return G.zombies.status(t, k, clamp(num(time, 2), 0, STATUS[k] || 0), src);
  }
  if (!G.mine(t) || (inZombie() && src && src !== t)) {
    return;
  }
  if (src && src !== t && !G.variants.foe(t, src)) {
    return;
  }
  if ((G.time < t.safe && src !== t) || G.vehicles?.of?.(t.id)) {
    return;
  }
  if (big(t) && (STUNS[k] || k == 'lift')) {
    return;
  }
  if (src && src !== t) {
    t.lastHit = src.id;
    t.lastHitT = G.time;
  }
  setStatus(t, k, time, src);
}
function onStatus(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !fromOwner(p, from) || !Object.hasOwn(STATUS, d.k)) {
    return;
  }
  const t = clamp(num(d.t), 0, STATUS[d.k]);
  if (!t) {
    delete p.st[d.k];
    (p.stEnd ||= {})[d.k] = G.time;
    return;
  }
  p.st[d.k] = G.time + t;
  if (d.k == 'burn') {
    p.burnBy = d.by;
    p.burnT = 0.5;
  }
}
function tickStatus(p, dt) {
  // rain puts a fire out sooner
  if (p.st.burn && G.weather?.now == 'rain') {
    p.st.burn -= dt;
  }
  for (const k in p.st) {
    if (G.time < p.st[k]) {
      continue;
    }
    delete p.st[k];
    (p.stEnd ||= {})[k] = G.time;
  }
  if (p.st.burn && p.alive && G.mine(p) && (p.burnT -= dt) <= 0) {
    p.burnT = 0.5;
    // the tick that ends it counts for the gun that lit the fire
    hit(p, 4, { by: P(p.burnBy), w: (p.hp <= 4 && p.burnW) || 'flame' });
  }
}
// giants, tiny monkes and the shrink status all meet here, so nothing can leave a wrong size behind
function tickScale(p, dt) {
  const small = p.st.shrink || G.chaos?.active?.k == 'tiny';
  // giant power up, boss king, shrunk, big in Adventure: the first that holds wins
  const sizes: [boolean, number][] = [
    [p.giantT > G.time, GIANT],
    [!!p.king, KING_SIZE],
    [!!small, TINY],
    [!!p.advBig, ADV_BIG],
  ];
  const want = sizes.find(([on]) => on)?.[1] ?? 1;
  if (p.scale == want) {
    return;
  }
  p.scale += (want - p.scale) * Math.min(1, dt * 7);
  if (Math.abs(p.scale - want) < 0.01) {
    p.scale = want;
  }
}

// ---------- splats and score ----------
function say(txt, p, size, colour, big) {
  G.fx?.pop?.(txt, p, size, colour, big);
}
const over = (p, y) => V(p[0], p[1] + y, p[2]);

function onDie(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !isPos(d.p) || !fromOwner(p, from) || !playing()) {
    return;
  }
  const k = d.by != null && d.by !== d.id ? P(d.by) : null;
  const crowned = p.crown;
  p.alive = false;
  p.hp = 0;
  p.deaths++;
  p.streak = p.multi = 0;
  p.respawnAt = G.time + G.variants.delay;
  p.st = {};
  p.firing = false;
  p.lastHit = null;
  if (p.golden) {
    dropGold(d.p);
  }
  R.feed.unshift({ by: k?.id ?? null, id: p.id, w: d.w, head: !!d.head, t: G.time });
  if (R.feed.length > 6) {
    R.feed.length = 6;
  }
  if (!p.dummy && G.variants.normal) {
    for (const id in p.harm) {
      if (id !== k?.id && id !== p.id && p.harm[id] >= HELPED) {
        addScore(id, PAY.assist, 'assist');
      }
    }
  }
  p.harm = {};
  if (!k) {
    return;
  }
  if (inHorror()) {
    k.splats++;
    if (k.id == G.me) {
      R.mySplats++;
    }
    return;
  }
  // three in a row without an answer and the splatter is marked. Getting even pays double
  let even = false;
  if (inMatch() && (!G.variant || G.variant.plain) && !p.dummy && !k.dummy) {
    even = (k.grudge?.[p.id] | 0) >= fights.OWED;
    if (k.grudge) {
      delete k.grudge[p.id];
    }
    const owed = ((p.grudge ||= {})[k.id] = (p.grudge[k.id] | 0) + 1);
    if (owed == fights.OWED && p.id == G.me) {
      G.ui?.toast?.('Get even with ' + k.name, PAL.pink);
      G.audio?.play?.('siren', { own: 1 });
    }
  }
  if (G.variant && !G.variant.plain) {
    k.streak++;
    if (!p.dummy) {
      k.splats++;
    }
    if (k.id == G.me) {
      R.mySplats++;
      say('Kill!', over(d.p, 3.2), 38, PAL.yel, 1);
    }
    addMeter(k, 20);
    return;
  }
  const revenge = k.nemesis == p.id;
  if (revenge) {
    k.nemesis = null;
  }
  p.nemesis = k.id;
  k.streak++;
  k.multi = G.time - k.multiT < 4 ? k.multi + 1 : 1;
  k.multiT = G.time;
  if (!p.dummy) {
    k.splats++;
  }
  if ((inMatch() || inDuel()) && !p.dummy && k.id == G.me) {
    R.mySplats++;
  }
  addMeter(k, 20);
  // two at once, and every third without falling
  const bounty = crowned && inMatch(),
    more = (k.multi > 1 ? PAY.double : 0) + (k.streak % 3 ? 0 : PAY.streak);
  if (k.id == G.me) {
    cheer(p, k, d, revenge, bounty, more, even);
  }
  const worth = 5 + (d.head ? 2 : 0) + (bounty ? 10 : 0) + more;
  if (G.isHost && inMatch()) {
    addScore(k.id, worth, 'splat', d.p);
  }
  // said apart, so no single score is more than a splat can be
  if (G.isHost && even) {
    addScore(k.id, worth, 'revenge', d.p);
  }
}
function cheer(p, k, d, revenge, bounty, more, even) {
  const plus = (n) => (inMatch() ? ' +' + n : '');
  // the words keep their size on screen, so far away they need more room between them
  const gap = Math.max(0.75, G.cam.position.distanceTo(over(d.p, 3)) * 0.085);
  let y = 2.8 + gap;
  const line = (txt, size, colour, big?) => {
    say(txt, over(d.p, y), size, colour, big);
    y += gap;
  };
  // fx writes the streak names, this is the moment that goes with them
  if (k.multi > 2) {
    G.slowmo(0.25, 0.32);
  }
  line('Kill!' + plus(5), 38, PAL.yel, 1);
  if (d.head) {
    line('Bonk' + plus(2), 26, PAL.cream);
  }
  if (more && inMatch()) {
    line('Streak' + plus(more), 26, PAL.cyan);
  }
  if (bounty) {
    line('Crown' + plus(10), 30, PAL.orange, 1);
  }
  if (even) {
    line('Got even' + plus(5 + (d.head ? 2 : 0) + (bounty ? 10 : 0) + more), 40, PAL.pink, 1);
    G.audio?.play?.('crown', { own: 1 });
    G.fx?.confetti?.(over(d.p, 2), 30);
  } else if (revenge) {
    line('Revenge', 28, PAL.pink, 1);
  }
}

// host only. Sends the new total too, so nobody can drift
function addScore(id, n, why = '', p = null) {
  const q = P(id);
  if (!G.isHost || (!inMatch() && !inHorror() && !inZombie()) || G.phase != 'play' || !q || q.dummy || !num(n)) {
    return;
  }
  const given = isPos(p) ? p : arr(q.p);
  const at = (p as Vector3)?.isVector3 ? arr(p as Vector3) : given;
  G.send('score', { id: q.id, n, why, p: at, total: q.score + n });
}
function onScore(d, from) {
  const p = P(d.id);
  if (!p || !fromHost(from) || (!inMatch() && !inHorror() && !inZombie())) {
    return;
  }
  // the pay for taking part goes to the save only, or it would change who is ahead
  if (d.why != 'played') {
    p.score = Math.max(0, num(d.total, p.score + num(d.n)));
  }
  if (p.id == G.me && G.phase == 'play') {
    pay(num(d.n), d.why);
  }
  crownCheck();
}
let purse = 90,
  purseT = 0;
let escT = -1e9;
// straight into the save, so leaving early keeps them too
function pay(n, why) {
  // waves have no end, so neither does what they pay
  n = clamp(Math.floor(n), 0, inZombie() ? 1e6 : MOST * Math.max(1, G.goal / 150) - R.take.got);
  // an escape pays all at once, but not over and over. The rest of somebody else's game pays no faster than anybody could earn it
  if (why == 'zescape' && inZombie() && performance.now() - escT > 60000) {
    n = Math.min(n, 300);
    escT = performance.now();
  } else if (!G.isHost) {
    const t = performance.now() / 1000;
    purse = Math.min(90, purse + (t - purseT) * 3);
    purseT = t;
    n = Math.min(n, Math.floor(purse));
    purse -= n;
  }
  if (!n) {
    return;
  }
  R.take.got += n;
  road.earn(n);
  G.local('paid', { n, why });
}
// a zombie this player splatted: it counts, and fills the banana meter
function splat(p) {
  p.splats++;
  if (p.id == G.me) {
    R.mySplats++;
  }
  addMeter(p, 5);
}
// blocks somebody broke with one blast
function smashed(id, n) {
  const p = P(id);
  if (!p || !G.isHost || !inMatch()) {
    return;
  }
  const was = p.smash | 0;
  p.smash = Math.min(SMASH * SMASHES, was + n);
  const k = Math.floor(p.smash / SMASH) - Math.floor(was / SMASH);
  if (k > 0) {
    addScore(id, Math.min(k, 2), 'smash');
  }
}
// which power ups may lie around: what one of the people here has opened. Everything to try in practice
function powers() {
  // in Kart chaos everybody sits in a kart all the way, and in Prop hide a glowing thing gives itself away
  if (G.net?.opts.pows === false || G.variants.id == 'kart' || G.variants.id == 'props') {
    return [];
  }
  const out = new Set(road.owned('power', G.mode == 'practice'));
  for (const p of G.players.values()) {
    if (!p.bot) {
      for (const k of p.brings || []) {
        out.add(k);
      }
    }
  }
  // with few of them opened, two of the lively ones visit, another pair every minute
  const guests = ['speed', 'jump', 'shield'].filter((k) => !out.has(k)),
    at = Math.floor(G.time / 60);
  for (let i = 0; out.size < 3 && i < guests.length; i++) {
    out.add(guests[(at + i) % guests.length]);
  }
  return road.owned('power', true).filter((k) => out.has(k) && !(k == 'heal' && G.zombies?.hardcore));
}
// said again now and then, for those who come later
let bringT = 0;
function bring() {
  if (!G.online || (!inMatch() && !inZombie()) || (bringT -= G.raw || 0) > 0) {
    return;
  }
  bringT = 12;
  G.send('brings', { id: G.me, l: road.owned('power') });
}
const byRank = (a, b) => b.score - a.score || b.splats - a.splats || a.deaths - b.deaths || (a.id < b.id ? -1 : 1);
function ranks() {
  const l = [];
  for (const p of G.players.values()) {
    if (!p.dummy) {
      l.push(p);
    }
  }
  return l.sort(byRank);
}
function leader() {
  const l = ranks();
  return l.find((p) => p.crown) || l[0] || null;
}
function crownCheck() {
  let top = 0,
    now = null;
  for (const p of G.players.values()) {
    if (p.score > top) {
      top = p.score;
    }
    if (p.crown) {
      now = p;
    }
  }
  // a tie never moves the crown
  let next = null;
  if (top && normal()) {
    next = now && now.score == top ? now : ranks()[0];
  }
  if (next === now) {
    return;
  }
  for (const p of G.players.values()) {
    p.crown = p === next;
  }
  if (next && next.id == G.me) {
    G.ui?.toast?.('You have the crown', PAL.yel);
    G.audio?.play?.('crown', { own: 1 });
  }
}
// the one in last place gets a little help
function needsHelp(p) {
  if (!inMatch() || G.players.size < 3) {
    return false;
  }
  let top = 0;
  for (const q of G.players.values()) {
    if (q !== p && q.score < p.score) {
      return false;
    }
    top = Math.max(top, q.score);
  }
  return top - p.score >= 12;
}
// only the owner of a player runs its meter
function addMeter(p, n) {
  if (!G.mine(p) || p.dummy || inDuel() || inHorror() || G.net?.opts.strk === false) {
    return;
  }
  p.meter = Math.min(100, p.meter + n * (needsHelp(p) ? 1.7 : 1));
  if (p.meter < 100 || p.power || !p.alive) {
    return;
  }
  // the meter gives you one of your own. Bots, and practice, have everything
  const k = pick(p.id == G.me ? road.streaks(G.mode == 'practice') : STREAKS);
  p.meter = 0;
  give(p, k);
  if (p.id == G.me) {
    G.audio?.play?.('levelup', { own: 1 });
  }
}
function give(p, k) {
  if (G.weapons?.give) {
    G.weapons.give(p, k);
  } else if (WEAPONS[k].power) {
    p.power = k;
  } else {
    p.w = k;
  }
  if (p.id != G.me) {
    return;
  }
  // a new gun is in the hand already. A streak item waits on its key, which is said the first time
  if (!WEAPONS[k].power) {
    return;
  }
  const how = G.input?.touch ? 'tap the bolt' : 'press ' + (G.input?.pad ? 'RB' : G.input?.keyOf?.('power') || 'Q');
  G.ui?.toast?.(once('streak_key') ? `${WEAPONS[k].n} ready, ${how}` : `${WEAPONS[k].n} ready`, PAL.yel);
}

// ---------- respawn ----------
function spawnPoint(p) {
  const W = G.world,
    lava = G.chaos?.active?.k == 'lava' || G.chaos?.warn?.k == 'lava';
  const free = (x, y, z) => !W?.solid || !(W.solid(x, y + 0.4, z) || W.solid(x, y + 1.5, z) || W.solid(x, y + 2.7, z));
  let best = null,
    top = -1e9;
  const test = (x, y, z, cost) => {
    if (!isFinite(y) || !free(x, y, z)) {
      return;
    }
    if ((lava && y < 1.5) || y < (W.map?.flood?.() || 0) || W.hazard?.(x, y, z) || W.hazard?.(x, y, z, G.time)) {
      cost += 1000;
    }
    let near = 60;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      near = Math.min(near, Math.hypot(q.p.x - x, q.p.y - y, q.p.z - z));
    }
    const s = near - cost + Math.random() * 3;
    if (s > top) {
      top = s;
      best = V(x, y, z);
    }
  };
  for (const s of W?.spawns || []) {
    test(s.x, W.ground ? W.ground(s.x, s.z, s.y + 1) : s.y, s.z, 0);
  }
  // every spawn buried, or under lava: stand on top of something
  if (top < -500 || !best) {
    const B = W?.bounds || { x: 30, z: 30 };
    for (let i = 0; i < 40; i++) {
      const x = (Math.random() * 2 - 1) * (B.x - 2),
        z = (Math.random() * 2 - 1) * (B.z - 2);
      test(x, W?.ground ? W.ground(x, z, 200) : 0, z, 10);
    }
  }
  return best || V(0, W?.ground ? W.ground(0, 0, 200) : 0, 0);
}
// towards the middle of the map, unless something stands in the way
function facing(s) {
  const mid = Math.atan2(s.x, s.z);
  if (G.mode == 'practice' || !G.world.ray) {
    return mid;
  }
  const o = V(s.x, s.y + 1.5, s.z),
    d = V(0, 0, 0);
  let best = mid,
    top = -1;
  for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) {
    let open = 99;
    for (const b of [-0.25, 0, 0.25]) {
      open = Math.min(open, G.world.ray(o, d.set(-Math.sin(mid + a + b), 0, -Math.cos(mid + a + b)), 22)?.t ?? 22);
    }
    const v = open - Math.abs(a) * 3;
    if (v > top) {
      top = v;
      best = mid + a;
    }
  }
  return Math.atan2(Math.sin(best), Math.cos(best));
}
function respawn(p) {
  if (!p || !G.mine(p) || G.mode == 'menu') {
    return;
  }
  if (inDuel()) {
    return duel.settle(p);
  }
  if (inHorror()) {
    return G.horror.settle(p);
  }
  if (inZombie()) {
    return G.zombies.settle(p);
  }
  const h = G.variant && !p.dummy ? G.variants.home(p) : undefined;
  if (h === false) {
    p.respawnAt = G.time + 0.25;
    return;
  }
  const s = h?.p || (p.dummy && p.home ? p.home : spawnPoint(p));
  G.send('spawn', { id: p.id, p: arr(s), yaw: +(h?.yaw || facing(s)).toFixed(3) });
}
function onSpawn(d, from) {
  const p = P(d.id);
  if (!p || !isPos(d.p) || !fromOwner(p, from)) {
    return;
  }
  p.p.fromArray(d.p);
  p.v.set(0, 0, 0);
  p.yaw = num(d.yaw);
  p.maxHp = p.king ? KING_HP : 100;
  Object.assign(p, {
    hp: p.maxHp,
    alive: true,
    st: {},
    stEnd: {},
    fuel: 1,
    stun: 0,
    pitch: 0,
    harm: {},
    lastHit: null,
    hurtT: -99,
    safe: G.time + SAFE,
  });
}

// ---------- golden banana ----------
function goldCentre() {
  const s = G.world?.spots,
    c = s?.gold || s?.banana || s?.centre || V();
  return V(c.x, G.world?.ground ? G.world.ground(c.x, c.z, (c.y || 0) + 0.1) : 0, c.z);
}
const lavaOn = () => G.chaos?.active?.k == 'lava';
function dropGold(at) {
  const g = R.golden;
  if (g.state != 'held') {
    return;
  }
  const h = P(g.id);
  if (h) {
    h.golden = false;
  }
  g.last = g.id;
  g.id = null;
  g.state = 'ground';
  g.t = 0;
  const bx = (G.world?.bounds?.x || BOUND) - 1,
    bz = (G.world?.bounds?.z || BOUND) - 1;
  g.p.set(clamp(num(at[0]), -bx, bx), clamp(num(at[1]), 0, 60), clamp(num(at[2]), -bz, bz));
  g.y = g.p.y;
}
function onGolden(d, from) {
  if (!fromHost(from) || inDuel()) {
    return;
  }
  const g = R.golden,
    h = d.id != null ? P(d.id) : null;
  if (!h && g.state == 'held' && g.id === G.me && P(G.me) && flies(P(G.me))) {
    G.ui?.toast?.('No flying with the banana', PAL.yel);
  }
  for (const p of G.players.values()) {
    p.golden = false;
  }
  if (isPos(d.p)) {
    g.p.fromArray(d.p);
    g.y = g.p.y;
  }
  g.t = 0;
  if (!h) {
    const first = g.state == 'off';
    g.state = 'ground';
    g.id = null;
    if (first) {
      G.ui?.banner?.('Golden Banana', '+1 a second');
    }
    return;
  }
  Object.assign(g, { state: 'held', id: h.id, acc: 0 });
  h.golden = true;
  if (h.id == G.me) {
    G.ui?.banner?.('Golden Banana is yours');
  } else {
    G.ui?.toast?.(h.name + ' has the Golden Banana', PAL.yel);
  }
  G.audio?.play?.('crown', h.id == G.me ? { own: 1 } : { p: h.p });
}
const touches = (q, p, r) =>
  q.alive &&
  Math.hypot(q.p.x - p.x, q.p.z - p.z) < r + q.r * q.scale &&
  p.y > q.p.y - 1.6 &&
  p.y < q.p.y + q.h * q.scale + 0.6;
const flies = (p) => G.vehicles?.of?.(p.id)?.kind == 'chopper';
function tickGold(dt) {
  const g = R.golden;
  if (g.state == 'off') {
    if (G.isHost && G.time >= GOLD_AT) {
      G.send('golden', { id: null, p: arr(goldCentre()) });
    }
    return;
  }
  if (g.state == 'held') {
    const h = P(g.id);
    if (!h || !h.alive) {
      return dropGold(arr(g.p));
    }
    g.p.copy(h.p);
    // nobody flies off with it where no one can follow
    if (G.isHost && flies(h)) {
      return G.send('golden', { id: null, p: arr(g.p) });
    }
    g.acc += dt;
    while (g.acc >= 1) {
      g.acc -= 1;
      if (G.isHost) {
        addScore(h.id, 1, 'golden');
      }
    }
    return;
  }
  g.t += dt;
  // rest on whatever is below, or on top if a building grew back around it
  const W = G.world;
  if (W?.ground) {
    let y = W.float(g.p.x, g.p.z, g.p.y + 0.6);
    if (W.solid?.(g.p.x, y + 0.5, g.p.z)) {
      y = W.ground(g.p.x, g.p.z, 200);
    }
    g.p.y = y > g.p.y ? y : Math.max(y, g.p.y - 14 * Math.sqrt(G.air) * dt);
  }
  if (!G.isHost) {
    return;
  }
  const c = goldCentre(),
    home = Math.hypot(g.p.x - c.x, g.p.z - c.z) < 1;
  if (
    !home &&
    (g.t > GOLD_HOME ||
      ((lavaOn() || G.world.hazard?.(g.p.x, g.p.y, g.p.z)) && g.p.y < 1.2) ||
      g.p.y < (G.world.map?.flood?.() || 0))
  ) {
    return G.send('golden', { id: null, p: arr(c) });
  }
  let best = null,
    near = 1e9;
  for (const q of G.players.values()) {
    if (q.dummy || !touches(q, g.p, 1.3) || flies(q)) {
      continue;
    }
    const l = q.p.distanceToSquared(g.p);
    if (l < near) {
      near = l;
      best = q;
    }
  }
  if (best) {
    G.send('golden', { id: best.id, p: arr(g.p) });
  }
}

// ---------- weapon crates ----------
// A crate is known by its spot, so there is never more than one in a place.
function callCrate() {
  const spots = G.world?.crates || [],
    open = [];
  const over = G.world?.map?.flood?.() || 0;
  spots.forEach((s, i) => {
    if (i < 64 && !R.crates.has(i) && s.y >= over) {
      open.push(i);
    }
  });
  if (!open.length) {
    return;
  }
  const low = ranks().pop();
  let i = pick(open);
  if (low && needsHelp(low)) {
    i = open.reduce((a, b) => (spots[a].distanceToSquared(low.p) < spots[b].distanceToSquared(low.p) ? a : b));
  }
  const k = Math.random() < 0.4 && G.net?.opts.strk !== false ? pick(STREAKS) : pick([...FUN, ...specials()]);
  G.send('crate', { i, p: arr(spots[i]), k });
}
function onCrate(d, from) {
  if (!fromHost(from) || !isPos(d.p) || !Object.hasOwn(WEAPONS, d.k) || !playing() || inDuel()) {
    return;
  }
  R.nextCrate = G.time + CRATE_EVERY;
  G.assets?.want?.(d.k);
  if (R.crates.size > MAX_CRATES) {
    R.crates.delete(R.crates.keys().next().value);
  }
  R.crates.set(d.i, { i: d.i, x: d.p[0], z: d.p[2], k: d.k, t: 0, y: d.p[1] + 32, down: false });
  G.audio?.play?.('crate', { p: V(d.p[0], d.p[1] + 6, d.p[2]) });
}
// the host says who got it
function onTake(d, from) {
  const c = R.crates.get(d.i),
    p = P(d.id);
  if (!c || !p || !fromHost(from)) {
    return;
  }
  R.crates.delete(d.i);
  const at = V(c.x, c.y + 1, c.z);
  G.fx?.confetti?.(at, 24);
  G.audio?.play?.('crate', { p: at });
  // one you switched off is swapped for one you want
  if (G.mine(p)) {
    let k = p.id == G.me && G.save.data.streaksOff?.includes(c.k) ? pick(road.streaks(G.mode == 'practice')) : c.k;
    // the one saved up stays: an ordinary weapon instead
    if (WEAPONS[k].power && p.power) {
      k = pick([...FUN, ...specials()]);
    }
    give(p, k);
  }
  addScore(p.id, PAY.crate, 'crate');
}
const crateP = V();
function tickCrates(dt) {
  if (G.isHost && G.time >= R.nextCrate) {
    R.nextCrate = G.time + CRATE_EVERY;
    if (R.crates.size < MAX_CRATES) {
      callCrate();
    }
  }
  for (const c of R.crates.values()) {
    c.t += dt;
    // nobody wanted it: make room for the next one. The others wait a little longer, in case the host just gave it away
    if (c.t > CRATE_STAYS + (G.isHost ? 0 : 2)) {
      R.crates.delete(c.i);
      G.fx?.puff?.({ p: V(c.x, c.y + 0.8, c.z), s: 1.1, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
      continue;
    }
    // the lava of a map takes what lies too low
    if (c.down && G.world?.map?.flood && G.world.hazard(c.x, c.y, c.z, G.time)) {
      R.crates.delete(c.i);
      G.fx?.puff?.({ p: V(c.x, c.y + 0.8, c.z), s: 1.1, grow: 0.1, c: '#ff9a2e', c2: '#8c3a2a' });
      continue;
    }
    const y = G.world?.ground ? G.world.ground(c.x, c.z, 200) : 0;
    c.y = Math.max(y, c.y - (c.down ? 16 : 8) * Math.sqrt(G.air) * dt);
    if (c.y <= y && !c.down) {
      c.down = true;
      G.fx?.puff?.({ p: V(c.x, y + 0.2, c.z), s: 1.1, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
      G.audio?.play?.('land', { p: V(c.x, y, c.z) });
    }
    if (!G.isHost) {
      continue;
    }
    crateP.set(c.x, c.y + 0.7, c.z);
    for (const q of G.players.values()) {
      if (q.dummy || G.zombies?.isDown(q) || !touches(q, crateP, 1.4)) {
        continue;
      }
      G.send('take', { i: c.i, id: q.id });
      break;
    }
  }
}
const crateLine = (c: Crate) => {
  if (!c.down) {
    return 'Crate dropping';
  }
  return WEAPONS[c.k].power ? 'Crate: streak item inside' : 'Crate: new gun inside';
};
// the crate or the Golden Banana close by, for the line on the HUD
function near(p) {
  const close = (x, y, z, d) => Math.hypot(p.p.x - x, p.p.z - z) < d && Math.abs(p.p.y - y) < 7;
  const g = R.golden;
  if (g.state == 'ground' && close(g.p.x, g.p.y, g.p.z, 10)) {
    return { text: flies(p) ? 'Golden Banana: not from a chopper' : 'Golden Banana: +1 a second', key: '' };
  }
  for (const c of R.crates.values()) {
    if (close(c.x, c.down ? c.y : p.p.y, c.z, 8)) {
      return {
        text: crateLine(c),
        key: '',
      };
    }
  }
  return null;
}
function draw(t) {
  let n = 0;
  for (const c of R.crates.values()) {
    const m = crateMeshes[n++];
    if (!m) {
      break;
    }
    m.visible = true;
    m.chute.visible = !c.down;
    m.beam.visible = c.down;
    m.position.set(c.x, c.y, c.z);
    m.rotation.set(c.down ? 0 : Math.sin(t * 1.7 + c.i) * 0.12, c.i, c.down ? 0 : Math.cos(t * 1.4 + c.i) * 0.12);
  }
  for (; n < crateMeshes.length; n++) {
    crateMeshes[n].visible = false;
  }
  const g = R.golden;
  gold.visible = g.state != 'off';
  if (!gold.visible) {
    return;
  }
  const h = g.state == 'held' && P(g.id);
  gold.beam.visible = !h;
  if (gold.body) {
    gold.body.rotation.y = t * 2;
    gold.body.position.y = h ? 0 : 1.1 + Math.sin(t * 2.6) * 0.2;
    gold.body.scale.setScalar(h ? 0.9 : 1.3);
  }
  if (h) {
    gold.position.set(h.p.x, h.p.y + h.h * h.scale + 0.75, h.p.z);
  } else {
    gold.position.copy(g.p);
  }
  // where it lies or who runs off with it, also behind me
  sign ||= makeMark(NANA, PAL.yel);
  if (normal() && g.id !== G.me) {
    sign.at(h ? h.p : g.p, h ? 4 : 2.6);
  } else {
    sign.off();
  }
}

// ---------- end, results, rematch ----------
// has this kind of game run its course? top is the best score
function timeUp(top: number) {
  if (inHorror()) {
    return G.horror.done;
  }
  if (inZombie()) {
    return G.zombies.s.phase == 'over';
  }
  return inMatch() && (top >= G.goal || G.time >= G.endsAt);
}
function checkEnd() {
  if (!G.isHost || G.phase != 'play') {
    return;
  }
  if (G.variant && inMatch()) {
    const o = G.variants.end();
    if (o) {
      G.send('over', {
        ...o,
        ranks: ranks()
          .slice(0, 8)
          .map((p) => ({ id: p.id, score: p.score, splats: p.splats, deaths: p.deaths })),
      });
    }
    return;
  }
  let top = 0;
  for (const p of G.players.values()) {
    top = Math.max(top, p.score);
  }
  if (!timeUp(top)) {
    return;
  }
  G.send('over', {
    ranks: ranks()
      .slice(0, 8)
      .map((p) => ({ id: p.id, score: p.score, splats: p.splats, deaths: p.deaths })),
  });
}
// did I win? every kind of game has its own answer
function didWin(v: { win: string[] } | null, place: number, players: number) {
  if (v) {
    return v.win.includes(G.me);
  }
  if (inHorror()) {
    return !!G.horrorWon?.();
  }
  if (inZombie()) {
    return !!G.escape?.result()?.me;
  }
  return place == 1 && players > 1;
}
function onOver(d, from) {
  if ((!inMatch() && !inHorror() && !inZombie()) || G.phase != 'play' || !fromHost(from) || !Array.isArray(d.ranks)) {
    return;
  }
  // names and looks come from our own list
  const list = [];
  for (const r of d.ranks.slice(0, 8)) {
    const p = P(r?.id);
    if (p) {
      list.push({
        id: p.id,
        name: p.name,
        bot: p.bot,
        look: { ...p.look },
        score: num(r.score),
        splats: num(r.splats),
        deaths: num(r.deaths),
      });
    }
  }
  const place = list.findIndex((r) => r.id == G.me) + 1;
  const v = G.variant
    ? {
        win: Array.isArray(d.win) ? d.win : [],
        team: num(d.team, -1),
        score: [...G.variants.score],
        name: G.variants.name,
      }
    : null;
  // whoever won stands on top
  if (v) {
    list.sort((a, b) => v.win.includes(b.id) - v.win.includes(a.id) || b.score - a.score);
  }
  finish(
    list,
    didWin(v, place, list.length),
    place > 0,
    v,
  );
}
// the extra for winning or placing: a mode of its own, a 1v1, or the first three of a match
function prizeOf(v, won: boolean, place: number, players: number) {
  if (v) {
    return won ? MODE_WON : 0;
  }
  if (inDuel()) {
    return won && !R.duel?.left ? DUEL : 0;
  }
  if (inZombie() || place >= players) {
    return 0;
  }
  return Math.round((PLACE[place - 1] || 0) * Math.min(1, G.goal / 150));
}
// the results of a match or a duel. Counts once, because it also ends the play phase
function finish(list, won, mine, v = null) {
  if (G.phase != 'play') {
    return;
  }
  G.phase = 'results';
  for (const p of G.players.values()) {
    p.firing = p.jet = false;
  }
  R.resT = RESULTS;
  R.shown = false;
  const place = list.findIndex((r) => r.id == G.me) + 1;
  const s = G.save.data,
    got = R.take.got,
    parts = [],
    from = s.bananas - got;
  if (mine) {
    s.splats += R.mySplats - R.banked;
    s.matches++;
    if (won) {
      s.wins++;
    }
    if (inMatch()) {
      s.best = Math.max(s.best, num(list[place - 1].score));
    }
    // leaving and coming back, or doing nothing, pays nothing extra
    if (R.take.t > PLAYED && got >= TRIED) {
      const prize = prizeOf(v, won, place, list.length);
      parts.push(['Finish', END]);
      if (prize) {
        parts.push([inDuel() || v ? 'Win' : ['1st', '2nd', '3rd'][place - 1], prize]);
      }
      const l = levelNow(),
        more =
          inZombie() || [...G.players.values()].some((p) => p.bot && !p.dummy)
            ? Math.round((got + END + prize) * BONUS[l])
            : 0;
      if (more) {
        parts.push([l == 'hard' ? 'Hard' : 'Medium', more]);
      }
      for (const [, n] of parts) {
        road.earn(n);
      }
    }
    G.save.write();
  }
  R.results = {
    kind: v,
    ranks: list,
    winner: list[0]?.id ?? null,
    place,
    won,
    splats: R.mySplats,
    take: { from, got, parts, total: s.bananas - from },
    next: RESULTS,
  };
  R.mySplats = R.banked = 0;
  G.slowmo(0.2, 1.1);
  G.audio?.play?.(won ? 'win' : 'lose', { own: 1 });
}
function tickResults() {
  // no new match under somebody who looks at what just opened. Online it cannot wait
  if (G.screen && G.screen != 'results' && !G.online) {
    return;
  }
  if (G.replay?.busy()) {
    return;
  } // the play of the match comes first
  R.resT -= G.raw || G.dt || 0;
  if (R.results) {
    R.results.next = Math.max(0, Math.ceil(R.resT));
  }
  // let the winning splat play out first
  if (!R.shown && R.resT < RESULTS - 1.4) {
    R.shown = true;
    if (G.screen != 'results') {
      G.setScreen('results');
    }
  }
  if (R.resT <= 0 && G.isHost) {
    rematch();
  }
}
// G.start makes a clean match, online the net module passes it on. Only the host may skip the wait
function rematch() {
  if ((!inMatch() && !inDuel() && !inHorror() && !inZombie()) || G.phase != 'results') {
    return;
  }
  // the map that was voted for, and in a private room Again from a guest means ready (js/party.js)
  if (G.isHost) {
    G.maps.go(G.mode, G.party?.nextMap());
  } else if (!G.party?.again()) {
    G.ui?.toast?.('Waiting for the host', PAL.cyan);
  }
}
function spawnMine() {
  for (const p of G.players.values()) {
    if (G.mine(p)) {
      p.alive = false;
    }
  }
  for (const p of G.players.values()) {
    if (G.mine(p)) {
      respawn(p);
    }
  }
}

// ---------- late joiners ----------
const KEEP = ['score', 'splats', 'deaths', 'streak', 'hp', 'maxHp', 'alive', 'king'];
function snapshot() {
  const g = R.golden,
    players = {};
  for (const p of G.players.values()) {
    const o = (players[p.id] = { crown: p.crown, p: arr(p.p), dead: Math.max(0, p.respawnAt - G.time), st: {} });
    for (const k of KEEP) {
      o[k] = p[k];
    }
    for (const k in p.st) {
      o.st[k] = p.st[k] - G.time;
    }
  }
  return {
    time: G.time,
    endsAt: G.endsAt,
    golden: { state: g.state, id: g.id, p: arr(g.p), t: g.t },
    nextCrate: R.nextCrate,
    crates: [...R.crates.values()].map((c) => ({ ...c })),
    players,
    duel: duel.snapshot(),
    variant: G.variants.snapshot(),
    horror: G.horror?.snapshot(),
    zombie: G.zombies?.snapshot(),
    results: G.phase == 'results' && R.results && !inDuel() ? resultsNow() : null,
  };
}
// for somebody who comes while the results are up
function resultsNow() {
  const { kind: k, ranks: l, winner } = R.results;
  return {
    ranks: l.map((r) => ({ id: r.id, score: r.score, splats: r.splats, deaths: r.deaths })),
    kind: k && { win: k.win, team: k.team, score: k.score },
    winner,
    left: Math.max(0, R.resT),
  };
}
function showResults(d) {
  const list = [];
  for (const r of d.ranks.slice(0, 8)) {
    const p = P(r?.id);
    if (p) {
      list.push({
        id: p.id,
        name: p.name,
        bot: p.bot,
        look: { ...p.look },
        score: num(r.score),
        splats: num(r.splats),
        deaths: num(r.deaths),
      });
    }
  }
  const k = d.kind,
    bananas = G.save.data.bananas;
  G.phase = 'results';
  R.resT = clamp(num(d.left), 0, RESULTS + 2);
  R.shown = false;
  R.results = {
    kind: k
      ? {
          win: Array.isArray(k.win) ? k.win : [],
          team: num(k.team, -1),
          score: Array.isArray(k.score) ? k.score : [],
          name: G.variants.name,
        }
      : null,
    ranks: list,
    winner: d.winner ?? null,
    place: 0,
    won: false,
    splats: 0,
    take: { from: bananas, got: 0, parts: [], total: 0 },
    next: Math.ceil(R.resT),
  };
}
function restore(s) {
  if (!s || typeof s !== 'object' || (!inMatch() && !inDuel() && !inHorror() && !inZombie())) {
    return;
  }
  // a new host already knows everything and must not go back to an older copy
  if (G.isHost) {
    return;
  }
  G.time = Math.max(0, num(s.time));
  G.endsAt = num(s.endsAt, 300);
  for (const id in s.players || {}) {
    const p = P(id),
      o = s.players[id];
    if (!p || !o || typeof o !== 'object') {
      continue;
    }
    const own = G.mine(p);
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    for (const k of KEEP) {
      if (typeof o[k] === typeof p[k] && !(own && ['hp', 'maxHp', 'alive', 'king'].includes(k))) {
        p[k] = o[k];
      }
    }
    p.crown = !!o.crown;
    if (own) {
      continue;
    }
    if (isPos(o.p)) {
      p.p.fromArray(o.p);
    }
    p.respawnAt = G.time + num(o.dead);
    p.st = {};
    for (const k in o.st || {}) {
      if (Object.hasOwn(STATUS, k)) {
        p.st[k] = G.time + clamp(num(o.st[k]), 0, STATUS[k]);
      }
    }
  }
  if (inDuel()) {
    return duel.restore(s.duel);
  }
  if (inHorror()) {
    return G.horror.restore(s.horror);
  }
  if (inZombie()) {
    G.zombies.restore(s.zombie);
  }
  if (G.variant) {
    G.variants.restore(s.variant);
  }
  const g = s.golden || {};
  R.golden = freshGold();
  if (['ground', 'held'].includes(g.state) && isPos(g.p)) {
    Object.assign(R.golden, { state: g.state, id: g.id ?? null, t: num(g.t) });
    R.golden.p.fromArray(g.p);
    for (const p of G.players.values()) {
      p.golden = g.state == 'held' && p.id === g.id;
    }
  }
  R.nextCrate = num(s.nextCrate, G.time + CRATE_EVERY);
  R.crates.clear();
  for (const c of (s.crates || []).slice(0, MAX_CRATES + 1)) {
    if (!Object.hasOwn(WEAPONS, c?.k)) {
      continue;
    }
    R.crates.set(c.i, { i: c.i, x: num(c.x), z: num(c.z), y: num(c.y), t: num(c.t), k: c.k, down: !!c.down });
  }
  crownCheck();
  if (Array.isArray(s.results?.ranks) && G.phase == 'play') {
    showResults(s.results);
  }
}

// ---------- module ----------
export function init(g) {
  G = g;
  R = G.rules = {
    hit,
    status,
    addScore,
    near,
    smashed,
    splat,
    meter: addMeter,
    powers,
    leader,
    ranks,
    respawn,
    give,
    rematch,
    snapshot,
    restore,
    marked: (id) => (P(G.me)?.grudge?.[id] | 0) >= fights.OWED,
    duelAgain: duel.press,
    feed: [],
    results: null,
    golden: freshGold(),
    crates: new Map(),
    nextCrate: CRATE_EVERY,
    resT: 0,
    shown: false,
    mySplats: 0,
    banked: 0,
    take: { got: 0, t: 0 },
  };
  buildMeshes();
  // the end of a tournament, see js/cup.js
  R.finish = (list, won, mine) => {
    finish(list, won, mine);
    G.local('over', { ranks: list });
  };
  duel.init(G, {
    round: (won) => pay(won ? ROUND_WON : ROUND, 'round'),
    finish: (list, won: boolean, mine: boolean) => {
      finish(list, won, mine);
      G.local('over', { ranks: list });
    },
    rematch,
  });
  G.on('hit', onHit);
  G.on('hurt', (d, from) => {
    onHurt(d, from);
    if (G.variant) {
      G.variants.call('onHurt', d);
    }
  });
  // the sound of taking a hit, and a heartbeat when nearly out
  G.on('hurt', (d) => {
    if (d.id !== G.me || !d.dmg) {
      return;
    }
    G.audio?.play?.('hurt', { own: true });
    if (d.hp > 0 && d.hp < 30) {
      G.audio?.play?.('low', { own: true });
    }
  });
  G.on('die', (d, from) => {
    const p = P(d.id),
      was = p?.alive;
    onDie(d, from);
    if (G.variant && was && !p.alive) {
      G.variants.call('onDie', d);
    }
  });
  G.on('status', onStatus);
  G.on('spawn', onSpawn);
  G.on('score', onScore);
  G.on('golden', onGolden);
  G.on('crate', onCrate);
  G.on('take', onTake);
  G.on('over', onOver);
  G.on('brings', (d) => {
    const p = P(d.id);
    if (p) {
      p.brings = d.l;
    }
  });
  G.on('started', () => {
    bringT = 2;
  });
  // shooting ends your own spawn protection
  G.on('shot', (d) => {
    const p = P(d.id);
    if (p) {
      p.safe = 0;
    }
  });
  // someone joined a running match
  G.on('join', (d) => {
    const p = P(d.id);
    if (!p) {
      return;
    }
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    if (G.mine(p) && R.live && playing()) {
      respawn(p);
    }
  });
  G.on('gone', (d) => {
    const p = P(d.id);
    for (const q of G.players.values()) {
      if (q.grudge) {
        delete q.grudge[d.id];
      }
    }
    if (R.golden.state == 'held' && R.golden.id === d.id) {
      dropGold(arr(p ? p.p : R.golden.p));
    }
    if (p) {
      p.score = 0;
      p.crown = false;
    }
    crownCheck();
  });
}

// left in the middle of a match, or closed the tab: keep what was earned
function bank() {
  if (!R?.mySplats && !R?.take.got) {
    return;
  }
  G.save.data.splats += R.mySplats - R.banked;
  R.banked = R.mySplats;
  G.save.write();
}
addEventListener('pagehide', bank);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    bank();
  }
});

export function reset(g, mode) {
  R.live = false;
  G.chaos?.stop?.(); // or lava from the last round still picks the first spawn
  bank();
  R.mySplats = R.banked = 0;
  freshMatch();
  fights.hideMarks();
  duel.reset(mode);
  G.horror?.clear();
  G.zombies?.clear();
  if (mode == 'menu') {
    return;
  }
  for (const p of G.players.values()) {
    if (p.dummy) {
      p.home ||= p.p.clone();
    }
    freshPlayer(p);
  }
  R.live = true;
  G.variants.begin();
  spawnMine();
}

export function update(g, dt) {
  if (G.mode == 'menu') {
    return;
  }
  if (G.phase == 'play') {
    R.take.t += dt;
    bring();
  }
  if (G.phase == 'results') {
    draw(performance.now() / 1000);
    fights.hideMarks();
    return tickResults();
  }
  for (const p of G.players.values()) {
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    tickStatus(p, dt);
    tickScale(p, dt);
    if (!p.alive) {
      if (!inDuel() && !inHorror() && !inZombie() && G.mine(p) && G.time >= p.respawnAt) {
        respawn(p);
      }
      continue;
    }
    if (!inDuel() && !inHorror() && !G.zombies?.isDown(p) && p.hp < p.maxHp && G.time - p.hurtT > REGEN_WAIT) {
      p.hp = Math.min(p.maxHp, p.hp + REGEN * dt);
    }
    if (!G.mine(p)) {
      continue;
    }
    // a meter that filled while an item was held hands the next one out once that is gone
    if (p.meter >= 100 && !p.power && !WEAPONS[p.w]?.power) {
      addMeter(p, 0);
    }
    if (!p.dummy) {
      tickHazard(p, dt);
    }
    if (!isFinite(p.p.x + p.p.y + p.p.z)) {
      respawn(p);
      continue;
    }
    if (p.p.y < -12) {
      p.safe = 0;
      hit(p, 999, { w: 'fall' });
    }
  }
  if (normal()) {
    crownCheck();
    tickGold(dt);
    tickCrates(dt);
  }
  if (inZombie()) {
    tickCrates(dt);
  }
  checkEnd();
  if (inDuel()) {
    duel.update(dt);
  }
  while (R.feed.length && G.time - R.feed[R.feed.length - 1].t > 6) {
    R.feed.pop();
  }
  draw(G.time);
  fights.drawMarks(G, P(G.me)?.grudge);
}
