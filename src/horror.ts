// Horror: one player is a monster, all others run, hide and get jobs done until the time is up or the way out opens. Somebody else
// every round. Here are the rounds, the roles and the rules. The four monsters: horror/monsters.js, jobs and hiding places:
// horror/jobs.js, what is heard: horror/noise.js. What it looks like: horror/look.js, on the screen: horror/hud.js, computer
// players: horror/bots.js, sounds: horror/sound.js.
// Everybody keeps the whole state in D, so anybody can go on as the host. The host alone says what counts (hround, hhit, hend,
// hitem, hdo). What a player does (hswing, huse, hshot) is said by its owner, and the host looks at it again before it counts.
// Guns turn up now and then. With one a runner can hurt the monster, and with enough of them bring it down.
import { V, arr, clamp, rng, rr } from './core.ts';
import { less as calm } from './comfort.ts';
import * as look from './horror/look.ts';
import * as hud from './horror/hud.ts';
import * as bots from './horror/bots.ts';
import * as fear from './horror/fear.ts';
import * as monsters from './horror/monsters.ts';
import * as jobs from './horror/jobs.ts';
import * as noise from './horror/noise.ts';

const REVEAL = 5,
  HUNT = 100,
  END = 4.5,
  MOST = 8,
  LEAST = 3;
const PANIC = 30,
  SMELL = 5,
  RAGE = 1.12; // the last seconds of a hunt: how long, how often the monster smells everybody, how much faster it is
const LIVES = 2,
  SAFE = 1.1; // cuts somebody can take, and how long nobody can cut them again
const BLIND = 2,
  SLIP = 1.3,
  MARK = 4,
  BAG = 2,
  BACK = 25,
  NEAR = 1.7;
const STAY = 15,
  REST = 6; // seconds inside a hiding place before a cough gives one away, and before going back in
const REACH = 26; // how far a boo tells
const STUN = 12; // between two boos that throw the monster, whoever says them
const WAIT = {
  bat: 1,
  peel: 0.6,
  lunge: 5,
  boo: 10,
  smash: 0.3,
  lamp: 0.3,
  pick: 0,
  hide: 0.5,
  open: 2,
  work: 0.45,
  miss: 0.6,
  claw: 0.85,
  step: 11,
  scream: 14,
  string: 4,
  puppet: 12,
};
const { MONSTERS, KINDS } = monsters,
  BEAT = 1.45,
  ZONE = 0.22,
  PULSE = 0.5,
  SNEAK = 0.55;
const PAYS = { alive: 2, win: 5, out: 20, catch: 6, all: 10, boo: 1, hit: 1, last: 6 },
  PAYDAY = 10;
const DASH = [27, 0.6]; // the lunge of the Sawman: speed, seconds. How fast each monster is: monsters.js
const SAW = 'chainsaw',
  WINS = ['monster', 'runners', 'left', 'slain'];
// the guns: shots, and the most one shot can do to the monster
const GUNS = {
  shotgun: [4, 100],
  rpg: [2, 90],
  minigun: [45, 12],
  handcannon: [3, 77],
  crossbow: [3, 80],
  railgun: [1, 120],
};
const FIRST = [8, 22, 38],
  AGAIN = 28; // seconds into the hunt the guns turn up, and how long after one is taken the next one does
const TOSS = 0.25,
  HAD = 4; // an empty gun is thrown away, and what it fired still counts for a while
const HP = [120, 32],
  SORE = 0.6,
  TELL = 0.1,
  FAR = 170; // health of the monster: base and for each runner. Slowed after a hit. Seconds between reports, farthest shot

let G,
  D = null;
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const on = () => !!D && G.mode == 'horror';
const P = (id) => G.players.get(id);
const people = () => [...G.players.values()].filter((p) => !p.dummy);
const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);
const fromOwner = (p, from) => from === G.me || p.owner === from;
const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const sound = (n, o) => G.audio?.play?.('horror_' + n, o);
const near = (p) => (p.id === G.me ? { own: true } : { p: p.p });

function fresh() {
  return {
    been: {},
    n: 0,
    of: LEAST,
    phase: 'wait',
    monster: null,
    seed: 0,
    at: 0,
    ids: [],
    win: null,
    endT: 0,
    waitT: 0,
    done: false,
    ...round(),
  };
}
// what starts again with every round. free: when somebody was caught, hid: who sits still in a hiding place
const round = () => ({
  since: {},
  stunAt: 0,
  off: {},
  hits: {},
  safe: {},
  free: {},
  bag: {},
  used: {},
  burst: {},
  hid: {},
  still: {},
  peels: [],
  items: [],
  spots: {},
  blind: 0,
  mark: 0,
  dash: 0,
  paid: 0,
  close: 99,
  panic: false,
  smell: 0,
  tick: 0,
  ground: [],
  gun: {},
  had: {},
  pend: {},
  sent: {},
  paidHit: {},
  last: null,
  hp: HP[0],
  hpMax: HP[0],
  sore: 0,
  growl: 0,
  // in: who sits in which hiding place, out: who got away early, seen: runners the monster is shown
  kind: 'saw',
  side: 1,
  jobs: [],
  exit: null,
  need: 0,
  open: false,
  hides: [],
  in: {},
  out: {},
  strings: [],
  sn: 0,
  puppet: null,
  seen: {},
  slow: {},
  dazed: {},
  swipe: -9,
  watched: false,
  look: 0,
});

// monster, runner, or ghost: caught, got away, or came in the middle of a round
const role = (id) => {
  if (id === D.monster) {
    return 'monster';
  }
  return D.ids.includes(id) && !(id in D.free) && !(id in D.out) ? 'runner' : 'ghost';
};
const beast = () => MONSTERS[D.kind];
const runners = () => people().filter((p) => role(p.id) == 'runner');
const saved = (id) => (D.safe[id] || 0) > G.time;
// cuts somebody can take. Bots against a person fall at the first, or one against seven never ends
const lives = (id) => (P(id)?.bot && !P(D.monster)?.bot ? 1 : LIVES);

