// Zombies: everybody holds out together against waves that get bigger. Here are the waves, going down and getting up,
// what hurts whom, and the network. Walking and attacking: zombies/brain.js, drawing: zombies/look.js, on the screen:
// zombies/hud.js. What computer friends want: js/bots.js.
// Everybody keeps the whole state in D, so anybody can go on as the host. The host alone runs the zombies and says what
// counts. A client says what it hit (zhit), and the host takes it from there.
import { V, arr, clamp, pick, WEAPONS } from './core.ts';
import type { Zombie, ZombieHit } from './types/zombies.ts';
import { specials } from './guns/index.ts';
import { KINDS, IDS, ACTS } from './zombies/kinds.ts';
import * as brain from './zombies/brain.ts';
import * as look from './zombies/look.ts';
import * as hud from './zombies/hud.ts';
import * as bosses from './zombies/bosses.ts';
import * as shop from './zombies/shop.ts';
import * as hard from './zombies/hardcore.ts';
import * as secret from './zombies/secret.ts';
import * as escape from './zombies/escape.ts';
import * as moves from './zombies/moves.ts';
import * as more from './zombies/moves2.ts';
import * as waves from './zombies/waves.ts';
import { levelNow } from './rules.ts';
import * as areas from './zombies/areas.ts';
import { effects } from './weapons/combat.ts';
import { allowed } from './weather.list.ts';

const CROWD = 48,
  HORDE = 28,
  FIRST = 6,
  BREAK = 12,
  BACK = 18,
  MOST = 26,
  FALLEN = 1.6,
  SEND = 0.125;
const NEAR = 22,
  FAR = 40; // how far from people zombies like to come out
const BLEED = 25,
  LIFT = 3,
  REACH = 2.2,
  UP_HP = 40,
  EYE = 2.3,
  LOW = 0.9;
const PAYS = { zsplat: 1, zwave: 3, zchief: 8 },
  PER = 2; // splats for one banana
const HARDEST = 1000,
  METER = 0.025,
  SPENT = 3; // one hit, banana meter per point of damage, out without a lift
const CHAIN = 2.5,
  CALLS = { 3: 'Triple!', 5: 'Rampage!', 8: 'Massacre!', 12: 'Unstoppable!', 20: 'Monster!' };
const PHASES = ['wait', 'break', 'wave', 'over'];
export const STATUS = ['ice', 'bubble', 'dance', 'shrink', 'burn', 'lift'];

let G,
  D = null,
  sendT = 0,
  next = 1,
  chain = 0,
  chainT = -9;
const list = [],
  byId = new Map(),
  targets = [];
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const on = () => !!D && G.mode == 'zombie';
const P = (id) => G.players.get(id);
const people = () => [...G.players.values()].filter((p) => !p.dummy);
const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
const isDown = (p) => !!D && p.id in D.down;
const standing = (p) => p.alive && !isDown(p);
const fresh = () => ({
  wave: 0,
  phase: 'wait',
  at: 0,
  until: 0,
  todo: 0,
  down: {},
  lift: {},
  used: {},
  splats: {},
  shots: [],
  waitT: 0,
  spawnT: 0,
});

// ---------- the list ----------
// players and zombies in one array, for whatever looks for a target. Filled again only between frames and on news
function refresh() {
  targets.length = 0;
  for (const p of G.players.values()) {
    targets.push(p);
  }
  for (const z of list) {
    if (!moves.gone(z)) {
      targets.push(z);
    }
  }
}
function make(n, kind, at, yaw = 0) {
  const K = KINDS[kind],
    wave = Math.max(1, D.wave);
  const hp = Math.round(
    brain.TOUGH[levelNow()] *
      (K.boss
        ? (K.hp + 700 * (people().length - 1)) * (1 + Math.max(0, wave - 25) * 0.04)
        : K.hp * (1 + 0.07 * (wave - 1))),
  );
  // what weapons read from a player is here too
  const z: Zombie = {
    id: 'z' + n,
    n,
    k: kind,
    zombie: true,
    name: K.n,
    p: at.clone(),
    v: V(),
    yaw,
    pitch: 0,
    hp,
    maxHp: hp,
    scale: K.scale,
    r: K.r,
    h: K.h,
    eye: EYE,
    alive: true,
    bot: false,
    dummy: false,
    king: false,
    look: { char: 0, fit: 0, skin: 0 },
    st: {},
    w: null,
    load: [],
    move: 'ground',
    ground: true,
    jet: false,
    firing: false,
    stun: 0,
    fuel: 1,
    act: 'rise',
    actT: G.time,
    hitT: -9,
    hitDir: V(0, 0, 1),
    by: null,
    burnBy: null,
    seed: Math.imul(n, 2654435761) >>> 0,
    from: at.clone(),
    to: at.clone(),
    blend: 1,
    yawTo: yaw,
  };
  moves.born(z);
  // what can be shot off grows tougher with the waves like the rest
  z.sh *= hp / K.hp;
  if (K.boss) {
    D.boss = false;
  }
  list.push(z);
  byId.set(z.id, z);
  next = n > 9e5 ? 1 : Math.max(next, n + 1);
  return z;
}
function remove(i) {
  byId.delete(list[i].id);
  list.splice(i, 1);
}
const alive = () => {
  let n = 0;
  for (const z of list) {
    if (z.alive) {
      n++;
    }
  }
  return n;
};

