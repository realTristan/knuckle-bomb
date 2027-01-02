// The shop of a run: a hungry vending machine that opens between waves, and the traps it sells. The purse is what this
// run earned minus what it spent here, saved bananas are never touched. A client asks (zbuy), the host says what was
// bought (zbought), and everybody keeps the same books, so anybody can go on as the host.
import * as THREE from 'three';
import { V, arr, clamp, pick, rr, WEAPONS } from '../core.js';
import { Batch, mats } from '../world/build.js';
import { specials } from '../guns/index.js';
import { KINDS } from './kinds.js';
import { gone } from './moves.js';
import * as secret from './secret.js';
import * as hard from './hardcore.js';
import { icon } from '../icons.js';
import { made, pic } from '../locker.js';

const REACH = 3.4, SHIELD = 80, SHIELD_FOR = 90, UP = V(0, 1, 0);
const svg = s => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${s}</svg>`;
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
const MEDKIT = 8, KIT = 9, DECOY = 10, TURBO = 11, SAUCE = 12;
const TRAPS = [4, 5, 6, 7, DECOY];   // which good each kind of trap is
const SHELVES = [['me', 'Me'], ['up', 'Upgrades'], ['trap', 'Traps']];
const FUSE = 12, LURE = 20;
let G, api, group = null, map = null, glow = null;
let from = null;               // where one stood when it opened
let given = null, wheelT = 0, at = null, machine = null, shutter = null, eyes = [], post = null, slots = [], boughtT = -9;
let S = fresh(), ui = null, open = false, sel = 0, hinted = null, botT = 0;
const built = new Map();

function fresh() { return { spent: {}, own: {}, team: ITEMS.map(() => 0), traps: [], big: {}, kit: {}, done: {} }; }
const W = () => G.world;

// ---------- places ----------
// open ground at the height of the start, under the sky, away from things. The same on every page at the start of a game
export function place(used, r0, r1, like) {
  const h = api.hold(), m = W().map, up = V(), posts = m.posts || [];
  let best = null, top = -1;
  for (let r = r0; r <= r1; r += 1.5) for (let i = 0; i < 24; i++) {
    const a = i * 2.39996 + r, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
    if (Math.abs(x) > W().bounds.x - 3 || Math.abs(z) > W().bounds.z - 3 || m.shut?.(x, z)) continue;
    const y = W().ground(x, z, h.y + 1.5);
    if (Math.abs(y - h.y) > .7 || used.some(u => Math.hypot(u.x - x, u.z - z) < 5)) continue;
    if (![[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([dx, dz]) => W().free(up.set(x + dx, y + .05, z + dz)) && Math.abs(W().ground(x + dx, z + dz, y + 1) - y) < .5)) continue;
    if (posts.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.4) || (m.props || []).some(q => Math.hypot(q.x - x, q.z - z) < 2.2)) continue;
    if ((m.gates || []).some(g => Math.hypot(g.p.x - x, g.p.z - z) < 3.5) || W().ray(up.set(x, y + 1, z), UP, 25)) continue;
    if (m.trains && onTrack(m.trains, x, y, z)) continue;
    const v = V(x, y, z);
    v.yaw = Math.atan2(x - h.x, z - h.z);
    if (!like) return v;
    const s = like(v);
    if (s > top) { top = s; best = v; }
  }
  return best;
}
// would a train run through something that stands here? Trains come by the clock, so ask over a long stretch of it
function onTrack(T, x, y, z) {
  for (let t = 0; t < 100; t += .4) for (const dz of [-1.2, 0, 1.2]) if (T.at(x, y, z + dz, t)) return true;
  return false;
}
// what a map gives: a Vector3 with .yaw, or { p, yaw }
export function spotOf(q) {
  const p = q?.isVector3 ? q : q?.p || q;
  if (!p || !Number.isFinite(p.x + p.y + p.z)) return null;
  const v = V(p.x, p.y, p.z);
  v.yaw = Number.isFinite(q.yaw) ? q.yaw : Math.atan2(p.x - api.hold().x, p.z - api.hold().z);
  return v;
}
// room to walk up, buy and leave. Turns the front to the side with the most of it, rather to the start than away
function room(v) {
  const h = api.hold(), up = V(), clear = Array.from({ length: 12 }, (_, i) => {
    let n = 0;
    for (const r of [2, 3.5, 5]) {
      const x = v.x + Math.sin(i * Math.PI / 6) * r, z = v.z + Math.cos(i * Math.PI / 6) * r, y = W().ground(x, z, v.y + 1);
      if (Math.abs(y - v.y) > .3 || !W().free(up.set(x, y + .05, z))) break;
      n++;
    }
    return n;
  });
  let top = -1;
  for (let i = 0; i < 12; i++) {
    const yaw = i * Math.PI / 6, s = [-2, -1, 0, 0, 1, 2].reduce((q, d) => q + clear[(i + d + 12) % 12], 0) * 2 + Math.cos(yaw - Math.atan2(h.x - v.x, h.z - v.z)) * 3;
    if (s > top) { top = s; v.yaw = yaw; }
  }
  return 60 + top * 2 + clear.reduce((a, b) => a + b) - Math.hypot(h.x - v.x, h.z - v.z) * .8;
}
function places() {
  const m = W().map, h = api.hold();
  if (!at) at = spotOf(m.shop) || place([h], 6, 22, room) || Object.assign(V(h.x, h.y, h.z + 6), { yaw: 0 });
  slots = given || (m.traps || []).map(spotOf).filter(Boolean).slice(0, 12);
  // between the ways in and the start
  for (let i = 0; !given && slots.length < 6 && i < 6; i++) {
    const want = i * Math.PI / 3, p = place([h, at, ...slots], 7, 20, q => -Math.abs(Math.atan2(Math.sin(Math.atan2(q.z - h.z, q.x - h.x) - want), Math.cos(Math.atan2(q.z - h.z, q.x - h.x) - want))) * 6 - Math.hypot(q.x - h.x, q.z - h.z) * .2 + 30);
    if (p) slots.push(p);
  }
}
export const spot = () => at;
// for Esc: true if there was something to close
export const leave = () => open && (show(false), true);
export const taken = () => [api.hold(), at, ...slots].filter(Boolean);

// ---------- books ----------
export const purse = id => Math.max(0, Math.floor(G.players.get(id)?.score || 0) - (S.spent[id] || 0));
const count = (id, i) => (ITEMS[i].team ? S.team[i] : S.own[id]?.[i] || 0);
const price = (id, i) => Math.round(ITEMS[i].c * (1 + .5 * count(id, i)));
const broken = () => (W().map?.builds || []).reduce((s, q) => s + (q.hard || q.wait == Infinity ? 0 : q.lost + q.burnt), 0);
const freeSlot = () => slots.findIndex((_, i) => !S.traps.some(t => t.s == i));
// the shop never shuts while a run goes on. Bots shop, and the arrow points at it, between the waves only
const trading = () => ['break', 'wave'].includes(api.D().phase) && G.phase == 'play';
const lull = () => api.D().phase == 'break' && G.phase == 'play';
// can this be bought at all just now
function useful(p, i) {
  if (i == 0) return hard.on() ? p.bot || !G.mine(p) || hard.room(p) : S.big[p.id] !== api.D().wave;
  if (i == 2) return !(p.up?.shield > G.time && p.soak > SHIELD * .7);
  if (i == 3) return broken() > 0;
  if (i == MEDKIT) return p.hp < p.maxHp - 5;
  if (i == KIT) return !S.kit[p.id];
  if (ITEMS[i].max) return count(p.id, i) < ITEMS[i].max;
  return !TRAPS.includes(i) || freeSlot() >= 0;
}
// how much harder this one hits, and whether a spare life is about to stand them up
export const sauce = id => 1 + .2 * (S.own[id]?.[SAUCE] || 0);
export const saved = id => !!S.kit[id] && id in (api.D()?.down || {});
const near = p => at && Math.hypot(p.p.x - at.x, p.p.z - at.z) < REACH && Math.abs(p.p.y - at.y) < 2.5;

// ---------- buying ----------
// why it cannot be had, in a few words
function refusal(p, i) {
  if (!useful(p, i)) {
    if (i == 0) return hard.on() ? 'Full' : 'Got it';
    return { 2: 'Full', 3: 'All good', [MEDKIT]: 'Full', [KIT]: 'Got one' }[i] || (ITEMS[i].max ? 'Maxed' : 'No room');
  }
  return purse(p.id) < price(p.id, i) ? 'Too poor' : null;
}
export function buy(p, i) {
  if (!p || !ITEMS[i]) return;
  const no = p.id === G.me && trading() && refusal(p, i);
  if (no) return deny(i, no);
  if (G.isHost) return serve(p, i);
  G.net?.broadcast('zbuy', { id: p.id, i });
}
function deny(i, why) {
  G.audio?.ui?.('error');
  if (!open || !ui) return G.ui?.toast?.(why, '#ff8fb8');
  say(why == 'Too poor' ? 'Broke!' : why);
  jolt(ui.tiles[i], 'zs-nope');
}
// starts a CSS animation again
function jolt(e, c) {
  if (!e) return;
  e.classList.remove(c);
  void e.offsetWidth;
  e.classList.add(c);
}
function serve(p, i) {
  if (!api.rules() || !trading() || !at || !api.standing(p) || !p.bot && Math.hypot(p.p.x - at.x, p.p.z - at.z) > REACH + 2 || !useful(p, i)) return;
  const cost = price(p.id, i);
  if (purse(p.id) < cost) return;
  const m = { id: p.id, i, t: (S.spent[p.id] || 0) + cost, c: Math.min(999, count(p.id, i) + 1) };
  if (i == 1) {
    const l = specials();
    m.k = pick(l.filter(k => !p.load.includes(k))) || pick(l);
    if (!m.k) return;
  }
  if (i == 3) for (const q of W().map.builds) if (!q.hard && q.wait != Infinity && q.lost + q.burnt > 0) G.send('rebuild', { b: q.i });
  if (TRAPS.includes(i)) m.s = freeSlot();
  G.send('zbought', m);
}
function onBuy(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) serve(p, d.i);
}
function onBought(d, from) {
  const p = G.players.get(d.id);
  if (!api.on() || !api.fromHost(from) || !p || !ITEMS[d.i]) return;
  S.spent[p.id] = d.t;
  if (ITEMS[d.i].team) S.team[d.i] = d.c; else (S.own[p.id] ||= ITEMS.map(() => 0))[d.i] = d.c;
  S.done[p.id] = api.D().wave;
  if (d.i == 0 && hard.on()) { if (G.mine(p)) hard.fill(p, 1); }
  else if (d.i == 0) S.big[p.id] = api.D().wave;
  else if (d.i == 1 && Object.hasOwn(WEAPONS, d.k)) { G.assets?.want?.(d.k); if (G.mine(p)) G.weapons?.give?.(p, d.k); }
  else if (d.i == 2) { (p.up ||= {}).shield = G.time + SHIELD_FOR; p.soak = SHIELD; }
  else if (d.i == MEDKIT) { if (G.mine(p)) p.hp = p.maxHp; G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 20); }
  else if (d.i == KIT) S.kit[p.id] = true;
  else if (TRAPS.includes(d.i) && Number.isInteger(d.s)) {
    S.traps = S.traps.filter(t => t.s != d.s);
    // bought while a wave runs: the rest of that one comes on top. A decoy waits until it has had its dance
    S.traps.push({ k: TRAPS.indexOf(d.i), s: d.s, until: api.D().wave + (ITEMS[d.i].life || 99) - (api.D().phase == 'wave' ? 0 : 1), by: p.id, at: G.time });
    const q = slots[d.s];
    if (q) { G.fx?.ring?.(V(q.x, q.y + .2, q.z), 4, .4, '#ffcb1f', 1); G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 20); }
  }
  boughtT = G.time;
  const mine = d.id === G.me;
  if (at) G.audio?.play?.('zombie_buy', mine ? { own: true } : { p: at });
  if (!mine) return;
  G.audio?.play?.('coin', { own: true });
  const name = d.i == 1 ? WEAPONS[d.k]?.n || 'Weapon' : ITEMS[d.i].n;
  if (open && ui) spit(d.i, name, d.k); else G.ui?.toast?.(name, '#ffcb1f');
}
export function onBreak(wave) {
  S.traps = S.traps.filter(t => t.until >= wave);
}

// ---------- bots ----------
// what a computer friend would like just now, or -1
function wish(p) {
  if (!p.bot || !lull() || S.done[p.id] === api.D().wave || !api.standing(p)) return -1;
  const can = i => useful(p, i) && purse(p.id) >= price(p.id, i);
  // trap prices are the whole team's: a bot only buys one when no person can
  if (S.traps.length < 3 && ![...G.players.values()].some(q => !q.bot && [4, 5, 6, 7].some(i => purse(q.id) >= price(q.id, i)))) for (const i of [7, 6, 5, 4]) if (can(i)) return i;
  if (can(2)) return 2;
  if (api.D().wave > 2 && can(KIT)) return KIT;
  if (hard.on() && p.hp < p.maxHp / 2 && can(MEDKIT)) return MEDKIT;
  if (broken() > 60 && can(3)) return 3;
  if (api.D().wave % 3 == 0 && can(1)) return 1;
  if (api.D().wave % 2 == 0 && can(SAUCE)) return SAUCE;
  return -1;
}
// where a bot should walk for it
export const wants = p => (at && G.mode == 'zombie' && wish(p) >= 0 ? at : null);
function bots() {
  if (!api.rules() || !lull()) return;
  // late in the break one who could not get there buys from afar, or it would never spend a thing
  const late = api.D().until - G.time < 5;
  for (const p of G.players.values()) {
    const i = wish(p);
    if (i >= 0 && (late || at && Math.hypot(p.p.x - at.x, p.p.z - at.z) < 5)) return serve(p, i);
  }
}

// ---------- traps ----------
const mesh = (b, cast = true) => b.mesh(mats.decor, cast);
function makeTrap(k, level = 0) {
  const o = new THREE.Group(), b = new Batch(), parts = [];
  const add = (batch, x = 0, y = 0, z = 0) => { const m = mesh(batch); m.position.set(x, y, z); o.add(m); parts.push(m); return m; };
  if (k == 0) {
    b.box('#5a4a6a', 3.4, .14, 3.4, 0, .07, 0, .05);
    for (const [x, z] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]]) b.cyl('#ffcb1f', .14, .18, .16, x, .18, z, .03, 8);
    const s = new Batch();
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) s.cyl('#dfe6f2', 0, .2, .75, x * .95, .38, z * .95, .035, 7);
    add(s);
  } else if (k == 1) {
    b.box('#6b5560', 4, .12, 4, 0, .06, 0, .05);
    for (const z of [-1.2, 0, 1.2]) b.box('#241a38', 3.2, .03, .16, 0, .13, z, 0);
    for (const [x, z] of [[-.9, -1.2], [.9, 0], [-.6, 1.2]]) {
      const s = new Batch();
      s.cyl('#cfd8ea', .62, .62, .07, 0, 0, 0, .035, 18); s.cyl('#ee2f78', .18, .18, .16, 0, 0, 0, .025, 10);
      for (let i = 0; i < 10; i++) { const a = i * .628; s.box('#cfd8ea', .22, .06, .16, Math.cos(a) * .68, 0, Math.sin(a) * .68, .025, -a + .5); }
      add(s, x, .24, z);
    }
  } else if (k == 2) {
    for (const x of [-2.7, 2.7]) {
      b.cyl('#c9543d', .34, .42, .5, x, .25, 0, .05, 10); b.cyl('#8d93a8', .18, .18, 2.2, x, 1.5, 0, .04, 9); b.ball('#ee2f78', .3, x, 2.75, 0, .05);
      for (const y of [.8, 1.5, 2.2]) b.cyl('#ffcb1f', .12, .16, .26, x - Math.sign(x) * .24, y, 0, .025, 8, [0, 0, Math.sign(x) * Math.PI / 2]);
    }
    b.beam('#8d93a8', .12, [-2.7, 2.9, 0], [2.7, 2.9, 0], .04, 8); b.box('#241a38', 5.4, .06, .6, 0, .03, 0, 0);
  } else if (k == 4) {
    // an inflatable banana with shades, on a little stage
    b.cyl('#ee2f78', 1, 1.15, .22, 0, .11, 0, .05, 14); b.cyl('#4be1ff', .72, .72, .06, 0, .25, 0, .03, 14);
    const m = new Batch();
    m.cyl('#ffdf1f', .42, .52, 1.5, 0, .75, 0, .06, 12); m.ball('#ffdf1f', .42, 0, 1.5, 0, .06); m.cyl('#a8741f', .09, .14, .3, 0, 1.98, 0, .04, 8);
    m.box('#241a38', .68, .18, .12, 0, 1.46, .4, .025); m.box('#ee2f78', .34, .12, .08, 0, 1.08, .47, .025);
    for (const x of [-1, 1]) { m.beam('#ffdf1f', .13, [x * .4, .95, 0], [x * .95, 1.65, 0], .05, 8); m.ball('#fff6e6', .18, x * .98, 1.7, 0, .04); }
    add(m, 0, .28, 0);
  } else {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; b.beam('#b57d52', .09, [Math.cos(a) * .8, 0, Math.sin(a) * .8], [0, 1.1, 0], .04, 6); }
    b.cyl('#8d93a8', .2, .26, .2, 0, 1.15, 0, .04, 10);
    const h = new Batch();
    h.cyl('#4f8fbf', .42, .34, .62, 0, .3, 0, .05, 12); h.cyl('#77829a', .46, .46, .08, 0, .64, 0, .03, 12);
    h.beam('#6d6a80', .13, [0, .3, .2], [0, .3, 1.25], .04, 9); h.cyl('#ee2f78', .17, .17, .16, 0, .3, 1.25, .03, 9, [Math.PI / 2, 0, 0]);
    h.ball('#fff6e6', .13, -.18, .42, .36, .025); h.ball('#241a38', .055, -.18, .42, .48, 0); h.ball('#ffcb1f', .16, 0, .74, 0, .03, .7);
    h.box('#a8582a', .3, .36, .24, .44, .24, -.05, .035, [0, 0, -.25]);
    // turbo: a golden crest and more pipes
    for (let i = 0; i < level; i++) { const x = i ? -.26 : .26; h.cyl('#ffcb1f', 0, .14, .42, 0, .92 + i * .04, -.2 - i * .24, .03, 6); h.beam('#ffcb1f', .08, [x, .16, .2], [x, .16, 1.1], .03, 7); }
    add(h, 0, 1.22, 0);
  }
  o.add(mesh(b));
  o.userData = { parts, level, t: 0, shot: 0, hit: 0, snd: 0, lure: null };
  return o;
}
function drop(o) {
  o.removeFromParent();
  o.traverse(c => c.geometry?.dispose());
}
const A = V(), B = V();
// what stands on this screen follows from the list
function syncTraps() {
  for (const [t, o] of built) if (!S.traps.includes(t)) { drop(o); built.delete(t); }
  for (const t of S.traps) {
    const q = slots[t.s], level = t.k == 3 ? S.team[TURBO] : 0, old = built.get(t);
    if (old && old.userData.level != level) { drop(old); built.delete(t); }
    if (built.has(t) || !q) continue;
    const o = makeTrap(t.k, level);
    o.position.copy(q);
    o.rotation.y = q.yaw + Math.PI;
    group.add(o);
    built.set(t, o);
  }
}
function harm(z, dmg, t) {
  const wave = api.D().wave;
  api.hit(z, dmg * (1 + .06 * wave) * (KINDS[z.k].boss ? .4 : 1), { by: t.by, w: null });
}
function runTraps(dt, raw) {
  for (const [t, o] of built) {
    const u = o.userData, q = o.position, on = dt > 0;
    u.t += on ? dt : 0;
    u.hit -= on ? dt : 0;
    if (t.k == 3) { turret(t, o, dt); continue; }
    if (t.k == 4) { decoy(t, o, dt); continue; }
    const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), zap = on && api.rules() && u.hit <= 0;
    let any = false;
    if (on) for (const z of api.list) {
      if (!z.alive || gone(z) || Math.abs(z.p.y - q.y) > 1.6) continue;
      const dx = z.p.x - q.x, dz = z.p.z - q.z, x = dx * c - dz * s, y = dx * s + dz * c, r = z.r * z.scale * .5;
      if (t.k == 0 ? Math.hypot(x, y) > 1.9 + r : t.k == 1 ? Math.hypot(x, y) > 2.2 + r : Math.abs(x) > 2.8 || Math.abs(y) > .9 + r) continue;
      any = true;
      if (!zap) continue;
      harm(z, t.k == 0 ? 28 : t.k == 1 ? 16 : 10, t);
      if (t.k == 2) api.status(z, 'burn', 2.5, G.players.get(t.by));
    }
    if (zap) u.hit = t.k == 0 ? .6 : t.k == 1 ? .25 : .4;
    // every page hears it bite and sees what it does to them
    if (any && (u.snd -= dt) <= 0) {
      u.snd = t.k == 0 ? .6 : t.k == 1 ? .25 : .5;
      G.audio?.play?.(t.k == 2 ? 'flame' : t.k == 1 ? 'buzzsaw_wall' : 'zombie_tin', { p: q, vol: .5, pitch: t.k == 0 ? .7 : 1 });
      if (t.k != 2) for (let i = 0; i < 4; i++) G.fx?.spark?.({ p: A.set(q.x + rr(-1.4, 1.4), q.y + .5, q.z + rr(-1.4, 1.4)), v: B.set(rr(-6, 6), rr(3, 9), rr(-6, 6)), c: '#fff3a0', s: rr(.4, .8), life: .2, g: 18 });
    }
    if (t.k == 0) u.parts[0].position.y += ((any ? .06 : -.5) - u.parts[0].position.y) * Math.min(1, raw * (any ? 22 : 5));
    else if (t.k == 1) for (const p of u.parts) p.rotation.y += raw * (any ? 22 : 5);
    else if (on && Math.random() < dt * 40) {
      const k = rr(-2.5, 2.5);
      G.fx?.puff?.({ p: A.set(q.x + c * k, q.y + rr(.2, .8), q.z - s * k), v: B.set(rr(-.4, .4), rr(2, 4.5), rr(-.4, .4)), s: rr(.25, .6), life: rr(.25, .5), heat: 1.4, grow: .1 });
    }
  }
}
function turret(t, o, dt) {
  const u = o.userData, head = u.parts[0], q = o.position;
  let best = null, top = 15 + u.level * 4;
  for (const z of api.list) {
    if (!z.alive || gone(z) || z.act == 'rise') continue;
    const d = Math.hypot(z.p.x - q.x, z.p.z - q.z);
    if (d < top && Math.abs(z.p.y - q.y) < 7) { top = d; best = z; }
  }
  if (!best) { head.rotation.y += (G.raw || 0) * .7; return; }
  A.set(q.x, q.y + 1.55, q.z);
  B.set(best.p.x, best.p.y + 1.6 * best.scale, best.p.z).sub(A);
  const l = B.length();
  B.divideScalar(l || 1);
  head.rotation.y = Math.atan2(B.x, B.z) - o.rotation.y;
  if (dt <= 0 || (u.shot -= dt) > 0) return;
  u.shot = .35 / (1 + u.level * .45);
  if (W().ray(A, B, l - .8)) return;
  const from = V().copy(A).addScaledVector(B, 1.3);
  G.fx?.tracer?.(from, V().copy(A).addScaledVector(B, l), '#fff3a0', .8);
  G.fx?.puff?.({ p: from, s: .25, life: .12, heat: 1.5 });
  G.audio?.play?.('minigun', { p: q, vol: .4 });
  if (api.rules()) harm(best, 18, t);
}

// it dances while a wave runs, draws them in, and goes off by the clock of the wave, the same on every page
function decoy(t, o, dt) {
  const u = o.userData, D = api.D(), q = o.position, m = u.parts[0], live = D.phase == 'wave';
  u.lure ||= { id: 'lure', p: q, v: V(), alive: false };
  u.lure.alive = live;
  const left = live ? Math.max(D.at, t.at) + FUSE - G.time : FUSE, s = performance.now() / 1000 * (left < 3 ? 16 : 7);
  m.rotation.set(0, Math.sin(s * .5) * 1.2, live ? Math.sin(s) * .35 : 0);
  m.position.y = .28 + (live ? Math.abs(Math.sin(s)) * .35 : 0);
  m.scale.setScalar(left < 3 ? 1 + (3 - left) * .14 + Math.sin(s * 2) * .05 : 1);
  if (!live || dt <= 0) return;
  if ((u.snd -= dt) <= 0) { u.snd = 1.6; G.audio?.play?.('disco', { p: q, vol: .6 }); G.fx?.confetti?.(V(q.x, q.y + 2.4, q.z), 8); }
  if (left > 0) return;
  u.lure.alive = false;
  const p = V(q.x, q.y + 1.2, q.z);
  G.fx?.explode?.(p, 6);
  G.fx?.confetti?.(p, 80);
  G.fx?.ring?.(p, 9, .5, '#ffcb1f', 0);
  G.fx?.shake?.(.5);
  G.audio?.play?.('boom', { p: q });
  if (api.rules()) for (const z of api.list) if (z.alive && !gone(z) && z.p.distanceTo(q) < 7) harm(z, 260, t);
  S.traps = S.traps.filter(x => x !== t);
}
// what a zombie goes for instead of people
export function lure(z) {
  for (const o of built.values()) {
    const l = o.userData.lure;
    if (l?.alive && Math.hypot(z.p.x - l.p.x, z.p.z - l.p.z) < LURE) return l;
  }
  return null;
}

// ---------- the machine ----------
function makeMachine() {
  const o = new THREE.Group(), b = new Batch(), lit = new Batch();
  // a fat cabinet on stubby feet
  b.box('#ee2f78', 2.1, 2.9, 1.15, 0, 1.65, 0, .08); b.box('#b81e5e', 2.25, .35, 1.3, 0, .36, 0, .06); b.box('#ffcb1f', 2.3, .3, 1.35, 0, 3.18, 0, .07);
  for (const x of [-.8, .8]) b.ball('#241a38', .3, x, .18, .2, .05, .65);
  // the window and what is in it
  b.box('#241a38', 1.75, 1.15, .1, 0, 1.55, .56, .03);
  for (let i = 0; i < 3; i++) b.box('#8d93a8', 1.65, .05, .16, 0, 1.08 + i * .36, .62, .015);
  for (let i = 0; i < 9; i++) {
    const x = -.55 + i % 3 * .55, y = 1.2 + (i / 3 | 0) * .36;
    if (i % 3 == 0) lit.cyl('#ffcb1f', .08, .12, .22, x, y, .66, 0, 8, [0, 0, .5]);
    else if (i % 3 == 1) lit.box('#4be1ff', .2, .22, .1, x, y, .66, 0);
    else lit.ball('#8dff3c', .12, x, y, .66, 0);
  }
  // a wide mouth with teeth, and a tongue for a tray
  b.box('#241a38', 1.5, .38, .12, 0, .72, .56, .03);
  for (let i = 0; i < 6; i++) b.cyl('#fff6e6', .11, 0, .18, -.55 + i * .22, .82, .64, .02, 6);
  b.box('#ff7aa8', .7, .1, .5, 0, .56, .74, .04, [.35, 0, 0]);
  // a slot, a crank, a sign with a banana
  b.box('#fff6e6', .26, .34, .08, .84, 2.35, .6, .03); b.box('#241a38', .05, .22, .05, .84, 2.35, .66, 0);
  b.cyl('#8d93a8', .07, .07, .4, 1.2, 1.4, .1, .03, 8, [0, 0, Math.PI / 2]); b.beam('#8d93a8', .06, [1.38, 1.4, .1], [1.42, 1.85, .1], .03, 6); b.ball('#4be1ff', .17, 1.42, 1.92, .1, .04);
  b.beam('#241a38', .06, [-.6, 3.3, 0], [-.7, 3.8, 0], .02, 6); b.beam('#241a38', .06, [.6, 3.3, 0], [.7, 3.8, 0], .02, 6); b.box('#231a3a', 2.1, .85, .18, 0, 4.15, 0, .07);
  const moon = [[-.55, .18], [-.36, -.1], [-.08, -.22], [.24, -.18], [.5, 0], [.6, .26]];
  for (let i = 0; i < moon.length - 1; i++) lit.beam('#ffe23d', i == 0 || i == 4 ? .07 : .13, [moon[i][0], 4.12 + moon[i][1], .13], [moon[i + 1][0], 4.12 + moon[i + 1][1], .13], 0, 8);
  for (let i = 0; i < 10; i++) lit.ball(i % 2 ? '#fff6e6' : '#4be1ff', .06, -.94 + i * .21, 4.53, .06, 0);
  o.add(mesh(b), lit.mesh(glow));
  // two big eyes that look for customers
  eyes = [-.42, .42].map(x => {
    const w = new Batch(), p = new Batch(), e = new THREE.Group(), pupil = new THREE.Group();
    w.ball('#fff6e6', .34, 0, 0, 0, .05); p.ball('#241a38', .14, 0, 0, 0, 0); p.ball('#fff6e6', .045, .05, .06, .11, 0);
    pupil.add(mesh(p, false)); pupil.position.z = .29;
    e.add(mesh(w), pupil); e.position.set(x, 2.55, .52);
    o.add(e);
    return pupil;
  });
  const sh = new Batch();
  for (let i = 0; i < 7; i++) sh.box(i % 2 ? '#8d93a8' : '#aab4c8', 1.82, .17, .09, 0, -.08 - i * .17, 0, .025);
  shutter = mesh(sh);
  shutter.position.set(0, 2.14, .73);
  o.add(shutter);
  o.position.copy(at);
  o.rotation.y = at.yaw + Math.PI;
  return o;
}
function animate(me, raw) {
  const t = performance.now() / 1000, shop = trading();
  shutter.scale.y += ((shop ? .08 : 1) - shutter.scale.y) * Math.min(1, raw * 8);
  const bounce = clamp(1 - (G.time - boughtT) / .6, 0, 1) * Math.sin((G.time - boughtT) * 30);
  machine.scale.set(1 - bounce * .06, 1 + bounce * .09 + (shop ? Math.sin(t * 4) * .012 : 0), 1 - bounce * .06);
  const yaw = me ? Math.atan2(me.p.x - at.x, me.p.z - at.z) - machine.rotation.y : 0;
  for (const [i, e] of eyes.entries()) { e.position.x = clamp(Math.sin(yaw), -1, 1) * .13 + (bounce ? Math.sin(t * 40 + i * 3) * .1 : 0); e.position.y = Math.sin(t * 1.3 + i) * .04; }
}

// ---------- pictures of the goods, from real models ----------
let shot = null;
function good(i) {
  const o = new THREE.Group(), b = new Batch();
  const trap = TRAPS.indexOf(i);
  if (trap >= 0) {
    o.add(makeTrap(trap));
    // the flames, which the real one only has while it burns
    if (trap == 2) for (let x = -2; x <= 2; x++) { b.cyl('#ff8a1e', 0, .36, 1.1 + (x & 1) * .5, x * .9, .9 + (x & 1) * .25, 0, .05, 8); b.cyl('#ffe23d', 0, .2, .7, x * .9, .65, .22, 0, 8); }
  } else if (i == 0) {
    b.box('#5d7a3a', 1.5, .8, .9, 0, .4, 0, .06); b.box('#ffcb1f', 1.54, .2, .94, 0, .42, 0, .03); b.box('#3d5226', 1.58, .12, .98, 0, .84, 0, .04);
    for (let k = -2; k <= 2; k++) { const y = 1.25 - Math.abs(k) * .06; b.cyl('#e0ac3c', .12, .12, .7, k * .29, y, 0, .04, 10); b.cyl('#c9543d', 0, .12, .3, k * .29, y + .5, 0, .04, 10); }
  } else if (i == 1) {
    b.box('#8a4fd0', 1.3, 1, 1.1, 0, .5, 0, .06); b.box('#a86cf0', 1.44, .28, 1.24, 0, 1.12, 0, .05);
    b.box('#ffcb1f', .26, 1.04, 1.16, 0, .52, 0, .03); b.box('#ffcb1f', .28, .3, 1.28, 0, 1.13, 0, .03);
    for (const x of [-.25, .25]) b.ball('#ffcb1f', .24, x, 1.45, 0, .05, .7);
  } else if (i == 2) {
    b.box('#5f86d8', 1.2, 1.05, .42, 0, 1.05, 0, .07); b.cyl('#5f86d8', .6, .02, .65, 0, .24, 0, .07, 4);
    for (const x of [-.72, .72]) b.ball('#8d93a8', .34, x, 1.55, 0, .06, .8);
    b.box('#fff6e6', .18, .75, .08, 0, 1.02, .24, .02); b.box('#fff6e6', .7, .18, .08, 0, 1.14, .25, .02);
  } else if (i == 3) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3 - (y == 3); x++) b.box((x + y) & 1 ? '#c9543d' : '#e06a48', .58, .3, .4, -.62 + x * .62 + (y & 1) * .18, .16 + y * .32, 0, .045);
    b.beam('#b57d52', .09, [.35, .35, .45], [1.05, 1.5, .45], .04, 8); b.box('#8d93a8', .62, .3, .32, 1.08, 1.55, .45, .05, [0, 0, -.6]);
  } else if (i == MEDKIT) {
    b.box('#fff6e6', 1.5, 1.1, .7, 0, .6, 0, .07); b.box('#ee2f78', .8, .26, .1, 0, .6, .38, .025); b.box('#ee2f78', .26, .8, .1, 0, .6, .39, .025);
    b.box('#8d93a8', .6, .12, .16, 0, 1.38, 0, .04); for (const x of [-.26, .26]) b.box('#8d93a8', .1, .2, .14, x, 1.24, 0, .03);
  } else if (i == KIT) {
    for (const x of [-.36, .36]) b.ball('#ee2f78', .52, x, 1.1, 0, .07);
    b.cyl('#ee2f78', .78, .02, .95, 0, .52, 0, .07, 16); b.ball('#ff9ac0', .15, -.5, 1.3, .38, 0);
    b.cyl('#ffcb1f', .6, .6, .1, 0, 1.92, 0, .04, 18); b.cyl('#241a38', .38, .38, .12, 0, 1.92, 0, 0, 18);
  } else if (i == TURBO) {
    o.add(makeTrap(3, 2));
  } else if (i == SAUCE) {
    b.cyl('#e8342c', .46, .52, 1.25, 0, .64, 0, .06, 14); b.cyl('#e8342c', .17, .46, .34, 0, 1.43, 0, .05, 14); b.cyl('#fff6e6', .16, .16, .24, 0, 1.7, 0, .04, 10); b.cyl('#5d7a3a', .2, .2, .18, 0, 1.9, 0, .04, 10);
    b.cyl('#ffcb1f', .53, .54, .6, 0, .6, 0, .02, 14); b.cyl('#ff8a1e', 0, .18, .45, 0, .68, .52, .03, 7); b.ball('#ff8a1e', .18, 0, .48, .5, .03);
  }
  if (b.p.length) o.add(mesh(b));
  // our own paint, or a dark map would darken the pictures
  shot ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  o.traverse(c => { if (c.material === mats.decor) c.material = shot; });
  const turn = new THREE.Group(), tilt = new THREE.Group();
  o.rotation.y = i == DECOY ? .3 : .6;
  tilt.rotation.x = trap >= 0 && i != DECOY ? .42 : .1;
  turn.add(tilt); tilt.add(o);
  return turn;
}

// ---------- on screen ----------
const reel = [];
let reelAt = 0, reelT = 0, saidT = 0, line = '';
// the face of the machine: two eyes and a mouth full of teeth
const FACE = '<svg class="zs-face" viewBox="0 0 96 64" aria-hidden="true"><g stroke="#1c1230" stroke-width="3" stroke-linejoin="round">'
  + '<circle cx="30" cy="16" r="13" fill="#fff6e6"/><circle cx="66" cy="16" r="13" fill="#fff6e6"/>'
  + '<g class="zs-jaw"><path d="M12 33h72c0 14-14 24-36 24S12 47 12 33z" fill="#1c1230"/><path d="M34 54c3-9 25-9 28 0-8 3-20 3-28 0z" fill="#ff7aa8" stroke="none"/>'
  + '<path d="M17 34l5 8 6-8 6 8 7-8 7 8 7-8 7 8 6-8 6 8 5-8z" fill="#fff6e6" stroke-width="1.5"/></g></g>'
  + '<g class="zs-eyes" fill="#1c1230"><circle cx="30" cy="17" r="6"/><circle cx="66" cy="17" r="6"/></g></svg>';
const key = k => `<kbd>${k}</kbd>`;
const HOW = {
  keys: `<span>${icon('wheel', '')}Pick</span><span>${icon('lmb', '')}Buy</span><span>${key('E')}Close</span>`,
  fight: `<span>${key('1')}${key('0')}Buy</span><span>${key('E')}Close</span>`,
  pad: `<span>${key(svg('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'))}Pick</span><span>${key('X')}Buy</span><span>${key('B')}Close</span>`,
  touch: '<span>Tap to buy</span>',
};
function buildUi() {
  const hud = document.querySelector('#hud'), info = hud?.querySelector('.z-info');
  if (!info) return false;
  ITEMS.forEach((_, i) => { made['zs' + i] = () => good(i); });
  const el = document.createElement('div');
  el.className = 'zs-panel';
  el.innerHTML = `<div class="zs-top">${FACE}<span class="zs-say"></span>`
    + `<span class="zs-purse">${BANANA}<b></b></span><span class="zs-clock">${icon('clock', '')}<b></b><i></i></span>`
    + `<button type="button" class="btn sq white zs-x" data-snd="back" aria-label="Close" data-tip="Close (Esc)">${icon('cross', '')}</button></div>`
    + '<div class="zs-shelves">' + SHELVES.map(([g, name]) => `<div class="zs-shelf ${g}"><h4>${name}</h4><div>`
      + ITEMS.map((q, i) => (q.g != g ? '' : `<button type="button" class="zs-item" data-i="${i}" data-snd="press"><kbd></kbd><em>${q.life ? icon('clock', '') + q.life : ''}</em><span class="zs-art"></span><b>${q.n}</b><small>${q.t}</small><strong></strong><u></u></button>`)).join('')
      + '</div></div>').join('') + '</div>'
    // the slot at the bottom: what the pick does, what stands out there, and how to choose
    + '<div class="zs-tray"><p class="zs-what"><b></b><span></span></p><div class="zs-out"></div><div class="zs-how"></div></div>';
  el.hidden = true;
  hud.append(el);
  const chip = document.createElement('span');
  chip.className = 'zs-purse';
  chip.innerHTML = BANANA + '<b></b>';
  info.append(chip);
  el.querySelector('.zs-x').onclick = () => show(false);
  const tiles = [], art = [];
  for (const b of el.querySelectorAll('.zs-item')) {
    const i = +b.dataset.i;
    tiles[i] = b;
    b.querySelector('.zs-art').append(art[i] = pic('made:zs' + i, 232));
    b.onclick = () => { b.blur(); choose(i); buy(G.self(), i); };
    b.onpointerenter = e => { if (e.pointerType == 'mouse') choose(i); };
  }
  const q = s => el.querySelector(s);
  ui = {
    el, chip, chipT: chip.lastChild, tiles, art, order: [...el.querySelectorAll('.zs-item')].map(b => +b.dataset.i),
    x: q('.zs-x'), say: q('.zs-say'), money: q('.zs-top .zs-purse b'), clock: q('.zs-clock'), secs: q('.zs-clock b'), left: q('.zs-clock i'),
    eyes: q('.zs-eyes'), face: q('.zs-face'), what: q('.zs-what b'), does: q('.zs-what span'), out: q('.zs-out'), how: q('.zs-how'),
  };
  return true;
}
function say(t, secs = 1.4) { line = t; saidT = performance.now() + secs * 1000; }
const shown = () => ui.order.filter(i => !ui.tiles[i].hidden);
function choose(i) { if (ITEMS[i]) sel = i; }
// one step along the shelves: to the side, or to the shelf above or below
function move(dx, dy) {
  if (!ui) return;
  const l = shown();
  if (dx) sel = l[(Math.max(0, l.indexOf(sel)) + dx + l.length) % l.length];
  else {
    const a = ui.tiles[sel].getBoundingClientRect();
    let best = null, top = 1e9;
    for (const i of l) {
      const b = ui.tiles[i].getBoundingClientRect(), d = (b.top - a.top) * dy, s = d + Math.abs(b.left - a.left) * .6;
      if (d > 20 && s < top) { top = s; best = i; }
    }
    if (best != null) sel = best;
  }
  G.audio?.ui?.('hover');
}
// the thing drops out of the slot, the machine chews and shakes
function spit(i, name, gun) {
  const from = ui.tiles[i].getBoundingClientRect(), box = ui.el.getBoundingClientRect(), c = document.createElement('canvas');
  const src = i == 1 && reel.find(r => r.k == gun)?.c || ui.art[i];
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'zs-drop';
  c.style.left = from.left - box.left + 'px';
  c.style.top = from.top - box.top + 'px';
  c.style.width = from.width + 'px';
  ui.el.append(c);
  const down = Math.max(0, box.bottom - from.top - from.height * .8);
  c.animate([
    { transform: 'none' },
    { transform: 'translateY(-18px) rotate(-12deg) scale(1.25)', offset: .18 },
    { transform: `translateY(${down}px) rotate(14deg) scale(1.15)`, offset: .62 },
    { transform: `translateY(${down - 30}px) rotate(-6deg) scale(1.15)`, offset: .78 },
    { transform: `translateY(${down}px) scale(1.1)`, opacity: 0 },
  ], { duration: 750, easing: 'ease-in' }).onfinish = () => c.remove();
  jolt(ui.el, 'zs-shake');
  jolt(ui.face, 'zs-chew');
  jolt(ui.tiles[i], 'zs-sold');
  say(i == 1 ? name + '!' : pick(['Yum!', 'Tasty!', 'Burp!', 'Nom nom', 'More!']));
}
// the weapon is a surprise, so the ones it could be spin past like a fruit machine
function spin() {
  const now = performance.now();
  if (now < reelT) return;
  reelT = now + 650;
  for (const k of specials()) {
    if (reel.some(r => r.k == k)) continue;
    G.assets?.want?.(k);
    if (G.assets?.has?.(k)) reel.push({ k, c: pic(`gun:${k}:0`, 232) });
  }
  const ready = reel.filter(r => r.c.dataset.ready && specials().includes(r.k));
  if (!ready.length) return;
  const c = ui.art[1], x = c.getContext('2d');
  // so the gift box does not paint over it when its turn in the queue comes
  c._key = 'reel';
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(ready[reelAt++ % ready.length].c, 0, 0, c.width, c.height);
}
function show(v) {
  if (open == v) return;
  open = v;
  from = null;
  if (!ui) return;
  ui.el.hidden = !v;
  ui.el.parentNode.classList.toggle('zs-open', v);
  if (!v) { for (const c of ui.el.querySelectorAll('.zs-drop')) c.remove(); return; }
  const me = G.self();
  sel = (me && ui.order.find(i => !refusal(me, i))) ?? ui.order[0];
  say('Feed me!');
}
// number keys buy while it is open, and do not also swap the weapon. Arrows pick, Enter buys
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function onKey(e) {
  if (!open || G.screen || !ui) return;
  const n = /^(?:Digit|Numpad)([0-9])$/.exec(e.code), a = ARROWS[e.code], enter = e.code == 'Enter' || e.code == 'NumpadEnter';
  // the arrows may be for walking, which matters more while a wave runs
  if (e.code != 'Escape' && !n && !(a && lull()) && !enter) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.code == 'Escape') return show(false);
  if (a) return move(...a);
  if (e.repeat) return;
  const i = n ? shown()[(+n[1] + 9) % 10] : sel;
  if (i == null) return;
  choose(i);
  buy(G.self(), i);
}
// with the mouse held by the game there is no cursor: the wheel picks and a click buys
function onClick(e) {
  if (!open || G.screen || !G.input?.locked || e.button != 0) return;
  // in a wave a click is a shot: the shop gets out of the way
  if (!lull()) return show(false);
  e.preventDefault();
  e.stopImmediatePropagation();
  buy(G.self(), sel);
}
function onWheel(e) {
  if (!open || G.screen || !lull()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const now = performance.now();
  if (now < wheelT || Math.abs(e.deltaY) < 4) return;
  wheelT = now + 110;
  move(Math.sign(e.deltaY), 0);
}
const text = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const html = (e, v) => { if (e._h !== v) { e._h = v; e.innerHTML = v; } };
const flag = (e, c, v) => { if (e.classList.contains(c) != v) e.classList.toggle(c, v); };
function draw(me) {
  if (!ui && !buildUi()) return;
  const money = me ? String(purse(me.id)) : '0', D = api.D();
  text(ui.chipT, money);
  ui.chip.hidden = D.phase == 'wait';
  if (!open || !me) return;
  text(ui.money, money);
  // while a wave runs it hangs small at the top, out of the way, and there is no clock
  const rest = D.phase == 'break', fight = !rest;
  flag(ui.el, 'fight', fight);
  ui.clock.hidden = !rest;
  const secs = rest ? Math.max(0, Math.ceil(D.until - G.time)) : 99;
  if (rest) {
    text(ui.secs, String(secs));
    ui.left.style.transform = `scaleX(${clamp((D.until - G.time) / Math.max(1, D.until - D.at), 0, 1).toFixed(3)})`;
    flag(ui.clock, 'late', secs <= 3);
  }
  // no cursor while the game holds the mouse, so the button says the key
  html(ui.x, G.input?.touch || !G.input?.locked && !G.input?.pad ? icon('cross', '') : key(G.input.pad ? 'B' : 'E'));
  html(ui.how, HOW[G.input?.pad ? 'pad' : G.input?.touch ? 'touch' : fight ? 'fight' : 'keys']);
  let n = 0;
  for (const i of ui.order) {
    const b = ui.tiles[i], q = ITEMS[i];
    const cost = price(me.id, i), why = refusal(me, i), dear = why == 'Too poor';
    text(b.firstChild, ++n <= 10 && !G.input?.pad && !G.input?.touch ? String(n % 10) : '');
    // dear: what is missing. Not to be had: why, stamped over it
    html(b.querySelector('strong'), why && !dear ? '' : `${BANANA}<i>${cost}</i>` + (dear ? `<span>${cost - +money} more</span>` : ''));
    text(b.querySelector('u'), why && !dear ? why : '');
    if (q.max) { const lv = count(me.id, i); text(b.querySelector('em'), lv ? 'Lv ' + lv : ''); }
    if (i == 0) text(b.querySelector('small'), hard.on() ? 'Fill reserve' : q.t);
    flag(b, 'dear', dear);
    flag(b, 'no', !!why && !dear);
    flag(b, 'sel', i == sel);
    if (b._off !== !!why) b.setAttribute('aria-disabled', b._off = !!why);
  }
  // what the pick does
  const q = ITEMS[sel];
  text(ui.what, q.n);
  text(ui.does, (sel == 0 && hard.on() ? 'Fills your reserve' : q.d) + (q.life ? `, ${q.life} waves` : ''));
  traps(D);
  spin();
  // it talks, and looks at what you look at
  text(ui.say, performance.now() < saidT ? line : secs <= 5 ? 'Hurry up!' : refusal(me, sel) == 'Too poor' ? 'Go earn it' : 'Hungry...');
  const a = ui.tiles[sel].getBoundingClientRect(), f = ui.face.getBoundingClientRect();
  const dx = a.left + a.width / 2 - f.left - f.width / 2, dy = a.top - f.top, l = Math.hypot(dx, dy) || 1;
  ui.eyes.style.transform = `translate(${(dx / l * 5).toFixed(1)}px,${(dy / l * 4).toFixed(1)}px)`;
}
// the traps out there, and what runs out when
function traps(D) {
  const l = S.traps.map(t => [TRAPS[t.k], t.k == 4 ? 0 : Math.max(1, t.until - D.wave + 1), !!ui.art[TRAPS[t.k]].dataset.ready]);
  const sig = l.join();
  if (ui.out._s === sig) return;
  ui.out._s = sig;
  ui.out.replaceChildren(...l.map(([i, waves]) => {
    const e = document.createElement('span'), c = document.createElement('canvas');
    c.width = 58; c.height = 48;
    c.getContext('2d').drawImage(ui.art[i], 0, 0, 58, 48);
    e.title = waves ? `${ITEMS[i].n}: ${waves} ${waves > 1 ? 'waves' : 'wave'} left` : `${ITEMS[i].n}: one dance left`;
    e.append(c);
    if (waves) { const n = document.createElement('b'); n.textContent = waves; e.append(n); }
    if (waves == 1) e.className = 'last';
    return e;
  }));
}
function hint(v) {
  if (!G.ui) return;
  if (v) { if (!G.ui.hint || G.ui.hint === hinted) G.ui.hint = hinted = v; return; }
  if (hinted && G.ui.hint === hinted) G.ui.hint = null;
  hinted = null;
}
const HINT = { key: 'E', text: 'Shop' }, CLOSED = { key: 'E', text: 'Closed' };
// a gamepad while it is open: the d-pad picks, use buys, B closes. True if the press was for the shop
export function pad(i) {
  if (!open || G.screen) return false;
  const step = { 14: [-1, 0], 15: [1, 0], 12: [0, -1], 13: [0, 1] }[i];
  if (step) move(...step);
  else if (i == 1) { show(false); G.audio?.ui?.('back'); }
  else return i == 11;   // no dancing at the counter
  return true;
}
function hands(me) {
  const I = G.input, may = !!me && api.standing(me) && !G.screen && G.phase == 'play';
  const by = may && near(me), here = by && trading(), closed = by && !here;
  const radio = may && !by ? secret.prompt(me) : null, crate = may && !by && !radio ? hard.crate(me) : null;
  if (open && (!here && !(may && trading() && at && Math.hypot(me.p.x - at.x, me.p.z - at.z) < REACH + 2))) show(false);
  // so does walking on or jumping: a fresh step, not the one that brought you here
  if (open && lull()) {
    const walks = Math.hypot(I?.fwd || 0, I?.strafe || 0) > .3;
    from ||= { p: me.p.clone(), still: false };
    if (!walks) from.still = true;
    if (walks && from.still || I?.jumpHit || me.p.distanceTo(from.p) > 1.5) show(false);
  }
  // shooting closes it, whatever one shoots with
  if (open && I?.fireHit && !lull()) show(false);
  hint(here && !open ? HINT : closed ? CLOSED : radio || crate);
  if (!may || !I || !I.useHit) return;
  if (open) { if (I.pad) buy(me, sel); else show(false); }
  else if (here) { show(true); G.audio?.ui?.('press'); }
  else if (closed) { G.ui?.toast?.('Not yet', '#ff8fb8'); G.audio?.play?.('zombie_tin', { p: at }); boughtT = G.time; }
  else if (radio) secret.use(me);
  else if (crate) { G.ui?.toast?.(crate.say, '#ffcb1f'); G.audio?.ui?.('press'); }
  else return;
  I.useHit = false;
}

// ---------- every frame ----------
export function update(dt) {
  const m = W()?.map;
  if (!m || !mats.decor) return;
  if (map !== m) {
    unbuild();
    map = m;
    places();
    machine = makeMachine();
    group.add(machine);
    (m.posts ||= []).push(post = { x: at.x, z: at.z, r: .95, y: at.y, h: at.y + 3.4 });
  }
  group.visible = true;
  const me = G.self(), raw = G.raw || 0;
  // the big magazine: no clip runs dry this wave
  for (const p of G.players.values()) if (S.big[p.id] === api.D().wave && api.D().phase == 'wave' && G.mine(p)) p.ammo = {};
  syncTraps();
  runTraps(dt, raw);
  // a spare life stands them up by itself
  if (api.rules()) for (const id in S.kit) {
    const down = api.D().down[id];
    if (down != null && G.time - down > 2) G.send('zup', { id, by: id });
  }
  if (dt > 0 && (botT -= dt) <= 0) { botT = .7; bots(); }
  animate(me, raw);
  hands(me);
  draw(me);
}
// where the HUD arrow points while the shop is open
export const way = me => (at && me && lull() && !open && !near(me) && purse(me.id) >= ITEMS[0].c ? A.copy(at).setY(at.y + 2) : null);

// ---------- late joiners ----------
const pack = v => [...arr(v), +v.yaw.toFixed(3)];
const unpack = q => (Array.isArray(q) && q.length == 4 && q.every(Number.isFinite) ? Object.assign(V(q[0], q[1], q[2]), { yaw: q[3] }) : null);
export function snapshot() {
  const own = {}, big = {};
  for (const id in S.own) own[id] = S.own[id].slice();
  for (const id in S.big) big[id] = S.big[id];
  return { at: at ? pack(at) : null, slots: slots.map(pack), spent: { ...S.spent }, own, team: S.team.slice(), big, kit: Object.keys(S.kit), traps: S.traps.map(t => [t.k, t.s, t.until, t.by, +(t.at || 0).toFixed(2)]) };
}
export function restore(s) {
  if (!s || typeof s != 'object') return;
  const int = (x, hi = 1e6) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  S = fresh();
  for (const p of G.players.values()) {
    const get = o => (o && Object.hasOwn(o, p.id) ? o[p.id] : null);
    if (get(s.spent) != null) S.spent[p.id] = int(get(s.spent));
    if (Array.isArray(get(s.own))) S.own[p.id] = ITEMS.map((_, i) => int(get(s.own)[i], 999));
    if (Array.isArray(s.kit) && s.kit.includes(p.id)) S.kit[p.id] = true;
    if (get(s.big) != null) S.big[p.id] = int(get(s.big), 999);
  }
  if (Array.isArray(s.team)) S.team = S.team.map((_, i) => int(s.team[i], 999));
  for (const t of Array.isArray(s.traps) ? s.traps.slice(0, 12) : []) if (Array.isArray(t)) S.traps.push({ at: clamp(+t[4] || 0, 0, G.time + 60), k: int(t[0], 4), s: int(t[1], 11), until: int(t[2], 2000), by: typeof t[3] == 'string' ? t[3] : null });
  // the places as the host has them, so a trap is drawn where it bites
  const where = unpack(s.at), l = (Array.isArray(s.slots) ? s.slots.slice(0, 12) : []).map(unpack).filter(Boolean);
  if (!where) return;
  unbuild();
  at = where;
  given = l.length ? l : null;
}
export function rename(from, to) {
  for (const k of ['spent', 'own', 'big', 'kit', 'done']) if (Object.hasOwn(S[k], from)) { S[k][to] = S[k][from]; delete S[k][from]; }
  for (const t of S.traps) if (t.by === from) t.by = to;
}

// ---------- module ----------
function unbuild() {
  for (const o of built.values()) drop(o);
  built.clear();
  if (machine) drop(machine);
  if (post && map?.posts) { const i = map.posts.indexOf(post); if (i >= 0) map.posts.splice(i, 1); }
  machine = post = map = null;
}
export function clear() {
  unbuild();
  at = given = null; slots = []; S = fresh(); boughtT = -9; sel = 0;
  reset();
}
export function reset() {
  show(false);
  hint(null);
  if (group) group.visible = false;
  if (ui) ui.chip.hidden = true;
}
export function init(g, a) {
  G = g;
  api = a;
  group = new THREE.Group();
  group.visible = false;
  G.scene.add(group);
  glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  G.on('zbuy', onBuy);
  G.on('zbought', onBought);
  // a lift by oneself is the spare life, used up
  G.on('zup', d => { if (d.by === d.id) delete S.kit[d.id]; });
  addEventListener('keydown', onKey, true);
  addEventListener('mousedown', onClick, true);
  addEventListener('wheel', onWheel, { capture: true, passive: false });
}