// ---------- places, worked out from the seed, so they are the same on every screen ----------
function stand(s) {
  const y = G.world.ground?.(s.x, s.z, s.y + 1);
  return V(s.x, isFinite(y) ? y : s.y, s.z);
}
function shuffle(l, r) {
  for (let i = l.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
function places() {
  const W = G.world,
    r = rng(D.seed),
    all = W.spawns?.length ? W.spawns : [V(0, 0, 12), V(0, 0, -12)],
    l = W.map?.lairs?.length ? W.map.lairs : all;
  const lair = l[(r() * l.length) | 0],
    far = shuffle(
      [...all].sort((a, b) => flat(b, lair) - flat(a, lair)).slice(0, Math.max(3, Math.ceil(all.length * 0.6))),
      r,
    );
  let i = 0;
  for (const id of [...D.ids].sort()) {
    const s = id === D.monster ? lair : far[i % far.length],
      again = id === D.monster ? 0 : Math.floor(i / far.length),
      a = i * 2.4;
    if (id !== D.monster) {
      i++;
    }
    const p = stand(again ? V(s.x + Math.cos(a) * 1.4, s.y, s.z + Math.sin(a) * 1.4) : s);
    D.spots[id] = { p: arr(p), yaw: s.yaw ?? Math.atan2(s.x, s.z) };
  }
}
// batteries and peels lie where the map says, or where crates, power ups and players come down on maps that say nothing
function things() {
  const W = G.world,
    r = rng(D.seed + 7),
    own = W.map?.things,
    l = [];
  for (const s of own?.length ? own : [...(W.crates || []), ...(W.spots?.power || []), ...(W.spawns || [])]) {
    const p = stand(s);
    if (
      W.hazard?.(p.x, p.y, p.z) ||
      p.y - (W.map?.deep || -9) < 0 ||
      l.some((q) => flat(q, p) < 5) ||
      D.jobs.some((q) => flat(q.p, p) < 2.5)
    ) {
      continue;
    }
    l.push(p);
  }
  shuffle(l, r);
  D.items = l.slice(0, 12).map((p, i) => ({ p, k: i % 2 ? 'peel' : 'bat', back: 0 }));
  D.ground = l.length >= 18 ? l.slice(12) : l;
  if (l.length) {
    for (const s of FIRST) {
      const q = { k: 'gun', t: 0, back: D.at + s, up: false };
      place(q, D.items.length);
      D.items.push(q);
    }
  }
}
// which gun it is and where it lies the t-th time it turns up: the same on every page, and never twice in a row in one place
function place(q, i) {
  const own = D.ground.filter((p, j) => j % 3 == i % 3),
    l = own.length ? own : D.ground,
    names = Object.keys(GUNS);
  let at = 0;
  for (let t = 0; t <= q.t; t++) {
    const r = rng(D.seed + i + t * 977),
      skip = t ? 1 : 0;
    q.w = names[(r() * names.length) | 0];
    at = (at + skip + ((r() * (l.length - skip)) | 0)) % l.length;
  }
  q.p = l[at];
  q.n = GUNS[q.w][0];
}
function settle(p) {
  const s = D?.spots[p.id];
  if (p.net) {
    p.net.buf.length = 0;
    if (p.net.track) {
      p.net.track.ok = null;
    }
  }
  if (s) {
    return G.local('spawn', { id: p.id, ...s });
  }
  const l = G.world?.spawns || [],
    q = l.length ? stand(l[(Math.random() * l.length) | 0]) : V(0, 0, 8);
  G.local('spawn', { id: p.id, p: arr(q), yaw: Math.atan2(q.x, q.z) });
}
// out of the world: back to where the round began, a little dizzy. Falling catches nobody
function putBack(p) {
  const s = D.spots[p.id]?.p || arr(stand(G.world.spawns[0]));
  if (p.id === G.me) {
    G.player.teleport(V(...s), p.yaw);
  } else {
    p.p.fromArray(s);
    p.v.set(0, 0, 0);
  }
  p.stun = 1;
}

// ---------- rounds ----------
// Every person gets a turn before the rounds run out, at a time nobody knows. Then bots, and never the same one twice in a row
function nextMonster(rounds) {
  const all = people(),
    l = all.filter((p) => p.id !== D.monster),
    due = l.filter((p) => !D.been[p.id]),
    humans = due.filter((p) => !p.bot);
  const bots = due.filter((p) => p.bot),
    rest = l.length ? l : all,
    noneLeft = bots.length ? bots : rest,
    from = Math.random() * rounds < humans.length ? humans : noneLeft;
  return from[(Math.random() * from.length) | 0];
}
function next() {
  const of = D.n ? D.of : clamp(people().filter((p) => !p.bot).length, LEAST, MOST),
    m = nextMonster(Math.max(1, of - D.n));
  if (!m) {
    return;
  }
  G.send('hround', {
    wx: G.weather.next(),
    n: D.n + 1,
    of: Math.min(of, 12),
    seed: (Math.random() * 2e9) | 0,
    m: m.id,
    at: +(G.time + REVEAL).toFixed(3),
    ids: people()
      .map((p) => p.id)
      .slice(0, 8),
  });
}
function begin(d, late?) {
  Object.assign(D, {
    n: d.n,
    of: d.of,
    phase: 'reveal',
    monster: d.m,
    seed: d.seed | 0,
    at: clamp(num(d.at), G.time - HUNT, G.time + REVEAL + 1),
    ids: [...d.ids],
    win: null,
    endT: 0,
    ...round(),
  });
  D.been[d.m] = true;
  G.endsAt = D.at + HUNT;
  G.slow = 1;
  const W = G.world,
    gone = late && W.state?.();
  W.rebuild?.(D.n);
  G.weapons?.clear?.();
  D.hp = D.hpMax = HP[0] + HP[1] * (d.ids.length - 1);
  // which monster it is, unless the one it is picks another while it is announced
  D.kind = KINDS[(rng(D.seed + 3)() * KINDS.length) | 0];
  noise.clear();
  places();
  // against the whole walls, so that a late page finds the same places
  jobs.place(D);
  if (gone) {
    W.setState(gone);
  }
  things();
  for (const p of people()) {
    p.st = {};
    D.bag[p.id] = { bat: role(p.id) == 'runner' ? 1 : 0, peel: 0 };
    dress(p);
    if (role(p.id) == 'ghost') {
      p.alive = false;
    } else if (!late || G.mine(p)) {
      settle(p);
    }
  }
  look.round();
  fear.round();
  hud.round();
  sound('reveal', { own: true });
}
function onRound(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n <= D.n || !P(d.m)) {
    return;
  }
  if (d.wx) {
    G.weather.set(d.wx);
  }
  begin(d);
}
function onEnd(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n !== D.n || D.phase == 'end' || D.phase == 'wait') {
    return;
  }
  Object.assign(D, { phase: 'end', win: WINS.includes(d.win) ? d.win : 'left', endT: d.win == 'left' ? 2 : END });
  const out = D.win == 'runners' || D.win == 'slain';
  // a round that the monster walked out of is played again
  if (D.win == 'left') {
    D.of = Math.min(D.of + 1, 12);
  }
  if (D.win == 'slain') {
    fell();
  }
  // the clock of the last round is the clock of the match
  if (D.n >= D.of) {
    G.endsAt = Math.min(G.endsAt, G.time);
  }
  G.slowmo(0.4, 1);
  hud.ended();
  sound(D.win == 'monster' ? 'growl' : 'free', { own: true, vol: 1 });
  if (out) {
    for (const p of people()) {
      if (role(p.id) == 'runner' || p.id in D.out) {
        G.fx?.confetti?.(p.p.clone().setY(p.p.y + 2), 24);
      }
    }
  }
  if (!rules()) {
    return;
  }
  if (out) {
    for (const p of runners()) {
      pay(p.id, 'win');
    }
  }
  if (D.win == 'slain' && D.last) {
    pay(D.last, 'last');
  }
  if (D.win == 'monster') {
    pay(D.monster, 'all');
  }
  D.puppet = null;
}
const pay = (id, why) => G.rules.addScore(id, PAYS[why], why);
// shot down: it falls like anybody else, and stays down until the next round
function fell() {
  const m = P(D.monster),
    k = P(D.last);
  D.hp = 0;
  if (!m?.alive) {
    return;
  }
  m.harm = {}; // no pay for helping, the whole team gets the win
  G.local('die', {
    id: m.id,
    by: k?.id ?? null,
    w: gunOf(D.last)?.w ?? null,
    head: false,
    p: arr(m.p),
    dir: k ? arr(V().subVectors(m.p, k.p).setY(0).normalize()) : null,
    f: 14,
  });
}