// ---------- places ----------
const hold = () => G.world.map?.hold || G.world.spawns[0];
const gates = () => G.world.map?.gates || G.world.spawns.map((p) => ({ p, yaw: 0 }));
// out of reach of everybody, but not at the other end of a big map, and never twice the same way
function gate() {
  let best = null,
    top = -1e9;
  for (const g of areas.from(gates())) {
    let near = 1e9;
    for (const p of G.players.values()) {
      if (standing(p)) {
        near = Math.min(near, Math.hypot(p.p.x - g.p.x, p.p.z - g.p.z));
      }
    }
    const s = near > 1e8 ? Math.random() : Math.min(near, NEAR) - Math.max(0, near - FAR) * 0.6 + Math.random() * 14;
    if (s > top) {
      top = s;
      best = g;
    }
  }
  return best;
}
const A = V();
function spot(g) {
  A.set(g.p.x + Math.random() * 1.6 - 0.8, g.p.y, g.p.z + Math.random() * 1.6 - 0.8);
  return G.world.free?.(A) === false ? A.copy(g.p) : A;
}
// everybody starts in a ring round the middle, looking out
function settle(p) {
  // got away: out of the run
  if (escape.gone(p.id)) {
    return;
  }
  // back in the middle of a wave: next to somebody who still stands, wherever the fight is
  const friend = D?.phase == 'wave' && people().find((q) => q !== p && standing(q));
  const h = friend ? friend.p : hold(),
    i = Math.max(0, [...G.players.keys()].sort().indexOf(p.id)),
    a = (i * Math.PI) / 4 + (i > 7 ? 0.4 : 0);
  let x = h.x + Math.cos(a) * 2.4,
    z = h.z + Math.sin(a) * 2.4;
  if (G.world.free?.(A.set(x, h.y + 0.05, z)) === false) {
    x = h.x;
    z = h.z;
  }
  G.send('spawn', {
    id: p.id,
    p: arr(V(x, G.world.ground(x, z, h.y + 1), z)),
    yaw: +Math.atan2(-Math.cos(a), -Math.sin(a)).toFixed(3),
  });
}
// whoever comes back throws those around off their feet, or they would be down again at once
function shock(p) {
  if (D.phase != 'wave') {
    return;
  }
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.2, p.p.z), 7, 0.45, '#fff3a0', 1);
  G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 30);
  if (p.id === G.me) {
    G.fx?.shake?.(0.5);
  }
  if (!rules()) {
    return;
  }
  for (const z of list) {
    if (!z.alive || z.p.distanceTo(p.p) > 6) {
      continue;
    }
    apply(z, {
      id: p.id,
      dmg: 60,
      w: null,
      head: false,
      d: arr(V().subVectors(z.p, p.p).setY(0.6).normalize()),
      k: 26,
    });
  }
}
function onSpawn(d) {
  const p = on() && P(d.id);
  if (!p) {
    return;
  }
  delete D.down[p.id];
  delete D.lift[p.id];
  p.eye = EYE;
  p.backAt = 0;
  shock(p);
}
// fell out of the world
function putBack(p) {
  const h = hold();
  if (p.id === G.me) {
    G.player.teleport(V(h.x, h.y, h.z), p.yaw);
  } else {
    p.p.copy(h);
    p.v.set(0, 0, 0);
  }
  p.stun = 1;
}

// ---------- damage ----------
let sparked = 0;
// the big ones hit twice as hard on all but bosses, so nothing small walks away from a nuke
const might = (z, w) => secret.boost(w) * (WEAPONS[w]?.power && !KINDS[z.k].boss ? 2 : 1);
const spent = (p) => hard.on() && !!D?.used[p.id]; // Hardcore: one lift a wave
let toldT = -9;
function no(z, by, text) {
  if ((by?.id ?? by) !== G.me || performance.now() < toldT) {
    return;
  }
  toldT = performance.now() + 2500;
  G.fx?.pop?.(text, V(z.p.x, z.p.y + 3 * z.scale, z.p.z), 24, '#dff6ff', true);
}
// the height and the side (from its middle, as its model has them) where a shot from somebody went into it.
// Nothing for what did not come from that direction: a blast goes where it likes
function where(z, m, p) {
  if (!p || !m.d || !G.mine(p)) {
    return;
  }
  const [dx, dy, dz] = m.d,
    flat2 = dx * dx + dz * dz,
    x = z.p.x - p.p.x,
    zz = z.p.z - p.p.z,
    t = (x * dx + zz * dz) / (flat2 || 1);
  if (flat2 < 0.04 || t <= 0 || (x * dx + zz * dz) / Math.sqrt(flat2 * (x * x + zz * zz) || 1) < 0.9) {
    return;
  }
  const ox = p.p.x + dx * t - z.p.x,
    oz = p.p.z + dz * t - z.p.z;
  m.y = +clamp((p.p.y + p.eye * p.scale + dy * t - z.p.y) / z.scale, -2, 6).toFixed(2);
  m.x = +clamp((oz * Math.sin(z.yaw) - ox * Math.cos(z.yaw)) / z.scale, -3, 3).toFixed(2);
}

