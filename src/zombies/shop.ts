// The shop of a run: a hungry vending machine that opens between waves, and the traps it sells. The purse is what this
// run earned minus what it spent here, saved bananas are never touched. A client asks (zbuy), the host says what was
// bought (zbought), and everybody keeps the same books, so anybody can go on as the host.
import * as THREE from 'three';
import { V, arr, clamp, pick, rr, WEAPONS } from '../core.ts';
import { Batch, mats, thing, decor } from '../world/build.ts';
import { specials } from '../guns/index.ts';
import { KINDS } from './kinds.ts';
import { gone } from './moves.ts';
import * as secret from './secret.ts';
import * as hard from './hardcore.ts';
import { icon } from '../icons.ts';
import { made, pic } from '../locker.ts';

/** a spot on the ground with the way it faces */
export type Place = THREE.Vector3 & { yaw: number };
const REACH = 3.4,
  SHIELD = 80,
  SHIELD_FOR = 90,
  UP = V(0, 1, 0);
const BANANA = icon('banana', '');
// c: base price, g: shelf, life: how many waves a trap lasts, team: one count for all, max: how often at most
// The places in this list go into the messages, so new goods go at the end
const ITEMS = [
  { n: 'Ammo', t: 'No reload', d: 'No reloading for one wave', c: 2, g: 'me' },
  { n: 'Weapon', t: 'Random gun', d: 'A random special weapon', c: 6, g: 'up' },
  { n: 'Armour', t: 'Soaks hits', d: 'A shield that soaks up hits', c: 4, g: 'me' },
  { n: 'Repair', t: 'Fixes walls', d: 'Rebuilds broken walls', c: 2, g: 'trap', team: 1 },
  { n: 'Spikes', t: 'Poke them', d: 'Spike trap', c: 6, g: 'trap', team: 1, life: 3 },
  { n: 'Saws', t: 'Slice them', d: 'Spinning blades', c: 8, g: 'trap', team: 1, life: 3 },
  { n: 'Flames', t: 'Cook them', d: 'Sets them on fire', c: 10, g: 'trap', team: 1, life: 3 },
  { n: 'Turret', t: 'Auto gun', d: 'Shoots by itself', c: 14, g: 'trap', team: 1, life: 2 },
  { n: 'Medkit', t: 'Full health', d: 'Full health right now', c: 3, g: 'me' },
  { n: 'Revive', t: 'Get back up', d: 'Go down, stand up on your own', c: 6, g: 'me' },
  { n: 'Decoy', t: 'Dance, boom', d: 'Lures them in, then blows up', c: 6, g: 'trap', team: 1 },
  { n: 'Turbo', t: 'Mad turrets', d: 'Turrets shoot faster and farther', c: 10, g: 'up', team: 1, max: 2 },
  { n: 'Hot sauce', t: 'Hit harder', d: 'You do a fifth more damage', c: 8, g: 'up', max: 5 },
];
const MEDKIT = 8,
  KIT = 9,
  DECOY = 10,
  TURBO = 11,
  SAUCE = 12;
const TRAPS = [4, 5, 6, 7, DECOY]; // which good each kind of trap is
const SHELVES = [
  ['me', 'Me'],
  ['up', 'Upgrades'],
  ['trap', 'Traps'],
];
const FUSE = 12,
  LURE = 20;
let G,
  api,
  group = null,
  map = null;
let from = null; // still: the keys were let go since it opened
let given = null,
  at = null,
  machine = null,
  shutter = null,
  eyes = [],
  post = null,
  slots = [],
  boughtT = -9;
let S = fresh(),
  ui = null,
  open = false,
  sel = 0,
  hinted = null,
  botT = 0;
const built = new Map();

function fresh() {
  return { spent: {}, own: {}, team: ITEMS.map(() => 0), traps: [], big: {}, kit: {}, done: {} };
}
const W = () => G.world;

// ---------- places ----------
// open ground at the height of the start, under the sky, away from things. The same on every page at the start of a game
export function place(used, r0, r1, like) {
  const h = api.hold(),
    m = W().map,
    up = V(),
    posts = m.posts || [],
    cars = (G.vehicles?.list || []).map((v) => v.home);
  let best = null,
    top = -1;
  for (let r = r0; r <= r1; r += 1.5) {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996 + r,
        x = h.x + Math.cos(a) * r,
        z = h.z + Math.sin(a) * r;
      if (Math.abs(x) > W().bounds.x - 3 || Math.abs(z) > W().bounds.z - 3 || m.shut?.(x, z)) {
        continue;
      }
      const y = W().ground(x, z, h.y + 1.5);
      if (
        Math.abs(y - h.y) > 0.7 ||
        used.some((u) => Math.hypot(u.x - x, u.z - z) < 5) ||
        cars.some((c) => Math.hypot(c.x - x, c.z - z) < 12)
      ) {
        continue;
      }
      if (
        ![
          [0, 0],
          [1.2, 0],
          [-1.2, 0],
          [0, 1.2],
          [0, -1.2],
        ].every(
          ([dx, dz]) =>
            W().free(up.set(x + dx, y + 0.05, z + dz)) && Math.abs(W().ground(x + dx, z + dz, y + 1) - y) < 0.5,
        )
      ) {
        continue;
      }
      if (
        posts.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.4) ||
        (m.props || []).some((q) => Math.hypot(q.x - x, q.z - z) < 2.2)
      ) {
        continue;
      }
      if ((m.gates || []).some((g) => Math.hypot(g.p.x - x, g.p.z - z) < 3.5) || W().ray(up.set(x, y + 1, z), UP, 25)) {
        continue;
      }
      if (m.trains && onTrack(m.trains, x, y, z)) {
        continue;
      }
      const v = V(x, y, z) as Place;
      v.yaw = Math.atan2(x - h.x, z - h.z);
      if (!like) {
        return v;
      }
      const s = like(v);
      if (s > top) {
        top = s;
        best = v;
      }
    }
  }
  return best;
}
// would a train run through something that stands here? Trains come by the clock, so ask over a long stretch of it
function onTrack(T, x, y, z) {
  for (let t = 0; t < 100; t += 0.4) {
    for (const dz of [-1.2, 0, 1.2]) {
      if (T.at(x, y, z + dz, t)) {
        return true;
      }
    }
  }
  return false;
}
// what a map gives: a Vector3 with .yaw, or { p, yaw }
export function spotOf(q): Place | null {
  const p = q?.isVector3 ? q : q?.p || q;
  if (!p || !Number.isFinite(p.x + p.y + p.z)) {
    return null;
  }
  const v = V(p.x, p.y, p.z) as Place;
  v.yaw = Number.isFinite(q.yaw) ? q.yaw : Math.atan2(p.x - api.hold().x, p.z - api.hold().z);
  return v;
}
// room to walk up, buy and leave. Turns the front to the side with the most of it, rather to the start than away
function room(v) {
  const h = api.hold(),
    up = V(),
    clear = Array.from({ length: 12 }, (_, i) => {
      let n = 0;
      for (const r of [2, 3.5, 5]) {
        const x = v.x + Math.sin((i * Math.PI) / 6) * r,
          z = v.z + Math.cos((i * Math.PI) / 6) * r,
          y = W().ground(x, z, v.y + 1);
        if (Math.abs(y - v.y) > 0.3 || !W().free(up.set(x, y + 0.05, z))) {
          break;
        }
        n++;
      }
      return n;
    });
  let top = -1;
  for (let i = 0; i < 12; i++) {
    const yaw = (i * Math.PI) / 6,
      s =
        [-2, -1, 0, 0, 1, 2].reduce((q, d) => q + clear[(i + d + 12) % 12], 0) * 2 +
        Math.cos(yaw - Math.atan2(h.x - v.x, h.z - v.z)) * 3;
    if (s > top) {
      top = s;
      v.yaw = yaw + Math.PI;
    }
  }
  return 60 + top * 2 + clear.reduce((a, b) => a + b) - Math.hypot(h.x - v.x, h.z - v.z) * 0.8;
}
function places() {
  const m = W().map,
    h = api.hold();
  if (!at) {
    at = spotOf(m.shop) || place([h], 6, 22, room) || Object.assign(V(h.x, h.y, h.z + 6), { yaw: 0 });
  }
  slots = given || (m.traps || []).map(spotOf).filter(Boolean).slice(0, 12);
  // between the ways in and the start
  for (let i = 0; !given && slots.length < 6 && i < 6; i++) {
    const want = (i * Math.PI) / 3,
      p = place(
        [h, at, ...slots],
        7,
        20,
        (q) =>
          -Math.abs(
            Math.atan2(
              Math.sin(Math.atan2(q.z - h.z, q.x - h.x) - want),
              Math.cos(Math.atan2(q.z - h.z, q.x - h.x) - want),
            ),
          ) *
            6 -
          Math.hypot(q.x - h.x, q.z - h.z) * 0.2 +
          30,
      );
    if (p) {
      slots.push(p);
    }
  }
}
export const spot = () => at;
export const taken = () => [api.hold(), at, ...slots].filter(Boolean);

