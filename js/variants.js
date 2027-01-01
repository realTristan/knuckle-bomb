import * as THREE from 'three';
import { V, arr, pick } from './core.js';
import { KINDS } from './variants/list.js';
import { forMode } from './options.js';

// The modes that are a kind of normal match: picks the module, gives it its kit, teams and messages.
// Each kind is js/variants/<id>.js, its facts are in js/variants/list.js. Which one comes with the rules of the room, see js/options.js.
// G.variant is the module that runs, or null. Everybody else asks G.variants, never the module itself.
let G, X = null, id = '', root = null, want = '', wantData = null, over = false, sortT = 0, told = '', tellT = 0;
// host: how far each one has gone, and where they were, to know who played
const walked = new Map(), was = new Map();
const got = {}, team = new Map(), score = [0, 0], TEAMC = ['#2f8bff', '#ff8a1e'], TEAMN = ['Blue', 'Orange'];
const isPos = a => Array.isArray(a) && a.length == 3 && a.every(x => typeof x == 'number' && isFinite(x));
const facts = k => KINDS[k] || got[k]?.facts || {};
const P = i => G.players.get(i);
const fromHost = from => from === G.me || G.net?.hostId == null || from === G.net.hostId;

async function load(k) {
  if (k && !got[k] && (Object.hasOwn(KINDS, k) || k == 'adventure')) try { got[k] = (await import(`./variants/${k}.js`)).default; } catch (e) { console.warn('variant ' + k, e.message); }
  return !k || !!got[k];
}
// one broken kind must not stop the whole match
let bad = 0;
function call(f, ...a) {
  const m = G.variant;
  if (typeof m?.[f] != 'function') return undefined;
  try { return m[f](...a); } catch (e) { if (bad++ < 8) console.error(id + '.' + f, e); }
}

// ---------- teams ----------
const teamOf = p => { const i = typeof p == 'string' ? p : p?.id; return team.has(i) ? team.get(i) : -1; };
const people = () => [...G.players.values()].filter(p => !p.dummy);
const foe = (a, b) => a !== b && !(X?.sides && teamOf(a) >= 0 && teamOf(a) == teamOf(b));
// host: everybody has a side, people are spread first and bots even it out
function sort() {
  if (!X?.sides) return;
  const l = people(), n = [0, 0], h = [0, 0], put = (p, t) => { team.set(p.id, t); n[t]++; if (!p.bot) h[t]++; };
  for (const i of [...team.keys()]) if (!P(i)) team.delete(i);
  for (const p of l) if (team.has(p.id)) { n[team.get(p.id)]++; if (!p.bot) h[team.get(p.id)]++; }
  for (const p of l) if (!p.bot && !team.has(p.id)) put(p, h[0] != h[1] ? +(h[0] > h[1]) : +(n[0] > n[1]));
  for (const p of l) if (!team.has(p.id)) put(p, +(n[0] > n[1]));
  for (let i = 0; i < 4 && Math.abs(n[0] - n[1]) > 1; i++) {
    const big = +(n[1] > n[0]), b = l.find(p => p.bot && team.get(p.id) == big) || (h[big] > h[1 - big] + 1 ? l.findLast(p => team.get(p.id) == big) : null);
    if (!b) break;
    n[big]--; n[1 - big]++; team.set(b.id, 1 - big);
    if (!b.bot) { h[big]--; h[1 - big]++; }
  }
  const sig = l.map(p => p.id + team.get(p.id)).sort().join();
  // said again now and then: a page that was still starting the round over missed it
  if (sig == told && G.time < tellT) return;
  told = sig;
  tellT = G.time + 3;
  G.send('vteam', { a: l.filter(p => !team.get(p.id)).map(p => p.id).slice(0, 8), b: l.filter(p => team.get(p.id)).map(p => p.id).slice(0, 8) });
  for (const t of [0, 1]) G.send('vpoint', { t, n: score[t] });
}
function onTeam(d, from) {
  if (!X || !fromHost(from)) return;
  const was = new Map(team);
  team.clear();
  for (const i of d.a) team.set(i, 0);
  for (const i of d.b) team.set(i, 1);
  // I only hear now which side I am on, so I start again from there: at the start, or as a late joiner
  let changed = false;
  for (const p of G.players.values()) {
    if (was.get(p.id) == team.get(p.id)) continue;
    changed = true;
    if (G.mine(p) && G.phase == 'play' && (G.time < 4 || !was.has(p.id))) { p.alive = false; G.rules.respawn(p); }
  }
  if (changed) G.local('teams');
}