// a direction that came as three numbers
const fromList = (d) => (Array.isArray(d) ? A.fromArray(d) : null);
// Weapons and everything else come through here (js/rules.js). On the host it counts, a client tells the host
function hit(z, dmg, o: { by?: any; dir?: any; w?: string; head?: boolean; knock?: any } = {}) {
  if (!on() || !z.alive || !(dmg > 0) || G.phase != 'play') {
    return;
  }
  // a ghost faded out or a digger underground: say why nothing happens
  if (moves.gone(z)) {
    return z.sk == 'ooze' ? undefined : no(z, o.by, 'Wait till it shows');
  }
  const by = o.by?.id ?? o.by ?? null;
  const d = o.dir?.isVector3 ? o.dir : fromList(o.dir);
  const m: ZombieHit = {
    id: by,
    z: z.id,
    dmg: +Math.min(num(dmg), HARDEST).toFixed(1),
    w: o.w || null,
    head: !!o.head,
    d: d && d.lengthSq() > 1e-6 ? arr(V().copy(d).normalize()) : null,
    k: +clamp(o.knock?.length?.() ?? num(o.knock), 0, 45).toFixed(1),
  };
  where(z, m, P(by));
  if (by === G.me && moves.weak(z, m) && G.time - sparked > 0.12) {
    sparked = G.time;
    G.fx?.confetti?.(V(z.p.x, z.p.y + 2.4 * z.scale, z.p.z), 5);
  }
  if (z.k == 'tin' && by === G.me && moves.harm(z, m) < m.dmg) {
    no(z, by, 'Armour! Hit the back');
  } else if (more.NOTE[z.k] && by === G.me && moves.harm(z, m) < m.dmg * 0.5) {
    no(z, by, more.NOTE[z.k]);
  }
  if (G.isHost) {
    return apply(z, m);
  }
  const p = P(by);
  if (!p || !G.mine(p)) {
    return;
  }
  z.hitT = G.time;
  G.local('zhurt', { id: z.id, dmg: moves.harm(z, m) * might(z, m.w) * shop.sauce(by), by, w: m.w, head: m.head });
  G.net?.broadcast('zhit', m);
}
function apply(z, m) {
  const K = KINDS[z.k];
  // the small ones that have only just burst out are let be for a moment
  if (moves.gone(z) || G.time < z.safe) {
    return;
  }
  const by = m.id != null && P(m.id);
  if (by) {
    m.dmg = G.powers.defend(z, by, m.dmg)[0];
  }
  const raw = m.dmg * might(z, m.w) * shop.sauce(m.id);
  m.dmg = moves.harm(z, m) * might(z, m.w) * shop.sauce(m.id);
  more.parts(z, { ...m, dmg: raw });
  z.big = raw >= z.maxHp * 0.8 || (m.y == null && m.k >= 12 && raw >= z.maxHp * 0.4);
  z.hp -= m.dmg;
  z.hitT = G.time;
  z.by = m.id;
  z.w = m.w;
  if (m.d) {
    z.hitDir.fromArray(m.d);
    const f = m.k * K.push;
    z.v.addScaledVector(z.hitDir, f);
    if (z.v.y > 3) {
      z.ground = false;
    }
  }
  G.local('zhurt', { id: z.id, dmg: m.dmg, by: m.id, w: m.w, head: m.head });
  if (z.hp <= 0) {
    return moves.lasts(z, m) || kill(z);
  }
  const p = m.id != null && P(m.id);
  if (p) {
    effects(z, { to: z.id, by: m.id, w: m.w, dmg: m.dmg }, p);
  }
  // a good one makes it stagger. The big ones do not care
  if (!K.boss && z.act != 'rise' && m.dmg >= Math.max(30, z.maxHp * 0.22)) {
    z.act = 'hurt';
    z.actT = G.time;
  }
}
function onHit(d, from) {
  const p = P(d.id),
    z = byId.get(d.z);
  if (on() && rules() && from !== G.me && p && p.owner === from && z?.alive) {
    apply(z, d);
  }
}