// ---------- books ----------
export const purse = (id) => Math.max(0, Math.floor(G.players.get(id)?.score || 0) - (S.spent[id] || 0));
const count = (id, i) => (ITEMS[i].team ? S.team[i] : S.own[id]?.[i] || 0);
const price = (id, i) => Math.round(ITEMS[i].c * (1 + 0.5 * count(id, i)));
const broken = () =>
  (W().map?.builds || []).reduce((s, q) => s + (q.hard || q.wait == Infinity ? 0 : q.lost + q.burnt), 0);
const freeSlot = () => slots.findIndex((_, i) => !S.traps.some((t) => t.s == i));
// the shop never shuts while a run goes on. Bots shop, and the arrow points at it, between the waves only
const trading = () => ['break', 'wave'].includes(api.D().phase) && G.phase == 'play';
const lull = () => api.D().phase == 'break' && G.phase == 'play';
// can this be bought at all just now
function useful(p, i) {
  if (i == 0) {
    return hard.on() ? p.bot || !G.mine(p) || hard.room(p) : S.big[p.id] !== api.D().wave;
  }
  if (i == 2) {
    return !(p.up?.shield > G.time && p.soak > SHIELD * 0.7);
  }
  if (i == 3) {
    return broken() > 0;
  }
  if (i == MEDKIT) {
    return p.hp < p.maxHp - 5;
  }
  if (i == KIT) {
    return !S.kit[p.id];
  }
  if (ITEMS[i].max) {
    return count(p.id, i) < ITEMS[i].max;
  }
  return !TRAPS.includes(i) || freeSlot() >= 0;
}
// how much harder this one hits, and whether a spare life is about to stand them up
export const sauce = (id) => 1 + 0.2 * (S.own[id]?.[SAUCE] || 0);
export const saved = (id) => !!S.kit[id] && id in (api.D()?.down || {});
const near = (p) => at && Math.hypot(p.p.x - at.x, p.p.z - at.z) < REACH && Math.abs(p.p.y - at.y) < 2.5;