// ---------- places ----------
let homes = null;
function sidesOf() {
  if (homes) return homes;
  const s = G.world.spawns.map(q => V(q.x, q.y, q.z)), size = k => Math.max(...s.map(q => q[k])) - Math.min(...s.map(q => q[k]));
  const k = size('x') >= size('z') ? 'x' : 'z';
  s.sort((a, b) => a[k] - b[k]);
  const h = Math.max(1, Math.floor(s.length / 2));
  return homes = [s.slice(0, h), s.length > 1 ? s.slice(-h) : s];
}
// the place at the far end of the own half
const side = t => sidesOf()[t ? 1 : 0].at(t ? -1 : 0).clone();
const place = q => V(q.x, G.world.ground(q.x, q.z, (q.y ?? 0) + 1), q.z);
function spot(kind = 'open') {
  const W = G.world, l = kind == 'crate' ? W.crates : W.spawns, out = l.filter(Boolean).map(place).filter(q => isFinite(q.y) && !W.hazard?.(q.x, q.y, q.z, G.time));
  if (!out.length) out.push(...W.spawns.map(q => V(q.x, q.y, q.z)));
  if (kind == 'high') out.sort((a, b) => b.y - a.y);
  if (kind == 'mid') out.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return out;
}
function tower() {
  const W = G.world, B = W.bounds;
  let best = null;
  for (let x = -B.x + 5; x < B.x - 4; x += 2) for (let z = -B.z + 5; z < B.z - 4; z += 2) {
    const y = W.ground(x, z, 60);
    if (isFinite(y) && y < 45 && (!best || y > best.y + .2) && Math.abs(W.ground(x + 1, z, 60) - y) < .6 && Math.abs(W.ground(x, z + 1, 60) - y) < .6) best = V(x, y, z);
  }
  return best || spot('high')[0];
}
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- the kit ----------
const words = d => Object.fromEntries(Object.entries(d).filter(e => e[1] !== undefined));
function kit(k) {
  const f = facts(k), layer = new THREE.Group();
  G.scene.add(layer);
  return {
    G, layer, score, TEAMC, TEAMN, id: k, sides: !!f.teams, facts: f, data: wantData,
    get host() { return G.isHost; },
    // the same number on every page of the room, and another one each match
    seed: G.variants.seed,
    // host to everybody, itself included
    send(name, d = {}) { if (G.isHost) G.send('vx', { w: name, d: words(d) }); },
    // anybody to the host. Names that may be asked stand in asks: [] of the kind
    ask(name, d = {}) { const m = { w: name, d: words(d) }; if (G.isHost) G.local('vq', m); else G.net?.to?.(G.net.hostId, 'vq', m); },
    add(i, n, p = null, why = 'splat') { G.rules.addScore(i, n, why, p); },
    team: teamOf, foe, people, spot, tower, side, rng, place,
    get teams() { const l = people(); return [0, 1].map(t => l.filter(p => teamOf(p) == t)); },
    point(t, n = 1) { if (G.isHost && G.phase == 'play') G.send('vpoint', { t: t ? 1 : 0, n: Math.min(9999, Math.max(0, score[t ? 1 : 0] + n)) }); },
    say(title, sub = '') { G.ui?.banner?.(title, sub); },
    sound(name, p) { G.audio?.play?.(name, !p ? { own: 1 } : p.isVector3 ? { p } : p.id == G.me ? { own: 1 } : { p: p.p || p }); },
    // puts somebody I run somewhere, alive and well
    put(p, at, yaw = p.yaw) { if (!G.mine(p)) return; p.alive = false; G.send('spawn', { id: p.id, p: arr(at), yaw: +(+yaw || 0).toFixed(3) }); },
  };
}