// share of a status time that sticks: bosses shake it off quickly, brutes fairly quickly
function toughness(k) {
  if (KINDS[k].boss) {
    return 0.25;
  }
  return k == 'brute' ? 0.6 : 1;
}
// ice, bubble and the rest. Only the host keeps them, bosses shake them off quickly
function status(z, k, t, by) {
  if (!on() || !G.isHost || !z.alive || !STATUS.includes(k)) {
    return;
  }
  const s = t * toughness(z.k);
  if (s > 0) {
    z.st[k] = Math.max(z.st[k] || 0, G.time + s);
  } else {
    delete z.st[k];
  }
  if (k == 'burn') {
    z.burnBy = by?.id ?? null;
  }
}
function kill(z) {
  z.alive = false;
  z.hp = 0;
  z.act = 'dead';
  z.actT = G.time;
  if (rules()) {
    more.dead(z);
  }
  G.send('zdie', { id: z.id, k: z.k, p: arr(z.p), by: z.by, w: z.w });
  if (z.k == 'popper' && !z.burst) {
    pop(z, false);
  }
}
// a popper bursts: when it reaches somebody, and then it hurts them, or when it is shot, and then only its friends
function pop(z, reached) {
  z.burst = true;
  G.send('zpop', { p: arr(z.p) });
  if (reached) {
    brain.splash(z.p, 4.2, KINDS.popper.dmg, 18);
  }
  for (const o of list) {
    if (o !== z && o.alive && o.p.distanceTo(z.p) < 4) {
      apply(o, {
        id: z.by,
        dmg: 60,
        w: null,
        head: false,
        d: arr(V().subVectors(o.p, z.p).setY(1).normalize()),
        k: 14,
      });
    }
  }
  if (z.alive) {
    z.by = z.w = null;
    kill(z);
  }
}
const pay = (id, why) => G.rules.addScore(id, PAYS[why] * (hard.on() ? hard.PAY : 1), why);
function onDie(d, from) {
  if (!on() || !fromHost(from)) {
    return;
  }
  const z = byId.get(d.id);
  if (!z && !rules()) {
    return;
  }
  if (z?.alive) {
    z.alive = false;
    z.hp = 0;
    z.act = 'dead';
    z.actT = G.time;
  }
  moves.died(d);
  hard.died(d, KINDS[d.k]);
  if (rules()) {
    bosses.died(d);
  }
  bosses.beaten(d, D.wave);
  if (rules() && KINDS[d.k].boss) {
    for (const q of people()) {
      if (!escape.gone(q.id)) {
        pay(q.id, 'zchief');
      }
    }
  }
  if (D.phase == 'wave' && !D.todo && !alive() && Array.isArray(d.p)) {
    finale(d.p);
  }
  const p = d.by != null && P(d.by);
  if (!p) {
    return;
  }
  if (p.id === G.me && Array.isArray(d.p)) {
    streak(d.p);
  }
  const n = (D.splats[p.id] = (D.splats[p.id] || 0) + 1);
  G.rules.splat(p);
  if (!rules()) {
    return;
  }
  if (!KINDS[d.k].boss && n % PER == 0) {
    pay(p.id, 'zsplat');
  }
}

// the last one of a wave goes out with a bang
function finale(at) {
  const p = V(at[0], at[1] + 1.2, at[2]);
  G.fx?.explode?.(p, 5);
  G.fx?.confetti?.(p, 90);
  G.fx?.ring?.(p, 11, 0.6, '#ffcb1f', 0);
  G.fx?.shake?.(0.6);
}
// many at once, by me
function streak(at) {
  chain = G.time - chainT < CHAIN && G.time >= chainT ? chain + 1 : 1;
  chainT = G.time;
  if (!CALLS[chain]) {
    return;
  }
  const p = V(at[0], at[1] + 3.2, at[2]);
  G.fx?.pop?.(CALLS[chain], p, 30 + Math.min(14, chain), '#ffcb1f', true);
  G.fx?.confetti?.(p, 12 + chain * 3);
  G.audio?.play?.('levelup', { own: true, vol: 0.5 });
}

// a found weapon never takes the place of the secret prize, nor of the only one that swings in Hardcore
function keeps(load, w) {
  if (!on() || load.length < 4) {
    return null;
  }
  const l = load.slice(0, 4),
    swings = (k) => hard.melee(k);
  const held = (k) => secret.boost(k) > 1 || (hard.on() && swings(k) && !swings(w) && l.filter(swings).length == 1);
  let i = 3;
  while (i > 0 && held(l[i])) {
    i--;
  }
  l[i] = w;
  return l;
}

// ---------- going down and getting up ----------
function onHurt(d) {
  const p = on() && d.hp <= 0 && P(d.id);
  if (p && rules() && standing(p)) {
    G.send('zdown', { id: p.id });
  }
}
function onDown(d, from) {
  const p = P(d.id);
  if (!on() || !fromHost(from) || !p || !standing(p)) {
    return;
  }
  D.down[p.id] = G.time;
  D.lift[p.id] = 0;
  p.hp = 0;
  p.eye = LOW;
  p.st = {};
  p.firing = false;
  if (G.mine(p) && G.vehicles?.of?.(p.id)) {
    G.vehicles.exit(p);
  }
}
function rise(p, hp) {
  delete D.down[p.id];
  delete D.lift[p.id];
  p.eye = EYE;
  p.hp = hp;
}
function onUp(d, from) {
  const p = P(d.id);
  if (!on() || !fromHost(from) || !p || standing(p)) {
    return;
  }
  // also somebody who had just bled out on this screen: what the host says counts
  rise(p, UP_HP);
  D.used[p.id] = true;
  p.alive = true;
  p.safe = G.time + 1.5;
  shock(p);
}
// everybody works out alone how long is left and how far a lift is. Only the host says that somebody is up
function fallen(dt) {
  for (const id in D.down) {
    const p = P(id);
    if (!p) {
      delete D.down[id];
      delete D.lift[id];
      continue;
    }
    p.eye = LOW;
    p.firing = false;
    let by = null;
    // no second lift and no coming back before the break
    const gone = spent(p);
    if (!gone) {
      for (const q of G.players.values()) {
        if (q !== p && !q.dummy && standing(q) && q.p.distanceTo(p.p) < REACH && Math.abs(q.p.y - p.p.y) < 2) {
          by = q.id;
          break;
        }
      }
    }
    D.lift[id] = clamp((D.lift[id] || 0) + (by ? dt : -dt) / LIFT, 0, 1);
    // nobody bleeds out while somebody is at them
    if (by) {
      D.down[id] += dt;
    }
    if (D.lift[id] >= 1) {
      if (rules()) {
        G.send('zup', { id, by });
      }
    } else if (!by && G.time - D.down[id] > (gone ? SPENT : BLEED)) {
      rise(p, 0);
      p.alive = false;
      p.backAt = hard.on() ? 0 : G.time + BACK;
    }
  }
}
// bled out is not out for the whole wave: back after a while
function comeBack() {
  if (D.phase != 'wave') {
    return;
  }
  for (const p of G.players.values()) {
    if (!p.backAt || p.alive || G.time < p.backAt || !G.mine(p)) {
      continue;
    }
    p.backAt = 0;
    G.rules.respawn(p);
  }
}

