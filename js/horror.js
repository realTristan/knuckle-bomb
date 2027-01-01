// Horror: one player is the monster and has a saw, all others run and hide until the time is up. Somebody else every round.
// Here are the rounds, the roles and the rules. What it looks like: horror/look.js, on the screen: horror/hud.js, computer players:
// horror/bots.js, sounds: horror/sound.js.
// Everybody keeps the whole state in D, so anybody can go on as the host. The host alone says what counts (hround, hhit, hend,
// hitem, hdo). What a player does (hswing, huse, hshot) is said by its owner, and the host looks at it again before it counts.
// Guns turn up now and then. With one a runner can hurt the monster, and with enough of them bring it down.
import { V, arr, clamp, rng } from './core.js';
import * as look from './horror/look.js';
import * as hud from './horror/hud.js';
import * as bots from './horror/bots.js';
import * as fear from './horror/fear.js';

const REVEAL = 5, HUNT = 120, END = 4.5, MOST = 8, LEAST = 3;
const LIVES = 2, SAFE = 1.1;                 // cuts somebody can take, and how long nobody can cut them again
const BLIND = 2, SLIP = 1.3, MARK = 4, BAG = 2, BACK = 25, NEAR = 1.7;
const WAIT = { bat: 1, peel: .6, lunge: 5, boo: 10, smash: .3, lamp: .3 };
const PAYS = { alive: 2, win: 5, catch: 6, all: 10, boo: 1, hit: 1, last: 6 }, PAYDAY = 10;
const PACE = 1.22, DASH = [27, .6];           // the monster outruns everybody in the open: how much faster, and its lunge: speed, seconds
const SAW = 'chainsaw', WINS = ['monster', 'runners', 'left', 'slain'];
// the guns: shots, and the most one shot can do to the monster
const GUNS = { shotgun: [4, 100], rpg: [2, 90], sniper: [3, 120], minigun: [45, 12], handcannon: [3, 77], crossbow: [3, 80], railgun: [1, 120] };
const FIRST = [8, 22, 38], AGAIN = 28;        // seconds into the hunt the guns turn up, and how long after one is taken the next one does
const TOSS = .25, HAD = 4;                    // an empty gun is thrown away, and what it fired still counts for a while
const HP = [120, 32], SORE = .6, TELL = .1, FAR = 170;  // health of the monster: base and for each runner. Slowed after a hit. Seconds between reports, farthest shot

let G, D = null;
const num = (x, d = 0) => (typeof x == 'number' && isFinite(x) ? x : d);
const on = () => !!D && G.mode == 'horror';
const P = id => G.players.get(id);
const people = () => [...G.players.values()].filter(p => !p.dummy);
const fromHost = from => from === G.me || G.net?.hostId == null || G.net.rules(from);
const fromOwner = (p, from) => from === G.me || p.owner === from;
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const sound = (n, o) => G.audio?.play?.('horror_' + n, o);
const near = p => (p.id === G.me ? { own: true } : { p: p.p });

function fresh() {
  return {
    n: 0, of: LEAST, phase: 'wait', monster: null, seed: 0, at: 0, ids: [], win: null, endT: 0, waitT: 0, done: false,
    ...round(),
  };
}
// what starts again with every round. free: when somebody was caught, hid: who sits still in a hiding place
const round = () => ({ off: {}, hits: {}, safe: {}, free: {}, bag: {}, used: {}, burst: {}, hid: {}, still: {}, peels: [], items: [], spots: {}, blind: 0, mark: 0, dash: 0, paid: 0, close: 99,
  ground: [], gun: {}, had: {}, pend: {}, sent: {}, paidHit: {}, last: null, hp: HP[0], hpMax: HP[0], sore: 0, growl: 0 });

// monster, runner, or ghost: caught, or came in the middle of a round
const role = id => (id === D.monster ? 'monster' : D.ids.includes(id) && !(id in D.free) ? 'runner' : 'ghost');
const runners = () => people().filter(p => role(p.id) == 'runner');
const saved = id => (D.safe[id] || 0) > G.time;

