// Hardcore Zombies: ammo runs out, health stays lost, zombies are meaner. Every player's rounds live on the page that owns
// the player. Crates and what zombies drop are the host's: it says who got what (zstock), the others say how badly they
// need it (zneed).
// Called by zombies.ts: init, update, onBreak, died, clear, reset, snapshot, restore, rename; weapons ask dry() and
// reserve() through G.zombies. State: spots, stock and drops (host, sent as 'zstock'), owned rounds per player (own page).
// Careful: it changes weapon definitions (harden) and players' maxHp and p.ammo (a Proxy); soften() must undo all of it when
// the mode or screen is left. A new weapon without a clip gets one here.
import * as THREE from 'three';
import { V, rr, clamp } from '../core.ts';
import { mats, thing } from '../world/build.ts';
import { clipOf } from '../upgrades.ts';

export const BITE = 1.35,
  QUICK = 1.15,
  PAY = 2;
const HP = 70,
  FIRE = 14; // health, and seconds of non stop fire a full reserve holds
const HOLD = 0.8,
  REACH = 1.9,
  REFILL = 2; // by a crate, and the waves until it is full again
const CRATE = 0.55,
  DROP = 0.22,
  HEAL = 35,
  LIFE = 30,
  MOSTDROPS = 12;
let G,
  api,
  group = null,
  map = null,
  was = null;
const RIDE = 4.5;
let spots = [],
  stock = [],
  drops = [],
  next = 1,
  filled = 0,
  told = 0;
const meshes = [],
  owned = new Map(),
  held = new Map(),
  need = new Map(),
  added = [];
let beacon = [],
  toldT = -9,
  clickT = -9,
  sentNeed = -1,
  sentTo = null;

/** Is this run Hardcore: the room says, offline the setting. */
export const on = () => {
  if (!G || G.mode != 'zombie') {
    return false;
  }
  const o = G.net?.opts;
  return o && 'hardcore' in o ? !!o.hardcore : !G.online && !!G.save.data.set.hardcore;
};
const defs = (): Record<string, any> => G.weapons?.defs || {};
const swings = (k, d) => !!d.melee || k == 'glove';
/** Is the weapon one that swings. */
export const melee = (k) => !!defs()[k] && swings(k, defs()[k]);
const cap = (p, w) => {
  const d = defs()[w],
    c = clipOf(p, w);
  return Math.round(clamp(Math.ceil(FIRE / d.cd), c * 2, c * 8));
};

// ---------- rounds ----------
// p.ammo is what every gun reads and writes. Here a full magazine only ever comes out of the reserve
function state(p) {
  let s = owned.get(p.id);
  if (s) {
    return s;
  }
  s = { mag: {}, res: {}, px: null };
  const start = (w) => {
    if (!(w in s.mag)) {
      s.mag[w] = clipOf(p, w);
      s.res[w] = cap(p, w);
    }
  };
  s.start = start;
  s.px = new Proxy(s.mag, {
    get(t, w) {
      if (typeof w === 'string' && defs()[w]?.clip) {
        start(w);
      }
      return t[w];
    },
    set(t, w, v) {
      if (!defs()[w as string]?.clip) {
        t[w] = v;
        return true;
      }
      start(w);
      if (v > t[w]) {
        const n = Math.min(v - t[w], s.res[w]);
        t[w] += n;
        s.res[w] -= n;
      } else {
        t[w] = Math.max(0, v);
      }
      return true;
    },
  });
  owned.set(p.id, s);
  return s;
}
const guns = (p) => p.load.filter((w) => defs()[w]?.clip);
// 0 full, 1 has room, 2 hardly anything left
function lack(p) {
  const s = state(p);
  let room = false,
    have = 0,
    all = 0;
  for (const w of guns(p)) {
    s.start(w);
    const c = cap(p, w);
    if (s.res[w] < c) {
      room = true;
    }
    have += s.res[w] + s.mag[w];
    all += c + clipOf(p, w);
  }
  return (() => {
    if (all && have < all * 0.22) {
      return 2;
    }
    return room ? 1 : 0;
  })();
}
/** Puts a share of the reserve back. */
export function fill(p, share) {
  const s = state(p);
  for (const w of guns(p)) {
    s.start(w);
    const c = cap(p, w);
    s.res[w] = Math.min(c, s.res[w] + Math.ceil(c * share));
  }
}
/** Has the reserve room for more. */
export const room = (p) => lack(p) > 0;
// for the trigger: no reload with nothing to put in. Clicks by itself
export function dry(p) {
  if (!on() || !defs()[p?.w]?.clip) {
    return false;
  }
  const s = state(p);
  s.start(p.w);
  if (s.res[p.w] > 0) {
    return false;
  }
  if (p.id === G.me && s.mag[p.w] <= 0 && performance.now() > clickT) {
    clickT = performance.now() + 350;
    G.audio?.play?.('empty', { own: true, w: p.w });
    tell();
  }
  return true;
}
// written twice, after that the click, the arrow and the crate's own mark say it
function tell() {
  if (performance.now() < toldT || told > 1) {
    return;
  }
  toldT = performance.now() + 5000;
  told++;
  G.ui?.toast?.('No ammo. Find a crate', '#ff8fb8');
}