// ---------- goo and rocks ----------
// what a spitter or the chief throws flies in an arc on every screen. The host says who it hurts where it lands
function onSpit(d, from) {
  if (!on() || !fromHost(from) || D.shots.length > 40) {
    return;
  }
  const a = V(...d.p);
  D.shots.push({
    k: d.rock ? 'rock' : 'goo',
    from: a,
    to: V(...d.aim),
    p: a.clone(),
    at: G.time,
    t: Math.max(0.1, d.t),
  });
}
function fly() {
  for (let i = D.shots.length; i--;) {
    const q = D.shots[i],
      k = (G.time - q.at) / q.t;
    if (k < 1) {
      q.p.lerpVectors(q.from, q.to, k).y += q.t * q.t * 14 * k * (1 - k);
      continue;
    }
    D.shots.splice(i, 1);
    if (q.k == 'case') {
      moves.land(q);
      continue;
    }
    if (q.k == 'car') {
      if (rules()) {
        brain.splash(A.copy(q.to).setY(q.to.y + 1), 3.6, 34, 22);
        // the car blows up and takes blocks with it. The harm is the splash above
        G.weapons?.explode?.(A, 3.2, 0, null, 'mechwreck');
      }
      G.fx?.shake?.(0.4);
      continue;
    }
    const rock = q.k == 'rock';
    // a boulder breaks what it lands on
    if (rock && rules()) {
      G.send('boom', { p: arr(q.to), r: 2.2, w: 'zsmash', by: null, s: (Math.random() * 1e9) | 0 });
    }
    if (rules()) {
      brain.splash(A.copy(q.to).setY(q.to.y + 1), rock ? 2.8 : 2, rock ? 28 : KINDS.spitter.dmg, rock ? 16 : 5);
    }
  }
}