// ---------- places, worked out from the seed, so they are the same on every screen ----------
function stand(s) {
  const y = G.world.ground?.(s.x, s.z, s.y + 1);
  return V(s.x, isFinite(y) ? y : s.y, s.z);
}
function shuffle(l, r) {
  for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
function places() {
  const W = G.world, r = rng(D.seed), all = W.spawns?.length ? W.spawns : [V(0, 0, 12), V(0, 0, -12)], l = W.map?.lairs?.length ? W.map.lairs : all;
  const lair = l[r() * l.length | 0], far = shuffle([...all].sort((a, b) => flat(b, lair) - flat(a, lair)).slice(0, Math.max(3, Math.ceil(all.length * .6))), r);
  let i = 0;
  for (const id of [...D.ids].sort()) {
    const s = id === D.monster ? lair : far[i % far.length], again = id === D.monster ? 0 : Math.floor(i / far.length), a = i * 2.4;
    if (id !== D.monster) i++;
    const p = stand(again ? V(s.x + Math.cos(a) * 1.4, s.y, s.z + Math.sin(a) * 1.4) : s);
    D.spots[id] = { p: arr(p), yaw: s.yaw ?? Math.atan2(s.x, s.z) };
  }
}
// batteries and peels lie where the map says, or where crates, power ups and players come down on maps that say nothing
function things() {
  const W = G.world, r = rng(D.seed + 7), own = W.map?.things, l = [];
  for (const s of own?.length ? own : [...W.crates || [], ...W.spots?.power || [], ...W.spawns || []]) {
    const p = stand(s);
    if (W.hazard?.(p.x, p.y, p.z) || p.y - (W.map?.deep || -9) < 0 || l.some(q => flat(q, p) < 5)) continue;
    l.push(p);
  }
  shuffle(l, r);
  D.items = l.slice(0, 12).map((p, i) => ({ p, k: i % 2 ? 'peel' : 'bat', back: 0 }));
  D.ground = l.length >= 18 ? l.slice(12) : l;
  if (l.length) for (const s of FIRST) {
    const q = { k: 'gun', t: 0, back: D.at + s, up: false };
    place(q, D.items.length);
    D.items.push(q);
  }
}
// which gun it is and where it lies the t-th time it turns up: the same on every page, and never twice in a row in one place
function place(q, i) {
  const own = D.ground.filter((p, j) => j % 3 == i % 3), l = own.length ? own : D.ground, names = Object.keys(GUNS);
  let at = 0;
  for (let t = 0; t <= q.t; t++) {
    const r = rng(D.seed + i + t * 977), skip = t ? 1 : 0;
    q.w = names[r() * names.length | 0];
    at = (at + skip + (r() * (l.length - skip) | 0)) % l.length;
  }
  q.p = l[at];
  q.n = GUNS[q.w][0];
}
function settle(p) {
  const s = D?.spots[p.id];
  if (p.net) { p.net.buf.length = 0; if (p.net.track) p.net.track.ok = null; }
  if (s) return G.local('spawn', { id: p.id, ...s });
  const l = G.world?.spawns || [], q = l.length ? stand(l[Math.random() * l.length | 0]) : V(0, 0, 8);
  G.local('spawn', { id: p.id, p: arr(q), yaw: Math.atan2(q.x, q.z) });
}
// out of the world: back to where the round began, a little dizzy. Falling catches nobody
function putBack(p) {
  const s = D.spots[p.id]?.p || arr(stand(G.world.spawns[0]));
  if (p.id === G.me) G.player.teleport(V(...s), p.yaw); else { p.p.fromArray(s); p.v.set(0, 0, 0); }
  p.stun = 1;
}

// ---------- rounds ----------
// Anybody, player or bot, but not the same one twice in a row
function nextMonster() {
  const all = people(), l = all.filter(p => p.id !== D.monster), from = l.length ? l : all;
  return from[Math.random() * from.length | 0];
}
function next() {
  const m = nextMonster();
  if (!m) return;
  const of = D.n ? D.of + (D.win == 'left' ? 1 : 0) : clamp(people().filter(p => !p.bot).length, LEAST, MOST);
  G.send('hround', { n: D.n + 1, of: Math.min(of, 12), seed: Math.random() * 2e9 | 0, m: m.id, at: +(G.time + REVEAL).toFixed(3), ids: people().map(p => p.id).slice(0, 8) });
}
function begin(d, late) {
  Object.assign(D, { n: d.n, of: d.of, phase: 'reveal', monster: d.m, seed: d.seed | 0, at: clamp(num(d.at), G.time - HUNT, G.time + REVEAL + 1), ids: [...d.ids], win: null, endT: 0, ...round() });
  G.endsAt = D.at + HUNT;
  G.slow = 1;
  const W = G.world, gone = late && W.state?.();
  W.rebuild?.(D.n);
  if (gone) W.setState(gone);
  G.weapons?.clear?.();
  D.hp = D.hpMax = HP[0] + HP[1] * (d.ids.length - 1);
  places();
  things();
  for (const p of people()) {
    p.st = {};
    D.bag[p.id] = { bat: role(p.id) == 'runner' ? 1 : 0, peel: 0 };
    dress(p);
    if (role(p.id) == 'ghost') p.alive = false;
    else if (!late || G.mine(p)) settle(p);
  }
  look.round();
  fear.round();
  hud.round();
  sound('reveal', { own: true });
}
function onRound(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n <= D.n || !P(d.m)) return;
  begin(d);
}
function onEnd(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n !== D.n || D.phase == 'end' || D.phase == 'wait') return;
  Object.assign(D, { phase: 'end', win: WINS.includes(d.win) ? d.win : 'left', endT: d.win == 'left' ? 2 : END });
  const out = D.win == 'runners' || D.win == 'slain';
  if (D.win == 'slain') fell();
  // the clock of the last round is the clock of the match
  if (D.n >= D.of) G.endsAt = Math.min(G.endsAt, G.time);
  G.slowmo(.4, 1);
  hud.ended();
  sound(D.win == 'monster' ? 'growl' : 'free', { own: true, vol: 1 });
  if (out) for (const p of runners()) G.fx?.confetti?.(p.p.clone().setY(p.p.y + 2), 24);
  if (!rules()) return;
  if (out) for (const p of runners()) pay(p.id, 'win');
  if (D.win == 'slain' && D.last) pay(D.last, 'last');
  if (D.win == 'monster') pay(D.monster, 'all');
}
const pay = (id, why) => G.rules.addScore(id, PAYS[why], why);
// shot down: it falls like anybody else, and stays down until the next round
function fell() {
  const m = P(D.monster), k = P(D.last);
  D.hp = 0;
  if (!m?.alive) return;
  m.harm = {};                                   // no pay for helping, the whole team gets the win
  G.local('die', { id: m.id, by: k?.id ?? null, w: gunOf(D.last)?.w ?? null, head: false, p: arr(m.p), dir: k ? arr(V().subVectors(m.p, k.p).setY(0).normalize()) : null, f: 14 });
}