// ---------- buying ----------
// why it cannot be had, in a few words
function refusal(p, i) {
  if (!useful(p, i)) {
    if (i == 0) {
      return hard.on() ? 'Full' : 'Got it';
    }
    return { 2: 'Full', 3: 'All good', [MEDKIT]: 'Full', [KIT]: 'Got one' }[i] || (ITEMS[i].max ? 'Maxed' : 'No room');
  }
  return purse(p.id) < price(p.id, i) ? 'Too poor' : null;
}
export function buy(p, i) {
  if (!p || !ITEMS[i]) {
    return;
  }
  const no = p.id === G.me && trading() && refusal(p, i);
  if (no) {
    return deny(i, no);
  }
  if (G.isHost) {
    return serve(p, i);
  }
  G.net?.broadcast('zbuy', { id: p.id, i });
}
function deny(i, why) {
  G.audio?.ui?.('error');
  if (!open || !ui) {
    return G.ui?.toast?.(why, '#ff8fb8');
  }
  say(why == 'Too poor' ? `Broke! ${price(G.me, i) - purse(G.me)} more` : why);
  jolt(ui.tiles[i], 'zs-nope');
}
// starts a CSS animation again
function jolt(e, c) {
  if (!e) {
    return;
  }
  e.classList.remove(c);
  void e.offsetWidth;
  e.classList.add(c);
}
function serve(p, i) {
  if (
    !api.rules() ||
    !trading() ||
    !at ||
    !api.standing(p) ||
    (!p.bot && Math.hypot(p.p.x - at.x, p.p.z - at.z) > REACH + 2) ||
    !useful(p, i)
  ) {
    return;
  }
  const cost = price(p.id, i);
  if (purse(p.id) < cost) {
    return;
  }
  const m: { id: string; i: number; t: number; c: number; k?: string; s?: number } = {
    id: p.id,
    i,
    t: (S.spent[p.id] || 0) + cost,
    c: Math.min(999, count(p.id, i) + 1),
  };
  if (i == 1) {
    const l = specials();
    m.k = pick(l.filter((k) => !p.load.includes(k))) || pick(l);
    if (!m.k) {
      return;
    }
  }
  if (i == 3) {
    for (const q of W().map.builds) {
      if (!q.hard && q.wait != Infinity && q.lost + q.burnt > 0) {
        G.send('rebuild', { b: q.i });
      }
    }
  }
  if (TRAPS.includes(i)) {
    m.s = freeSlot();
  }
  G.send('zbought', m);
}
function onBuy(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) {
    serve(p, d.i);
  }
}
function onBought(d, from) {
  const p = G.players.get(d.id);
  if (!api.on() || !api.fromHost(from) || !p || !ITEMS[d.i]) {
    return;
  }
  S.spent[p.id] = d.t;
  if (ITEMS[d.i].team) {
    S.team[d.i] = d.c;
  } else {
    (S.own[p.id] ||= ITEMS.map(() => 0))[d.i] = d.c;
  }
  S.done[p.id] = api.D().wave;
  if (d.i == 0 && hard.on()) {
    if (G.mine(p)) {
      hard.fill(p, 1);
    }
  } else if (d.i == 0) {
    S.big[p.id] = api.D().wave;
  } else if (d.i == 1 && Object.hasOwn(WEAPONS, d.k)) {
    G.assets?.want?.(d.k);
    if (G.mine(p)) {
      G.weapons?.give?.(p, d.k);
    }
  } else if (d.i == 2) {
    (p.up ||= {}).shield = G.time + SHIELD_FOR;
    p.soak = SHIELD;
  } else if (d.i == MEDKIT) {
    if (G.mine(p)) {
      p.hp = p.maxHp;
    }
    G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 20);
  } else if (d.i == KIT) {
    S.kit[p.id] = true;
  } else if (TRAPS.includes(d.i) && Number.isInteger(d.s)) {
    S.traps = S.traps.filter((t) => t.s != d.s);
    // bought while a wave runs: the rest of that one comes on top. A decoy waits until it has had its dance
    S.traps.push({
      k: TRAPS.indexOf(d.i),
      s: d.s,
      until: api.D().wave + (ITEMS[d.i].life || 99) - (api.D().phase == 'wave' ? 0 : 1),
      by: p.id,
      at: G.time,
    });
    const q = slots[d.s];
    if (q) {
      G.fx?.ring?.(V(q.x, q.y + 0.2, q.z), 4, 0.4, '#ffcb1f', 1);
      G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 20);
    }
  }
  boughtT = G.time;
  const mine = d.id === G.me;
  if (at) {
    G.audio?.play?.('zombie_buy', mine ? { own: true } : { p: at });
  }
  if (!mine) {
    return;
  }
  G.audio?.play?.('coin', { own: true });
  const name = d.i == 1 ? WEAPONS[d.k]?.n || 'Weapon' : ITEMS[d.i].n;
  if (open && ui) {
    spit(d.i, name, d.k);
  } else {
    G.ui?.toast?.(name, '#ffcb1f');
  }
}
export function onBreak(wave) {
  S.traps = S.traps.filter((t) => t.until >= wave);
}

// ---------- bots ----------
// what a computer friend would like just now, or -1
function wish(p) {
  if (!p.bot || !lull() || S.done[p.id] === api.D().wave || !api.standing(p)) {
    return -1;
  }
  const can = (i) => useful(p, i) && purse(p.id) >= price(p.id, i);
  // trap prices are the whole team's: a bot only buys one when no person can
  if (
    S.traps.length < 3 &&
    ![...G.players.values()].some((q) => !q.bot && [4, 5, 6, 7].some((i) => purse(q.id) >= price(q.id, i)))
  ) {
    for (const i of [7, 6, 5, 4]) {
      if (can(i)) {
        return i;
      }
    }
  }
  if (can(2)) {
    return 2;
  }
  if (api.D().wave > 2 && can(KIT)) {
    return KIT;
  }
  if (hard.on() && p.hp < p.maxHp / 2 && can(MEDKIT)) {
    return MEDKIT;
  }
  if (broken() > 60 && can(3)) {
    return 3;
  }
  if (api.D().wave % 3 == 0 && can(1)) {
    return 1;
  }
  if (api.D().wave % 2 == 0 && can(SAUCE)) {
    return SAUCE;
  }
  return -1;
}
// where a bot should walk for it
export const wants = (p) => (at && G.mode == 'zombie' && wish(p) >= 0 ? at : null);
function bots() {
  if (!api.rules() || !lull()) {
    return;
  }
  // late in the break one who could not get there buys from afar, or it would never spend a thing
  const late = api.D().until - G.time < 5;
  for (const p of G.players.values()) {
    const i = wish(p);
    if (i >= 0 && (late || (at && Math.hypot(p.p.x - at.x, p.p.z - at.z) < 5))) {
      return serve(p, i);
    }
  }
}

// ---------- traps ----------
// sculpted in tools/things/shop.js
function makeTrap(k, level = 0) {
  const o = new THREE.Group(),
    b = new Batch(),
    parts = [];
  const add = (name, x = 0, y = 0, z = 0, to: THREE.Object3D = o) => {
    const m = name ? thing('shop_' + name) : new THREE.Group();
    m.position.set(x, y, z);
    to.add(m);
    parts.push(m);
    return m;
  };
  if (k == 0) {
    b.thing('shop_spikes_bed', 0, 0, 0);
    add('spikes');
  } else if (k == 1) {
    b.thing('shop_saws_bed', 0, 0, 0);
    for (const [x, z] of [
      [-0.9, -1.2],
      [0.9, 0],
      [-0.6, 1.2],
    ]) {
      add('saw', x, 0.24, z);
    }
  } else if (k == 2) {
    for (const s of [-1, 1]) {
      b.thing('shop_burner', s * 2.7, 0, 0, (-s * Math.PI) / 2);
    }
    b.thing('shop_arch', 0, 0, 0).thing('shop_grill', 0, 0, 0);
  } else if (k == 4) {
    // it dances as a whole, and its arms on their own
    b.thing('shop_stage', 0, 0, 0);
    const m = add('', 0, 0.26);
    m.add(thing('shop_decoy'));
    for (const s of [1, -1]) {
      add('decoy_arm', s * 0.36, 1.8, 0.05, m).rotation.y = s < 0 ? Math.PI : 0;
    }
    swing(parts, Math.PI / 2);
  } else {
    b.thing('shop_turret_legs', 0, 0, 0);
    const h = add('turret', 0, 1.22);
    // turbo: more barrels and pipes, then a golden crest and fire
    for (let i = 1; i <= level; i++) {
      h.add(thing('shop_turbo' + i));
    }
  }
  o.add(b.mesh(mats.decor, true));
  o.userData = { parts, level, t: 0, shot: 0, hit: 0, snd: 0, lure: null };
  return o;
}
// one arm up, one down, and the other way round
const swing = (parts, s) =>
  parts.slice(1).forEach((a, i) => {
    a.rotation.z = -1.05 + Math.sin(s + i * Math.PI) * 1.05;
  });