// ---------- the rules of the weapons and of health, only while it is on ----------
function harden() {
  for (const [k, d] of Object.entries(defs())) {
    if (!d.clip && !d.power && !swings(k, d)) {
      d.clip = 4;
      d.rel = 1.1;
      added.push(k);
    }
  }
}
function soften() {
  for (const k of added) {
    delete defs()[k].clip;
    delete defs()[k].rel;
  }
  added.length = 0;
  for (const p of G.players.values()) {
    if (p.fullHp) {
      p.maxHp = p.fullHp;
      delete p.fullHp;
    }
    const s = owned.get(p.id);
    if (s && p.ammo === s.px) {
      p.ammo = {};
    }
  }
  owned.clear();
}
function body(p) {
  // the Giant keeps his own health
  if (p.maxHp > HP && !(p.giantT > G.time)) {
    p.fullHp = p.maxHp;
    p.maxHp = HP;
  }
  p.hp = Math.min(p.hp, p.maxHp);
  if (!G.mine(p)) {
    return;
  }
  // nothing heals by itself: the wait for it never ends (src/rules.ts)
  p.hurtT = Math.max(p.hurtT, G.time - 4);
  const s = state(p);
  if (p.ammo !== s.px) {
    p.ammo = s.px;
  }
  // nobody is ever helpless
  if (p.load.length && p.load.length < 4 && !p.load.some(melee)) {
    const w = Object.keys(defs()).find((k) => defs()[k].melee);
    if (w) {
      G.assets?.want?.(w);
      p.load = [...p.load, w];
    }
  }
}