// ---------- guns ----------
// the gun somebody has, or threw away a moment ago
const gunOf = id => D.gun[id] || (D.had[id] && G.time - D.had[id].end < HAD ? D.had[id] : null);
const armed = (id, w) => on() && (D.gun[id]?.w === w || D.had[id]?.w === w && G.time - D.had[id].end < HAD);
function drop(id) {
  const g = D.gun[id];
  if (!g) return;
  g.end = G.time;
  D.had[id] = g;
  delete D.gun[id];
  if (P(id)) dress(P(id));
}
// every page counts the shots along, so all agree when it is empty. Fast guns tell several at once
function onFired(d) {
  const g = on() && D.gun[d.id];
  if (g && d.w === g.w && typeof d.x != 'string') g.n = Math.max(0, g.n - (G.weapons?.defs[d.w].batch ? clamp(d.x | 0, 1, 4) : 1));
}
// harm done by my own players, said a few times a second at most
function report() {
  for (const id in D.pend) {
    if (G.time < (D.sent[id] || 0)) continue;
    const p = P(id), dmg = +D.pend[id].toFixed(1);
    delete D.pend[id];
    D.sent[id] = G.time + TELL;
    if (p) G.send('hshot', { id, dmg, p: arr(p.p) });
  }
}
function onShot(d, from) {
  const p = P(d.id), m = P(D?.monster), g = p && D && gunOf(p.id);
  if (!on() || !rules() || D.phase != 'hunt' || !g || !m?.alive || p === m || !fromOwner(p, from) || m.p.distanceTo(p.p) > FAR) return;
  // one pickup never does more than all its shots could
  const dmg = Math.min(d.dmg, GUNS[g.w][0] * GUNS[g.w][1] - g.dmg);
  if (!(dmg > 0)) return;
  const hp = Math.max(0, +(D.hp - dmg).toFixed(1));
  G.send('hdo', { k: 'hurt', id: m.id, by: p.id, hp });
  if (!hp) G.send('hend', { n: D.n, win: 'slain' });
}
function guns() {
  if (D.phase == 'hunt') for (const q of D.items) if (q.k == 'gun' && !q.up && G.time >= q.back) { q.up = true; sound('gun', { p: q.p }); }
  for (const id in D.gun) { const g = D.gun[id]; if (g.n <= 0 && G.time >= (g.toss ??= G.time + TOSS)) drop(id); }
  report();
}