function drop(o) {
  o.removeFromParent();
  // the shapes of things are shared
  o.traverse((c) => {
    if (!c.geometry?.userData.thing) {
      c.geometry?.dispose();
    }
  });
}
const A = V(),
  B = V();
// what stands on this screen follows from the list
function syncTraps() {
  for (const [t, o] of built) {
    if (!S.traps.includes(t)) {
      drop(o);
      built.delete(t);
    }
  }
  for (const t of S.traps) {
    const q = slots[t.s],
      level = t.k == 3 ? S.team[TURBO] : 0,
      old = built.get(t);
    if (old && old.userData.level != level) {
      drop(old);
      built.delete(t);
    }
    if (built.has(t) || !q) {
      continue;
    }
    const o = makeTrap(t.k, level);
    o.position.copy(q);
    o.rotation.y = q.yaw + Math.PI;
    group.add(o);
    built.set(t, o);
  }
}
function harm(z, dmg, t) {
  const wave = api.D().wave;
  api.hit(z, dmg * (1 + 0.06 * wave) * (KINDS[z.k].boss ? 0.4 : 1), { by: t.by, w: null });
}

// per kind of trap (0 spikes, 1 saws, 2 flames): harm per bite, seconds between bites, between sounds, and the sound
const TRAP_HARM = [28, 16, 10],
  TRAP_EVERY = [0.6, 0.25, 0.4],
  TRAP_SOUND_EVERY = [0.6, 0.25, 0.5],
  TRAP_SOUND = ['zombie_tin', 'buzzsaw_wall', 'flame'];
// is a zombie of half width r outside a trap of kind k; x and y are in the trap's own space
function missedBy(k, x, y, r) {
  if (k == 0) {
    return Math.hypot(x, y) > 1.9 + r;
  }
  if (k == 1) {
    return Math.hypot(x, y) > 2.2 + r;
  }
  return Math.abs(x) > 2.8 || Math.abs(y) > 0.9 + r;
}
function runTraps(dt, raw) {
  for (const [t, o] of built) {
    const u = o.userData,
      q = o.position,
      on = dt > 0;
    u.t += on ? dt : 0;
    u.hit -= on ? dt : 0;
    if (t.k == 3) {
      turret(t, o, dt);
      continue;
    }
    if (t.k == 4) {
      decoy(t, o, dt);
      continue;
    }
    const c = Math.cos(o.rotation.y),
      s = Math.sin(o.rotation.y),
      zap = on && api.rules() && u.hit <= 0;
    let any = false;
    if (on) {
      for (const z of api.list) {
        if (!z.alive || gone(z) || Math.abs(z.p.y - q.y) > 1.6) {
          continue;
        }
        const dx = z.p.x - q.x,
          dz = z.p.z - q.z,
          x = dx * c - dz * s,
          y = dx * s + dz * c,
          r = z.r * z.scale * 0.5;
        if (missedBy(t.k, x, y, r)) {
          continue;
        }
        any = true;
        if (!zap) {
          continue;
        }
        harm(z, TRAP_HARM[t.k], t);
        if (t.k == 2) {
          api.status(z, 'burn', 2.5, G.players.get(t.by));
        }
      }
    }
    if (zap) {
      u.hit = TRAP_EVERY[t.k];
    }
    // every page hears it bite and sees what it does to them
    if (any && (u.snd -= dt) <= 0) {
      u.snd = TRAP_SOUND_EVERY[t.k];
      G.audio?.play?.(TRAP_SOUND[t.k], {
        p: q,
        vol: 0.5,
        pitch: t.k == 0 ? 0.7 : 1,
      });
      if (t.k != 2) {
        for (let i = 0; i < 4; i++) {
          G.fx?.spark?.({
            p: A.set(q.x + rr(-1.4, 1.4), q.y + 0.5, q.z + rr(-1.4, 1.4)),
            v: B.set(rr(-6, 6), rr(3, 9), rr(-6, 6)),
            c: '#fff3a0',
            s: rr(0.4, 0.8),
            life: 0.2,
            g: 18,
          });
        }
      }
    }
    if (t.k == 0) {
      u.parts[0].position.y += ((any ? 0.06 : -0.5) - u.parts[0].position.y) * Math.min(1, raw * (any ? 22 : 5));
    } else if (t.k == 1) {
      for (const p of u.parts) {
        p.rotation.y += raw * (any ? 22 : 5);
      }
    } else if (on && Math.random() < dt * 40) {
      const k = rr(-2.5, 2.5);
      G.fx?.puff?.({
        p: A.set(q.x + c * k, q.y + rr(0.2, 0.8), q.z - s * k),
        v: B.set(rr(-0.4, 0.4), rr(2, 4.5), rr(-0.4, 0.4)),
        s: rr(0.25, 0.6),
        life: rr(0.25, 0.5),
        heat: 1.4,
        grow: 0.1,
      });
    }
  }
}
function turret(t, o, dt) {
  const u = o.userData,
    head = u.parts[0],
    q = o.position;
  let best = null,
    top = 15 + u.level * 4;
  for (const z of api.list) {
    if (!z.alive || gone(z) || z.act == 'rise') {
      continue;
    }
    const d = Math.hypot(z.p.x - q.x, z.p.z - q.z);
    if (d < top && Math.abs(z.p.y - q.y) < 7) {
      top = d;
      best = z;
    }
  }
  if (!best) {
    head.rotation.y += (G.raw || 0) * 0.7;
    return;
  }
  A.set(q.x, q.y + 1.55, q.z);
  B.set(best.p.x, best.p.y + 1.6 * best.scale, best.p.z).sub(A);
  const l = B.length();
  B.divideScalar(l || 1);
  head.rotation.y = Math.atan2(B.x, B.z) - o.rotation.y;
  if (dt <= 0 || (u.shot -= dt) > 0) {
    return;
  }
  u.shot = 0.35 / (1 + u.level * 0.45);
  if (W().ray(A, B, l - 0.8)) {
    return;
  }
  const from = V().copy(A).addScaledVector(B, 1.3);
  G.fx?.tracer?.(from, V().copy(A).addScaledVector(B, l), '#fff3a0', 0.8);
  G.fx?.puff?.({ p: from, s: 0.25, life: 0.12, heat: 1.5 });
  G.audio?.play?.('minigun', { p: q, vol: 0.4 });
  if (api.rules()) {
    harm(best, 18, t);
  }
}