// ---------- guns ----------
// the gun somebody has, or threw away a moment ago
const gunOf = (id) => D.gun[id] || (D.had[id] && G.time - D.had[id].end < HAD ? D.had[id] : null);
const armed = (id, w) => on() && (D.gun[id]?.w === w || (D.had[id]?.w === w && G.time - D.had[id].end < HAD));
function drop(id) {
  const g = D.gun[id];
  if (!g) {
    return;
  }
  g.end = G.time;
  D.had[id] = g;
  delete D.gun[id];
  if (P(id)) {
    dress(P(id));
  }
}
// every page counts the shots along, so all agree when it is empty. Fast guns tell several at once
function onFired(d) {
  const g = on() && D.gun[d.id];
  if (g && d.w === g.w && typeof d.x !== 'string') {
    g.n = Math.max(0, g.n - (G.weapons?.defs[d.w].batch ? clamp(d.x | 0, 1, 4) : 1));
  }
}
// harm done by my own players, said a few times a second at most
function report() {
  for (const id in D.pend) {
    if (G.time < (D.sent[id] || 0)) {
      continue;
    }
    const p = P(id),
      dmg = +D.pend[id].toFixed(1);
    delete D.pend[id];
    D.sent[id] = G.time + TELL;
    if (p) {
      G.send('hshot', { id, dmg, p: arr(p.p) });
    }
  }
}
function onShot(d, from) {
  const p = P(d.id),
    m = P(D?.monster),
    g = p && D && gunOf(p.id);
  if (
    !on() ||
    !rules() ||
    D.phase != 'hunt' ||
    !g ||
    !m?.alive ||
    p === m ||
    !fromOwner(p, from) ||
    m.p.distanceTo(p.p) > FAR
  ) {
    return;
  }
  // one pickup never does more than all its shots could
  const dmg = Math.min(d.dmg, GUNS[g.w][0] * GUNS[g.w][1] - g.dmg);
  if (!(dmg > 0)) {
    return;
  }
  const hp = Math.max(0, +(D.hp - dmg).toFixed(1));
  G.send('hdo', { k: 'hurt', id: m.id, by: p.id, hp });
  if (!hp) {
    G.send('hend', { n: D.n, win: 'slain' });
  }
}
function guns() {
  if (D.phase == 'hunt') {
    for (const q of D.items) {
      if (q.k == 'gun' && !q.up && G.time >= q.back) {
        q.up = true;
        sound('gun', { p: q.p });
      }
    }
  }
  for (const id in D.gun) {
    const g = D.gun[id];
    if (g.n <= 0 && G.time >= (g.toss ??= G.time + TOSS)) {
      drop(id);
    }
  }
  report();
}

// ---------- the last half minute ----------
// The way out breaks open whatever was done, the monster is wild and smells whoever is not inside something.
// Every page works it out from the clock, so nothing is sent
function endgame() {
  const left = D.at + HUNT - G.time;
  if (D.phase != 'hunt' || left > PANIC) {
    return;
  }
  if (!D.panic) {
    D.panic = true;
    D.smell = G.time + 2;
    G.audio?.play?.('siren', { own: true, vol: 0.6 });
    if (!D.open && D.exit) {
      sound('gate', { own: true });
    }
    hud.panic();
  }
  // said again each time: a late page may have counted the jobs after
  if (D.exit) {
    D.open = true;
  }
  if (G.time >= D.smell) {
    D.smell = G.time + SMELL;
    for (const q of runners()) {
      const h = D.hides[D.in[q.id]];
      if (!h) {
        D.seen[q.id] = G.time + 1.5;
        continue;
      }
      // it smells them in there too: the place rings out
      noise.add(h.p, 2, q.id);
      if (q.id === G.me) {
        G.ui?.toast?.('It smells you', G.PAL.yel);
      }
    }
    if (D.monster === G.me || role(G.me) == 'runner') {
      sound('sniff', { own: true });
    }
  }
  const s = Math.ceil(left);
  if (s <= 10 && s > 0 && s != D.tick) {
    D.tick = s;
    G.audio?.play?.('countdown', { own: true });
  }
}

// ---------- the saw ----------
const open = (id) =>
  on() && D.phase == 'hunt' && role(id) == 'runner' && !!P(id)?.alive && !saved(id) && D.in[id] == null;
// Every hit in the game comes through here instead (js/rules.js). Only the saw of the monster and the guns against it count,
// nothing else hurts or pushes anybody
function hit(t, dmg, o) {
  if (o.w == 'fall') {
    if (G.mine(t)) {
      putBack(t);
    }
    return;
  }
  const by = o.by?.id ?? o.by;
  if (t.id === D.monster) {
    return shotAt(by, dmg, o.w);
  }
  if (
    o.w != SAW ||
    by !== D.monster ||
    !G.mine(P(by)) ||
    !open(t.id) ||
    D.blind > G.time ||
    G.time < (D.used.swing || 0)
  ) {
    return;
  }
  D.used.swing = G.time + 0.2;
  G.send('hswing', { id: by, to: t.id });
}
function shotAt(by, dmg, w) {
  const p = P(by);
  if (D.phase != 'hunt' || !(dmg > 0) || !p || !G.mine(p) || gunOf(by)?.w !== w) {
    return;
  }
  D.pend[by] = Math.min(400, (D.pend[by] || 0) + dmg);
  report();
}
function onSwing(d, from) {
  const m = P(d.id),
    t = P(d.to);
  if (
    !on() ||
    !rules() ||
    !m ||
    !t ||
    d.id !== D.monster ||
    !fromOwner(m, from) ||
    !open(t.id) ||
    D.blind > G.time ||
    m.p.distanceTo(t.p) > 7
  ) {
    return;
  }
  const v = V().subVectors(t.p, m.p).setY(0).normalize();
  G.send('hhit', { id: t.id, left: Math.max(0, lives(t.id) - 1 - (D.hits[t.id] || 0)), p: arr(t.p), d: arr(v) });
}
function onHit(d, from) {
  const t = P(d.id),
    m = P(D?.monster);
  if (!on() || !fromHost(from) || !t || role(t.id) != 'runner' || D.phase == 'reveal') {
    return;
  }
  const w = {
    id: t.id,
    by: D.monster,
    head: false,
    p: d.p,
    w: { saw: SAW, stalk: 'claws', howl: 'bite', puppet: 'strings' }[D.kind],
  };
  // what got them shows on them. The saw makes its own noise, except at the end of a lunge
  if (D.kind != 'saw') {
    look.clawed(t, D.kind);
  } else if (D.dash > G.time) {
    G.audio?.play?.('chainsaw_flesh', { p: t.p });
  }
  D.hits[t.id] = lives(t.id) - d.left;
  D.safe[t.id] = G.time + SAFE;
  if (d.left > 0) {
    D.burst[t.id] = G.time + 2.4;
    G.local('hurt', { ...w, dmg: 50, hp: 50 });
    if (G.mine(t)) {
      push(t, V(d.d[0] * 9, 5, d.d[2] * 9));
    }
    return;
  }
  D.free[t.id] = G.time;
  drop(t.id);
  G.local('die', { ...w, dir: d.d, f: 14 });
  if (t.id === G.me || m?.id === G.me) {
    sound('fright', { own: true, vol: t.id === G.me ? 1 : 0.5 });
  }
  if (t.id === G.me) {
    hud.fright();
  }
  if (rules()) {
    pay(D.monster, 'catch');
  }
}
function push(p, v) {
  if (p.id === G.me) {
    G.player.knock(v);
  } else {
    p.v.add(v);
    if (v.y > 2) {
      p.ground = false;
    }
  }
}