// ---------- the saw ----------
const open = id => on() && D.phase == 'hunt' && role(id) == 'runner' && !!P(id)?.alive && !saved(id);
// Every hit in the game comes through here instead (js/rules.js). Only the saw of the monster and the guns against it count,
// nothing else hurts or pushes anybody
function hit(t, dmg, o) {
  if (o.w == 'fall') { if (G.mine(t)) putBack(t); return; }
  const by = o.by?.id ?? o.by;
  if (t.id === D.monster) return shotAt(by, dmg);
  if (o.w != SAW || by !== D.monster || !G.mine(P(by)) || !open(t.id) || D.blind > G.time || G.time < (D.used.swing || 0)) return;
  D.used.swing = G.time + .2;
  G.send('hswing', { id: by, to: t.id });
}
function shotAt(by, dmg) {
  const p = P(by);
  if (D.phase != 'hunt' || !(dmg > 0) || !p || !G.mine(p) || !gunOf(by)) return;
  D.pend[by] = Math.min(400, (D.pend[by] || 0) + dmg);
  report();
}
function onSwing(d, from) {
  const m = P(d.id), t = P(d.to);
  if (!on() || !rules() || !m || !t || d.id !== D.monster || !fromOwner(m, from) || !open(t.id) || D.blind > G.time || m.p.distanceTo(t.p) > 7) return;
  const v = V().subVectors(t.p, m.p).setY(0).normalize();
  G.send('hhit', { id: t.id, left: Math.max(0, LIVES - 1 - (D.hits[t.id] || 0)), p: arr(t.p), d: arr(v) });
}
function onHit(d, from) {
  const t = P(d.id), m = P(D?.monster);
  if (!on() || !fromHost(from) || !t || role(t.id) != 'runner' || D.phase == 'reveal') return;
  const w = { id: t.id, by: D.monster, head: false, p: d.p, w: SAW };
  D.hits[t.id] = LIVES - d.left;
  D.safe[t.id] = G.time + SAFE;
  if (d.left > 0) {
    D.burst[t.id] = G.time + 2.4;
    G.local('hurt', { ...w, dmg: 50, hp: 50 });
    if (G.mine(t)) push(t, V(d.d[0] * 9, 5, d.d[2] * 9));
    return;
  }
  D.free[t.id] = G.time;
  drop(t.id);
  G.local('die', { ...w, dir: d.d, f: 14 });
  if (t.id === G.me || m?.id === G.me) sound('fright', { own: true, vol: t.id === G.me ? 1 : .5 });
  if (t.id === G.me) hud.fright();
  if (rules()) pay(D.monster, 'catch');
}
function push(p, v) { if (p.id === G.me) G.player.knock(v); else { p.v.add(v); if (v.y > 2) p.ground = false; } }