// ---------- places ----------
function places() {
  const m = G.world.map,
    A = m.areas?.AREAS;
  spots = [];
  if (A) {
    for (const a of A) {
      const l = a.players || [],
        picks = a.id ? [0] : [0, (l.length / 3) | 0, ((l.length * 2) / 3) | 0];
      // Careful: not in the middle of the map, the ride of the way out stands there
      const h = m.hold;
      for (const i of picks) {
        const q = l.slice(i).find(([x, z]) => !h || Math.hypot(x - h.x, z - h.z) > RIDE);
        if (q) {
          spots.push({ x: q[0], z: q[1], a: a.id });
        }
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const q = G.world.spawns[((i * G.world.spawns.length) / 3) | 0];
      if (q) {
        spots.push({ x: q.x, z: q.z, a: 0 });
      }
    }
  }
  for (const s of spots) {
    s.y = G.world.ground(s.x, s.z, 3);
  }
}
const open = (s) => !s.a || !!G.world.map?.areas?.isOpen(s.a);
const uses = () => 1 + Math.floor(Math.max(0, api.people().length - 1) / 2);

// ---------- models ----------
// sculpted in tools/things/zombieride.js. The lid of the chest turns on its hinge
function makeCrate() {
  const o = new THREE.Group(),
    lid = thing('zombieride_lid');
  lid.position.set(0, 0.72, -0.43);
  o.add(thing('zombieride_crate'), lid);
  o.userData.lid = lid;
  return o;
}
// the same box and kit as in the shop, small
function makeDrop(heal) {
  const o = thing('shop_' + (heal ? 'medkit' : 'ammo'));
  o.scale.setScalar(0.4);
  return o;
}
let mark = null;
function makeMark() {
  mark ||= {
    g: new THREE.ConeGeometry(0.35, 0.7, 4).rotateX(Math.PI),
    m: new THREE.MeshBasicMaterial({ color: '#ffcb1f', depthTest: false, transparent: true, opacity: 0.9 }),
  };
  const m = new THREE.Mesh(mark.g, mark.m);
  m.renderOrder = 20;
  return m;
}
const remove = (o) => {
  o.removeFromParent();
  o.traverse((c) => {
    if (c.geometry && c.geometry !== mark?.g && !c.geometry.userData.thing) {
      c.geometry.dispose();
    }
  });
};
function unbuild() {
  for (const o of meshes.concat(beacon)) {
    remove(o);
  }
  for (const d of drops) {
    if (d.o) {
      remove(d.o);
    }
    d.o = null;
  }
  meshes.length = 0;
  beacon = [];
  map = null;
}
function build() {
  unbuild();
  map = G.world.map;
  places();
  for (const s of spots) {
    const o = makeCrate(),
      m = makeMark();
    o.position.set(s.x, s.y, s.z);
    m.position.set(s.x, s.y + 2, s.z);
    group.add(o, m);
    meshes.push(o);
    beacon.push(m);
  }
  if (stock.length != spots.length) {
    stock = spots.map(uses);
  }
}

// ---------- the host ----------
const packed = () => drops.map((d) => [d.n, +d.x.toFixed(2), +d.y.toFixed(2), +d.z.toFixed(2), d.heal ? 1 : 0]);
function say(got?) {
  G.send('zstock', { c: stock.map((n) => Math.min(9, n)), l: packed(), ...(got && { got }) });
}
const dryHuman = () => [...need].some(([id, v]) => v == 2 && G.players.get(id) && !G.players.get(id).bot);
const needs = (p) => (G.mine(p) ? lack(p) : need.get(p.id) || 0);
/** Host: a dead zombie may drop ammo or health. */
export function died(d, z) {
  if (!on() || !api.rules() || !Array.isArray(d.p)) {
    return;
  }
  const boss = !!z?.boss,
    special = !boss && d.k != 'walker';
  for (let i = boss ? 3 : Number(Math.random() < (special ? 0.3 : 0.09)); i--;) {
    // a new host counts on after what already lies about
    next = drops.reduce((n, d) => Math.max(n, d.n + 1), next);
    drops.push({
      n: next++,
      x: d.p[0] + (boss ? rr(-1.6, 1.6) : 0),
      y: d.p[1],
      z: d.p[2] + (boss ? rr(-1.6, 1.6) : 0),
      heal: Math.random() < 0.3,
      at: G.time,
      o: null,
    });
    if (next > 9999) {
      next = 1;
    }
  }
  while (drops.length > MOSTDROPS) {
    const o = drops.shift().o;
    if (o) {
      remove(o);
    }
  }
  say();
}
/** Every second wave the crates fill up. */
export function onBreak(wave) {
  if (!on() || (wave - filled < REFILL && wave > 1)) {
    return;
  }
  // every page keeps the wave, to say when an empty crate is full again
  filled = wave;
  if (!api.rules() || !spots.length) {
    return;
  }
  stock = spots.map(uses);
  say();
}
function lead(dt) {
  let changed = false;
  for (const p of api.people()) {
    if (!api.standing(p)) {
      held.delete(p.id);
      continue;
    }
    const v = needs(p);
    // a drop serves the one who walks over it
    const i = drops.findIndex(
      (d) =>
        Math.hypot(p.p.x - d.x, p.p.z - d.z) < 1.2 &&
        Math.abs(p.p.y - d.y) < 2 &&
        (d.heal ? p.hp < p.maxHp - 5 : v > 0 && !(p.bot && v < 2 && dryHuman())),
    );
    if (i >= 0) {
      const d = drops.splice(i, 1)[0];
      if (d.o) {
        remove(d.o);
      }
      say({ id: p.id, k: d.heal ? 1 : 0 });
      continue;
    }
    const s = spots.findIndex(
      (q, j) => stock[j] > 0 && open(q) && Math.hypot(p.p.x - q.x, p.p.z - q.z) < REACH && Math.abs(p.p.y - q.y) < 2,
    );
    // a bot never takes the last one from somebody who is dry
    if (s < 0 || !v || (p.bot && stock[s] < 2 && v < 2 && dryHuman())) {
      held.delete(p.id);
      continue;
    }
    const t = (held.get(p.id) || 0) + dt;
    held.set(p.id, t);
    if (t < HOLD) {
      continue;
    }
    held.delete(p.id);
    stock[s]--;
    say({ id: p.id, k: 2 });
  }
  const old = drops.findIndex((d) => G.time - d.at > LIFE);
  if (old >= 0) {
    if (drops[old].o) {
      remove(drops[old].o);
    }
    drops.splice(old, 1);
    changed = true;
  }
  if (changed) {
    say();
  }
}
function onStock(d, from) {
  if (!api.on() || !api.fromHost(from)) {
    return;
  }
  if (!api.rules()) {
    stock = d.c.slice(0, 40);
    const keep = new Map(drops.map((q) => [q.n, q]));
    drops = d.l.map(([n, x, y, z, h]) => keep.get(n) || { n, x, y, z, heal: !!h, at: G.time, o: null });
    for (const q of keep.values()) {
      if (q.o && !drops.includes(q)) {
        remove(q.o);
      }
    }
  }
  const g = d.got,
    p = g && G.players.get(g.id);
  if (!p) {
    return;
  }
  G.fx?.confetti?.(V(p.p.x, p.p.y + 1, p.p.z), 14);
  G.audio?.play?.('zombie_buy', p.id === G.me ? { own: true } : { p: p.p });
  if (!G.mine(p)) {
    return;
  }
  if (g.k == 1) {
    p.hp = Math.min(p.maxHp, p.hp + HEAL);
  } else {
    fill(p, g.k == 2 ? CRATE : DROP);
  }
}
function onNeed(d, from) {
  const p = G.players.get(d.id);
  if (p && p.owner === from) {
    need.set(d.id, d.v);
  }
}

// ---------- bots ----------
/** Where a dry computer friend walks. */
export function wants(p) {
  if (!on() || !p.bot || !G.mine(p) || lack(p) < 2) {
    return null;
  }
  let best = null,
    top = 60;
  const near = (x, y, z) => {
    const l = Math.hypot(p.p.x - x, p.p.z - z);
    if (l < top) {
      top = l;
      best = V(x, y, z);
    }
  };
  for (const d of drops) {
    if (!d.heal) {
      near(d.x, d.y, d.z);
    }
  }
  spots.forEach((s, i) => {
    if (stock[i] > (dryHuman() ? 1 : 0) && open(s)) {
      near(s.x, s.y, s.z);
    }
  });
  return best;
}

// ---------- what stands here, and where to go ----------
// for the arrow of the HUD: dry, the nearest crate with something in it
export function way(me) {
  if (!on() || lack(me) < 2) {
    return null;
  }
  let best = null,
    top = 1e9;
  spots.forEach((s, i) => {
    const d = Math.hypot(me.p.x - s.x, me.p.z - s.z);
    if (stock[i] > 0 && open(s) && d < top) {
      top = d;
      best = s;
    }
  });
  return best && V(best.x, best.y + 1, best.z);
}
const near = (p, q, r) => Math.hypot(p.p.x - q.x, p.p.z - q.z) < r && Math.abs(p.p.y - q.y) < 2;
let shown = null;

// the line by something a zombie dropped
function dropLine(d, me, low) {
  if (d.heal) {
    return me.hp >= me.maxHp - 5 ? 'Health full' : '';
  }
  return low ? '' : 'Ammo full';
}

// the line by a crate
function crateLine(left, low) {
  if (!left) {
    return `Empty till wave ${filled + REFILL}`;
  }
  return low ? 'Stay here to load' : 'Ammo full';
}
// how long I have stood at a full crate: the host counts for itself, this is what the ring shows
let standT = 0,
  standAt = 0;
function loading(there) {
  const now = G.time,
    dt = clamp(now - standAt, 0, 0.1);
  standAt = now;
  standT = there ? standT + dt : 0;
  if (standT >= HOLD) {
    standT = 0;
  }
  return standT / HOLD;
}
function label(me, low) {
  let text = '',
    at = -1;
  if (me && me.alive && !G.zombies.isDown(me)) {
    const i = spots.findIndex((s) => open(s) && near(me, s, REACH + 0.8));
    const d = drops.find((d) => near(me, d, 1.6));
    if (i >= 0) {
      text = crateLine(stock[i], low);
      at = stock[i] > 0 && low && near(me, spots[i], REACH) ? i : -1;
    } else if (d) {
      text = dropLine(d, me, low);
    }
  }
  const f = loading(at >= 0);
  if (!G.ui) {
    return;
  }
  // a line with no key to press
  if (text && (!G.ui.hint || G.ui.hint === shown)) {
    if (shown?.text != text) {
      shown = { key: '', text, mid: true, f: 0 };
    }
    shown.f = f;
    G.ui.hint = shown;
  } else if (!text && shown) {
    if (G.ui.hint === shown) {
      G.ui.hint = null;
    }
    shown = null;
  }
}

// ---------- every frame ----------
// rounds left outside the magazine, null for what needs none
export function reserve(p) {
  if (!on() || !defs()[p?.w]?.clip) {
    return null;
  }
  const s = state(p);
  s.start(p.w);
  return s.res[p.w];
}
/** Every frame. */
export function update(dt) {
  const now = on();
  if (now != !!was) {
    was = now;
    if (now) {
      harden();
    } else {
      soften();
      hide();
    }
  }
  if (!now || !G.world?.map || !mats.decor) {
    return;
  }
  if (map !== G.world.map) {
    build();
  }
  group.visible = true;
  for (const p of G.players.values()) {
    if (!p.dummy) {
      body(p);
    }
  }
  const me = G.self(),
    low = me ? lack(me) : 0,
    t = performance.now() / 1000;
  // a new host knows nobody's needs, so it is told again
  const host = G.net?.hostId;
  if (me && !api.rules() && (low !== sentNeed || host !== sentTo)) {
    sentNeed = low;
    sentTo = host;
    G.net?.broadcast('zneed', { id: me.id, v: low });
  }
  spots.forEach((s, i) => {
    const full = stock[i] > 0,
      o = meshes[i],
      m = beacon[i],
      lid = o.userData.lid;
    o.visible = open(s);
    lid.rotation.x += ((full ? -0.12 - Math.sin(t * 3 + i) * 0.06 : -1.9) - lid.rotation.x) * Math.min(1, dt * 8);
    m.visible = o.visible && full && low == 2;
    m.position.y = s.y + 2 + Math.sin(t * 5) * 0.2;
    m.rotation.y = t * 3;
    if (o.visible && full && dt > 0 && Math.random() < dt * 5) {
      G.fx?.spark?.({
        p: V(s.x + rr(-0.6, 0.6), s.y + 0.8, s.z + rr(-0.4, 0.4)),
        v: V(0, rr(1, 2.5), 0),
        c: '#fff3a0',
        s: rr(0.25, 0.45),
        life: 0.5,
        g: 0,
      });
    }
  });
  for (const d of drops) {
    if (!d.o) {
      d.o = makeDrop(d.heal);
      group.add(d.o);
    }
    d.o.position.set(d.x, d.y + 0.15 + Math.abs(Math.sin(t * 3 + d.n)) * 0.18, d.z);
    d.o.rotation.y = t * 1.6 + d.n;
    d.o.visible = G.time - d.at < LIFE - 5 || Math.sin(t * 14) > 0;
  }
  if (api.rules() && dt > 0) {
    lead(dt);
  }
  label(me, low);
}

// ---------- late joiners and module ----------
/** For a late joiner or a new host. */
export const snapshot = () => (on() ? { c: stock.slice(), l: packed(), f: filled } : null);
/** Takes over what the host had; checks every field, it comes from another machine. */
export function restore(s) {
  if (!s || !Array.isArray(s.c) || !Array.isArray(s.l)) {
    return;
  }
  stock = s.c.slice(0, 40).map((n) => clamp(n | 0, 0, 9));
  filled = clamp(s.f | 0, 0, 999);
  drops = s.l
    .slice(0, MOSTDROPS)
    .filter((q) => Array.isArray(q) && q.length == 5 && q.every(Number.isFinite))
    .map(([n, x, y, z, h]) => ({ n, x, y, z, heal: !!h, at: G.time, o: null }));
}
function hide() {
  if (shown && G.ui?.hint === shown) {
    G.ui.hint = null;
  }
  shown = null;
  if (group) {
    group.visible = false;
  }
}
/** Between runs: forgets everything of the last one. */
export function clear() {
  unbuild();
  if (was) {
    soften();
  }
  was = null;
  spots = [];
  stock = [];
  drops = [];
  filled = 0;
  sentNeed = -1;
  sentTo = null;
  told = 0;
  owned.clear();
  held.clear();
  need.clear();
  hide();
}
// leaving the screen: the guns get their own numbers back
export function reset() {
  if (was) {
    soften();
  }
  was = null;
  hide();
}
/** A player id changed: move what is kept under it. */
export function rename(from, to) {
  for (const m of [owned, held, need]) {
    if (m.has(from)) {
      m.set(to, m.get(from));
      m.delete(from);
    }
  }
}
/** Once at start: takes G and listens to its messages. */
export function init(g, a) {
  G = g;
  api = a;
  group = new THREE.Group();
  G.scene.add(group);
  G.on('zstock', onStock);
  G.on('zneed', onNeed);
}