// ---------- what hands can do: flash, peel, hide, work, boo, and what the monsters do ----------
// slack: the host forgives a clock that is a little off
function able(id, k, slack = 0) {
  if (!on() || G.phase != 'play') {
    return false;
  }
  // the monster picks what it is while it is announced
  if (k == 'pick') {
    return id === D.monster && (D.phase == 'reveal' || (D.phase == 'hunt' && G.time < D.at + slack));
  }
  if (D.phase != 'hunt' || G.time + slack < (D.used[id + k] || 0)) {
    return false;
  }
  const r = role(id),
    b = D.bag[id],
    inside = D.in[id] != null,
    dazed = !slack && D.dazed[id] > G.time;
  if (k == 'bat' || k == 'peel') {
    return r == 'runner' && !inside && b?.[k] > 0 && !(k == 'bat' && dazed);
  }
  if (k == 'lamp') {
    return r == 'runner' && !dazed;
  }
  if (k == 'hide') {
    return r == 'runner';
  }
  if (k == 'work' || k == 'miss') {
    return r == 'runner' && !inside;
  }
  if (k == 'boo') {
    return r == 'ghost' && !(id in D.out);
  }
  if (r != 'monster') {
    return false;
  }
  return (
    k == 'smash' ||
    (D.blind < G.time && (k == 'open' || (k == 'claw' && D.kind != 'saw') || beast().tools.some((q) => q[0] == k)))
  );
}
// called for my own players. d: where they look. more: { i, q }
function use(p, k, d?, at = p.p, more?) {
  if (!able(p.id, k)) {
    return false;
  }
  const o = { id: p.id, k, p: arr(at), ...more };
  if (d) {
    o.d = arr(d);
  }
  if (k == 'smash') {
    o.s = (Math.random() * 1e6) | 0;
  }
  if (k == 'step') {
    const to =
      more?.q || monsters.aimStep(D, p, V(p.p.x - Math.sin(p.yaw) * 16, p.p.y, p.p.z - Math.cos(p.yaw) * 16), true);
    if (!to) {
      return false;
    }
    o.q = Array.isArray(to) ? to : arr(to);
  }
  G.send('huse', o);
  const m = P(D.monster);
  if (k == 'boo' && p.id === G.me && m && m.p.distanceTo(p.p) > REACH) {
    G.ui?.toast?.('Too far');
  }
  if (k == 'lunge') {
    const v = V(d.x, 0, d.z).normalize().multiplyScalar(DASH[0]);
    v.y = clamp(d.y * 11, 0, 8) + 5;
    p.v.set(0, 0, 0);
    push(p, v);
  }
  if (k == 'claw') {
    claw(p);
  }
  return true;
}
// my own button, and it did nothing: a sound. Words only for what its tile does not show
function press(p, k, d?, at?, more?) {
  if (use(p, k, d, at, more) || D.phase != 'hunt') {
    return;
  }
  G.audio?.ui?.('error');
  const nowhere = k == 'step' && able(p.id, k) ? 'Nowhere to step' : '';
  const why = (k == 'bat' || k == 'lamp') && D.dazed[p.id] > G.time ? 'Hands shaking' : nowhere;
  if (why) {
    G.ui?.toast?.(why);
  }
}
// hands reach whoever is right in front
function claw(p) {
  const far = beast().reach;
  for (const q of runners()) {
    if (!open(q.id)) {
      continue;
    }
    const x = q.p.x - p.p.x,
      z = q.p.z - p.p.z,
      l = Math.hypot(x, z);
    if (
      l > far ||
      Math.abs(q.p.y - p.p.y) > 2.4 ||
      (l > 1.2 && x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw) < l * 0.55) ||
      !clear(eye(p), V(q.p.x, q.p.y + 1.6, q.p.z))
    ) {
      continue;
    }
    return void G.send('hswing', { id: p.id, to: q.id });
  }
}
const eye = (p) => V(p.p.x, p.p.y + p.eye, p.p.z);
function clear(a, b) {
  const d = V().subVectors(b, a),
    l = d.length();
  return l < 1 || !G.world.ray(a, d.multiplyScalar(1 / l), l - 0.5);
}
const inHide = (i) => Object.keys(D.in).find((id) => D.in[id] === i);
function onUse(d, from) {
  const p = P(d.id),
    m = P(D?.monster);
  if (!p || !fromOwner(p, from) || !able(p.id, d.k, 0.5)) {
    return;
  }
  const at = V(...d.p),
    dir = V(...(d.d || [0, 0, 0])).normalize();
  D.used[p.id + d.k] = G.time + WAIT[d.k];
  if (d.k == 'pick') {
    if (KINDS[d.i] && D.kind != KINDS[d.i]) {
      D.kind = KINDS[d.i];
      if (p.id === G.me) {
        G.audio?.ui?.('press');
      }
    }
  } else if (d.k == 'lamp') {
    // dark, and hard to see
    D.off[p.id] = !D.off[p.id];
    if (p.id === G.me) {
      G.audio?.ui?.('press');
    }
  } else if (d.k == 'bat') {
    D.bag[p.id].bat--;
    look.flash(p, dir);
    sound('flash', near(p));
    if (!rules() || !m?.alive) {
      return;
    }
    const a = eye(p),
      b = V(m.p.x, m.p.y + 1.6, m.p.z),
      to = b.clone().sub(a),
      l = to.length();
    // not twice in a row, or a few friends could keep it blind for good
    if (G.time > D.blind + 4 && l < 16 && (l < 2.5 || to.dot(dir) / l > 0.8) && clear(a, b)) {
      G.send('hdo', { k: 'blind', id: m.id, by: p.id });
    }
  } else if (d.k == 'peel') {
    D.bag[p.id].peel--;
    at.y = G.world.float(at.x, at.z, at.y + 0.6);
    D.peels.push({ p: at, t: G.time });
    if (D.peels.length > MOST) {
      D.peels.shift();
    }
    sound('drop', { p: at });
  } else if (d.k == 'hide') {
    if (!rules()) {
      return;
    }
    const h = D.hides[d.i];
    if (d.i == null) {
      if (D.in[p.id] != null) {
        G.send('hdo', { k: 'unhide', id: p.id, i: D.in[p.id] });
      }
    } else if (h && D.in[p.id] == null && !inHide(d.i) && flat(h.p, p.p) < h.r + 1.6 && Math.abs(h.p.y - p.p.y) < 3) {
      G.send('hdo', { k: 'hide', id: p.id, i: d.i });
    }
  } else if (d.k == 'open') {
    const h = D.hides[d.i];
    if (!rules() || !h || flat(h.p, p.p) > h.r + 3) {
      return;
    }
    G.send('hdo', { k: 'open', id: p.id, i: d.i });
    const who = P(inHide(d.i));
    if (!who) {
      return;
    }
    // dragged out, with one cut to show for it
    G.send('hdo', { k: 'unhide', id: who.id, i: d.i });
    const v = V().subVectors(who.p, p.p).setY(0).normalize();
    G.send('hhit', {
      id: who.id,
      left: Math.max(0, lives(who.id) - 1 - (D.hits[who.id] || 0)),
      p: arr(who.p),
      d: arr(v),
    });
  } else if (d.k == 'work' || d.k == 'miss') {
    const j = D.jobs[d.i];
    if (!j || flat(j.p, p.p) > 5) {
      return;
    }
    if (d.k == 'miss') {
      noise.add(j.p, 2, p.id);
      sound('miss', { p: j.p });
      G.fx?.ring?.(V(j.p.x, j.p.y + 1.4, j.p.z), 3, 0.4, '#ff7a3c');
    }
    if (rules() && !j.done) {
      G.send('hdo', {
        k: 'job',
        id: p.id,
        i: d.i,
        hp: d.k == 'work' ? Math.min(jobs.JOB, +(j.at + PULSE).toFixed(1)) : Math.max(0, +(j.at - 1.5).toFixed(1)),
      });
    }
  } else if (d.k == 'lunge') {
    D.dash = G.time + DASH[1];
    sound('lunge', near(p));
  } else if (d.k == 'claw') {
    D.swipe = G.time;
    D.side = -D.side;
    sound(D.kind == 'howl' ? 'bite' : 'claw', near(p));
  } else if (d.k == 'smash') {
    if (at.distanceTo(p.p) > 6) {
      return;
    }
    if (G.world.blast(at, 1.7, d.s | 0)) {
      G.audio?.play?.('chainsaw_wall', { p: at });
      if (p.id === G.me) {
        G.fx?.shake?.(0.16);
      }
    }
  } else if (d.k == 'boo') {
    look.boo(p.p);
    sound('boo', near(p));
    if (!rules() || !m?.alive) {
      return;
    }
    const l = m.p.distanceTo(p.p);
    if (l > REACH) {
      return;
    }
    G.send('hdo', { k: l < 7 && G.time >= D.stunAt ? 'boo' : 'mark', id: m.id, by: p.id });
    pay(p.id, 'boo');
  } else {
    monsters.use(D, p, d);
  }
}
const JOBSOUND = { gen: 'gen', wires: 'spark', valve: 'valve', bell: 'bell', fuse: 'fuse' };
// what the host saw happen to somebody who is not the monster
function done(d, p) {
  const own = p.id === G.me ? { own: true } : { p: p.p };
  if (d.k == 'hide' || d.k == 'unhide' || d.k == 'cough') {
    const h = D.hides[d.i];
    if (d.k == 'hide') {
      if (!h || role(p.id) != 'runner') {
        return;
      }
      D.in[p.id] = d.i;
      D.since[p.id] = G.time;
      D.hid[p.id] = true;
      p.v.set(0, 0, 0);
    } else {
      delete D.in[p.id];
      delete D.hid[p.id];
      D.still[p.id] = 0;
    }
    // too long in the dust: out, and heard
    if (d.k == 'cough') {
      D.used[p.id + 'hide'] = G.time + REST;
      noise.add(p.p, 2, p.id);
      sound('miss', own);
      if (p.id === G.me) {
        G.ui?.toast?.('You coughed', G.PAL.yel);
      }
    }
    jobs.swing(d.i);
    sound('door', own);
  } else if (d.k == 'job') {
    const j = D.jobs[d.i];
    if (!j || j.done || d.hp == null) {
      return;
    }
    if (d.hp > j.at) {
      j.by = G.time;
      if (Math.floor(d.hp) > Math.floor(j.at)) {
        sound(JOBSOUND[j.k], { p: j.p });
      }
    }
    j.at = clamp(d.hp, 0, jobs.JOB);
    if (j.at < jobs.JOB) {
      return;
    }
    j.done = true;
    sound('done', { own: true, vol: 0.7 });
    G.fx?.confetti?.(V(j.p.x, j.p.y + 2, j.p.z), 16);
    if (!D.open && jobs.done(D) >= D.need) {
      D.open = true;
      sound('gate', { own: true });
      hud.wayOut();
    }
  } else if (d.k == 'out') {
    if (role(p.id) != 'runner') {
      return;
    }
    D.out[p.id] = G.time;
    p.alive = false;
    drop(p.id);
    delete D.hid[p.id];
    sound('free', own);
    if (D.exit) {
      G.fx?.confetti?.(V(D.exit.p.x, D.exit.p.y + 2.5, D.exit.p.z), 40);
    }
    if (rules()) {
      pay(p.id, 'out');
    }
  } else if (role(p.id) == 'runner') {
    monsters.snag(D, p, d.i);
  }
}
// what the host saw happen to the monster
function onDo(d, from) {
  const m = P(d.id);
  if (!on() || !fromHost(from) || !m || D.phase != 'hunt') {
    return;
  }
  if (d.k == 'hide' || d.k == 'unhide' || d.k == 'cough' || d.k == 'job' || d.k == 'out' || d.k == 'snag') {
    return done(d, m);
  }
  if (d.id !== D.monster) {
    return;
  }
  if (d.k == 'open') {
    jobs.swing(d.i);
    return void sound('smash', { p: D.hides[d.i]?.p });
  }
  if (d.k == 'mark') {
    D.mark = G.time + MARK;
    return;
  }
  if (d.k == 'hurt') {
    return hurt(m, d);
  }
  if (d.k == 'blind') {
    D.blind = G.time + BLIND;
    sound('dazed', near(m));
    if (G.mine(m)) {
      m.v.multiplyScalar(0.2);
    }
  } else if (d.k == 'boo') {
    D.mark = G.time + MARK;
    D.stunAt = G.time + STUN;
    sound('growl', near(m));
    if (G.mine(m)) {
      push(m, V(0, 9, 0));
      m.stun = 0.5;
    }
    if (m.id === G.me) {
      G.fx?.shake?.(0.4);
    }
  } else {
    let best = -1,
      l = 4;
    D.peels.forEach((q, i) => {
      const e = q.p.distanceTo(m.p);
      if (e < l) {
        l = e;
        best = i;
      }
    });
    if (best >= 0) {
      D.peels.splice(best, 1);
    }
    sound('slip', near(m));
    look.slip(m);
    if (G.mine(m)) {
      const h = Math.max(6, Math.hypot(m.v.x, m.v.z)),
        f = V(m.v.x, 0, m.v.z).normalize();
      m.v.set(0, 0, 0);
      push(m, f.multiplyScalar(h).setY(6));
      m.stun = SLIP;
    }
    if (m.id === G.me) {
      G.fx?.shake?.(0.5);
      G.player.view.recoil = 0.5;
    }
  }
}
// a shot that hit it. Its own bar, in hundredths, is what hurt() of everybody shows
function hurt(m, d) {
  const dmg = D.hp - d.hp,
    g = gunOf(d.by);
  if (!(dmg > 0)) {
    return;
  }
  D.hp = d.hp;
  D.last = d.by;
  D.sore = G.time + SORE;
  if (g) {
    g.dmg += dmg;
  }
  G.local('hurt', {
    id: m.id,
    by: d.by,
    dmg,
    head: false,
    hp: (100 * D.hp) / D.hpMax,
    p: arr(m.p),
    w: g?.w ?? null,
    s: 0,
  });
  if (G.time > D.growl) {
    D.growl = G.time + 1;
    sound('growl', near(m));
  }
  if (rules() && G.time > (D.paidHit[d.by] || 0)) {
    D.paidHit[d.by] = G.time + 1;
    pay(d.by, 'hit');
  }
}
// what a thing does, the first time I pick one up
const LEARN = { bat: 'Flash: blinds it up close', peel: 'Peel: drop it, it slips', gun: 'Gun: shoot the monster down' },
  learnt = new Set();