// ---------- what hands can do: flash, peel, lunge, boo, and the saw through a wall ----------
// slack: the host forgives a clock that is a little off
function able(id, k, slack = 0) {
  if (!on() || D.phase != 'hunt' || G.phase != 'play' || G.time + slack < (D.used[id + k] || 0)) return false;
  const r = role(id), b = D.bag[id];
  if (k == 'bat' || k == 'peel') return r == 'runner' && b?.[k] > 0;
  if (k == 'lamp') return r == 'runner';
  if (k == 'boo') return r == 'ghost';
  return r == 'monster' && (k == 'smash' || D.blind < G.time);
}
// called for my own players. d: where they look
function use(p, k, d, at = p.p) {
  if (!able(p.id, k)) return false;
  const o = { id: p.id, k, p: arr(at) };
  if (d) o.d = arr(d);
  if (k == 'smash') o.s = Math.random() * 1e6 | 0;
  G.send('huse', o);
  if (k == 'lunge') {
    const v = V(d.x, 0, d.z).normalize().multiplyScalar(DASH[0]);
    v.y = clamp(d.y * 11, 0, 8) + 5;
    p.v.set(0, 0, 0);
    push(p, v);
  }
  return true;
}
const eye = p => V(p.p.x, p.p.y + p.eye, p.p.z);
function clear(a, b) {
  const d = V().subVectors(b, a), l = d.length();
  return l < 1 || !G.world.ray(a, d.multiplyScalar(1 / l), l - .5);
}
function onUse(d, from) {
  const p = P(d.id), m = P(D?.monster);
  if (!p || !fromOwner(p, from) || !able(p.id, d.k, .5)) return;
  const at = V(...d.p), dir = V(...d.d || [0, 0, 0]).normalize();
  D.used[p.id + d.k] = G.time + WAIT[d.k];
  if (d.k == 'lamp') {
    // dark, and hard to see
    D.off[p.id] = !D.off[p.id];
    if (p.id === G.me) G.audio?.ui?.('press');
  } else if (d.k == 'bat') {
    D.bag[p.id].bat--;
    look.flash(p, dir);
    sound('flash', near(p));
    if (!rules() || !m?.alive) return;
    const a = eye(p), b = V(m.p.x, m.p.y + 1.6, m.p.z), to = b.clone().sub(a), l = to.length();
    // not twice in a row, or a few friends could keep it blind for good
    if (G.time > D.blind + 4 && l < 16 && (l < 2.5 || to.dot(dir) / l > .8) && clear(a, b)) G.send('hdo', { k: 'blind', id: m.id, by: p.id });
  } else if (d.k == 'peel') {
    D.bag[p.id].peel--;
    at.y = G.world.float(at.x, at.z, at.y + .6);
    D.peels.push({ p: at, t: G.time });
    if (D.peels.length > MOST) D.peels.shift();
    sound('drop', { p: at });
  } else if (d.k == 'lunge') {
    D.dash = G.time + DASH[1];
    sound('lunge', near(p));
  } else if (d.k == 'smash') {
    if (at.distanceTo(p.p) > 6) return;
    if (G.world.blast(at, 1.7, d.s | 0)) { G.audio?.play?.('chainsaw_wall', { p: at }); if (p.id === G.me) G.fx?.shake?.(.16); }
  } else {
    look.boo(p.p);
    sound('boo', near(p));
    if (!rules() || !m?.alive) return;
    const l = m.p.distanceTo(p.p);
    if (l > 26) return;
    G.send('hdo', { k: l < 7 ? 'boo' : 'mark', id: m.id, by: p.id });
    pay(p.id, 'boo');
  }
}
// what the host saw happen to the monster
function onDo(d, from) {
  const m = P(d.id);
  if (!on() || !fromHost(from) || !m || d.id !== D.monster || D.phase != 'hunt') return;
  if (d.k == 'mark') { D.mark = G.time + MARK; return; }
  if (d.k == 'hurt') return hurt(m, d);
  if (d.k == 'blind') {
    D.blind = G.time + BLIND;
    sound('dazed', near(m));
    if (G.mine(m)) m.v.multiplyScalar(.2);
  } else if (d.k == 'boo') {
    D.mark = G.time + MARK;
    sound('growl', near(m));
    if (G.mine(m)) { push(m, V(0, 9, 0)); m.stun = .5; }
    if (m.id === G.me) G.fx?.shake?.(.4);
  } else {
    let best = -1, l = 4;
    D.peels.forEach((q, i) => { const e = q.p.distanceTo(m.p); if (e < l) { l = e; best = i; } });
    if (best >= 0) D.peels.splice(best, 1);
    sound('slip', near(m));
    look.slip(m);
    if (G.mine(m)) { const h = Math.max(6, Math.hypot(m.v.x, m.v.z)), f = V(m.v.x, 0, m.v.z).normalize(); m.v.set(0, 0, 0); push(m, f.multiplyScalar(h).setY(6)); m.stun = SLIP; }
    if (m.id === G.me) { G.fx?.shake?.(.5); G.player.view.recoil = .5; }
  }
}
// a shot that hit it. Its own bar, in hundredths, is what hurt() of everybody shows
function hurt(m, d) {
  const dmg = D.hp - d.hp, g = gunOf(d.by);
  if (!(dmg > 0)) return;
  D.hp = d.hp;
  D.last = d.by;
  D.sore = G.time + SORE;
  if (g) g.dmg += dmg;
  G.local('hurt', { id: m.id, by: d.by, dmg, head: false, hp: 100 * D.hp / D.hpMax, p: arr(m.p), w: g?.w ?? null, s: 0 });
  if (G.time > D.growl) { D.growl = G.time + 1; sound('growl', near(m)); }
  if (rules() && G.time > (D.paidHit[d.by] || 0)) { D.paidHit[d.by] = G.time + 1; pay(d.by, 'hit'); }
}
function onItem(d, from) {
  const q = D?.items[d.i], p = P(d.id);
  if (!on() || !fromHost(from) || d.n !== D.n || !q || !p) return;
  const heard = p.id === G.me ? { own: true } : { p: q.p, vol: .5 };
  if (q.k == 'gun') {
    drop(p.id);
    D.gun[p.id] = { w: q.w, n: q.n, dmg: 0 };
    dress(p);
    sound('pick', heard);
    q.t++;
    place(q, d.i);
    q.back = G.time + AGAIN;
    q.up = false;
    return;
  }
  q.back = G.time + BACK;
  const b = D.bag[p.id] ||= { bat: 0, peel: 0 };
  b[q.k] = Math.min(BAG, b[q.k] + 1);
  sound('pick', heard);
}