// ---------- what the rules ask ----------
function allow(to, by, d) { return !by || by === to ? true : foe(to, by) && call('allow', to, by, d) !== false; }
// where somebody comes back: false is not yet, undefined as always
function home(p) {
  const o = call('respawn', p);
  if (o === false) return false;
  if (o?.p) return { p: o.p, yaw: +o.yaw || 0 };
  const t = X?.sides ? teamOf(p) : -1;
  if (t < 0) return undefined;
  let best = null, top = -1e9;
  for (const s of sidesOf()[t]) {
    const q = place(s);
    if (!isFinite(q.y) || G.world.hazard?.(q.x, q.y, q.z, G.time) || G.world.solid?.(q.x, q.y + 1.5, q.z) || call('avoid', q)) continue;
    let n = Math.random() * 6;
    for (const e of G.players.values()) if (e.alive && e !== p) n += Math.min(20, e.p.distanceTo(q)) * (foe(p, e) ? 1 : .2);
    if (n > top) { top = n; best = q; }
  }
  // no yaw: js/rules.js turns them to where it is open, not nose first into a wall
  return best ? { p: best } : undefined;
}
// host, each frame: null, or how it ended
function end() {
  if (over) return null;
  const late = G.time >= G.endsAt;
  let o = call('over', late);
  if (!o && late && (!G.variant?.over || G.time > G.endsAt + 5)) o = X.sides ? { team: score[0] == score[1] ? -1 : +(score[1] > score[0]) } : { win: [G.rules.ranks()[0]?.id] };
  if (!o) return null;
  over = true;
  thank();
  const t = o.team === 0 || o.team === 1 ? o.team : -1;
  return { team: t, win: (o.win || people().filter(p => teamOf(p) == t).map(p => p.id)).filter(i => P(i)).slice(0, 8) };
}
function steps() {
  for (const p of G.players.values()) {
    if (p.bot || p.dummy) continue;
    let q = was.get(p.id);
    if (!q) was.set(p.id, q = p.p.clone());
    const d = Math.hypot(p.p.x - q.x, p.p.z - q.z);
    // a jump this long is a spawn, not a walk
    if (p.alive && d < 3) walked.set(p.id, (walked.get(p.id) || 0) + d);
    q.copy(p.p);
  }
}
// win or lose, whoever took part gets a few bananas, and with them the pay for finishing (js/rules.js)
function thank() {
  if (G.time < 40 || id == 'adventure') return;
  for (const p of people()) if (!p.bot && walked.get(p.id) > 60) G.rules.addScore(p.id, 5, 'played');
}
function weapon(p) {
  const w = call('weapon', p);
  if (w == null || p.w === w) return;
  if (w && !G.weapons.defs?.[w]) return;
  if (w) p.load = [w];
  p.w = w; p.power = null;
  if (p.ammo && w) delete p.ammo[w];
}