// it dances while a wave runs, draws them in, and goes off by the clock of the wave, the same on every page
function decoy(t, o, dt) {
  const u = o.userData,
    D = api.D(),
    q = o.position,
    m = u.parts[0],
    live = D.phase == 'wave';
  u.lure ||= { id: 'lure', p: q, v: V(), alive: false };
  u.lure.alive = live;
  const left = live ? Math.max(D.at, t.at) + FUSE - G.time : FUSE,
    s = (performance.now() / 1000) * (left < 3 ? 16 : 7);
  m.rotation.set(0, Math.sin(s * 0.5) * 1.2, live ? Math.sin(s) * 0.35 : 0);
  m.position.y = 0.26 + (live ? Math.abs(Math.sin(s)) * 0.35 : 0);
  swing(u.parts, live ? s : Math.PI / 2);
  m.scale.setScalar(left < 3 ? 1 + (3 - left) * 0.14 + Math.sin(s * 2) * 0.05 : 1);
  if (!live || dt <= 0) {
    return;
  }
  if ((u.snd -= dt) <= 0) {
    u.snd = 1.6;
    G.audio?.play?.('disco', { p: q, vol: 0.6 });
    G.fx?.confetti?.(V(q.x, q.y + 2.4, q.z), 8);
  }
  if (left > 0) {
    return;
  }
  u.lure.alive = false;
  const p = V(q.x, q.y + 1.2, q.z);
  G.fx?.explode?.(p, 6);
  G.fx?.confetti?.(p, 80);
  G.fx?.ring?.(p, 9, 0.5, '#ffcb1f', 0);
  G.fx?.shake?.(0.5);
  G.audio?.play?.('boom', { p: q });
  if (api.rules()) {
    for (const z of api.list) {
      if (z.alive && !gone(z) && z.p.distanceTo(q) < 7) {
        harm(z, 260, t);
      }
    }
  }
  S.traps = S.traps.filter((x) => x !== t);
}
// what a zombie goes for instead of people
export function lure(z) {
  for (const o of built.values()) {
    const l = o.userData.lure;
    if (l?.alive && Math.hypot(z.p.x - l.p.x, z.p.z - l.p.z) < LURE) {
      return l;
    }
  }
  return null;
}

// ---------- the machine ----------
function makeMachine() {
  const o = thing('shop_machine');
  // two big eyes that look for customers
  eyes = [-0.46, 0.46].map((x) => {
    const e = thing('shop_pupil', '', false);
    e.position.set(x, 2.64, 0.46);
    o.add(e);
    return e;
  });
  shutter = thing('shop_shutter');
  shutter.position.set(0, 2.06, 0.6);
  o.add(shutter);
  o.position.copy(at);
  o.rotation.y = at.yaw + Math.PI;
  return o;
}
function animate(me, raw) {
  const t = performance.now() / 1000,
    shop = trading();
  shutter.scale.y += ((shop ? 0.05 : 1) - shutter.scale.y) * Math.min(1, raw * 8);
  const bounce = clamp(1 - (G.time - boughtT) / 0.6, 0, 1) * Math.sin((G.time - boughtT) * 30);
  machine.scale.set(1 - bounce * 0.06, 1 + bounce * 0.09 + (shop ? Math.sin(t * 4) * 0.012 : 0), 1 - bounce * 0.06);
  const yaw = me ? Math.atan2(me.p.x - at.x, me.p.z - at.z) - machine.rotation.y : 0;
  for (const [i, e] of eyes.entries()) {
    e.rotation.set(
      Math.sin(t * 1.3 + i) * 0.1,
      clamp(Math.sin(yaw), -1, 1) * 0.42 + (bounce ? Math.sin(t * 40 + i * 3) * 0.3 : 0),
      0,
    );
  }
}

// ---------- pictures of the goods, from real models ----------
const GOODS = { 0: 'ammo', 1: 'box', 2: 'armour', 3: 'repair', [MEDKIT]: 'medkit', [KIT]: 'revive', [SAUCE]: 'sauce' };
let shot = null;
function good(i) {
  const o = new THREE.Group(),
    trap = TRAPS.indexOf(i);
  if (GOODS[i]) {
    o.add(thing('shop_' + GOODS[i]));
  } else {
    o.add(i == TURBO ? makeTrap(3, 2) : makeTrap(trap));
  }
  // the flames, which the real one only has while it burns
  if (trap == 2) {
    for (let x = -2; x <= 2; x++) {
      const f = thing('shop_fire');
      f.position.set(x * 0.9, 0.15, 0);
      f.scale.setScalar(x & 1 ? 1 : 0.75);
      o.add(f);
    }
  }
  // our own paint, or a dark map would darken the pictures
  shot ||= decor();
  o.traverse((c) => {
    if ((c as THREE.Mesh).material === mats.decor) {
      (c as THREE.Mesh).material = shot;
    }
  });
  const turn = new THREE.Group(),
    tilt = new THREE.Group();
  o.rotation.y = i == DECOY ? 0.3 : 0.6;
  tilt.rotation.x = trap >= 0 && i != DECOY ? 0.42 : 0.1;
  turn.add(tilt);
  tilt.add(o);
  return turn;
}

// ---------- on screen ----------
const reel = [];
let reelAt = 0,
  reelT = 0,
  saidT = 0,
  line = '';
// the face of the machine: two eyes and a mouth full of teeth
const FACE =
  '<svg class="zs-face" viewBox="0 0 96 64" aria-hidden="true"><g stroke="#1c1230" stroke-width="3" stroke-linejoin="round">' +
  '<circle cx="30" cy="16" r="13" fill="#fff6e6"/><circle cx="66" cy="16" r="13" fill="#fff6e6"/>' +
  '<g class="zs-jaw"><path d="M12 33h72c0 14-14 24-36 24S12 47 12 33z" fill="#1c1230"/><path d="M34 54c3-9 25-9 28 0-8 3-20 3-28 0z" fill="#ff7aa8" stroke="none"/>' +
  '<path d="M17 34l5 8 6-8 6 8 7-8 7 8 7-8 7 8 6-8 6 8 5-8z" fill="#fff6e6" stroke-width="1.5"/></g></g>' +
  '<g class="zs-eyes" fill="#1c1230"><circle cx="30" cy="17" r="6"/><circle cx="66" cy="17" r="6"/></g></svg>';