// ---------- the host watches ----------
function judge() {
  const m = P(D.monster), l = runners(), t = G.time;
  if (!m) return G.send('hend', { n: D.n, win: 'left' });
  if (D.phase != 'hunt') return;
  if (!l.length) return G.send('hend', { n: D.n, win: Object.keys(D.free).length ? 'monster' : 'left' });
  if (t >= D.at + HUNT) return G.send('hend', { n: D.n, win: 'runners' });
  for (const p of l) D.items.forEach((q, i) => {
    const free = q.k == 'gun' ? !D.gun[p.id] : (D.bag[p.id]?.[q.k] ?? BAG) < BAG;
    if (t > q.back && p.alive && free && flat(q.p, p.p) < NEAR && Math.abs(q.p.y - p.p.y) < 2.2) G.send('hitem', { n: D.n, i, id: p.id });
  });
  if (m.stun <= 0) for (const q of D.peels) if (t - q.t > .5 && flat(q.p, m.p) < 1.1 && Math.abs(q.p.y - m.p.y) < .9) return G.send('hdo', { k: 'slip', id: m.id });
}

// ---------- my own hands ----------
const was = { alt: false, fire: false }, aimV = V(), walk = V();
function dress(p) {
  const g = D.gun[p.id], w = D.phase == 'wait' ? null : p.id === D.monster ? SAW : g?.w ?? null;
  if (p.w === w) return;
  p.w = w; p.load = w ? [w] : []; p.power = null;
  if (g && w) p.ammo[w] = g.n;
}
const lookOf = p => { const k = Math.cos(p.pitch); return aimV.set(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k); };
// Called by js/player.js before it looks at the keys. True: a ghost flies, and the camera is done
function control(raw) {
  const I = G.input, p = G.self();
  if (!on() || !I || !p) return false;
  const play = G.canPlay(), alt = I.alt && !was.alt && play, fire = I.fire && !was.fire && play, r = D.phase == 'wait' ? '' : role(p.id);
  was.alt = I.alt; was.fire = I.fire;
  // nobody zooms here, that button does something else
  if (I.alt) { I.alt = false; I.unzoom?.(); }
  if (p.alive) {
    if (r == 'monster') {
      if (alt) use(p, 'lunge', lookOf(p));
      if (D.blind > G.time || D.phase != 'hunt') I.fire = false;
      else if (I.fire) saw(p);
      if (I.fwd > 0 && play) bump(p, -Math.sin(p.yaw), -Math.cos(p.yaw));
    } else if (r) {
      // with a gun the button is the trigger, as everywhere
      const gun = !!D.gun[p.id];
      // a torch that is away comes out first
      if (I.powerHit || fire && !gun && D.off[p.id]) use(p, 'lamp');
      else if (fire && !gun) use(p, 'bat', lookOf(p));
      if (alt) use(p, 'peel', null, walk.set(p.p.x + Math.sin(p.yaw) * .9, p.p.y, p.p.z + Math.cos(p.yaw) * .9));
      if (!gun || D.phase == 'reveal') I.fire = false;
    }
    return false;
  }
  if (r != 'ghost' || G.time - (D.free[p.id] ?? -9) < 2) return false;
  if (fire || alt) use(p, 'boo');
  fly(p, I, raw, play);
  return true;
}
// a wall in front of the saw does not stay there for long
function saw(p) {
  if (!able(p.id, 'smash')) return;
  const h = G.world.ray(eye(p), lookOf(p), 3);
  if (h?.kind == 'block') use(p, 'smash', null, h.p);
}
// a thin wall or a door does not even need the saw: it runs right through. Thick ones have to be cut
function bump(p, x, z) {
  if (!able(p.id, 'smash') || D.phase != 'hunt') return;
  for (const y of [.7, 2]) {
    const h = G.world.ray(V(p.p.x, p.p.y + y, p.p.z), V(x, 0, z), 1.5);
    if (h?.kind == 'block' && (D.dash > G.time || !G.world.solid(h.p.x + x * 1.7, h.p.y, h.p.z + z * 1.7))) return void use(p, 'smash', null, h.p);
  }
}
function fly(p, I, raw, play) {
  const cam = G.cam, k = Math.cos(p.pitch), s = Math.sin(p.yaw), c = Math.cos(p.yaw), f = play ? I.fwd : 0, r = play ? I.strafe : 0;
  p.yaw = Math.atan2(Math.sin(p.yaw - I.lookX), Math.cos(p.yaw - I.lookX));
  p.pitch = clamp(p.pitch + I.lookY, -1.5, 1.5);
  walk.set(-s * k * f + c * r, Math.sin(p.pitch) * f + (play ? (I.jump ? 1 : 0) - (I.slide ? 1 : 0) : 0), -c * k * f - s * r).clampLength(0, 1).multiplyScalar(13);
  p.v.lerp(walk, 1 - Math.exp(-4 * raw));
  drift(p, raw);
  cam.position.set(p.p.x, p.p.y + p.eye + Math.sin(G.time * 2) * .1, p.p.z);
  cam.rotation.set(p.pitch, p.yaw, -r * .05 + Math.sin(G.time * 1.3) * .015, 'YXZ');
  G.fx?.camera?.(cam);
}
// through walls, but not out of the map
function drift(p, dt) {
  const B = G.world.bounds;
  p.p.addScaledVector(p.v, dt);
  p.p.set(clamp(p.p.x, -B.x, B.x), clamp(p.p.y, -1, 30), clamp(p.p.z, -B.z, B.z));
  p.ground = p.jet = false;
  p.move = 'air';
}