// ---------- module ----------
function off() {
  if (!X) return;
  call('stop');
  const kill = o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) m?.dispose?.(); };
  X.layer.traverse(o => { if (!o.userData.shared) kill(o); });
  X.layer.removeFromParent(); X.layer.clear();
  G.extra.length = 0;
  root?.remove(); root = null;
  X = null; G.variant = null; id = '';
}
// the kind of the match that starts next. Without a word of somebody: what the room, or my own settings say
// alone it is my own pick, also from the menu, where there is no mode yet
const kindNow = () => want || (G.net?.busy ? G.net.opts : forMode(G.save.data.set, 'match')).kind || '';
// the kinds that are played without a room, such as the missions
async function play(k, data = {}, map) {
  await load(k);
  if (!got[k]) return;
  want = k; wantData = data;
  await G.maps.go('match', map);
}
export function init(g) {
  G = g; G.variant = null;
  G.variants = {
    load, all: () => Promise.all(Object.keys(KINDS).map(load)), has: k => !k || !!got[k], here: () => Object.keys(KINDS).every(k => got[k]), call, play, allow, foe: (a, b) => !X || foe(a, b), team: teamOf, home, end, weapon, TEAMC, TEAMN, score, seed: 1, begin,
    get sides() { return !!X?.sides; }, get id() { return id; }, get name() { return facts(id).name || ''; }, kindNow,
    // scoring of the normal match, with its golden banana, crates and crown
    get normal() { return !G.variant || !!G.variant.plain; },
    get delay() { return G.variant ? G.variant.delay ?? 3 : 2.5; },
    bot: p => call('bot', p),
    // how many take part, when a kind wants less than a full match
    seats: n => G.mode == 'match' ? Math.min(n, facts(kindNow()).bots ?? 99) : n,
    forget() { want = ''; wantData = null; },
    snapshot: () => (X ? { id, team: [...team], score: [...score], s: call('snapshot') ?? null } : null),
    restore(s) {
      if (!X || !s || s.id !== id) return;
      if (Array.isArray(s.team)) onTeam({ a: s.team.filter(e => e?.[1] === 0).map(e => String(e[0])), b: s.team.filter(e => e?.[1] === 1).map(e => String(e[0])) }, G.me);
      for (const t of [0, 1]) if (Number.isInteger(s.score?.[t])) score[t] = s.score[t];
      if (s.s) call('restore', s.s);
    },
  };
  G.on('vteam', onTeam);
  // colour blind settings push the two team colours apart (js/comfort.js)
  G.on('colours', () => G.PAL.team?.forEach((c, t) => { TEAMC[t] = c; }));
  G.on('vpoint', (d, from) => { if (X && fromHost(from)) { score[d.t] = d.n; G.local('points', d); } });
  G.on('vx', (d, from) => { const f = X && fromHost(from) && Object.hasOwn(G.variant.on || {}, d.w) && G.variant.on[d.w]; if (f) try { f.call(G.variant.on, d.d, from); } catch (e) { if (bad++ < 8) console.error(id + ' ' + d.w, e); } });
  G.on('vq', (d, from) => { const f = X && G.isHost && G.phase == 'play' && G.variant.asks?.includes(d.w) && G.variant.on?.[d.w]; if (f) try { f.call(G.variant.on, d.d, from); } catch (e) { if (bad++ < 8) console.error(id + ' ' + d.w, e); } });
  G.on('gone', d => { team.delete(d.id); });
  // a match that turns into a room gives me another id, and my side stays with me
  G.on('renamed', d => { if (team.has(d.from)) { team.set(d.to, team.get(d.from)); team.delete(d.from); } });
  G.on('left', () => { want = ''; wantData = null; });
}
export function reset(g, mode) {
  off();
  team.clear(); walked.clear(); was.clear(); score[0] = score[1] = 0; over = false; homes = null; told = ''; tellT = 0; sortT = 0; bad = 0;
  const k = mode == 'match' ? kindNow() : '';
  if (!k || !got[k]) return;
  // a guest was told by the sync that started this
  if (G.isHost) G.variants.seed = 1 + Math.floor(Math.random() * 1e6);
  id = k; G.variant = got[k]; X = kit(k);
  if (facts(k).time) G.endsAt = facts(k).time;
  G.goal = 150;
  if (G.isHost) sort();
}
// after the rules have made everybody fresh, and before anybody is put somewhere
export function begin() {
  if (!X) return;
  call('start', X);
  root = document.createElement('div');
  root.className = 'vhud v-' + id;
  document.querySelector('.h-top')?.append(root);
  call('hud', root);
}
export function update(g, dt) {
  if (!X || G.mode != 'match') return;
  if (G.phase == 'play') {
    if (G.isHost && (sortT -= dt) < 0) { sortT = .5; sort(); }
    if (G.isHost) steps();
    call('update', dt);
    if (!X) return;
    // a mode without streak items hands none out: the meter stays empty
    const noStreaks = id != 'adventure' && !X.facts.has?.includes('strk');
    for (const p of G.players.values()) if (G.mine(p) && p.alive && !p.dummy) {
      if (noStreaks) p.meter = 0;
      if (G.variant.weapon) weapon(p);
      if (G.variant.move) call('move', p, p.v, dt);
    }
  }
  call('draw', dt);
}