function buildUi() {
  const hud = document.querySelector('#hud'),
    info = hud?.querySelector('.z-info');
  if (!info) {
    return false;
  }
  ITEMS.forEach((_, i) => {
    made['zs' + i] = Object.assign(() => good(i), { things: 'shop' });
  });
  const el = document.createElement('div');
  el.className = 'zs-panel';
  el.innerHTML =
    `<div class="zs-top">${FACE}<span class="zs-say"></span>` +
    `<span class="zs-purse">${BANANA}<b></b></span><span class="zs-clock">${icon('clock', '')}<b></b><i></i></span>` +
    `<button type="button" class="btn sq white zs-x" data-snd="back" aria-label="Close" data-tip="Close (Esc)">${icon('cross', '')}</button></div>` +
    '<div class="zs-shelves">' +
    SHELVES.map(
      ([g, name]) =>
        `<div class="zs-shelf ${g}"><h4>${name}</h4><div>` +
        ITEMS.map((q, i) =>
          q.g != g
            ? ''
            : `<button type="button" class="zs-item" data-i="${i}" data-snd="press"><em>${q.life ? icon('clock', '') + q.life : ''}</em><span class="zs-art"></span><b>${q.n}</b><small>${q.t}</small><strong></strong><u></u></button>`,
        ).join('') +
        '</div></div>',
    ).join('') +
    '</div>' +
    // the slot at the bottom: what the one under the cursor does, and what stands out there
    '<div class="zs-tray"><p class="zs-what"><b></b><span></span></p><div class="zs-out"></div></div>';
  el.hidden = true;
  hud.append(el);
  const chip = document.createElement('span');
  chip.className = 'zs-purse';
  chip.innerHTML = BANANA + '<b></b>';
  info.append(chip);
  el.querySelector<HTMLButtonElement>('.zs-x').onclick = () => show(false);
  const tiles = [],
    art = [];
  for (const b of el.querySelectorAll<HTMLButtonElement>('.zs-item')) {
    const i = +b.dataset.i;
    tiles[i] = b;
    b.querySelector('.zs-art').append((art[i] = pic('made:zs' + i, 232)));
    b.onclick = () => {
      b.blur();
      choose(i);
      buy(G.self(), i);
    };
    b.onpointerenter = (e) => {
      if (e.pointerType == 'mouse') {
        choose(i);
      }
    };
  }
  const q = (s) => el.querySelector(s);
  ui = {
    el,
    chip,
    chipT: chip.lastChild,
    tiles,
    art,
    say: q('.zs-say'),
    order: [...el.querySelectorAll<HTMLButtonElement>('.zs-item')].map((b) => +b.dataset.i),
    money: q('.zs-top .zs-purse b'),
    clock: q('.zs-clock'),
    secs: q('.zs-clock b'),
    left: q('.zs-clock i'),
    eyes: q('.zs-eyes'),
    face: q('.zs-face'),
    what: q('.zs-what b'),
    does: q('.zs-what span'),
    out: q('.zs-out'),
  };
  return true;
}
function say(t, secs = 1.4) {
  line = t;
  saidT = performance.now() + secs * 1000;
}
const shown = () => ui.order.filter((i) => !ui.tiles[i].hidden);
function choose(i) {
  if (ITEMS[i]) {
    sel = i;
  }
}
// one step along the shelves: to the side, or to the shelf above or below
function move(dx, dy) {
  if (!ui) {
    return;
  }
  const l = shown();
  if (dx) {
    sel = l[(Math.max(0, l.indexOf(sel)) + dx + l.length) % l.length];
  } else {
    const a = ui.tiles[sel].getBoundingClientRect();
    let best = null,
      top = 1e9;
    for (const i of l) {
      const b = ui.tiles[i].getBoundingClientRect(),
        d = (b.top - a.top) * dy,
        s = d + Math.abs(b.left - a.left) * 0.6;
      if (d > 20 && s < top) {
        top = s;
        best = i;
      }
    }
    if (best != null) {
      sel = best;
    }
  }
  G.audio?.ui?.('hover');
}
// the thing drops out of the slot, the machine chews and shakes
function spit(i, name, gun) {
  const from = ui.tiles[i].getBoundingClientRect(),
    box = ui.el.getBoundingClientRect(),
    c = document.createElement('canvas');
  const src = (i == 1 && reel.find((r) => r.k == gun)?.c) || ui.art[i];
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'zs-drop';
  c.style.left = from.left - box.left + 'px';
  c.style.top = from.top - box.top + 'px';
  c.style.width = from.width + 'px';
  ui.el.append(c);
  const down = Math.max(0, box.bottom - from.top - from.height * 0.8);
  c.animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-18px) rotate(-12deg) scale(1.25)', offset: 0.18 },
      { transform: `translateY(${down}px) rotate(14deg) scale(1.15)`, offset: 0.62 },
      { transform: `translateY(${down - 30}px) rotate(-6deg) scale(1.15)`, offset: 0.78 },
      { transform: `translateY(${down}px) scale(1.1)`, opacity: 0 },
    ],
    { duration: 750, easing: 'ease-in' },
  ).onfinish = () => c.remove();
  jolt(ui.el, 'zs-shake');
  jolt(ui.face, 'zs-chew');
  jolt(ui.tiles[i], 'zs-sold');
  say(i == 1 ? name + '!' : pick(['Yum!', 'Tasty!', 'Burp!', 'Nom nom', 'More!']));
}
// the weapon is a surprise, so the ones it could be spin past like a fruit machine
function spin() {
  const now = performance.now();
  if (now < reelT) {
    return;
  }
  reelT = now + 650;
  for (const k of specials()) {
    if (reel.some((r) => r.k == k)) {
      continue;
    }
    G.assets?.want?.(k);
    if (G.assets?.has?.(k)) {
      reel.push({ k, c: pic(`gun:${k}:0`, 232) });
    }
  }
  const ready = reel.filter((r) => r.c.dataset.ready && specials().includes(r.k));
  if (!ready.length) {
    return;
  }
  const c = ui.art[1],
    x = c.getContext('2d');
  // so the gift box does not paint over it when its turn in the queue comes
  c._key = 'reel';
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(ready[reelAt++ % ready.length].c, 0, 0, c.width, c.height);
}
function show(v) {
  if (open == v) {
    return;
  }
  open = v;
  from = null;
  if (!ui) {
    return;
  }
  ui.el.hidden = !v;
  ui.el.parentNode.classList.toggle('zs-open', v);
  G.input?.cursor?.(v);
  if (!v) {
    for (const c of ui.el.querySelectorAll('.zs-drop')) {
      c.remove();
    }
    return;
  }
  const me = G.self();
  sel = (me && ui.order.find((i) => !refusal(me, i))) ?? ui.order[0];
  say('Feed me!');
}
// Esc closes it and does not also pause the game
function onKey(e) {
  if (!open || G.screen || e.code != 'Escape') {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  show(false);
  G.audio?.ui?.('back');
}
// so does a click beside it, which is no shot
function onClick(e) {
  if (!open || G.screen || G.input?.touch || e.target.closest?.('.zs-panel')) {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  show(false);
  G.audio?.ui?.('back');
}
const text = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const html = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.innerHTML = v;
  }
};
const flag = (e, c, v) => {
  if (e.classList.contains(c) != v) {
    e.classList.toggle(c, v);
  }
};