// ---------- every frame ----------
function roles(dt) {
  const t = G.time, m = P(D.monster);
  D.close = 99;
  for (const p of people()) {
    const r = D.phase == 'wait' ? 'runner' : role(p.id);
    dress(p);
    if (r == 'ghost') { p.alive = false; delete D.hid[p.id]; continue; }
    if (r == 'monster' && D.win == 'slain') { p.alive = false; continue; }
    if (!p.alive && D.phase != 'wait') { if (G.mine(p)) settle(p); else p.alive = true; }
    const beast = r == 'monster' && D.phase != 'wait';
    p.loom = beast ? 1.32 : 1;                                   // how big it is drawn. The body stays the same, so it fits where others fit
    p.pace = beast ? (D.sore > t ? 1 : PACE) : (D.burst[p.id] || 0) > t ? 1.38 : 1;
    p.tank = beast ? 1 : .5;
    if (beast) {
      // whoever is in the way of a lunge gets the saw
      if (D.dash > t && G.mine(p)) for (const q of runners()) if (q.p.distanceTo(p.p) < 2.5) hit(q, 1, { w: SAW, by: p.id });
      continue;
    }
    // somebody who does not move in a bush is not there
    const in_ = (G.world.map?.hides || []).some(h => flat(h.p, p.p) < h.r && Math.abs(h.p.y - p.p.y) < 2);
    D.still[p.id] = in_ && Math.hypot(p.v.x, p.v.y, p.v.z) < 1.6 ? (D.still[p.id] || 0) + dt : 0;
    if (D.still[p.id] > .5) D.hid[p.id] = true; else delete D.hid[p.id];
    if (m && p.id === G.me) D.close = m.p.distanceTo(p.p);
  }
}
export function update(g, dt) {
  if (!on()) return;
  const raw = dt > 0 ? G.raw || dt : 0;
  if (G.phase == 'play') {
    if (D.phase == 'reveal' && G.time >= D.at) { D.phase = 'hunt'; hud.hunt(); }
    roles(dt);
    if (D.phase == 'wait') {
      // others need a moment to get here
      D.waitT += raw;
      if (rules() && people().length > 1 && D.waitT > (G.online ? 1.5 : .2)) next();
    } else if (D.phase == 'end') {
      if ((D.endT -= raw) <= 0) { if (D.n >= D.of) D.done = true; else if (rules()) next(); }
    } else if (rules()) judge();
    guns();
    // everybody counts along, so that the next host does not pay twice
    const day = Math.floor((G.time - D.at) / PAYDAY);
    if (D.phase == 'hunt' && day > D.paid) { D.paid = day; if (rules()) for (const p of runners()) pay(p.id, 'alive'); }
    bots.ghosts(dt);
  }
  if (G.phase == 'play') fear.update(G.raw || 0);
  look.update(dt);
  hud.update(G.raw || 0);
}