function learn(p, k) {
  if (p.id !== G.me || learnt.has(k)) {
    return;
  }
  learnt.add(k);
  G.ui?.toast?.(LEARN[k]);
}
function onItem(d, from) {
  const q = D?.items[d.i],
    p = P(d.id);
  if (!on() || !fromHost(from) || d.n !== D.n || !q || !p) {
    return;
  }
  const heard = p.id === G.me ? { own: true } : { p: q.p, vol: 0.5 };
  if (q.k == 'gun') {
    drop(p.id);
    D.gun[p.id] = { w: q.w, n: q.n, dmg: 0 };
    learn(p, 'gun');
    dress(p);
    sound('pick', heard);
    q.t++;
    place(q, d.i);
    q.back = G.time + AGAIN;
    q.up = false;
    return;
  }
  q.back = G.time + BACK;
  const b = (D.bag[p.id] ||= { bat: 0, peel: 0 });
  b[q.k] = Math.min(BAG, b[q.k] + 1);
  learn(p, q.k);
  sound('pick', heard);
}

// ---------- the host watches ----------
function judge() {
  const m = P(D.monster),
    l = runners(),
    t = G.time;
  if (!m) {
    return G.send('hend', { n: D.n, win: 'left' });
  }
  if (D.phase != 'hunt') {
    return;
  }
  if (!l.length) {
    // caught them all, unless somebody got out before: or they all just left
    const caught = Object.keys(D.free).length ? 'monster' : 'left';
    return G.send('hend', { n: D.n, win: Object.keys(D.out).length ? 'runners' : caught });
  }
  if (t >= D.at + HUNT) {
    return G.send('hend', { n: D.n, win: 'runners' });
  }
  const e = D.open && D.exit?.p;
  if (e) {
    for (const p of l) {
      if (p.alive && D.in[p.id] == null && flat(e, p.p) < 1.6 && Math.abs(e.y - p.p.y) < 2.5) {
        G.send('hdo', { k: 'out', id: p.id });
      }
    }
  }
  for (const p of l) {
    if (D.in[p.id] != null && t > (D.since[p.id] || 0) + STAY) {
      G.send('hdo', { k: 'cough', id: p.id, i: D.in[p.id] });
    }
  }
  for (const p of l) {
    D.items.forEach((q, i) => {
      const free = q.k == 'gun' ? !D.gun[p.id] : (D.bag[p.id]?.[q.k] ?? BAG) < BAG;
      if (t > q.back && p.alive && free && flat(q.p, p.p) < NEAR && Math.abs(q.p.y - p.p.y) < 2.2) {
        G.send('hitem', { n: D.n, i, id: p.id });
      }
    });
  }
  if (m.stun <= 0) {
    for (const q of D.peels) {
      if (t - q.t > 0.5 && flat(q.p, m.p) < 1.1 && Math.abs(q.p.y - m.p.y) < 0.9) {
        return G.send('hdo', { k: 'slip', id: m.id });
      }
    }
  }
}