// what the machine says when it has nothing else to say
function patter(secs, me) {
  if (secs <= 5) {
    return 'Hurry up!';
  }
  return refusal(me, sel) == 'Too poor' ? 'Go earn it' : 'Hungry...';
}
function draw(me) {
  if (!ui && !buildUi()) {
    return;
  }
  const money = me ? String(purse(me.id)) : '0',
    D = api.D();
  text(ui.chipT, money);
  ui.chip.hidden = D.phase == 'wait';
  if (!open || !me) {
    return;
  }
  text(ui.money, money);
  const rest = D.phase == 'break',
    secs = rest ? Math.max(0, Math.ceil(D.until - G.time)) : 99;
  ui.clock.hidden = !rest;
  if (rest) {
    text(ui.secs, String(secs));
    ui.left.style.transform = `scaleX(${clamp((D.until - G.time) / Math.max(1, D.until - D.at), 0, 1).toFixed(3)})`;
    flag(ui.clock, 'late', secs <= 5);
  }
  for (const i of ui.order) {
    const b = ui.tiles[i],
      q = ITEMS[i];
    const cost = price(me.id, i),
      why = refusal(me, i),
      dear = why == 'Too poor';
    // not to be had: why, stamped over it
    html(b.querySelector('strong'), why && !dear ? '' : `${BANANA}<i>${cost}</i>`);
    text(b.querySelector('u'), why && !dear ? why : '');
    if (i == 0) {
      text(b.querySelector('small'), hard.on() ? 'Fill reserve' : q.t);
    }
    if (q.max) {
      const lv = count(me.id, i);
      text(b.querySelector('em'), lv ? 'Lv ' + lv : '');
    }
    flag(b, 'dear', dear);
    flag(b, 'no', !!why && !dear);
    flag(b, 'sel', i == sel);
    if (b._off !== !!why) {
      b.setAttribute('aria-disabled', (b._off = !!why));
    }
  }
  // what the pick does
  const q = ITEMS[sel];
  text(ui.what, q.n);
  text(ui.does, (sel == 0 && hard.on() ? 'Fills your reserve' : q.d) + (q.life ? `, ${q.life} waves` : ''));
  traps(D);
  spin();
  // it talks, and looks at what you look at
  text(ui.say, performance.now() < saidT ? line : patter(secs, me));
  const a = ui.tiles[sel].getBoundingClientRect(),
    f = ui.face.getBoundingClientRect();
  const dx = a.left + a.width / 2 - f.left - f.width / 2,
    dy = a.top - f.top,
    l = Math.hypot(dx, dy) || 1;
  ui.eyes.style.transform = `translate(${((dx / l) * 5).toFixed(1)}px,${((dy / l) * 4).toFixed(1)}px)`;
}
// the traps out there, and what runs out when
function traps(D) {
  const l: [number, number, boolean][] = S.traps.map((t) => [
    TRAPS[t.k],
    t.k == 4 ? 0 : Math.max(1, t.until - D.wave + 1),
    !!ui.art[TRAPS[t.k]].dataset.ready,
  ]);
  const sig = l.join();
  if (ui.out._s === sig) {
    return;
  }
  ui.out._s = sig;
  ui.out.replaceChildren(
    ...l.map(([i, waves]) => {
      const e = document.createElement('span'),
        c = document.createElement('canvas');
      c.width = 58;
      c.height = 48;
      c.getContext('2d').drawImage(ui.art[i], 0, 0, 58, 48);
      e.title = waves
        ? `${ITEMS[i].n}: ${waves} ${waves > 1 ? 'waves' : 'wave'} left`
        : `${ITEMS[i].n}: one dance left`;
      e.append(c);
      if (waves) {
        const n = document.createElement('b');
        n.textContent = String(waves);
        e.append(n);
      }
      if (waves == 1) {
        e.className = 'last';
      }
      return e;
    }),
  );
}
function hint(v) {
  if (!G.ui) {
    return;
  }
  if (v) {
    if (!G.ui.hint || G.ui.hint === hinted) {
      G.ui.hint = hinted = v;
    }
    return;
  }
  if (hinted && G.ui.hint === hinted) {
    G.ui.hint = null;
  }
  hinted = null;
}
const HINT = { key: 'E', text: 'Shop' },
  CLOSED = { key: 'E', text: 'Closed' };
// a gamepad while it is open: the d-pad picks, use buys, B closes. True if the press was for the shop
export function pad(i) {
  if (!open || G.screen) {
    return false;
  }
  const step = ({ 14: [-1, 0], 15: [1, 0], 12: [0, -1], 13: [0, 1] } as Record<number, [number, number]>)[i];
  if (step) {
    move(...step);
  } else if (i == 1) {
    show(false);
    G.audio?.ui?.('back');
  } else {
    return i == 11;
  } // no dancing at the counter
  return true;
}