// ---------- late joiners ----------
function snapshot() {
  if (!on()) return null;
  const { n, of, phase, monster, seed, at, ids, win, endT, hits, free, bag, paid } = D;
  return { n, of, phase, monster, seed, at, ids: [...ids], win, endT, off: { ...D.off }, hits: { ...hits }, free: { ...free }, bag: structuredClone(bag), paid, hp: D.hp, gun: structuredClone(D.gun), turns: D.items.map(q => q.t || 0), away: D.items.map(q => Math.max(0, +(q.back - G.time).toFixed(1))), peels: D.peels.map(q => arr(q.p)) };
}
function restore(s) {
  if (!on() || !s || typeof s != 'object' || !Number.isInteger(s.n) || s.n < 1 || s.n < D.n || !P(s.monster) || !Array.isArray(s.ids)) return;
  if (s.n > D.n) begin({ n: s.n, of: clamp(s.of | 0, 1, 12), m: s.monster, seed: num(s.seed), at: num(s.at), ids: s.ids.slice(0, 8) }, true);
  D.at = clamp(num(s.at), G.time - HUNT - 9, G.time + REVEAL + 1);
  G.endsAt = D.at + HUNT;
  D.paid = clamp(num(s.paid) | 0, 0, 12);
  for (const p of people()) {
    const o = k => (s[k] && Object.hasOwn(s[k], p.id) ? s[k][p.id] : null), b = o('bag');
    D.hits[p.id] = clamp(num(o('hits')) | 0, 0, LIVES);
    D.off[p.id] = o('off') === true;
    if (o('free') != null) D.free[p.id] = num(o('free'));
    D.bag[p.id] = { bat: clamp(num(b?.bat) | 0, 0, BAG), peel: clamp(num(b?.peel) | 0, 0, BAG) };
  }
  D.items.forEach((q, i) => {
    const gun = q.k == 'gun';
    if (gun) { q.t = clamp(num(s.turns?.[i]) | 0, 0, 30); place(q, i); }
    q.back = G.time + clamp(num(s.away?.[i]), 0, gun ? HUNT : BACK);
    if (gun) q.up = G.time >= q.back;
  });
  D.gun = {};
  for (const p of people()) {
    const g = s.gun && Object.hasOwn(s.gun, p.id) ? s.gun[p.id] : null;
    if (g && Object.hasOwn(GUNS, g.w)) D.gun[p.id] = { w: g.w, n: clamp(num(g.n) | 0, 0, GUNS[g.w][0]), dmg: clamp(num(g.dmg), 0, GUNS[g.w][0] * GUNS[g.w][1]) };
  }
  D.hp = clamp(num(s.hp, D.hpMax), 0, D.hpMax);
  if (P(D.monster)) P(D.monster).hp = 100 * D.hp / D.hpMax;
  D.peels = (Array.isArray(s.peels) ? s.peels : []).slice(0, MOST).filter(q => Array.isArray(q) && q.length == 3 && q.every(x => isFinite(x))).map(q => ({ p: V(...q), t: G.time }));
  if (s.phase == 'end') Object.assign(D, { phase: 'end', win: WINS.includes(s.win) ? s.win : 'left', endT: END });
  else if (G.time >= D.at) D.phase = 'hunt';
}

// ---------- module ----------
export function init(g) {
  G = g;
  look.init(G); hud.init(G); bots.init(G); fear.init(G);
  G.horror = {
    get on() { return on(); }, get s() { return D; }, get done() { return !!D?.done; },
    get left() { return D?.phase == 'wait' ? HUNT : D?.phase == 'end' ? 0 : clamp(D.at + HUNT - G.time, 0, HUNT); },
    role, runners, hit, armed, settle, control, use, able, drift, bump, saw, snapshot, restore, WAIT,
    // nobody moves before the hunt begins, if it is the monster
    frozen: p => on() && D.phase == 'reveal' && p.id === D.monster,
    // how far away a name can be read: a hidden runner or the monster never gives itself away
    tag: p => (D.phase == 'wait' || D.hid[p.id] || p.id === D.monster ? 0 : role(G.me) == 'ghost' ? 30 : role(G.me) == 'monster' ? 9 : 14),
    think: bots.think, act: bots.act,
    after: hud.after,
    // js/rules.js calls this before anybody is put anywhere
    clear() { D = G.mode == 'horror' ? fresh() : null; },
  };
  for (const [t, f] of Object.entries({ hround: onRound, hend: onEnd, hswing: onSwing, hhit: onHit, huse: onUse, hdo: onDo, hitem: onItem, hshot: onShot, shot: onFired })) G.on(t, f);
  G.on('renamed', ({ from, to }) => {
    if (!D) return;
    D.ids = D.ids.map(id => (id === from ? to : id));
    if (D.monster === from) D.monster = to;
    if (D.last === from) D.last = to;
    for (const k of ['hits', 'safe', 'free', 'bag', 'burst', 'hid', 'still', 'spots', 'gun', 'had', 'pend', 'sent', 'paidHit']) if (from in D[k]) { D[k][to] = D[k][from]; delete D[k][from]; }
  });
}
export function reset(g, mode) {
  was.alt = was.fire = true;
  if (mode == 'horror') for (const w of [SAW, ...Object.keys(GUNS)]) G.assets?.want?.(w);
  look.reset(mode);
  hud.reset();
  bots.reset();
}