// ---------- waves ----------
const count = (n) => Math.round(9 + 3.5 * n + 2 * (people().length - 1));
function choose(g) {
  if (D.boss && D.todo <= count(D.wave) / 2) {
    D.boss = false;
    return bosses.pickFor(D.wave);
  }
  const out: Record<string, any> = {};
  for (const z of list) {
    if (z.alive) {
      out[z.k] = (out[z.k] || 0) + 1;
    }
  }
  const room = (k) => (out[k] || 0) < (KINDS[k].most ?? (k == 'brute' ? 3 : 99));
  let k = areas.kind(g, D.wave);
  if (!k || !room(k)) {
    const open = waves.mix(D.wave).filter(room);
    let r = Math.random() * open.reduce((s, k) => s + KINDS[k].weight, 0);
    k = open.find((k) => (r -= KINDS[k].weight) < 0) || open[0] || 'walker';
  }
  // those that bring others take their places too (the caller takes one)
  if (KINDS[k].costs && D.todo > 1) {
    D.todo = Math.max(1, D.todo - KINDS[k].costs + 1);
  }
  return k;
}
function onBreak(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || (d.n <= D.wave && D.phase != 'wait')) {
    return;
  }
  Object.assign(D, { phase: 'break', wave: d.n, at: G.time, until: d.until, todo: 0 });
  if (d.wx) {
    G.weather.set(d.wx);
  }
  D.shots.length = 0;
  D.lobs = [];
  D.patches = [];
  D.used = {};
  for (const p of people()) {
    if (escape.gone(p.id)) {
      continue;
    }
    if (isDown(p)) {
      rise(p, hard.on() ? p.maxHp / 2 : p.maxHp);
    }
    p.backAt = 0;
    // Hardcore: whoever bled out comes back hurt, or that would beat being lifted
    if (!p.alive) {
      if (G.mine(p)) {
        G.rules.respawn(p);
        if (hard.on()) {
          p.hp = p.maxHp / 2;
        }
      }
    } else if (!hard.on()) {
      p.hp = p.maxHp;
    }
    if (d.n > 1 && rules()) {
      pay(p.id, 'zwave');
    }
  }
  if (!areas.onBreak(D, rules()) && d.n > 1 && rules()) {
    supply(d.n);
  }
  shop.onBreak(d.n);
  hard.onBreak(d.n);
  secret.onBreak();
  if (d.n == 1 && rules()) {
    secret.start();
    escape.start();
  }
}
// something to run for while nothing bites
function supply(wave) {
  const h = hold(),
    a = Math.random() * 6.28;
  let x = h.x + Math.cos(a) * 7,
    z = h.z + Math.sin(a) * 7;
  if (G.world.free?.(A.set(x, h.y + 0.05, z)) === false) {
    x = h.x;
    z = h.z;
  }
  G.send('crate', { i: 400 + wave, p: arr(V(x, G.world.ground(x, z, h.y + 1), z)), k: pick(specials()) });
}
function onWave(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || D.phase != 'break') {
    return;
  }
  Object.assign(D, {
    phase: 'wave',
    wave: d.n,
    at: G.time,
    todo: count(d.n),
    spawnT: G.time + 0.5,
    boss: d.n % 5 == 0,
  });
}
function onOver(d, from) {
  if (!on() || !fromHost(from) || D.phase == 'over') {
    return;
  }
  Object.assign(D, { phase: 'over', at: G.time, survived: d.n });
}
// the host runs the game
function lead(raw) {
  const t = G.time;
  if (D.phase == 'wait') {
    // others need a moment to get here
    if ((D.waitT += raw) > (G.online ? 1.5 : 0.2)) {
      G.send('zbreak', { n: 1, until: +(t + FIRST).toFixed(3) });
    }
    return;
  }
  if (D.phase == 'over') {
    return;
  }
  const all = people();
  const dead = !all.some((p) => standing(p) || shop.saved(p.id)) || escape.allGone(all);
  if (all.length && t - D.at > 0.5 && !escape.holds() && dead) {
    return G.send('zover', { n: Math.max(0, D.wave - 1) });
  }
  if (escape.away()) {
    return;
  }
  // the ride is being held: they never stop coming, from every side, and there is no break
  if (escape.horde()) {
    if (D.phase == 'break') {
      G.send('zwave', { n: D.wave });
    } else if (alive() < HORDE && t >= D.spawnT) {
      D.spawnT = t + 0.3;
      const g = escape.gate(gates());
      make(next, choose(g), spot(g), g.yaw);
      if (D.todo > 0) {
        D.todo--;
      }
      refresh();
    }
    return;
  }
  if (D.phase == 'break') {
    if (t >= D.until) {
      G.send('zwave', { n: D.wave });
    }
    return;
  }
  const n = alive();
  if (D.todo > 0) {
    if (n < MOST && t >= D.spawnT) {
      D.spawnT = t + Math.max(0.25, 0.95 - D.wave * 0.06);
      const g = gate();
      make(next, choose(g), spot(g), g.yaw);
      D.todo--;
      refresh();
    }
  } else if (!n) {
    // a themed wave may bring its own sky, where the map can have it
    let wx = waves.theme(D.wave + 1)?.wx;
    if (!wx || !allowed(G.mapId, G.world.map, 'zombie').includes(wx)) {
      wx = waves.theme(D.wave)?.wx ? 'day' : Math.random() < 0.5 && G.weather.next();
    }
    G.send('zbreak', { n: D.wave + 1, until: +(t + BREAK).toFixed(3), ...(wx && { wx }) });
  }
}

// ---------- over the network ----------
const r2 = (x) => Math.round(x * 100) / 100;
function pack(z) {
  let bits = 0;
  for (let i = 0; i < STATUS.length; i++) {
    if (z.st[STATUS[i]] > G.time) {
      bits |= 1 << i;
    }
  }
  return [
    z.n,
    IDS.indexOf(z.k),
    clamp(r2(z.p.x), -90, 90),
    clamp(r2(z.p.y), -30, 160),
    clamp(r2(z.p.z), -90, 90),
    r2(Math.atan2(Math.sin(z.yaw), Math.cos(z.yaw))),
    ACTS.indexOf(z.act),
    Math.ceil(clamp(z.hp / z.maxHp, 0, 1) * 100 - 1e-6),
    bits,
    moves.code(z),
    z.off,
  ];
}
const packed = () => list.filter((z) => z.alive).map(pack);
const fits = (e) =>
  Array.isArray(e) &&
  e.length == 11 &&
  e.every((x) => Number.isFinite(x)) &&
  Number.isInteger(e[0]) &&
  e[0] > 0 &&
  e[0] <= 1e6 &&
  IDS[e[1]] &&
  ACTS[e[6]];