// ---------- my own hands ----------
const was = { alt: false, fire: false },
  aimV = V(),
  walk = V();
function dress(p) {
  const g = D.gun[p.id],
    own = p.id === D.monster,
    saw = D.kind == 'saw' ? SAW : null,
    held = own ? saw : (g?.w ?? null),
    w = D.phase == 'wait' ? null : held;
  if (p.w === w) {
    return;
  }
  p.w = w;
  p.load = w ? [w] : [];
  p.power = null;
  if (g && w) {
    p.ammo[w] = g.n;
  }
}
const lookOf = (p) => {
  const k = Math.cos(p.pitch);
  return aimV.set(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k);
};
// what the use key would do for me right now: { k: 'open'|'leave'|'work'|'hide', i }, or null
const ask = { k: '', i: 0 },
  answer = (k, i) => {
    ask.k = k;
    ask.i = i;
    return ask;
  };
function prompt() {
  const p = G.self();
  if (!on() || D.phase != 'hunt' || !p?.alive) {
    return null;
  }
  const r = role(p.id),
    near = (h, more) => flat(h.p, p.p) < h.r + more && Math.abs(h.p.y - p.p.y) < 2.5;
  if (r == 'monster') {
    const i = D.hides.findIndex((h) => near(h, 0.8));
    return i < 0 || !able(p.id, 'open') ? null : answer('open', i);
  }
  if (r != 'runner') {
    return null;
  }
  if (D.in[p.id] != null) {
    return answer('leave', D.in[p.id]);
  }
  // with the way out open the jobs are for nothing
  let i = D.open ? -1 : D.jobs.findIndex((j) => !j.done && flat(j.p, p.p) < 2.8 && Math.abs(j.p.y - p.p.y) < 2.5);
  if (i >= 0) {
    return answer('work', i);
  }
  i = D.hides.findIndex((h) => near(h, 0.3));
  return i < 0 || inHide(i) ? null : answer('hide', i);
}
// my own job: held down, and now and then a beat to hit: jump, fire, or a tap on the bar. G.horror.beat is for the HUD
const beat = { i: -1, n: 0, at: -1, next: 0, pulse: 0, zone: 0.6, t: -9, ok: -9, bad: -9, tap: false };
function missed(p) {
  beat.bad = G.time;
  beat.at = -1;
  beat.next = G.time + rr(1.6, 3);
  use(p, 'miss', null, p.p, { i: beat.i });
}
function work(p, I, i, fire) {
  const t = G.time;
  if (beat.i !== i || beat.n !== D.n || t - beat.t > 0.3 || t < beat.t) {
    // the same job again keeps its next beat, and pays nothing for a tap
    if (beat.i !== i || beat.n !== D.n) {
      beat.next = t + rr(1.4, 2.4);
      beat.ok = beat.bad = -9;
    }
    beat.i = i;
    beat.n = D.n;
    beat.at = -1;
    beat.pulse = t + PULSE;
  }
  beat.t = t;
  const strike = I.jumpHit || fire || beat.tap;
  beat.tap = false;
  if (t >= beat.pulse) {
    beat.pulse = t + PULSE;
    use(p, 'work', null, p.p, { i });
  }
  if (beat.at < 0 && t >= beat.next) {
    beat.at = t;
    beat.zone = rr(0.45, 0.7);
    G.audio?.ui?.('press');
  }
  if (beat.at >= 0) {
    const k = (t - beat.at) / BEAT;
    if (strike || k > 1) {
      if (strike && k >= beat.zone - 0.03 && k <= beat.zone + ZONE + 0.03) {
        beat.ok = t;
        sound('ok', { own: true });
        beat.at = -1;
        beat.next = t + rr(1.6, 3);
      } else {
        missed(p);
      }
    }
  }
  I.jump = I.jumpHit = I.jet = I.fire = I.fireHit = false;
  I.fwd = I.strafe = 0;
}
// Called by js/player.js before it looks at the keys. True: a ghost flies, and the camera is done
function control(raw) {
  const I = G.input,
    p = G.self();
  if (!on() || !I || !p) {
    return false;
  }
  const play = G.canPlay(),
    alt = I.alt && !was.alt && play,
    fire = I.fire && !was.fire && play,
    r = D.phase == 'wait' ? '' : role(p.id);
  was.alt = I.alt;
  was.fire = I.fire;
  // nobody zooms here, that button does something else
  if (I.alt) {
    I.alt = false;
    I.unzoom?.();
  }
  p.sneak = false;
  if (p.alive) {
    const q = play ? prompt() : null;
    // letting go while the beat runs is a miss
    if (
      beat.at >= 0 &&
      play &&
      beat.n === D.n &&
      !D.open &&
      !D.jobs[beat.i]?.done &&
      (!I.use || q?.k != 'work' || q.i !== beat.i)
    ) {
      missed(p);
    }
    if (r == 'monster') {
      // a pad has no number keys: the shoulder buttons go through the four
      const turn = Number(!!I.powerHit) - Number(!!I.flingHit);
      if (turn && D.phase == 'reveal' && play) {
        use(p, 'pick', null, p.p, { i: (KINDS.indexOf(D.kind) + turn + KINDS.length) % KINDS.length });
      }

      const key = beast().tools[1][0];
      if (D.kind == 'puppet') {
        if (alt) {
          press(p, 'string', lookOf(p));
        }
        if (I.powerHit) {
          press(p, 'puppet', lookOf(p));
        }
      } else if (alt) {
        press(p, key, lookOf(p));
      }
      if (q && I.useHit) {
        press(p, 'open', null, p.p, { i: q.i });
      }
      if (D.blind > G.time || D.phase != 'hunt') {
        I.fire = false;
      } else if (I.fire) {
        saw(p);
        if (D.kind != 'saw') {
          use(p, 'claw');
          I.fire = false;
        }
      }
      if (I.fwd > 0 && play) {
        bump(p, -Math.sin(p.yaw), -Math.cos(p.yaw));
      }
    } else if (r) {
      // the slide key sneaks here: slow, and not heard
      if (I.slide) {
        p.sneak = true;
        I.slide = I.slideHit = false;
      }
      const busy = q?.k == 'work' && I.use;
      if (q?.k == 'work') {
        if (I.use) {
          work(p, I, q.i, fire);
        }
      } else if (q?.k == 'hide' && I.useHit) {
        press(p, 'hide', null, p.p, { i: q.i });
      } else if (q && I.useHit) {
        use(p, 'hide');
      }
      // with a gun the button is the trigger, as everywhere
      const gun = !!D.gun[p.id];
      // a torch that is away comes out first
      if (I.powerHit || (fire && !busy && !gun && D.off[p.id])) {
        press(p, 'lamp');
      } else if (fire && !busy && !gun) {
        press(p, 'bat', lookOf(p));
      }
      if (alt) {
        press(p, 'peel', null, walk.set(p.p.x + Math.sin(p.yaw) * 0.9, p.p.y, p.p.z + Math.cos(p.yaw) * 0.9));
      }
      if (!gun || D.phase == 'reveal' || D.in[p.id] != null) {
        I.fire = false;
      }
    }
    return false;
  }
  if (r != 'ghost' || G.time - (D.free[p.id] ?? D.out[p.id] ?? -9) < 2) {
    return false;
  }
  if ((fire || alt) && !(p.id in D.out)) {
    press(p, 'boo');
  }
  fly(p, I, raw, play);
  return true;
}
// a wall in front of the saw does not stay there for long
function saw(p) {
  if (!able(p.id, 'smash')) {
    return;
  }
  const h = G.world.ray(eye(p), lookOf(p), 3);
  if (h?.kind == 'block') {
    use(p, 'smash', null, h.p);
  }
}
// a thin wall or a door does not even need the saw: it runs right through. Thick ones have to be cut
function bump(p, x, z) {
  if (!able(p.id, 'smash') || D.phase != 'hunt') {
    return;
  }
  for (const y of [0.7, 2]) {
    const h = G.world.ray(V(p.p.x, p.p.y + y, p.p.z), V(x, 0, z), 1.5);
    if (h?.kind == 'block' && (D.dash > G.time || !G.world.solid(h.p.x + x * 1.7, h.p.y, h.p.z + z * 1.7))) {
      return void use(p, 'smash', null, h.p);
    }
  }
}
function fly(p, I, raw, play) {
  const cam = G.cam,
    k = Math.cos(p.pitch),
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    f = play ? I.fwd : 0,
    r = play ? I.strafe : 0;
  p.yaw = Math.atan2(Math.sin(p.yaw - I.lookX), Math.cos(p.yaw - I.lookX));
  p.pitch = clamp(p.pitch + I.lookY, -1.5, 1.5);
  walk
    .set(
      -s * k * f + c * r,
      Math.sin(p.pitch) * f + (play ? (I.jump ? 1 : 0) - (I.slide ? 1 : 0) : 0),
      -c * k * f - s * r,
    )
    .clampLength(0, 1)
    .multiplyScalar(13);
  p.v.lerp(walk, 1 - Math.exp(-4 * raw));
  drift(p, raw);
  cam.position.set(p.p.x, p.p.y + p.eye + (calm.matches ? 0 : Math.sin(G.time * 2) * 0.1), p.p.z);
  const sway = calm.matches ? 0 : 1;
  cam.rotation.set(p.pitch, p.yaw, (-r * 0.05 + Math.sin(G.time * 1.3) * 0.015) * sway, 'YXZ');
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
// the bins and wardrobes of the mode are no voxels: nobody walks through them
function solid(p, h) {
  const x = p.p.x - h.p.x,
    z = p.p.z - h.p.z,
    d = Math.hypot(x, z),
    r = h.k == 'bin' ? 1.05 : 1.2;
  if (d >= r || d < 0.01 || Math.abs(p.p.y - h.p.y) > 2) {
    return;
  }
  p.p.x = h.p.x + (x / d) * r;
  p.p.z = h.p.z + (z / d) * r;
}
// hurt: slower for a moment. The Stalker is slow while watched. Faster in the last half minute
function monsterPace(M, t) {
  const watched = D.kind == 'stalk' && D.watched ? 0.55 : M.pace;
  return (D.sore > t ? 1 : watched) * (D.panic ? RAGE : 1);
}
// slowed by a trap beats the burst after a cut beats sneaking
function runnerPace(p, t) {
  if ((D.slow[p.id] || 0) > t) {
    return 0.45;
  }
  if ((D.burst[p.id] || 0) > t) {
    return 1.38;
  }
  return p.sneak ? SNEAK : 1;
}
function roles(dt) {
  const t = G.time,
    m = P(D.monster),
    M = beast();
  D.close = 99;
  // the Stalker is slow while somebody looks at it. Asked a few times a second
  if (D.kind == 'stalk' && m && D.phase == 'hunt' && t > D.look) {
    D.look = t + 0.15;
    D.watched = monsters.watched(D, m);
  }
  for (const p of people()) {
    const r = D.phase == 'wait' ? 'runner' : role(p.id);
    dress(p);
    p.thin = p.tall = 1;
    if (r == 'ghost') {
      p.alive = false;
      delete D.hid[p.id];
      delete D.in[p.id];
      continue;
    }
    if (r == 'monster' && D.win == 'slain') {
      p.alive = false;
      continue;
    }
    if (!p.alive && D.phase != 'wait') {
      if (G.mine(p)) {
        settle(p);
      } else {
        p.alive = true;
      }
    }
    const it = r == 'monster' && D.phase != 'wait';
    p.loom = it ? 1.32 : 1; // how big it is drawn. The body stays the same, so it fits where others fit
    if (it) {
      p.thin = M.thin;
      p.tall = M.tall;
    }
    p.pace = it ? monsterPace(M, t) : runnerPace(p, t);
    p.tank = it ? 1 : 0.5;
    if (it) {
      // whoever is in the way of a lunge gets the saw
      if (D.dash > t && G.mine(p)) {
        for (const q of runners()) {
          if (q.p.distanceTo(p.p) < 2.5) {
            hit(q, 1, { w: SAW, by: p.id });
          }
        }
      }
      continue;
    }
    if (m && p.id === G.me) {
      D.close = m.p.distanceTo(p.p);
    }
    if (D.in[p.id] != null) {
      D.hid[p.id] = true;
      p.v.set(0, 0, 0);
      continue;
    }
    if (G.mine(p)) {
      for (const h of D.hides) {
        if (h.own) {
          solid(p, h);
        }
      }
    }
    // somebody who does not move in a bush is not there
    const in_ = (G.world.map?.hides || []).some((h) => flat(h.p, p.p) < h.r && Math.abs(h.p.y - p.p.y) < 2);
    D.still[p.id] = in_ && Math.hypot(p.v.x, p.v.y, p.v.z) < 1.6 ? (D.still[p.id] || 0) + dt : 0;
    if (D.still[p.id] > 0.5) {
      D.hid[p.id] = true;
    } else {
      delete D.hid[p.id];
    }
  }
}
export function update(g, dt) {
  if (!on()) {
    return;
  }
  const raw = dt > 0 ? G.raw || dt : 0;
  if (G.phase == 'play') {
    if (D.phase == 'reveal' && G.time >= D.at) {
      D.phase = 'hunt';
      hud.hunt();
    }
    roles(dt);
    endgame();
    if (D.phase == 'wait') {
      // others need a moment to get here
      D.waitT += raw;
      if (rules() && people().length > 1 && D.waitT > (G.online ? 1.5 : 0.2)) {
        next();
      }
    } else if (D.phase == 'end') {
      // all alone there is no next round, or empty ones would race by
      if ((D.endT -= raw) <= 0) {
        if (D.n >= D.of || (rules() && people().length < 2)) {
          D.done = true;
        } else if (rules()) {
          next();
        }
      }
    } else if (rules()) {
      judge();
    }
    guns();
    if (D.phase != 'wait') {
      noise.update(D);
      monsters.update(D, dt, rules());
    }
    // everybody counts along, so that the next host does not pay twice
    const day = Math.floor((G.time - D.at) / PAYDAY);
    if (D.phase == 'hunt' && day > D.paid) {
      D.paid = day;
      if (rules()) {
        for (const p of runners()) {
          pay(p.id, 'alive');
        }
      }
    }
    bots.ghosts(dt);
  }
  if (G.phase == 'play') {
    fear.update(G.raw || 0);
  }
  look.update(dt);
  if (D.phase == 'wait' || G.screen == 'results' || G.screen == 'unlocked') {
    jobs.hide();
    monsters.hide();
  } else {
    jobs.draw(D, G.raw || 0);
    monsters.draw(D);
  }
  hud.update();
}

// ---------- late joiners ----------
function snapshot() {
  if (!on()) {
    return null;
  }
  const { n, of, phase, monster, seed, at, ids, win, endT, hits, free, bag, paid } = D;
  return {
    n,
    of,
    phase,
    monster,
    seed,
    at,
    ids: [...ids],
    win,
    endT,
    kind: KINDS.indexOf(D.kind),
    jobs: jobs.snap(D),
    in: { ...D.in },
    out: { ...D.out },
    strings: D.strings.map((q) => [...arr(q.p), +q.yaw.toFixed(2), q.n]),
    off: { ...D.off },
    hits: { ...hits },
    free: { ...free },
    bag: structuredClone(bag),
    paid,
    hp: D.hp,
    gun: structuredClone(D.gun),
    turns: D.items.map((q) => q.t || 0),
    away: D.items.map((q) => Math.max(0, +(q.back - G.time).toFixed(1))),
    peels: D.peels.map((q) => arr(q.p)),
  };
}
function restore(s) {
  if (
    !on() ||
    !s ||
    typeof s !== 'object' ||
    !Number.isInteger(s.n) ||
    s.n < 1 ||
    s.n < D.n ||
    !P(s.monster) ||
    !Array.isArray(s.ids)
  ) {
    return;
  }
  if (s.n > D.n) {
    begin(
      { n: s.n, of: clamp(s.of | 0, 1, 12), m: s.monster, seed: num(s.seed), at: num(s.at), ids: s.ids.slice(0, 8) },
      true,
    );
    // came in the middle of a round: say why there is nothing to hold
    if (!s.ids.includes(G.me) && s.phase == 'hunt') {
      G.ui?.banner?.('You are a ghost', 'Until the next round');
    }
  }
  D.at = clamp(num(s.at), G.time - HUNT - 9, G.time + REVEAL + 1);
  G.endsAt = D.at + HUNT;
  D.paid = clamp(num(s.paid) | 0, 0, 12);
  for (const p of people()) {
    const o = (k) => (s[k] && Object.hasOwn(s[k], p.id) ? s[k][p.id] : null),
      b = o('bag');
    D.hits[p.id] = clamp(num(o('hits')) | 0, 0, LIVES);
    D.off[p.id] = o('off') === true;
    D.since[p.id] = G.time;
    if (o('free') != null) {
      D.free[p.id] = num(o('free'));
    }
    D.bag[p.id] = { bat: clamp(num(b?.bat) | 0, 0, BAG), peel: clamp(num(b?.peel) | 0, 0, BAG) };
  }
  D.items.forEach((q, i) => {
    const gun = q.k == 'gun';
    if (gun) {
      q.t = clamp(num(s.turns?.[i]) | 0, 0, 30);
      place(q, i);
    }
    q.back = G.time + clamp(num(s.away?.[i]), 0, gun ? HUNT : BACK);
    if (gun) {
      q.up = G.time >= q.back;
    }
  });
  D.gun = {};
  for (const p of people()) {
    const g = s.gun && Object.hasOwn(s.gun, p.id) ? s.gun[p.id] : null;
    if (g && Object.hasOwn(GUNS, g.w)) {
      D.gun[p.id] = {
        w: g.w,
        n: clamp(num(g.n) | 0, 0, GUNS[g.w][0]),
        dmg: clamp(num(g.dmg), 0, GUNS[g.w][0] * GUNS[g.w][1]),
      };
    }
  }
  if (KINDS[s.kind]) {
    D.kind = KINDS[s.kind];
  }
  D.jobs.forEach((j, i) => {
    j.at = clamp(num(s.jobs?.[i]), 0, jobs.JOB);
    j.done = j.at >= jobs.JOB;
  });
  D.open = D.need > 0 && jobs.done(D) >= D.need;
  D.in = {};
  D.out = {};
  for (const p of people()) {
    const o = (k) => (s[k] && Object.hasOwn(s[k], p.id) ? s[k][p.id] : null),
      i = o('in');
    if (Number.isInteger(i) && D.hides[i]) {
      D.in[p.id] = i;
    }
    if (o('out') != null) {
      D.out[p.id] = num(o('out'));
    }
  }
  D.strings = (Array.isArray(s.strings) ? s.strings : [])
    .slice(0, 6)
    .filter((q) => Array.isArray(q) && q.length == 5 && q.every((x) => Number.isFinite(x)))
    .map((q) => ({ p: V(q[0], q[1], q[2]), yaw: q[3], n: q[4] & 63 }));
  D.sn = D.strings.at(-1)?.n || 0;
  D.hp = clamp(num(s.hp, D.hpMax), 0, D.hpMax);
  if (P(D.monster)) {
    P(D.monster).hp = (100 * D.hp) / D.hpMax;
  }
  D.peels = (Array.isArray(s.peels) ? s.peels : [])
    .slice(0, MOST)
    .filter((q) => Array.isArray(q) && q.length == 3 && q.every((x) => isFinite(x)))
    .map((q) => ({ p: V(...q), t: G.time }));
  if (s.phase == 'end') {
    Object.assign(D, { phase: 'end', win: WINS.includes(s.win) ? s.win : 'left', endT: END });
  } else if (G.time >= D.at) {
    D.phase = 'hunt';
  }
}

// how far away a name can be read: a hidden runner or the monster never gives itself away
function tag(p) {
  if (D.phase == 'wait' || D.hid[p.id] || p.id === D.monster) {
    return 0;
  }
  const mine = role(G.me);
  if (mine == 'ghost') {
    return 30;
  }
  return mine == 'monster' ? 9 : 14;
}

// ---------- module ----------
export function init(g) {
  G = g;
  look.init(G);
  hud.init(G);
  bots.init(G);
  fear.init(G);
  monsters.init(G);
  jobs.init(G);
  noise.init(G);
  G.horror = {
    get on() {
      return on();
    },
    get s() {
      return D;
    },
    get done() {
      return !!D?.done;
    },
    get left() {
      if (D?.phase == 'wait') {
        return HUNT;
      }
      return D?.phase == 'end' ? 0 : clamp(D.at + HUNT - G.time, 0, HUNT);
    },
    role,
    runners,
    hit,
    armed,
    settle,
    STAY,
    control,
    use,
    able,
    drift,
    bump,
    saw,
    snapshot,
    restore,
    WAIT,
    prompt,
    beat,
    BEAT,
    ZONE,
    // nobody moves before the hunt begins, if it is the monster. Nor does who sits in a hiding place
    frozen: (p) => on() && ((D.phase == 'reveal' && p.id === D.monster) || D.in[p?.id] != null),
    // not drawn: they are inside something
    in: (id) => on() && D.in[id] != null,
    // the touch buttons ask
    puppeteer: () => on() && D.kind == 'puppet' && D.monster === G.me,
    tag,
    think: bots.think,
    act: bots.act,
    after: hud.after,
    // js/rules.js calls this before anybody is put anywhere
    clear() {
      D = G.mode == 'horror' ? fresh() : null;
    },
  };
  for (const [t, f] of Object.entries({
    hround: onRound,
    hend: onEnd,
    hswing: onSwing,
    hhit: onHit,
    huse: onUse,
    hdo: onDo,
    hitem: onItem,
    hshot: onShot,
    shot: onFired,
  })) {
    G.on(t, f);
  }
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    D.ids = D.ids.map((id) => (id === from ? to : id));
    if (D.monster === from) {
      D.monster = to;
    }
    if (D.last === from) {
      D.last = to;
    }
    for (const k of [
      'been',
      'since',
      'hits',
      'safe',
      'free',
      'bag',
      'burst',
      'hid',
      'still',
      'spots',
      'gun',
      'had',
      'pend',
      'sent',
      'paidHit',
      'off',
      'in',
      'out',
      'seen',
      'slow',
      'dazed',
    ]) {
      if (from in D[k]) {
        D[k][to] = D[k][from];
        delete D[k][from];
      }
    }
  });
}
export function reset(g, mode) {
  was.alt = was.fire = true;
  if (mode == 'horror') {
    for (const w of [SAW, 'claws', ...Object.keys(GUNS)]) {
      G.assets?.want?.(w);
    }
  }
  look.reset(mode);
  hud.reset();
  bots.reset();
  noise.clear();
  jobs.reset();
  monsters.hide();
}