const closedHint = (closed, radio) => (closed ? CLOSED : radio);
function hands(me) {
  const I = G.input,
    may = !!me && api.standing(me) && !G.screen && G.phase == 'play';
  const by = may && near(me),
    here = by && trading(),
    closed = by && !here;
  const radio = may && !by ? secret.prompt(me) : null;
  if (open && !here && !(may && trading() && at && Math.hypot(me.p.x - at.x, me.p.z - at.z) < REACH + 2)) {
    show(false);
  }
  // so does walking on or jumping: a fresh step, not the one that brought you here
  if (open) {
    const walks = Math.hypot(I?.fwd || 0, I?.strafe || 0) > 0.3;
    from ||= { still: false };
    if (!walks) {
      from.still = true;
    }
    if ((walks && from.still) || I?.jumpHit) {
      show(false);
    }
  }
  // and shooting, with a gamepad or a finger
  if (open && I?.fireHit) {
    show(false);
  }
  // an ammo crate says itself what to do (hardcore.js)
  hint(here && !open ? HINT : closedHint(closed, radio));
  if (!may || !I || !I.useHit) {
    return;
  }
  if (open) {
    if (I.pad) {
      buy(me, sel);
    }
  } else if (here) {
    show(true);
    G.audio?.ui?.('press');
  } else if (closed) {
    G.audio?.play?.('zombie_tin', { p: at });
    boughtT = G.time;
  } else if (radio) {
    secret.use(me);
  } else {
    return;
  }
  I.useHit = false;
}

// ---------- every frame ----------
export function update(dt) {
  const m = W()?.map;
  if (!m || !mats.decor) {
    return;
  }
  if (map !== m) {
    unbuild();
    map = m;
    places();
    machine = makeMachine();
    group.add(machine);
    (m.posts ||= []).push((post = { x: at.x, z: at.z, r: 0.95, y: at.y, h: at.y + 3.4 }));
  }
  group.visible = true;
  const me = G.self(),
    raw = G.raw || 0;
  // the big magazine: no clip runs dry this wave
  for (const p of G.players.values()) {
    if (S.big[p.id] === api.D().wave && api.D().phase == 'wave' && G.mine(p)) {
      p.ammo = {};
    }
  }
  syncTraps();
  runTraps(dt, raw);
  // a spare life stands them up by itself
  if (api.rules()) {
    for (const id in S.kit) {
      const down = api.D().down[id];
      if (down != null && G.time - down > 2) {
        G.send('zup', { id, by: id });
      }
    }
  }
  if (dt > 0 && (botT -= dt) <= 0) {
    botT = 0.7;
    bots();
  }
  animate(me, raw);
  hands(me);
  draw(me);
}
// where the HUD arrow points while the shop is open
export const way = (me) =>
  at && me && lull() && !open && !near(me) && purse(me.id) >= ITEMS[0].c ? A.copy(at).setY(at.y + 2) : null;

// ---------- late joiners ----------
const pack = (v) => [...arr(v), +v.yaw.toFixed(3)];
const unpack = (q) =>
  Array.isArray(q) && q.length == 4 && q.every(Number.isFinite)
    ? Object.assign(V(q[0], q[1], q[2]), { yaw: q[3] })
    : null;
export function snapshot() {
  const own: Record<string, any> = {},
    big = {};
  for (const id in S.own) {
    own[id] = S.own[id].slice();
  }
  for (const id in S.big) {
    big[id] = S.big[id];
  }
  return {
    at: at ? pack(at) : null,
    slots: slots.map(pack),
    spent: { ...S.spent },
    own,
    team: S.team.slice(),
    big,
    kit: Object.keys(S.kit),
    traps: S.traps.map((t) => [t.k, t.s, t.until, t.by, +(t.at || 0).toFixed(2)]),
  };
}
export function restore(s) {
  if (!s || typeof s !== 'object') {
    return;
  }
  const int = (x, hi = 1e6) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  S = fresh();
  for (const p of G.players.values()) {
    const get = (o) => (o && Object.hasOwn(o, p.id) ? o[p.id] : null);
    if (get(s.spent) != null) {
      S.spent[p.id] = int(get(s.spent));
    }
    if (Array.isArray(get(s.own))) {
      S.own[p.id] = ITEMS.map((_, i) => int(get(s.own)[i], 999));
    }
    if (Array.isArray(s.kit) && s.kit.includes(p.id)) {
      S.kit[p.id] = true;
    }
    if (get(s.big) != null) {
      S.big[p.id] = int(get(s.big), 999);
    }
  }
  if (Array.isArray(s.team)) {
    S.team = S.team.map((_, i) => int(s.team[i], 999));
  }
  for (const t of Array.isArray(s.traps) ? s.traps.slice(0, 12) : []) {
    if (Array.isArray(t)) {
      S.traps.push({
        at: clamp(+t[4] || 0, 0, G.time + 60),
        k: int(t[0], 4),
        s: int(t[1], 11),
        until: int(t[2], 2000),
        by: typeof t[3] === 'string' ? t[3] : null,
      });
    }
  }
  // the places as the host has them, so a trap is drawn where it bites
  const where = unpack(s.at),
    l = (Array.isArray(s.slots) ? s.slots.slice(0, 12) : []).map(unpack).filter(Boolean);
  if (!where) {
    return;
  }
  unbuild();
  at = where;
  given = l.length ? l : null;
}
export function rename(from, to) {
  for (const k of ['spent', 'own', 'big', 'kit', 'done']) {
    if (Object.hasOwn(S[k], from)) {
      S[k][to] = S[k][from];
      delete S[k][from];
    }
  }
  for (const t of S.traps) {
    if (t.by === from) {
      t.by = to;
    }
  }
}

// ---------- module ----------
function unbuild() {
  for (const o of built.values()) {
    drop(o);
  }
  built.clear();
  if (machine) {
    drop(machine);
  }
  if (post && map?.posts) {
    const i = map.posts.indexOf(post);
    if (i >= 0) {
      map.posts.splice(i, 1);
    }
  }
  machine = post = map = null;
}
export function clear() {
  unbuild();
  at = given = null;
  slots = [];
  S = fresh();
  boughtT = -9;
  sel = 0;
  reset();
}
export function reset() {
  show(false);
  hint(null);
  if (group) {
    group.visible = false;
  }
  if (ui) {
    ui.chip.hidden = true;
  }
}
export function init(g, a) {
  G = g;
  api = a;
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  G.on('zbuy', onBuy);
  G.on('zbought', onBought);
  // a lift by oneself is the spare life, used up
  G.on('zup', (d) => {
    if (d.by === d.id) {
      delete S.kit[d.id];
    }
  });
  addEventListener('keydown', onKey, true);
  addEventListener('mousedown', onClick, true);
}