// what the host saw, for those who only draw
function take(l) {
  const seen = new Set();
  for (const e of l) {
    if (!fits(e)) {
      continue;
    }
    const [n, k, x, y, zz, yaw, act, share, bits, sk, off] = e;
    let z = byId.get('z' + n);
    if (z && !z.alive) {
      continue;
    }
    if (!z) {
      z = make(n, IDS[k], A.set(x, y, zz), yaw);
    }
    seen.add(z.id);
    moves.unpack(z, sk);
    if (z.off != off) {
      z.off = off;
      more.rig(z);
    }
    z.from.copy(z.p);
    z.to.set(x, y, zz);
    z.blend = 0;
    z.yawTo = yaw;
    if (z.act != ACTS[act]) {
      z.act = ACTS[act];
      z.actT = G.time;
    }
    z.hp = (z.maxHp * clamp(share, 0, 100)) / 100;
    STATUS.forEach((s, i) => {
      if (bits & (1 << i)) {
        z.st[s] = G.time + 0.4;
      } else {
        delete z.st[s];
      }
    });
  }
  for (let i = list.length; i--;) {
    if (list[i].alive && !seen.has(list[i].id)) {
      remove(i);
    }
  }
  refresh();
}
function onState(d, from) {
  if (!on() || G.isHost || !fromHost(from)) {
    return;
  }
  D.todo = d.t;
  take(d.l);
}
function glide(z, dt) {
  if (!z.alive) {
    return;
  }
  z.blend = Math.min(1.5, z.blend + dt / SEND);
  z.p.lerpVectors(z.from, z.to, Math.min(1, z.blend));
  z.v.subVectors(z.to, z.from).multiplyScalar(z.blend < 1.5 ? 1 / SEND : 0);
  z.yaw += Math.atan2(Math.sin(z.yawTo - z.yaw), Math.cos(z.yawTo - z.yaw)) * Math.min(1, dt * 12);
  z.scale = KINDS[z.k].scale * (z.st.shrink ? 0.55 : 1);
  z.move = z.act == 'climb' ? 'climb' : 'ground';
}

// ---------- late joiners ----------
function snapshot() {
  if (!on()) {
    return null;
  }
  const { wave, phase, at, until, todo, survived = 0, boss = false } = D;
  return {
    wave,
    phase,
    at,
    until,
    todo,
    survived,
    boss,
    down: { ...D.down },
    splats: { ...D.splats },
    goo: moves.puddles(),
    used: { ...D.used },
    hard: hard.snapshot(),
    shop: shop.snapshot(),
    secret: secret.snapshot(),
    escape: escape.snapshot(),
    l: packed(),
  };
}
function restore(s) {
  if (
    !on() ||
    !s ||
    typeof s !== 'object' ||
    !PHASES.includes(s.phase) ||
    !Number.isInteger(s.wave) ||
    s.wave < 0 ||
    s.wave > 999
  ) {
    return;
  }
  const time = (x) => clamp(num(x), 0, G.time + 60);
  Object.assign(D, {
    wave: s.wave,
    phase: s.phase,
    at: time(s.at),
    until: time(s.until),
    todo: clamp(num(s.todo) | 0, 0, 5000),
    survived: clamp(num(s.survived) | 0, 0, 999),
    boss: s.boss === true,
    down: {},
    lift: {},
    splats: {},
  });
  for (const p of people()) {
    const own = (o) => (o && Object.hasOwn(o, p.id) ? o[p.id] : null),
      down = own(s.down),
      n = own(s.splats);
    if (down != null) {
      D.down[p.id] = time(down);
      D.lift[p.id] = 0;
      p.eye = LOW;
      p.hp = 0;
    } else {
      p.eye = EYE;
    }
    if (n != null) {
      D.splats[p.id] = clamp(num(n) | 0, 0, 1e5);
    }
  }
  list.length = 0;
  byId.clear();
  take(Array.isArray(s.l) ? s.l.slice(0, CROWD) : []);
  for (const z of list) {
    z.p.copy(z.to);
    z.from.copy(z.to);
    z.yaw = z.yawTo;
  }
  moves.puddles(s.goo);
  for (const p of people()) {
    if (s.used && Object.hasOwn(s.used, p.id)) {
      D.used[p.id] = true;
    }
  }
  shop.restore(s.shop);
  hard.restore(s.hard);
  secret.restore(s.secret);
  escape.restore(s.escape);
  areas.sync(D);
}

