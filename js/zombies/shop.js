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

const REACH = 3.4, SHIELD = 80, SHIELD_FOR = 90, UP = V(0, 1, 0);
const svg = s => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${s}</svg>`;
const BANANA = icon('banana', '');
// base price, and how many waves a trap lasts
const ITEMS = [
  { n: 'Ammo', t: 'No reload, 1 wave', d: 'No reloading for one wave', c: 2, i: svg('<path d="M5 9l2.500-6L10 9v12H5zM14 9l2.500-6L19 9v12h-5z"/>') },
  { n: 'Weapon', t: 'Special weapon', d: 'A random special weapon', c: 6, i: svg('<path d="M2 7h18v5h-7l-1 3H9l-2 6H3l2-8-3-1z"/><path d="M19 15v3h3v2h-3v3h-2v-3h-3v-2h3v-3z"/>') },
  { n: 'Armour', t: 'Soaks up hits', d: 'A shield that soaks up hits', c: 4, i: icon('shield', '') },
  { n: 'Repair', t: 'Fixes walls', d: 'Rebuilds broken walls', c: 2, i: svg('<path d="M3 4h8v5H3zM13 4h8v5h-8zM3 11h4v5H3zM9 11h8v5H9zM19 11h2v5h-2zM3 18h8v4H3zM13 18h8v4h-8z"/>') },
  { n: 'Spikes', t: 'Trap, 3 waves', d: 'Spike trap, lasts 3 waves', c: 6, life: 3, i: svg('<path d="M2 20L5 6l3 14L12 3l4 17 3-14 3 14z"/><path d="M1 20h22v3H1z"/>') },
  { n: 'Saws', t: 'Blades, 3 waves', d: 'Spinning blades, last 3 waves', c: 8, life: 3, i: svg('<path d="M12 1l2.500 4 4.500-1v5l4 2.500-4 2.500v5l-4.500-1L12 22l-2.500-4L5 19v-5l-4-2.500L5 9V4l4.500 1zm0 7a4 4 0 1 0 .1 0z"/>') },
  { n: 'Flames', t: 'Fire, 3 waves', d: 'Sets them on fire, lasts 3 waves', c: 10, life: 3, i: icon('flame', '') },
  { n: 'Turret', t: 'Shoots, 2 waves', d: 'Shoots by itself, lasts 2 waves', c: 14, life: 2, i: svg('<path d="M6 6h9v3h8v3h-8v3H6zM10 15h2l4 8h-3l-2-4-2 4H6z"/>') },
];
let G, api, group = null, map = null, glow = null;
let given = null, at = null, machine = null, shutter = null, eyes = [], post = null, slots = [], boughtT = -9;
let S = fresh(), ui = null, open = false, sel = 0, hinted = null, botT = 0;
const built = new Map();

function fresh() { return { spent: {}, own: {}, team: [0, 0, 0, 0, 0], traps: [], big: {}, done: {} }; }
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
function places() {
  const m = W().map, h = api.hold();
  if (!at) at = spotOf(m.shop) || place([h], 6, 22) || Object.assign(V(h.x, h.y, h.z + 6), { yaw: 0 });
  slots = given || (m.traps || []).map(spotOf).filter(Boolean).slice(0, 12);
  // between the ways in and the start
  for (let i = 0; !given && slots.length < 6 && i < 6; i++) {
    const want = i * Math.PI / 3, p = place([h, at, ...slots], 7, 20, q => -Math.abs(Math.atan2(Math.sin(Math.atan2(q.z - h.z, q.x - h.x) - want), Math.cos(Math.atan2(q.z - h.z, q.x - h.x) - want))) * 6 - Math.hypot(q.x - h.x, q.z - h.z) * .2 + 30);
    if (p) slots.push(p);
  }
}
export const spot = () => at;
export const taken = () => [api.hold(), at, ...slots].filter(Boolean);

// ---------- books ----------
export const purse = id => Math.max(0, Math.floor(G.players.get(id)?.score || 0) - (S.spent[id] || 0));
const count = (id, i) => (i < 3 ? S.own[id]?.[i] || 0 : S.team[i - 3]);
const price = (id, i) => Math.round(ITEMS[i].c * (1 + .5 * count(id, i)));
const broken = () => (W().map?.builds || []).reduce((s, q) => s + (q.hard || q.wait == Infinity ? 0 : q.lost + q.burnt), 0);
const freeSlot = () => slots.findIndex((_, i) => !S.traps.some(t => t.s == i));
// the shop never shuts while a run goes on. Bots shop, and the arrow points at it, between the waves only
const trading = () => ['break', 'wave'].includes(api.D().phase) && G.phase == 'play';
const lull = () => api.D().phase == 'break' && G.phase == 'play';
// can this be bought at all just now
function useful(p, i) {
  if (i == 0) return hard.on() ? p.bot || !G.mine(p) || hard.room(p) : S.big[p.id] !== api.D().wave;
  if (i == 2) return hard.on() && p.hp < p.maxHp - 5 || !(p.up?.shield > G.time && p.soak > SHIELD * .7);
  if (i == 3) return broken() > 0;
  return i < 4 || freeSlot() >= 0;
}
const near = p => at && Math.hypot(p.p.x - at.x, p.p.z - at.z) < REACH && Math.abs(p.p.y - at.y) < 2.5;

// ---------- buying ----------
// why it cannot be had, in a few words
function refusal(p, i) {
  if (!useful(p, i)) return [hard.on() ? 'Reserve is full' : 'Bought this wave', '', 'Armour is full', 'Nothing is broken'][i] || 'No room for more';
  return purse(p.id) < price(p.id, i) ? 'Not enough bananas' : null;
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
  G.ui?.toast?.(why, '#ff8fb8');
  const b = ui?.tiles[i];
  if (!b) return;
  b.classList.remove('zs-nope');
  void b.offsetWidth;   // starts the shake again
  b.classList.add('zs-nope');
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
  if (i >= 4) m.s = freeSlot();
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
  if (d.i < 3) (S.own[p.id] ||= [0, 0, 0])[d.i] = d.c; else S.team[d.i - 3] = d.c;
  S.done[p.id] = api.D().wave;
  if (d.i == 0 && hard.on()) { if (G.mine(p)) hard.fill(p, 1); }
  else if (d.i == 0) S.big[p.id] = api.D().wave;
  else if (d.i == 1 && Object.hasOwn(WEAPONS, d.k)) { G.assets?.want?.(d.k); if (G.mine(p)) G.weapons?.give?.(p, d.k); }
  else if (d.i == 2) { (p.up ||= {}).shield = G.time + SHIELD_FOR; p.soak = SHIELD; if (hard.on() && G.mine(p)) p.hp = p.maxHp; }
  else if (d.i >= 4 && Number.isInteger(d.s)) {
    S.traps = S.traps.filter(t => t.s != d.s);
    S.traps.push({ k: d.i - 4, s: d.s, until: api.D().wave + ITEMS[d.i].life - 1, by: p.id });
    const q = slots[d.s];
    if (q) { G.fx?.ring?.(V(q.x, q.y + .2, q.z), 4, .4, '#ffcb1f', 1); G.fx?.confetti?.(V(q.x, q.y + 1, q.z), 20); }
  }
  boughtT = G.time;
  const mine = d.id === G.me;
  if (at) G.audio?.play?.('zombie_buy', mine ? { own: true } : { p: at });
  if (mine) G.ui?.toast?.(d.i == 1 ? WEAPONS[d.k]?.n || 'Weapon' : ITEMS[d.i].n, '#ffcb1f');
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
  if (broken() > 60 && can(3)) return 3;
  if (api.D().wave % 3 == 0 && can(1)) return 1;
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
function makeTrap(k) {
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
  } else {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; b.beam('#b57d52', .09, [Math.cos(a) * .8, 0, Math.sin(a) * .8], [0, 1.1, 0], .04, 6); }
    b.cyl('#8d93a8', .2, .26, .2, 0, 1.15, 0, .04, 10);
    const h = new Batch();
    h.cyl('#4f8fbf', .42, .34, .62, 0, .3, 0, .05, 12); h.cyl('#77829a', .46, .46, .08, 0, .64, 0, .03, 12);
    h.beam('#6d6a80', .13, [0, .3, .2], [0, .3, 1.25], .04, 9); h.cyl('#ee2f78', .17, .17, .16, 0, .3, 1.25, .03, 9, [Math.PI / 2, 0, 0]);
    h.ball('#fff6e6', .13, -.18, .42, .36, .025); h.ball('#241a38', .055, -.18, .42, .48, 0); h.ball('#ffcb1f', .16, 0, .74, 0, .03, .7);
    h.box('#a8582a', .3, .36, .24, .44, .24, -.05, .035, [0, 0, -.25]);
    add(h, 0, 1.22, 0);
  }
  o.add(mesh(b));
  o.userData = { parts, t: 0, shot: 0, hit: 0, snd: 0 };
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
    const q = slots[t.s];
    if (built.has(t) || !q) continue;
    const o = makeTrap(t.k);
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
  let best = null, top = 15;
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
  u.shot = .35;
  if (W().ray(A, B, l - .8)) return;
  const from = V().copy(A).addScaledVector(B, 1.3);
  G.fx?.tracer?.(from, V().copy(A).addScaledVector(B, l), '#fff3a0', .8);
  G.fx?.puff?.({ p: from, s: .25, life: .12, heat: 1.5 });
  G.audio?.play?.('minigun', { p: q, vol: .4 });
  if (api.rules()) harm(best, 18, t);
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

// ---------- on screen ----------
function buildUi() {
  const hud = document.querySelector('#hud'), info = hud?.querySelector('.z-info');
  if (!info) return false;
  const el = document.createElement('div');
  el.className = 'zs-panel box';
  el.innerHTML = `<div class="zs-top"><b>Shop</b><span class="zs-purse">${BANANA}<b></b></span><button type="button" class="btn sq white zs-x" data-snd="back" aria-label="Close" data-tip="Close (E)">${svg('<path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>')}</button></div><div class="zs-grid">`
    + ITEMS.map((q, i) => `<button type="button" class="btn ink zs-item" data-i="${i}" data-snd="press" data-tip="${q.d}"><kbd>${i + 1}</kbd>${q.i}<span>${q.n}</span><small></small><b>${BANANA}<i></i></b></button>`).join('') + '</div>'
    // what the buttons of a gamepad do, shown while one is in use
    + `<div class="zs-pad" hidden><span><kbd>${svg('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>')}</kbd>Pick</span><span><kbd>X</kbd>Buy</span><span><kbd>B</kbd>Close</span></div>`;
  el.hidden = true;
  hud.append(el);
  const chip = document.createElement('span');
  chip.className = 'zs-purse';
  chip.innerHTML = BANANA + '<b></b>';
  info.append(chip);
  el.querySelector('.zs-x').onclick = () => show(false);
  const tiles = [...el.querySelectorAll('.zs-item')];
  for (const b of tiles) b.onclick = () => { b.blur(); buy(G.self(), +b.dataset.i); };
  ui = { el, chip, money: el.querySelector('.zs-top .zs-purse b'), pad: el.querySelector('.zs-pad'), notes: tiles.map(b => b.querySelector('small')), chipT: chip.lastChild, tiles, prices: tiles.map(b => b.querySelector('i')) };
  return true;
}
function show(v) {
  if (open == v) return;
  open = v;
  if (ui) ui.el.hidden = !v;
}
// number keys buy while it is open, and do not also swap the weapon
function onKey(e) {
  if (!open || G.screen) return;
  if (e.code == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return show(false); }
  const n = /^(?:Digit|Numpad)([1-8])$/.exec(e.code);
  if (!n) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.repeat) buy(G.self(), n[1] - 1);
}
const text = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
function draw(me) {
  if (!ui && !buildUi()) return;
  const money = me ? String(purse(me.id)) : '0';
  text(ui.chipT, money);
  ui.chip.hidden = api.D().phase == 'wait';
  if (!open || !me) return;
  text(ui.money, money);
  const pad = !!G.input?.pad;
  if (ui.pad.hidden == pad) { ui.pad.hidden = !pad; ui.el.classList.toggle('pad', pad); }
  ITEMS.forEach((_, i) => {
    const b = ui.tiles[i], cost = price(me.id, i), why = refusal(me, i), no = !!why;
    text(ui.prices[i], String(cost));
    // what it does, or why it cannot be had. Too dear is told by the red price
    text(ui.notes[i], why && why != 'Not enough bananas' ? why : hard.on() && (i == 0 ? 'Fills reserve' : i == 2 ? 'Heals and shields' : '') || ITEMS[i].t);
    // the tooltip says what it does, or why it cannot be had
    if (b._why !== why) { b._why = why; b.classList.toggle('no', no); b.setAttribute('aria-disabled', no); b.dataset.tip = why || hard.on() && (i == 0 ? 'Fills your reserve' : i == 2 ? 'Heals you and shields you' : '') || ITEMS[i].d; }
    const on = !!G.input?.pad && i == sel;
    if (b._sel !== on) { b._sel = on; b.classList.toggle('sel', on); }
  });
}
function hint(v) {
  if (!G.ui) return;
  if (v) { if (!G.ui.hint || G.ui.hint === hinted) G.ui.hint = hinted = v; return; }
  if (hinted && G.ui.hint === hinted) G.ui.hint = null;
  hinted = null;
}
const HINT = { key: 'E', text: 'Shop' }, RADIO = { key: 'E', text: 'Radio' };
// a gamepad while it is open: the d-pad picks, use buys, B closes. True if the press was for the shop
export function pad(i) {
  if (!open || G.screen) return false;
  const step = { 14: -1, 15: 1, 12: -4, 13: 4 }[i];
  if (step) sel = (sel + step + ITEMS.length) % ITEMS.length;
  else if (i == 1) show(false);
  else return i == 11;   // no dancing at the counter
  G.audio?.ui?.(i == 1 ? 'back' : 'hover');
  return true;
}
function hands(me) {
  const I = G.input, may = !!me && api.standing(me) && !G.screen && G.phase == 'play';
  const here = may && trading() && near(me), radio = may && !here && secret.near(me);
  if (open && (!here && !(may && trading() && at && Math.hypot(me.p.x - at.x, me.p.z - at.z) < REACH + 2))) show(false);
  hint(here && !open ? HINT : radio ? RADIO : null);
  if (!may || !I) return;
  if (!I.useHit) return;
  if (open) { if (I.pad) buy(me, sel); else show(false); I.useHit = false; }
  else if (here) { show(true); G.audio?.ui?.('press'); I.useHit = false; }
  else if (radio) { secret.use(me); I.useHit = false; }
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
  return { at: at ? pack(at) : null, slots: slots.map(pack), spent: { ...S.spent }, own, team: S.team.slice(), big, traps: S.traps.map(t => [t.k, t.s, t.until, t.by]) };
}
export function restore(s) {
  if (!s || typeof s != 'object') return;
  const int = (x, hi = 1e6) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : 0);
  S = fresh();
  for (const p of G.players.values()) {
    const get = o => (o && Object.hasOwn(o, p.id) ? o[p.id] : null);
    if (get(s.spent) != null) S.spent[p.id] = int(get(s.spent));
    if (Array.isArray(get(s.own))) S.own[p.id] = [0, 1, 2].map(i => int(get(s.own)[i], 999));
    if (get(s.big) != null) S.big[p.id] = int(get(s.big), 999);
  }
  if (Array.isArray(s.team)) S.team = S.team.map((_, i) => int(s.team[i], 999));
  for (const t of Array.isArray(s.traps) ? s.traps.slice(0, 12) : []) if (Array.isArray(t)) S.traps.push({ k: int(t[0], 3), s: int(t[1], 11), until: int(t[2], 2000), by: typeof t[3] == 'string' ? t[3] : null });
  // the places as the host has them, so a trap is drawn where it bites
  const where = unpack(s.at), l = (Array.isArray(s.slots) ? s.slots.slice(0, 12) : []).map(unpack).filter(Boolean);
  if (!where) return;
  unbuild();
  at = where;
  given = l.length ? l : null;
}
export function rename(from, to) {
  for (const k of ['spent', 'own', 'big', 'done']) if (Object.hasOwn(S[k], from)) { S[k][to] = S[k][from]; delete S[k][from]; }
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
  addEventListener('keydown', onKey, true);
}