// ---------- module ----------
function clear() {
  D = G.mode == 'zombie' ? fresh() : null;
  list.length = targets.length = 0;
  byId.clear();
  brain.clear();
  moves.clear();
  areas.clear();
  shop.clear();
  hard.clear();
  secret.clear();
  escape.clear();
  bosses.clear();
  next = 1;
  sendT = 0;
  chain = 0;
  chainT = -9;
  for (const p of G.players.values()) {
    p.backAt = 0;
  }
  if (D) {
    refresh();
  }
}
export function init(g) {
  G = g;
  G.zombies = {
    get on() {
      return on();
    },
    get s() {
      return D;
    },
    list,
    targets,
    get: (id) => byId.get(id),
    make: (kind, at) => make(next, kind, at),
    hit,
    status,
    snapshot,
    restore,
    clear,
    isDown,
    spent,
    say: hud.say,
    settle,
    putBack,
    shopPad: (i) => shop.pad(i),
    keeps: (load, w) => keeps(load, w),
    wants: (p) => escape.wants(p) || hard.wants(p) || shop.wants(p),
    escaped: (p) => !!p && escape.gone(p.id),
    get hardcore() {
      return hard.on();
    },
    dry: (p) => hard.dry(p),
    reserve: (p) => hard.reserve(p),
    get left() {
      return D ? D.todo + alive() : 0;
    },
  };
  brain.init(G, {
    list,
    standing,
    gate,
    spot,
    pop,
    hit,
    hold,
    shut: areas.shut,
    lure: shop.lure,
    ride: escape.target,
    bump: escape.bite,
    // nothing more is coming and only a few are left: they stop dawdling
    rush: () => D.phase == 'wave' && !D.todo && alive() <= 3,
  });
  look.init(G);
  moves.init(G, {
    standing,
    hold,
    kill,
    alive,
    apply,
    room: () => CROWD - 4 - alive(),
    make: (kind, at) => make(next, kind, at),
    data: (from) => (on() && fromHost(from) ? D : null),
  });
  hud.init(G);
  areas.init(G);
  waves.init(G);
  const api = {
    on,
    rules,
    fromHost,
    standing,
    people,
    hold,
    status,
    hit,
    alive,
    list,
    D: () => D,
    make: (kind, at) => make(next, kind, at),
  };
  shop.init(G, api);
  hard.init(G, api);
  secret.init(G, api);
  escape.init(G, {
    ...api,
    // the engine starts: a break is over at once
    rush: () => {
      if (D.phase == 'break') {
        G.send('zwave', { n: D.wave });
      }
    },
    boss: () => {
      const g = gate();
      make(next, bosses.pickFor(Math.max(5, D.wave)), spot(g), g.yaw);
      refresh();
    },
    // one more for the jobs of the way out: on the spot, or out of the way in nearest to it
    summon: (kind, at) => {
      if (!kind && alive() >= MOST + 6) {
        return null;
      }
      const g = kind ? null : areas.from(gates()).reduce((a, b) => (b.p.distanceTo(at) < a.p.distanceTo(at) ? b : a));
      const z = make(next, kind || choose(g), g ? spot(g) : at, g?.yaw || 0);
      refresh();
      return z;
    },
    // the blast behind the ride takes everything but the bosses with it
    blast: () => {
      for (const z of list) {
        if (z.alive && !KINDS[z.k].boss) {
          z.burst = true;
          z.by = z.w = null;
          kill(z);
        }
      }
      D.todo = 0;
    },
  });
  bosses.init(G, api);
  for (const [t, f] of Object.entries({
    zbreak: onBreak,
    zwave: onWave,
    zover: onOver,
    zdown: onDown,
    zup: onUp,
    zdie: onDie,
    zhit: onHit,
    zs: onState,
    zspit: onSpit,
    hurt: onHurt,
    zbite: brain.onBite,
  })) {
    G.on(t, f);
  }
  // damage fills the banana meter too, or a boss gives nothing
  G.on('zhurt', (d) => {
    const p = d.by != null && P(d.by),
      z = byId.get(d.id);
    if (p && z && !WEAPONS[d.w]?.power) {
      G.rules.meter?.(p, Math.min(num(d.dmg), z.maxHp) * METER);
    }
  });
  for (const t of ['join', 'gone']) {
    G.on(t, () => {
      if (D) {
        refresh();
      }
    });
  }
  G.on('spawn', onSpawn);
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    for (const k of ['down', 'lift', 'splats']) {
      if (from in D[k]) {
        D[k][to] = D[k][from];
        delete D[k][from];
      }
    }
    shop.rename(from, to);
    hard.rename(from, to);
    escape.rename(from, to);
    if (D.used && from in D.used) {
      D.used[to] = D.used[from];
      delete D.used[from];
    }
    for (const z of list) {
      if (z.by === from) {
        z.by = to;
      }
      if (z.burnBy === from) {
        z.burnBy = to;
      }
    }
  });
}
export function reset() {
  look.clear();
  hud.reset();
  areas.reset();
  shop.reset();
  hard.reset();
  secret.reset();
  escape.reset();
  bosses.reset();
}
export function update(g, dt) {
  // the walls of the areas go again for every other kind of game on the same map
  if (G.mode != 'zombie') {
    G.world?.map?.areas?.openAll?.();
  }
  if (!on()) {
    return;
  }
  areas.sync(D);
  if (G.phase == 'play' && dt > 0) {
    fallen(dt);
    comeBack();
    fly();
    moves.update(dt);
    for (let i = list.length; i--;) {
      if (!list[i].alive && G.time - list[i].actT > FALLEN) {
        remove(i);
      }
    }
    if (G.isHost) {
      if (rules()) {
        lead(G.raw || dt);
      }
      if (D.phase != 'over') {
        brain.update(dt);
      }
      if (G.online && (sendT -= G.raw || dt) <= 0) {
        sendT = SEND;
        G.net.broadcast('zs', { t: D.todo, l: packed() });
      }
    } else {
      for (const z of list) {
        glide(z, dt);
      }
    }
    refresh();
  }
  look.update(dt);
  moves.look();
  hud.update();
  areas.update();
  shop.update(G.phase == 'play' ? dt : 0);
  hard.update(G.phase == 'play' ? dt : 0);
  secret.update();
  escape.update(G.phase == 'play' ? dt : 0);
  bosses.update();
}
