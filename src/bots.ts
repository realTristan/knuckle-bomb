// Computer monkes and practice dummies. The host runs them, with the player's body (bots/body.js),
// a coarse map of places to stand (bots/nav.js) and the same weapons as everybody else.
// G.bots = { fill(n) sets the number of bots, remove(id), sparring(n), dummies, skill }
import { gone, front } from './zombies/moves.ts';
import { KINDS } from './zombies/kinds.ts';
import { V, WEAPONS, SHELF, CHARS, FITS, makePlayer, clamp, lerp, rr, pick } from './core.ts';
import { STYLES, TITLES } from './names.ts';
import { tierOf, botPr } from './ranks.ts';
import { presOf, wonOf, onlyEarned } from './road.ts';
import { makeNav, WALK, DROP, UP, LEAP } from './bots/nav.ts';
import { makeBody, move, clean, fling } from './bots/body.ts';
import { EMOTES } from './anim.ts';
import { MORE, specials, newSpecials } from './guns/index.ts';
import type { BotsApi } from './types/body.ts';

// Names come from the same two word lists the net module uses, so they read the same on every screen.
// brave: fights on when hurt. zip: hops, slides and flings. greed: bananas and crates. drives: loves a car. taunt: shows off.
export const CAST = [
  ['Big Banana', 0.9, 0.3, 0.5, 0.5, 0.6],
  ['Tiny Chimp', 0.8, 0.9, 0.4, 0.2, 0.5],
  ['Mad Mango', 1, 0.6, 0.2, 0.6, 0.4],
  ['Lazy Peel', 0.4, 0.2, 0.7, 0.9, 0.8],
  ['Loud Monke', 0.8, 0.4, 0.4, 0.5, 1],
  ['Sir Coconut', 0.6, 0.5, 0.9, 0.3, 0.7],
  ['Turbo Chimp', 0.6, 1, 0.5, 0.9, 0.4],
  ['Sneaky Bongo', 0.3, 0.8, 0.8, 0.2, 0.3],
  ['Funky Monke', 0.6, 0.7, 0.5, 0.3, 1],
  ['Grumpy Knuckles', 1, 0.4, 0.3, 0.4, 0.2],
  ['Sir Bongo', 0.5, 0.6, 0.6, 0.6, 0.8],
  ['Turbo Peel', 0.5, 1, 0.7, 0.4, 0.5],
  ['Mad Coconut', 1, 0.8, 0.2, 0.7, 0.5],
  ['Sneaky Mango', 0.3, 0.9, 1, 0.1, 0.4],
  ['Loud Bongo', 0.9, 0.5, 0.3, 0.5, 1],
  ['Grumpy Chimp', 0.9, 0.3, 0.5, 0.3, 0.2],
];
// gravity and upward kick of things that fly in an arc, so bots can aim over the distance
const ARC = { toaster: [17, 2.2], freeze: [10, 1.4], disco: [20, 4], jam: [22, 5], nuke: [9, 3.5], blackhole: [13, 3] };
const MAIN = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].power && !MORE[k]);
const LONG = ['minigun', 'rpg', 'freeze', 'toaster', 'sniper'];
const HOMING = ['bees', 'jam']; // these find their target alone, so bots carry and use them less
// what the packs say: arc as above, long and homing as in the lists, min = not closer than this, feet = aim at the floor
const TIP = { rpg: { min: 4, feet: 1 }, nuke: { min: 13 } };
for (const k in MORE) {
  const q = (TIP[k] = MORE[k].bot);
  if (q.arc) {
    ARC[k] = q.arc;
  }
  if (q.homing) {
    HOMING.push(k);
  }
}
const SEATS = 8,
  THINK = 0.1,
  PI = Math.PI;

// How good the bots are, picked by the player. Medium changes nothing, the others bend what a bot does anyway.
// skill, lift: on top of the skill that follows the player. react, aim (error), settle, turn, lead, burst, rest, memory, dodge,
// jet, ups (way it goes for power ups), pick (of weapons), wait (for the power weapon) are factors. head: chance to aim there.
// pause: stops a second, per second. lifts: how far it goes to lift a friend. mercy: lets a person with less health than this off. Rest is Horror, see horror/bots.js
export const LEVEL = {
  easy: {
    skill: 0.35,
    lift: 0,
    react: 2.4,
    aim: 1.3,
    settle: 0.5,
    turn: 0.55,
    lead: 0.3,
    head: 0,
    burst: 0.7,
    rest: 1.7,
    memory: 0.4,
    dodge: 0.35,
    jet: 0,
    ups: 0.45,
    pick: 0.35,
    wait: 1.5,
    power: false,
    cover: false,
    mercy: 35,
    pause: 0.22,
    see: 0.65,
    lunge: 0.3,
    hides: 0.4,
    pace: 0.9,
    bolt: 2.6,
    sneak: false,
    lifts: 16,
  },
  medium: {
    skill: 1,
    lift: 0,
    react: 1,
    aim: 1,
    settle: 1,
    turn: 1,
    lead: 1,
    head: 0,
    burst: 1,
    rest: 1,
    memory: 1,
    dodge: 1,
    jet: 1,
    ups: 1,
    pick: 1,
    wait: 1,
    power: true,
    cover: false,
    mercy: 0,
    pause: 0,
    see: 1,
    lunge: 1,
    hides: 1,
    pace: 1,
    bolt: 1,
    sneak: true,
    lifts: 30,
  },
  hard: {
    skill: 0.45,
    lift: 0.55,
    react: 0.75,
    aim: 0.6,
    settle: 1.6,
    turn: 1.2,
    lead: 1.2,
    head: 0.3,
    burst: 1.4,
    rest: 0.6,
    memory: 2,
    dodge: 1.8,
    jet: 2,
    ups: 1.6,
    pick: 1.5,
    wait: 0.4,
    power: true,
    cover: true,
    mercy: 0,
    pause: 0,
    see: 1.3,
    lunge: 2.2,
    hides: 2,
    pace: 1,
    bolt: 1,
    sneak: true,
    lifts: 90,
  },
};
export const level = () => LEVEL[G.net?.level || G.save.data.set.bots] || LEVEL.medium;

let G,
  W,
  nav = null,
  navMap = null,
  count = 0,
  skill = 0.28,
  tuneT = 0,
  order = 0,
  paths = 0,
  ray = 0;
const brains = new Map(),
  dummies = [],
  closet = [];
const A = V(),
  B = V(),
  C = V(),
  aim = V();
const has = (p, k) => p.st[k] > G.time;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const isBot = (p) => p.bot && !p.dummy;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gauss = () => (Math.random() + Math.random() + Math.random()) * 2 - 3;

// ---------- coming and going ----------
// one part of a new bot's looks: the plain one (0) with this chance, else what other() gives
const orPlain = (chance: number, other: () => number) => (Math.random() < chance ? 0 : other());
function addBot() {
  const used = new Set();
  for (const p of G.players.values()) {
    used.add(p.name);
  }
  const open = CAST.filter((c) => !used.has(c[0])),
    who = pick(open.length ? open : CAST);
  const more = specials().filter((k) => !MORE[k].bot.no),
    all = [...MAIN, ...more, ...more],
    load = [pick([...LONG, ...more.filter((k) => MORE[k].bot.long)])];
  while (load.length < 3) {
    const k = pick(all);
    if (!load.includes(k) && (!HOMING.includes(k) || Math.random() < 0.35)) {
      load.push(k);
    }
  }
  // every other skin is one more program for the graphics card, so a match has only a few
  // the nuke launcher is rare, and only for the far shot
  if (Math.random() < 0.07) {
    load[2] = 'nukelauncher';
  }
  while (closet.length < 3) {
    const s = pick(SHELF);
    if (s && !tierOf(s) && !onlyEarned('skin', s) && !closet.includes(s)) {
      closet.push(s);
    }
  }
  // a bot that has prestiged may wear what that gave, nothing higher
  const pr = botPr(who[0], G.net?.level || G.save.data.set.bots),
    may = (kind, l) => l.map((_, i) => i).filter((i) => i && !wonOf(kind, i) && presOf(kind, i) <= pr);
  const fits = may('avatar', FITS),
    tags = may('tag', STYLES),
    mine = (kind, l) => (pr && Math.random() < 0.7 ? l.findIndex((_, i) => presOf(kind, i) == pr) : -1);
  // on Hard one now and then wears what Zombies or Horror give
  const hard = (G.net?.level || G.save.data.set.bots) == 'hard',
    rare = (kind, l) => (hard && Math.random() < 0.05 ? pick(l.filter((i) => wonOf(kind, i))) : null);
  const wonFit = rare(
      'avatar',
      FITS.map((_, i) => i),
    ),
    wonSkin = rare('skin', SHELF);
  const fit = wonFit ?? mine('avatar', FITS),
    title = mine('title', TITLES),
    tag = mine('tag', STYLES);
  const p = makePlayer({
    id: 'b' + (count++).toString(36) + ((Math.random() * 46656) | 0).toString(36),
    name: who[0],
    bot: true,
    owner: G.me,
    look: {
      char: (Math.random() * CHARS.length) | 0,
      fit: fit > 0 ? fit : orPlain(0.35, () => pick(fits)),
      skin: wonSkin ?? (Math.random() < 0.2 ? 0 : pick(closet)),
      tag: tag > 0 ? tag : orPlain(0.5, () => pick(tags)),
      title: title > 0 ? title : orPlain(0.6, () => 1 + ((Math.random() * 7) | 0)),
    },
    load,
    w: load[0],
    alive: false,
  });
  p.p.set(0, -5, 0);
  G.players.set(p.id, p);
  G.local('join', { id: p.id });
}
function remove(id) {
  const p = G.players.get(id);
  if (!p || !p.bot) {
    return;
  }
  G.local('gone', { id });
  G.players.delete(id);
}
function fill(n) {
  if (!G.isHost || G.mode == 'menu') {
    return;
  }
  const bots = [],
    all = [...G.players.values()].filter((p) => !p.dummy);
  for (const p of all) {
    if (p.bot) {
      bots.push(p);
    }
  }
  n = clamp(n | 0, 0, (dueling() && !G.cup?.on ? 2 : G.variants.seats(SEATS)) - (all.length - bots.length));
  // the ones with the fewest bananas leave first
  // and the monster of a round that runs last of all
  const H = G.horror?.on && G.horror.s,
    keep = H && H.phase != 'wait' ? H.monster : null;
  bots.sort((a, b) => Number(a.id === keep) - Number(b.id === keep) || a.score - b.score);
  for (let i = bots.length; i > n; i--) {
    remove(bots.shift().id);
  }
  for (let i = bots.length; i < n; i++) {
    addBot();
  }
}
function addDummies() {
  const spots = W?.spots || {},
    list = [];
  for (const s of spots.dummies || []) {
    if (s?.isVector3) {
      list.push({ home: s });
    }
  }
  for (const s of spots.rails || []) {
    if (s?.a) {
      list.push({ home: s.a, to: s.b });
    }
  }
  list.forEach((d, i) => {
    const p = makePlayer({
      id: 'd' + i,
      name: 'Dummy',
      bot: true,
      dummy: true,
      owner: G.me,
      w: null,
      load: [],
      look: { char: i % 4, fit: [0, 0, 1, 0, 2, 0, 3][i % 7], skin: 0 },
    });
    p.home = d.home.clone();
    p.p.copy(d.home);
    p.rail = d.to ? { a: d.home.clone(), b: d.to.clone(), t: i } : null;
    dummies.push(p);
    G.players.set(p.id, p);
    G.local('join', { id: p.id });
  });
}

// ---------- thinking ----------
function brain(p) {
  let b = brains.get(p.id);
  if (b) {
    return b;
  }
  const who = CAST.find((c) => c[0] == p.name) || pick(CAST);
  b = {
    brave: who[1],
    zip: who[2],
    greed: who[3],
    drives: who[4],
    taunts: who[5],
    bias: rr(-0.08, 0.08),
    body: makeBody(),
    ride: null,
    path: [],
    seen: new Map(),
    goalP: V(),
    anchor: V(),
    wall: V(),
    fav: {},
    at: -1,
    last: -1,
  };
  for (const k of p.load) {
    b.fav[k] = rr(0, 0.5);
  }
  fresh(b);
  brains.set(p.id, b);
  return b;
}
function fresh(b) {
  clean(b.body);
  b.seen.clear();
  b.path.length = 0;
  Object.assign(b, {
    think: ((order++ % 7) * THINK) / 7,
    target: null,
    goal: '',
    goalT: 0,
    want: false,
    at: -1,
    last: -1,
    react: 0,
    track: 0,
    lostT: 0,
    ex: 0,
    ey: 0,
    tx: 0,
    ty: 0,
    errT: 0,
    high: false,
    idle: 0,
    burst: 0,
    rest: 0,
    side: Math.random() < 0.5 ? 1 : -1,
    sideT: 0,
    hopT: G.time + rr(0.5, 2),
    slideT: 0,
    anchorT: G.time,
    tries: 0,
    freeT: 0,
    fx: 0,
    fz: 0,
    swapT: 0,
    goldOff: 0,
    hurtBy: null,
    hurtT: -9,
    taunt: 0,
    powerT: 0,
    scan: 0,
    rideT: 0,
    rideOff: 0,
    backT: 0,
    jets: false,
    lowWall: false,
    duel: false,
    cheer: 0,
    hid: 0,
    hidAt: 0,
    open: 0,
    nerve: rr(1.5, 3.5),
    coverOff: 0,
    unseen: 9,
    from: G.time,
    zoomT: 0,
  });
}
function chaosKind() {
  return G.chaos?.active?.k || G.chaos?.warn?.k || '';
}

// one line of sight check
function sees(p, q) {
  A.copy(p.p).y += p.eye * p.scale;
  B.copy(q.p).y += 1.6 * q.scale;
  B.sub(A);
  const d = B.length();
  if (d < 1) {
    return true;
  }
  ray++;
  return !W.ray(A, B.multiplyScalar(1 / d), d - 0.7);
}
// the players, and the decoy balloons of others, which they take for players (guns/h.js)
function withDecoys(p) {
  const l = [...G.players.values()];
  for (const q of G.extra) {
    if (q.decoy && q.by !== p.id) {
      l.push(q);
    }
  }
  return l;
}
function look(p, b) {
  // the target every time, everybody else in turn
  const list = withDecoys(p);
  for (let n = 0; n < 2; n++) {
    const q = n ? list[b.scan++ % list.length] : G.target(b.target);
    if (!q || q === p || !q.alive || q.dummy || (n && q.id == b.target)) {
      continue;
    }
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z,
      d = Math.hypot(dx, dz) || 1;
    if (d > 8 && G.powers?.hidden(q)) {
      continue;
    }
    // night, rain and fog shorten how far they see, unless they were just hurt by that one
    if (d > (G.weather?.sight ?? 1e9) && !(b.hurtBy == q.id && G.time - b.hurtT < 2)) {
      continue;
    }
    const front = (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / d;
    // behind the back they only notice what is close or has hurt them
    if (n && front < -0.1 && d > 9 && !(b.hurtBy == q.id && G.time - b.hurtT < 3 * level().memory)) {
      continue;
    }
    if (sees(p, q)) {
      b.seen.set(q.id, G.time);
      (b.was ||= new Map()).set(q.id, q.p.clone());
    }
  }
}
// a duel: one careful opponent, as good as the person in front of it
const dueling = () => G.mode == 'duel';
const visible = (b, id, ago = 0.3) => G.time - (b.seen.get(id) ?? -99) < ago;

// how much more a foe counts when it was seen a moment ago
function freshness(ago: number, L) {
  if (ago < 0.7) {
    return 70;
  }
  return ago < 4 * L.memory ? 20 : 0;
}
function choose(p, b) {
  let best = null,
    top = -1e9;
  const L = level();
  for (const q of withDecoys(p)) {
    if (q === p || !q.alive || q.dummy || !G.variants.foe(p, (q.decoy && G.players.get(q.by)) || q)) {
      continue;
    }
    const d = p.p.distanceTo(q.p),
      ago = G.time - (b.seen.get(q.id) ?? -99);
    let s = -d * 1.5 + freshness(ago, L);
    if (q.golden) {
      s += 55;
    }
    if (q.crown) {
      s += 10 + b.brave * 8;
    }
    if (b.hurtBy == q.id && G.time - b.hurtT < 4) {
      s += 22;
    }
    if (p.nemesis == q.id) {
      s += 8;
    }
    if (q.id == b.target) {
      s += 16;
    }
    if (q.safe > G.time) {
      s -= 50;
    }
    if (!q.bot) {
      // never everybody on the same person
      let on = 0;
      for (const [id, o] of brains) {
        if (id != p.id && o.target == q.id) {
          on++;
        }
      }
      s -= on * 17;
    }
    if (s > top) {
      top = s;
      best = q;
    }
  }
  const id = best?.id ?? null;
  if (id == b.target) {
    return best;
  }
  b.target = id;
  b.track = 0;
  b.react = G.time + (rr(0.25, 0.45) + (1 - smart(b)) * 0.12) * L.react;
  b.burst = 0;
  return best;
}
const smart = (b) =>
  (dueling()
    ? clamp(G.save.data.duelSkill ?? 0.35, 0.05, 0.95)
    : clamp((G.mode == 'zombie' ? 0.5 : skill) + b.bias, 0.02, 0.95)) *
    level().skill +
  level().lift;
function weaponFor(p, b, d) {
  if (WEAPONS[p.w]?.power || chaosKind() == 'minigun' || G.time < b.swapT) {
    return;
  }
  let best = p.w,
    top = -9;
  const L = level();
  for (const k of p.load) {
    const D = G.weapons.defs?.[k];
    if (!D || D.power || d < TIP[k]?.min) {
      continue;
    }
    const far = Math.min(D.range, 80);
    let s = (d < far * 0.85 ? 2 : 0) - (Math.abs(far * 0.4 - d) / 22) * L.pick + (b.fav[k] || 0) + (k == p.w ? 0.4 : 0);
    if (D.clip && p.ammo[k] === 0) {
      s -= 1.5;
    }
    if (s > top) {
      top = s;
      best = k;
    }
  }
  if (best != p.w) {
    p.w = best;
    b.swapT = G.time + rr(2, 4) / L.pick;
  }
}

// streak items: out only while they can be used, or a bot would stand there unarmed
const usable = (p, d) => !!p.power && !WEAPONS[p.w]?.power && d >= (TIP[p.power]?.min || 0);
function takeOut(p, b) {
  if (G.weapons.power?.(p)) {
    b.outT = G.time;
  }
}
function streak(p, b) {
  // the mech is called down at the bot's own feet, with or without somebody near
  if (p.power == 'mechdrop') {
    if (p.w != p.power) {
      if (p.ground && !G.vehicles?.of?.(p.id)) {
        takeOut(p, b);
      }
    } else {
      G.weapons.fire?.(p, aim.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)));
    }
    return;
  }
  if (!WEAPONS[p.w]?.power || !p.power) {
    return;
  }
  const foe = G.target(b.target);
  if (!foe?.alive || p.p.distanceTo(foe.p) < (TIP[p.w]?.min || 0) || G.time > (b.outT || 0) + 4) {
    G.weapons.power?.(p);
    b.powerT = 0;
  }
}

// where to go. b.goal is a short word, b.goalP the place
function aimFor(p, b, k, x, y, z, secs) {
  b.goal = k;
  b.goalP.set(x, y, z);
  b.goalT = G.time + secs;
  b.want = true;
}
function wander(p, b, k, test, secs) {
  let best = null,
    top = -1e9;
  for (let i = 0; i < 9; i++) {
    const n = pick(nav.open),
      s = test(n) + Math.random() * 6;
    if (s > top) {
      top = s;
      best = n;
    }
  }
  if (best) {
    aimFor(p, b, k, best.x, best.y, best.z, secs);
  }
}
// the nearest power up that is worth it. Where to stand for it
function powerFor(p, far, only?) {
  let best = null;
  for (const o of G.powers?.items.values() || []) {
    if (G.time < o.at || (only && o.k != only) || (o.k == 'heal' && p.hp > p.maxHp - 30) || G.powers.has(p, o.k)) {
      continue;
    }
    const l = Math.hypot(o.p.x - p.p.x, o.p.z - p.p.z),
      y = W.float(o.p.x, o.p.z, o.p.y + 0.5);
    // one high in the air is for jets and good luck
    if (l < far && Math.abs(y - p.p.y) < 14 && o.p.y - y < 1.5) {
      far = l;
      best = { x: o.p.x, y, z: o.p.z };
    }
  }
  return best;
}
function decide(p, b, foe) {
  const L = level(),
    R = G.rules,
    ck = chaosKind(),
    d = foe ? p.p.distanceTo(foe.p) : 99,
    near = foe && visible(b, foe.id) && d < 22;
  if (b.goal != 'cover') {
    b.hid = 0;
  }
  const tide = W.map?.flood?.() || 0; // a map whose own lava comes up
  if ((ck == 'lava' && p.p.y < 3) || p.p.y < tide) {
    if (b.goal != 'up' || G.time > b.goalT) {
      aimFor(p, b, 'up', 0, 0, 0, 5);
    }
    return;
  }
  if (b.goal == 'up') {
    b.goal = '';
  }
  if (ck == 'nuke' && Math.hypot(p.p.x, p.p.z) < 27) {
    if (b.goal != 'hide') {
      wander(p, b, 'hide', (n) => Math.min(Math.hypot(n.x, n.z), 31) * 3 - Math.hypot(n.x - p.p.x, n.z - p.p.z), 5);
    }
    return;
  }
  const over = G.time > b.goalT;
  if (p.golden) {
    // run away with it, over the roofs
    if (b.goal != 'run' || over) {
      wander(
        p,
        b,
        'run',
        (n) =>
          Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.5 +
          Math.min(n.y, 15) +
          (foe ? Math.hypot(n.x - foe.p.x, n.z - foe.p.z) * 0.6 : 0),
        6,
      );
    }
    return;
  }
  if (p.hp < 38 * (1.3 - b.brave) + 8 && near && d < 20 && !G.powers?.has(p, 'shield')) {
    const h = powerFor(p, 24 * L.ups, 'heal');
    if (h) {
      if (b.goal != 'crate' || over) {
        aimFor(p, b, 'crate', h.x, h.y, h.z, 3.5);
      }
      return;
    }
    if (b.goal != 'flee' || over) {
      wander(
        p,
        b,
        'flee',
        (n) => Math.hypot(n.x - foe.p.x, n.z - foe.p.z) - Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.7,
        3.5,
      );
    }
    return;
  }
  // the good ones reload behind something
  if (b.goal == 'cover') {
    if (G.time < (b.hid || b.goalT)) {
      return;
    }
    b.goal = '';
    b.hid = 0;
    b.coverOff = G.time + rr(3, 6);
  } else if (L.cover && near && dry(p) && G.time > b.coverOff) {
    if (place(p, b, foe, true)) {
      return;
    }
    b.coverOff = G.time + 1.5;
  }
  if (!over && b.goal && b.goal != 'hunt' && b.goal != 'rough' && b.goal != 'hide') {
    return;
  }
  const g = R?.golden;
  if (g?.state == 'ground' && G.time > b.goldOff && g.p.distanceTo(p.p) < 15 + b.greed * 30) {
    // not everybody runs for it every time, that leaves room for people
    if (Math.random() < 0.25 + b.greed * 0.3 + skill * 0.3) {
      return aimFor(p, b, 'gold', g.p.x, g.p.y, g.p.z, 3);
    }
    b.goldOff = G.time + rr(5, 9);
  }
  const up = powerFor(p, (near ? 12 : 20 + b.greed * 20) * L.ups);
  if (up) {
    return aimFor(p, b, 'crate', up.x, up.y, up.z, 4);
  }
  let crate = null,
    cd = near ? 9 : 14 + b.greed * 22;
  if (R?.crates) {
    for (const c of R.crates.values()) {
      const l = Math.hypot(c.x - p.p.x, c.z - p.p.z) + Math.abs(c.y - p.p.y) * 0.5;
      if (c.y - p.p.y < 14 && l < cd) {
        cd = l;
        crate = c;
      }
    }
  }
  if (crate) {
    return aimFor(p, b, 'crate', crate.x, W.ground(crate.x, crate.z, 200), crate.z, 4);
  }
  if (!near && G.vehicles?.drive && G.time > b.rideOff && ck != 'lava') {
    b.rideOff = G.time + rr(4, 9);
    if (Math.random() < b.drives * 0.7 && !G.vehicles.list.some((v) => G.players.get(v.driver)?.bot)) {
      for (const v of G.vehicles.list) {
        if (!v.driver && !v.dead && Math.hypot(v.p.x - p.p.x, v.p.z - p.p.z) < 18 && Math.abs(v.p.y - p.p.y) < 8) {
          return aimFor(p, b, 'car', v.p.x, v.p.y, v.p.z, 6);
        }
      }
    }
  }
  if (foe && !spare(foe) && G.powers?.hidden(foe) && d > 8) {
    const at = b.was?.get(foe.id);
    if (at && flat(at, p.p) > 2) {
      if (b.goal != 'rough' || over) {
        aimFor(p, b, 'rough', at.x, at.y, at.z, 2.5);
      }
      return;
    }
    b.was?.delete(foe.id);
  } else if (foe && !spare(foe)) {
    // not through walls: of somebody not seen lately they only have a rough idea. The Golden Banana is on show
    if (foe.golden || G.time - (b.seen.get(foe.id) ?? -99) < 2 * L.memory) {
      return aimFor(p, b, 'hunt', foe.p.x, foe.p.y, foe.p.z, rr(1, 1.8));
    }
    if (b.goal != 'rough' || over) {
      aimFor(p, b, 'rough', foe.p.x + rr(-9, 9), foe.p.y, foe.p.z + rr(-9, 9), rr(2, 3.5));
    }
    return;
  }
  if (over || !b.goal) {
    wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3 + n.y * 0.5, 7);
  }
}
// an easy bot does not go for the last bit of a person
const spare = (q) => !q.bot && q.hp < level().mercy;
const dry = (p) => (G.weapons.reloading?.(p) ?? -1) >= 0 || (!!G.weapons.defs?.[p.w]?.clip && p.ammo[p.w] === 0);
// duel: fight in the open for a while, go behind something to reload or when it hurts, then peek out again
function blocked(n, foe) {
  A.copy(foe.p).y += foe.eye * foe.scale;
  B.set(n.x, n.y + 1.5, n.z).sub(A);
  const d = B.length();
  ray++;
  return d > 1 && !!W.ray(A, B.multiplyScalar(1 / d), d - 0.5);
}
function place(p, b, foe, hide) {
  const want = clamp((G.weapons.defs?.[p.w]?.range || 20) * 0.42, 5, 15);
  let best = null,
    top = -1e9;
  for (let i = 0, n = 0; i < 40 && n < 10; i++) {
    const q = pick(nav.open),
      l = Math.hypot(q.x - p.p.x, q.z - p.p.z);
    if (l > 13 || l < 1.5 || Math.abs(q.y - p.p.y) > 4) {
      continue;
    }
    n++;
    const d = Math.hypot(q.x - foe.p.x, q.z - foe.p.z),
      s = -l - Math.abs(d - want) * (hide ? 0.25 : 0.7) - (d < 4 ? 8 : 0);
    if (s > top && blocked(q, foe) == hide) {
      top = s;
      best = q;
    }
  }
  if (!best) {
    return false;
  }
  aimFor(p, b, hide ? 'cover' : 'peek', best.x, best.y, best.z, hide ? 3 : 2.5);
  b.hid = 0;
  return true;
}
function tactics(p, b, foe) {
  if (!foe) {
    b.hid = 0;
    if (G.time > b.goalT || !b.goal) {
      wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3, 4);
    }
    return;
  }
  const L = level(),
    see = visible(b, foe.id, 0.25),
    empty = dry(p);
  b.open = see ? b.open + THINK : Math.max(0, b.open - THINK * 0.5);
  if (see) {
    b.unseen = 0;
  } else if ((b.unseen += THINK) > 0.7) {
    b.lost = true;
  }
  // everybody needs a moment when somebody comes around a corner
  if (see && b.lost) {
    b.lost = false;
    b.react = G.time + (rr(0.24, 0.42) + (1 - smart(b)) * 0.2) * L.react;
    b.track *= 0.3;
    b.burst = 0;
  }
  const late = G.time - b.from > 50; // time runs out, so go and get it
  if (b.goal == 'cover') {
    if (!b.hid && G.time < b.goalT) {
      return;
    }
    // found behind it: stay no longer
    const found = see && G.time - b.hidAt > 0.55;
    if (b.hid && !found && !late && (empty || G.time < b.hid)) {
      return;
    }
    b.hid = b.open = 0;
    b.coverOff = G.time + rr(2.5, 5);
    b.nerve = rr(1.8, 4);
    b.goal = '';
  } else if (
    see &&
    !late &&
    G.time > b.coverOff &&
    (empty || b.open > b.nerve || (G.time - b.hurtT < 0.4 && p.hp < foe.hp - 20))
  ) {
    if (place(p, b, foe, true)) {
      return;
    }
    b.coverOff = G.time + 1.5;
  }
  if (see) {
    if (b.goal != 'hunt' || G.time > b.goalT) {
      aimFor(p, b, 'hunt', foe.p.x, foe.p.y, foe.p.z, 1);
    }
    return;
  }
  if (b.goal && G.time < b.goalT) {
    return;
  }
  if (b.unseen < 4 * L.memory && Math.random() < 0.6 && place(p, b, foe, false)) {
    return;
  }
  // no peeking through walls: only a rough idea where the other one is
  const e = Math.min(6, 1 + b.unseen);
  aimFor(p, b, 'hunt', foe.p.x + rr(-e, e), foe.p.y, foe.p.z + rr(-e, e), rr(1.2, 2));
}
function findPath(p, b) {
  if (paths > 0) {
    return;
  }
  paths++;
  b.want = false;
  const over = G.world.map?.flood?.() || 0;
  const ride = G.vehicles?.of?.(p.id),
    lava = chaosKind() == 'lava' || over > 0,
    drive = ride && ride.kind != 'chopper',
    from = nav.nearest(p.p, drive);
  const high = b.goal == 'up',
    to = high ? null : nav.nearest(b.goalP, drive);
  const ok = nav.path(from, to, b.path, { lava, high, drive, over, now: G.time });
  b.at = ok ? Math.min(1, b.path.length - 1) : -1;
  b.last = -1;
  if (ok && !drive && b.path.length > 1) {
    // already past the first place: do not turn back for it
    const a = nav.nodes[b.path[0] >> 2];
    if (flat(a, p.p) > 2.2 || Math.abs(a.y - p.p.y) > 1.6) {
      b.at = 0;
    }
  }
}
// what js/horror/bots.js borrows from here
const KIT = { sees, aimFor, wander, turn: (a, b) => turn(a, b) };
// ---------- Zombies: stay with the others, shoot what is closest, lift friends. Never a player ----------
const near = [null, null, null],
  far = [0, 0, 0],
  mid = V();
// where to shoot one: the skull of a heap of bones, else what its kind says (zombies/kinds.js)
function height(z) {
  if (z.sk == 'pile') {
    return z.top || 1.3;
  }
  return z.balls ? (KINDS[z.k].aim ?? z.balls[0][0]) : 1.3;
}
// who is gone for first, and who is better left for somebody else, in metres
const FIRST = { spitter: 3, nurse: 8, screamer: 6, bomber: 2, jumper: 2 };
function want(p, z) {
  if (KINDS[z.k].boss) {
    return 3;
  }
  // a shield held this way swallows shots
  if (z.k == 'shield' && !(z.off & 1) && front(z, p.p.x - z.p.x, p.p.z - z.p.z)) {
    return -5;
  }
  return FIRST[z.k] || 0;
}
// the closest zombie in sight. The dangerous ones come first when it is about the same
function mark(p, b) {
  near.fill(null);
  far.fill(1e9);
  for (const z of G.zombies.list) {
    // not one that cannot be hit just now
    if (!z.alive || gone(z)) {
      continue;
    }
    let s = p.p.distanceTo(z.p) - want(p, z) - (z.id == b.target ? 2 : 0);
    for (let i = 0, q = z; i < 3; i++) {
      if (s < far[i]) {
        const t = far[i],
          o = near[i];
        far[i] = s;
        near[i] = q;
        s = t;
        q = o;
      }
    }
  }
  let best = null;
  for (const z of near) {
    if (z && sees(p, z)) {
      b.seen.set(z.id, G.time);
      best = z;
      break;
    }
  }
  const id = best?.id ?? null;
  if (id && id != b.target) {
    b.react = G.time + rr(0.15, 0.3) * level().react;
    b.track = 0;
    b.burst = 0;
  }
  b.target = id;
  return best;
}
// the middle of the people who still stand, or of the bots when no person does
function group(p) {
  for (const people of [true, false]) {
    let n = 0,
      by = null;
    mid.set(0, 0, 0);
    for (const q of G.players.values()) {
      if (q === p || q.dummy || !q.alive || G.zombies.isDown(q) || (people && q.bot)) {
        continue;
      }
      mid.add(q.p);
      n++;
      if (!by || p.p.distanceToSquared(q.p) < p.p.distanceToSquared(by.p)) {
        by = q;
      }
    }
    // far apart, say in two parts of the map: the middle is nowhere, so stay with the nearest
    if (n) {
      return mid.divideScalar(n).distanceTo(by.p) > 12 ? mid.copy(by.p) : mid;
    }
  }
  return mid.copy(G.world.map?.hold || G.world.spawns[0]);
}
function guard(p, b) {
  const Z = G.zombies,
    foe = mark(p, b),
    d = foe ? p.p.distanceTo(foe.p) : 30;
  weaponFor(p, b, d);
  if (foe && d > 7 && d < 34 && usable(p, d)) {
    takeOut(p, b);
  }
  if (Z.isDown(p)) {
    b.goal = '';
    return;
  }
  let friend = null,
    fd = level().lifts;
  for (const q of G.players.values()) {
    if (q === p || !Z.isDown(q) || Z.spent(q)) {
      continue;
    }
    const l = p.p.distanceTo(q.p);
    if (l < fd) {
      fd = l;
      friend = q;
    }
  }
  if (friend && d > 3) {
    return aimFor(p, b, 'lift', friend.p.x, friend.p.y, friend.p.z, 2);
  }
  // something to buy, between waves
  const stall = Z.wants?.(p);
  if (stall) {
    if (b.goal != 'shop' || G.time > b.goalT) {
      aimFor(p, b, 'shop', stall.x, stall.y, stall.z, 2);
    }
    return;
  }
  const c = group(p);
  if (p.p.distanceTo(c) > 7) {
    if (b.goal != 'group' || G.time > b.goalT) {
      aimFor(p, b, 'group', c.x, c.y, c.z, 2);
    }
    return;
  }
  if (G.time < b.goalT && b.goal && b.goal != 'group' && b.goal != 'lift') {
    return;
  }
  for (const o of G.rules.crates.values()) {
    if (Math.hypot(o.x - c.x, o.z - c.z) < 10) {
      return aimFor(p, b, 'crate', o.x, W.ground(o.x, o.z, 200), o.z, 4);
    }
  }
  wander(p, b, 'roam', (n) => -Math.hypot(n.x - c.x, n.z - c.z) - Math.abs(n.y - c.y), 3);
}
// what the kind of match wants of this bot, see js/variants.js
function wish(p, b) {
  // the map's own lava comes first, whatever the game asks for
  const low = p.p.y < (W.map?.flood?.() || 0);
  const o = (b.wish = (!low && G.variant && G.variants.bot(p)) || null);
  if (!o) {
    return false;
  }
  const foe = o.at === undefined ? choose(p, b) : o.at;
  b.target = foe?.id ?? null;
  // asked for by name, so it knows where that one is
  if (o.at && p.p.distanceTo(o.at.p) < 40 && sees(p, o.at)) {
    b.seen.set(o.at.id, G.time);
  }
  if (G.variant.weapon?.(p) == null) {
    weaponFor(p, b, foe ? p.p.distanceTo(foe.p) : 30);
  }
  if (foe && visible(b, foe.id) && o.fire !== false && usable(p, p.p.distanceTo(foe.p)) && Math.random() < 0.03) {
    takeOut(p, b);
  }
  // a power up on the way is taken, whatever the kind of game asks for
  const up = !p.golden && !o.busy && powerFor(p, 11 * level().ups);
  if (up && Math.abs(up.y - p.p.y) < 4) {
    if (b.goal != 'crate' || G.time > b.goalT) {
      aimFor(p, b, 'crate', up.x, up.y, up.z, 2.5);
    }
  } else if (o.go) {
    if (b.goal != 'go' || G.time > b.goalT || flat(b.goalP, o.go) > 1.5 || Math.abs(b.goalP.y - o.go.y) > 2) {
      aimFor(p, b, 'go', o.go.x, o.go.y, o.go.z, 2.5);
    }
  } else if (b.goal != 'roam' || G.time > b.goalT) {
    wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3, 4);
  }
  return true;
}
// who to go for, with what, and where
function plan(p, b) {
  const L = level();
  if (L.pause && Math.random() < L.pause * THINK) {
    b.idle = G.time + rr(0.5, 1.1);
  }
  const foe = choose(p, b),
    d = foe ? p.p.distanceTo(foe.p) : 30;
  weaponFor(p, b, d);
  // a power weapon comes out when there is somebody worth it
  if ((L.power || foe?.bot) && foe && visible(b, foe.id) && d > 9 && d < 34 && usable(p, d)) {
    if ((b.powerT += THINK) > lerp(11, 1, skill) * L.wait) {
      b.powerT = 0;
      takeOut(p, b);
      b.react = Math.max(b.react, G.time + 0.35 * L.react);
    }
  }
  if (dueling()) {
    tactics(p, b, foe);
  } else {
    decide(p, b, foe);
  }
}
function think(p, b) {
  const foe0 = G.target(b.target);
  if (foe0 && !foe0.alive) {
    b.target = null;
  }
  if (G.mode == 'zombie') {
    guard(p, b);
  } else {
    look(p, b);
    if (G.horror?.on) {
      G.horror.think(p, b, KIT);
    } else if (!wish(p, b)) {
      plan(p, b);
    }
  }
  if (!G.horror?.on) {
    streak(p, b);
  }
  // stuck?
  if (
    flat(b.anchor, p.p) > 1.3 ||
    Math.abs(b.anchor.y - p.p.y) > 1.6 ||
    has(p, 'ice') ||
    has(p, 'bubble') ||
    has(p, 'dance') ||
    G.time < b.taunt ||
    G.time < b.idle ||
    b.hid ||
    // standing where they want to be: by a friend, on the spot of the mode, at the machine
    ((b.goal == 'lift' || b.goal == 'go' || b.goal == 'shop') &&
      flat(p.p, b.goalP) < 1.5 &&
      Math.abs(p.p.y - b.goalP.y) < 1.5)
  ) {
    b.anchor.copy(p.p);
    b.anchorT = G.time;
    b.tries = 0;
  }
  const still = G.time - b.anchorT;
  if (still > 0.8 + b.tries * 0.7) {
    b.tries++;
    if (b.last >= 0 && b.at >= 0 && b.path[b.at] !== undefined) {
      nav.block(b.last, b.path[b.at] >> 2, G.time + 20);
    }
    const a = rr(0, 2 * PI);
    b.fx = Math.sin(a);
    b.fz = Math.cos(a);
    b.freeT = G.time + rr(0.35, 0.6);
    b.body.jump = true;
    b.jets = b.tries > 1;
    b.path.length = 0;
    b.at = -1;
    b.goalT = 0;
    b.side = -b.side;
    // walled in by something that grew or fell: shoot the way out of it is slow, so hop to the nearest open place
    if (b.tries > 4) {
      const n = nav.nearest(p.p);
      if (n && W.free(A.set(n.x, (n.wet ? n.y : W.ground(n.x, n.z, n.y + 1)) + 0.05, n.z))) {
        p.p.copy(A);
        p.v.set(0, 6, 0);
      }
      b.tries = 1;
    }
  }
}

// ---------- moving ----------
// Feet on the floor, or swimming: from both a jump works
const firm = (p) => p.ground || p.move == 'swim';
// walk along the path. Sets the wishes of the body, returns false without a path
function follow(p, b, c) {
  if (b.at < 0 || b.at >= b.path.length) {
    return false;
  }
  let n = nav.nodes[b.path[b.at] >> 2],
    kind = b.path[b.at] & 3,
    dx = n.x - p.p.x,
    dz = n.z - p.p.z,
    l = Math.hypot(dx, dz);
  const dy = n.y - p.p.y,
    gone = dy > 0.8 && !n.wet && W.ground(n.x, n.z, n.y + 0.6) < n.y - 1.6;
  if (
    l < (firm(p) ? 1.25 : 1.7) + Math.hypot(p.v.x, p.v.z) * 0.05 &&
    (Math.abs(dy) < 1.5 || gone || (kind == DROP && dy < 0 && firm(p)))
  ) {
    b.last = n.i;
    if (++b.at >= b.path.length) {
      b.at = -1;
      if (b.goal != 'cover') {
        b.goalT = Math.min(b.goalT, G.time + 0.1);
      }
      return false;
    }
    n = nav.nodes[b.path[b.at] >> 2];
    kind = b.path[b.at] & 3;
    dx = n.x - p.p.x;
    dz = n.z - p.p.z;
    l = Math.hypot(dx, dz);
  }
  c.x = dx / (l || 1);
  c.z = dz / (l || 1);
  const up = n.y - p.p.y,
    v = Math.hypot(p.v.x, p.v.z);
  if (!gone) {
    c.top = n.y + 0.4;
  }
  if (gone) {
    return true;
  }
  // a high wall: the keen ones leap up it on the way
  if (c.climbing && up > 4 && b.zip > 0.4 && level().dodge >= 1 && c.climbT > 0.5 && c.climbT < 0.56) {
    c.jump = true;
  }
  if (up > 1.3) {
    // jump, then hold the jets until the feet are over the edge
    if (firm(p) && (l < 4.5 || kind != WALK) && p.fuel > Math.min(0.95, up / 12) && kind != WALK) {
      c.jump = true;
    }
    if (kind != WALK) {
      c.jet = true;
    }
    if (kind == WALK && firm(p) && b.lowWall) {
      c.jump = true;
    }
    // stay under the gap until high enough
    if (kind == UP && l < 1.5) {
      c.x *= 0.5;
      c.z *= 0.5;
    }
  } else if (kind == LEAP && firm(p) && l > 2.2) {
    c.jump = true;
  } else if (!firm(p) && (kind == LEAP || kind == UP) && up > -1.5) {
    c.jet = p.v.y < 3 && l > 1.2;
  } else if (p.ground && kind == WALK && v > 9 && l > 1.5) {
    flavour(p, b, c);
  } else if (!p.ground && kind == WALK && up < -8 && l < 1) {
    c.slam = false;
  }
  return true;
}
// hop, slide and fling on the long straight bits
function flavour(p, b, c) {
  if (G.time < b.hopT) {
    return;
  }
  const next = nav.nodes[b.path[Math.min(b.at + 2, b.path.length - 1)] >> 2],
    x = next.x - p.p.x,
    z = next.z - p.p.z,
    l = Math.hypot(x, z);
  if (l < 5 || Math.abs(next.y - p.p.y) > 1 || (x * c.x + z * c.z) / l < 0.85) {
    return;
  }
  if (Math.random() < 0.45) {
    b.slideT = G.time + rr(0.4, 0.8);
  } else {
    c.jump = true;
  }
  b.hopT = G.time + (lerp(3.2, 0.7, b.zip) * rr(0.6, 1.4)) / level().dodge;
}
// a train that will be there in a moment: those only count with a time
const train = (x, y, z, soon = 0.8) => !!W.map?.trains && !!W.hazard(x, y, z, G.time + soon);
// get off the track before it comes, and get low on a roof before the tunnel
function heed(p, c) {
  if (W.map?.duck?.(p.p)) {
    c.x = c.z = 0;
    c.jump = c.jet = false;
    c.slide = true;
    p.duckT = G.time + 0.4;
    return;
  }
  const { x, y, z } = p.p;
  if (![0, 0.4, 0.8, 1.2, 1.6].some((t) => train(x, y, z, t))) {
    return;
  }
  // the tracks run along x, so the short way off is to the side
  const d = [2, -2, 4, -4].find(
    (d) => ![0.4, 0.8, 1.2].some((t) => train(x, y, z + d, t)) && W.free(A.set(x, y + 0.05, z + d)),
  );
  if (d) {
    c.x = 0;
    c.z = Math.sign(d);
  }
}
// would a hop that way end in the water, the void or on the rails
function brink(p, x, z) {
  if (W.map?.hazard) {
    for (const d of [3, 5.5]) {
      const X = p.p.x + x * d,
        Z = p.p.z + z * d;
      const Y = W.ground(X, Z, p.p.y + 0.5);
      if (W.hazard(X, Y, Z) || train(X, Y, Z)) {
        return true;
      }
    }
  }
  return false;
}
// circle around the one we are fighting
function dance(p, b, c, q, d, dt) {
  const L = level();
  const D = G.weapons.defs?.[p.w] || {},
    hold = (D.power && TIP[p.w]?.min) || 0,
    want = Math.max(hold && hold + 3, clamp((D.range || 20) * 0.42, 3.6, 15) * (p.hp < 40 ? 1.4 : 1));
  const dx = (q.p.x - p.p.x) / d,
    dz = (q.p.z - p.p.z) / d,
    k = clamp((d - want) / 5, -1, 1);
  if (G.time > b.sideT) {
    b.sideT = G.time + rr(0.5, 1.5) / L.dodge;
    if (Math.random() < 0.6) {
      b.side = -b.side;
    }
  }
  const s = b.side * (1 - Math.abs(k) * 0.55) * Math.min(1, L.dodge);
  c.x = dx * k - dz * s;
  c.z = dz * k + dx * s;
  if (firm(p) && G.time > b.hopT && !brink(p, c.x, c.z)) {
    c.jump = true;
    b.hopT = G.time + (lerp(3, 1, b.zip) * rr(0.6, 1.5) * (dueling() && d > 9 ? 2.5 : 1)) / L.dodge;
    b.jets = Math.random() < 0.35 * L.jet;
  }
  if (!firm(p) && b.jets && p.fuel > 0.25) {
    c.jet = true;
  }
  // drop on them from above
  if (!p.ground && p.p.y - q.p.y > 3.5 && d < 7 && flat(p.p, q.p) < 3 && Math.random() < dt * 5 * L.jet) {
    c.slam = true;
  }
}
// look at the ground and the wall just ahead
function feel(p, b, c) {
  const l = Math.hypot(c.x, c.z);
  if (l < 0.2) {
    return;
  }
  A.copy(p.p).y += 0.7;
  B.set(c.x / l, 0, c.z / l);
  ray++;
  const h = W.ray(A, B, 2.3);
  b.lowWall = false;
  if (h) {
    const X = h.p.x + B.x * 0.4,
      Z = h.p.z + B.z * 0.4;
    const top = W.ground(X, Z, p.p.y + (p.move == 'swim' ? 4.4 : 3.4)) - p.p.y;
    if (h.kind == 'block' && top > 0.9 && top < 2.6 && !W.solid(X, p.p.y + top + 1, Z)) {
      b.lowWall = true;
      if (firm(p)) {
        c.jump = true;
      }
    } else {
      b.side = -b.side;
      b.sideT = G.time + 0.6;
    }
    return;
  }
  // not into the water, unless a jump over it is the plan
  const X2 = p.p.x + B.x * 2.4,
    Z2 = p.p.z + B.z * 2.4,
    Y2 = W.ground(X2, Z2, p.p.y + 0.5);
  if (
    W.map.hazard &&
    p.ground &&
    !c.jump &&
    !(b.at >= 0 && b.path[b.at] & 3) &&
    (W.hazard(X2, Y2, Z2) || train(X2, Y2, Z2))
  ) {
    b.side = -b.side;
    b.sideT = G.time + 0.8;
    b.fx = -B.x;
    b.fz = -B.z;
    b.freeT = G.time + 0.25;
    return;
  }
  // a ledge in the middle of a fight: turn around, unless brave. Never into lava
  const x = p.p.x + B.x * 2.4,
    z = p.p.z + B.z * 2.4;
  if (b.duel && p.ground && p.p.y > 2 && W.ground(x, z, p.p.y + 0.5) < p.p.y - 3) {
    if (W.floor == 'lava' || Math.random() > b.brave * 0.35) {
      b.side = -b.side;
      b.sideT = G.time + 0.8;
      b.fx = -B.x;
      b.fz = -B.z;
      b.freeT = G.time + 0.25;
    }
  }
}
function steer(p, b, dt, foe) {
  const c = b.body;
  c.x = c.z = 0;
  c.top = Infinity;
  c.jet = false;
  c.slide = false;
  if (b.want) {
    findPath(p, b);
  }
  if (G.time < b.taunt) {
    return;
  }
  // not next to something that is about to blow
  const bang = G.props?.danger(p.p);
  if (bang) {
    const x = p.p.x - bang.x,
      z = p.p.z - bang.z,
      l = Math.hypot(x, z) || 1;
    c.x = x / l;
    c.z = z / l;
    return;
  }
  const d = foe ? Math.max(0.5, flat(p.p, foe.p)) : 99,
    fight = foe && visible(b, foe.id, 0.5) && Math.abs(foe.p.y - p.p.y) < 9;
  const range = G.weapons.defs?.[p.w]?.range || 20,
    busy =
      (b.goal == 'go' && (b.wish?.run || b.wish?.fire === false)) ||
      ['up', 'hide', 'run', 'flee', 'gold', 'crate', 'car', 'cover', 'lift', 'group'].includes(b.goal);
  b.duel = false;
  if (G.time < b.idle && !busy) {
    return;
  }
  const cx = b.goalP.x - p.p.x,
    cz = b.goalP.z - p.p.z,
    cl = Math.hypot(cx, cz);
  if (b.goal == 'cover' && p.ground && cl < 2.3) {
    if (!b.hid) {
      b.hidAt = G.time;
      b.hid = G.time + rr(0.9, 1.8);
    }
    if (cl > 0.4) {
      c.x = (cx / cl) * 0.6;
      c.z = (cz / cl) * 0.6;
    }
    return;
  }
  // standing by a friend until they are up
  if (b.goal == 'lift' && cl < 1.5 && Math.abs(b.goalP.y - p.p.y) < 1.5) {
    return;
  }
  if (G.time < b.freeT) {
    c.x = b.fx;
    c.z = b.fz;
    c.jet = b.jets;
  } else if (fight && !busy && d < Math.max(7, Math.min(range * 0.8, dueling() ? 30 : 24))) {
    b.duel = true;
    dance(p, b, c, foe, d, dt);
  } else if (!follow(p, b, c)) {
    const x = b.goalP.x - p.p.x,
      z = b.goalP.z - p.p.z,
      l = Math.hypot(x, z);
    if (b.goal && b.goal != 'up' && l > 0.5) {
      c.x = x / l;
      c.z = z / l;
      if (b.goalP.y - p.p.y > 1.5 && l < 6) {
        c.jump ||= firm(p);
        c.jet = true;
      }
    } else if (l <= 0.5) {
      b.goalT = 0;
    }
  } else if (
    !firm(p) &&
    G.time > b.hopT &&
    b.body.airT > 0.15 &&
    Math.random() < dt * 5 * b.zip * level().jet &&
    p.v.y < 6
  ) {
    // a wall in reach on the way: grab it and go
    const n = nav.nodes[b.path[Math.min(b.at + 2, b.path.length - 1)] >> 2];
    C.set(n.x - p.p.x, 0, n.z - p.p.z);
    if (C.length() > 7) {
      C.normalize();
      if (fling(p, c, C)) {
        b.hopT = G.time + rr(0.5, 1.5);
      }
    }
  }
  if (G.time < b.slideT) {
    c.slide = true;
  }
}

// ---------- aiming and firing ----------
// how far above its feet to aim at a foe: the floor for blasts, the head now and then, else the middle
function aimHeight(p, b, D, foe) {
  if (TIP[p.w]?.feet && foe.ground) {
    return 0.5;
  }
  if (b.high && D.speed == Infinity) {
    return foe.top || 2.3;
  }
  return foe.zombie ? height(foe) : 1.3;
}
function shoot(p, b, dt, foe) {
  const L = level(),
    D = G.weapons.defs?.[p.w],
    s = smart(b),
    easeOff = !!foe && spare(foe);
  let yaw = p.yaw,
    pitch = 0,
    ready = false,
    d = 99;
  p.firing = false;
  // far away and standing on something: aim down the gun, which is slower to walk with
  const far =
    !!foe &&
    !!D &&
    visible(b, foe.id, 0.45) &&
    firm(p) &&
    !b.body.sliding &&
    p.p.distanceTo(foe.p) > (p.w == 'sniper' ? 6 : 9);
  b.zoomT = far ? b.zoomT + dt : 0;
  p.zoom = b.zoomT > 0.15 && s > 0.15 ? 1 : 0;
  if (foe && D && visible(b, foe.id, 0.45)) {
    b.lostT = 0;
    if (G.time > b.react) {
      b.track += dt;
    }
    aim.copy(foe.p).y += aimHeight(p, b, D, foe) * foe.scale;
    A.copy(p.p).y += p.eye * p.scale;
    d = aim.distanceTo(A);
    const t = D.speed ? Math.min(1.2, d / D.speed) : 0;
    if (t) {
      aim.addScaledVector(foe.v, t * Math.min(1, lerp(0.55, 1, s) * L.lead));
      if (!foe.ground) {
        aim.y -= foe.v.y * t * 0.5;
      }
    }
    const arc = ARC[p.w];
    if (arc) {
      aim.y += Math.max(-2, (arc[0] * G.grav * t * t) / 2 - arc[1] * t);
    }
    aim.sub(A);
    // now and then: shoot the pump or barrel they stand next to
    const pot = !D.melee && (G.time + b.bias * 40 + 9) % 6 < 3 && G.props?.bait(p, foe);
    if (pot) {
      B.copy(pot).sub(A);
      const l = B.length();
      if (W.ray(A, B.divideScalar(l || 1), l)?.post?.prop != null) {
        d = l;
        aim.copy(B).multiplyScalar(l);
        if (arc) {
          aim.y += Math.max(-2, (arc[0] * G.grav * (l / D.speed) ** 2) / 2 - (arc[1] * l) / D.speed);
        }
      }
    }
    // human hands: a wandering error that settles down the longer they track somebody
    if ((b.errT -= dt) < 0) {
      b.errT = rr(0.3, 0.65);
      const run = Math.hypot(foe.v.x, foe.v.z),
        e =
          lerp(0.3, 0.02, Math.sqrt(s)) *
          (1 + 1.9 * Math.exp(-b.track * 1.1 * L.settle)) *
          (1 + Math.min(run, 22) * 0.035) *
          (p.zoom ? 0.75 : 1) *
          L.aim *
          (easeOff ? 2 : 1);
      b.tx = gauss() * e * 1.3;
      b.ty = gauss() * e * 0.8;
      b.high = !!L.head && Math.random() < L.head;
    }
    yaw = Math.atan2(-aim.x, -aim.z) + b.ex;
    pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) + b.ey;
    ready = G.time > b.react && d < D.range * 1.15 && !(d < TIP[p.w]?.min);
  } else {
    b.track = Math.max(0, b.track - dt);
    // nobody in sight: a good time to fill up
    if (L.cover && D?.clip && p.ammo[p.w] < D.clip * 0.4) {
      G.weapons.reload?.(p);
    }
    const c = b.body,
      v = Math.hypot(c.x, c.z);
    if (b.hid && foe) {
      yaw = Math.atan2(p.p.x - foe.p.x, p.p.z - foe.p.z);
    } else if (v > 0.3) {
      yaw = Math.atan2(-c.x, -c.z);
    }
  }
  const ease = 1 - Math.exp(-dt * 6);
  b.ex += (b.tx - b.ex) * ease;
  b.ey += (b.ty - b.ey) * ease;
  const off = turn(p.yaw, yaw),
    rate = lerp(3.5, 9, s) * (0.35 + Math.abs(off) * 2.5) * L.turn * dt;
  p.yaw += clamp(off, -rate, rate);
  if (has(p, 'dance')) {
    p.yaw += 0.7 * dt;
  }
  p.yaw = turn(0, p.yaw);
  p.pitch = clamp(p.pitch + clamp(pitch - p.pitch, -rate, rate), -1.5, 1.5);
  if (!ready || b.wish?.fire === false) {
    b.burst = 0;
    return;
  }
  // short bursts with a breath in between
  if (b.burst <= 0 && (b.rest -= dt) <= 0) {
    b.burst = (rr(0.25, 0.6) + s * 0.6) * L.burst;
    b.rest = lerp(2.4, 0.15, s) * rr(0.6, 1.4) * (HOMING.includes(p.w) ? 2.2 : 1) * L.rest * (easeOff ? 2.5 : 1);
  }
  if (b.burst <= 0) {
    return;
  }
  b.burst -= dt;
  if (Math.abs(turn(p.yaw, yaw)) > 0.16 || Math.abs(pitch - p.pitch) > 0.16) {
    return;
  }
  const k = Math.cos(p.pitch);
  p.firing = true;
  G.weapons.fire?.(p, aim.set(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k));
}

// ---------- driving ----------
const wheel = { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false };
// a boat: the map says where there is room for one. Join the round that is closest
function laneFor(b, v) {
  if (b.lane) {
    return;
  }
  let best = 1e9;
  for (const l of W.map?.lanes || []) {
    l.forEach((q, i) => {
      const r = l[(i + 1) % l.length],
        x = r[0] - q[0],
        z = r[1] - q[1],
        t = clamp(((v.p.x - q[0]) * x + (v.p.z - q[1]) * z) / (x * x + z * z), 0, 1),
        d = Math.hypot(q[0] + x * t - v.p.x, q[1] + z * t - v.p.z);
      if (d < best) {
        best = d;
        b.lane = l;
        b.laneAt = (i + 1) % l.length;
      }
    });
  }
}
function drive(p, b, v, dt, foe) {
  b.rideT += dt;
  p.jet = p.firing = false;
  if (v.kind != 'boat') {
    b.lane = null;
  }
  const seen = foe && visible(b, foe.id, 0.6),
    d = foe ? flat(v.p, foe.p) : 99;
  Object.assign(wheel, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false });
  if (v.p.distanceTo(b.wall) > 2.5) {
    b.wall.copy(v.p);
    b.backT = 0;
  } else {
    b.backT += dt;
  }
  const boat = v.kind == 'boat',
    done = boat ? b.rideT > 30 && G.vehicles.shore(v) : b.rideT > 24;
  if (done || ((v.hp < v.maxHp * 0.22 || b.backT > (boat ? 9 : 3.6)) && (!boat || G.vehicles.shore(v)))) {
    b.rideT = b.backT = 0;
    b.rideOff = G.time + rr(15, 30);
    b.goal = '';
    G.vehicles.exit(p);
    return;
  }
  let yaw = p.yaw,
    pitch = -0.05;
  // not seen: look where they are going, no turret that follows through walls. The chopper has to fly there
  if (!seen && v.kind != 'chopper' && v.kind != 'mech') {
    yaw = v.yaw;
  }
  if (foe && (seen || v.kind == 'chopper')) {
    aim.copy(foe.p).y += 1.2;
    aim.sub(A.copy(v.p).setY(v.p.y + 2.6));
    yaw = Math.atan2(-aim.x, -aim.z) + b.ex;
    pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) + b.ey;
    if ((b.errT -= dt) < 0) {
      b.errT = rr(0.3, 0.7);
      b.ex = gauss() * lerp(0.2, 0.04, smart(b)) * level().aim;
      b.ey = b.ex * 0.4;
    }
  }
  const off = turn(p.yaw, yaw),
    rate = 4 * level().turn * dt;
  p.yaw = turn(0, p.yaw + clamp(off, -rate, rate));
  p.pitch = clamp(p.pitch + clamp(pitch - p.pitch, -rate, rate), -1.2, 1.2);
  wheel.fire = !!seen && Math.abs(off) < 0.2 && d < 45 && G.time > b.react && G.time % 2.4 < 0.5 + smart(b);
  if (boat) {
    laneFor(b, v);
  }
  if (v.kind == 'chopper') {
    const up = (foe ? foe.p.y : 0) + 12 - v.p.y;
    wheel.up = clamp(up / 3, -1, 1);
    wheel.fwd = up < 5 ? clamp((d - 16) / 6, -1, 1) : 0;
    wheel.strafe = d < 24 ? b.side * 0.6 : 0;
    if (G.time > b.sideT) {
      b.sideT = G.time + rr(2, 4);
      b.side = -b.side;
    }
  } else if (boat) {
    if (!b.lane) {
      return;
    }
    // along the round, slower where it bends
    let to = b.lane[b.laneAt];
    if (Math.hypot(to[0] - v.p.x, to[1] - v.p.z) < 3.2) {
      to = b.lane[(b.laneAt = (b.laneAt + 1) % b.lane.length)];
    }
    const e = turn(v.yaw, Math.atan2(v.p.x - to[0], v.p.z - to[1])),
      far = Math.hypot(to[0] - v.p.x, to[1] - v.p.z),
      back = b.backT > 1 && b.backT % 2.4 < 1.5;
    wheel.strafe = clamp(-e * 2.4, -1, 1) * (back ? -1 : 1);
    const onward = Math.abs(e) > 0.5 ? 0.25 : clamp(far / 14, 0.4, 1);
    wheel.fwd = back ? -1 : onward;
    wheel.boost = !back && Math.abs(e) < 0.06 && far > 22;
  } else {
    if (b.wish?.go) {
      if (G.time > b.goalT) {
        aimFor(p, b, 'go', b.wish.go.x, b.wish.go.y, b.wish.go.z, 1);
      }
      foe = null;
    } else if (G.time > b.goalT) {
      const q = seen ? foe.p : b.goalP;
      aimFor(p, b, 'hunt', q.x, 0, q.z, 2);
    }
    if (b.want) {
      findPath(p, b);
    }
    let to = foe && seen ? foe.p : b.goalP;
    while (b.at >= 0 && b.at < b.path.length) {
      to = nav.nodes[b.path[b.at] >> 2];
      if (flat(to, v.p) > 4) {
        break;
      }
      b.at++;
    }
    const e = turn(v.yaw, Math.atan2(v.p.x - to.x, v.p.z - to.z)),
      back = b.backT > 1 && b.backT % 2.4 < 1.5;
    wheel.strafe = clamp(-e * 2.2, -1, 1) * (back ? -1 : 1);
    const ahead = Math.abs(e) > 1.9 ? 0.45 : 1;
    wheel.fwd = back ? -1 : ahead;
    wheel.boost = v.kind == 'buggy' && !back && Math.abs(e) < 0.15 && flat(to, v.p) > 9;
    if (v.kind == 'mech') {
      // it walks any way it likes: look at the foe, step towards the next place, and use all it has
      if (!seen) {
        p.yaw = turn(0, p.yaw + clamp(turn(p.yaw, Math.atan2(v.p.x - to.x, v.p.z - to.z)), -rate * 2, rate * 2));
      }
      const x = to.x - v.p.x,
        z = to.z - v.p.z,
        l = Math.hypot(x, z) || 1,
        s = Math.sin(p.yaw),
        c = Math.cos(p.yaw),
        close = d < 6;
      wheel.fwd = close ? 0 : (-x * s - z * c) / l;
      wheel.strafe = close ? 0 : (x * c - z * s) / l;
      wheel.up = to.y - v.p.y > 2.5 ? 1 : 0;
      wheel.fire = !!seen && d < 8;
      wheel.alt = !!seen && d > 9 && d < 50;
      wheel.drift = !!seen && v.ground && d > 9 && d < 22;
      if (wheel.fire) {
        b.backT = 0;
      }
    }
  }
  G.vehicles.drive(p, wheel);
}

// ---------- dummies ----------
function tickDummy(p, dt) {
  const b = brain(p),
    c = b.body,
    r = p.rail;
  if (!p.alive) {
    p.respawnAt = Math.min(p.respawnAt, G.time + 1.5);
    c.on = false;
    return;
  }
  const to = A.copy(p.home);
  if (r) {
    r.t += dt;
    to.lerpVectors(r.a, r.b, 0.5 - Math.cos(r.t * 0.55) * 0.5);
  }
  const x = to.x - p.p.x,
    z = to.z - p.p.z,
    l = Math.hypot(x, z),
    go = clamp(l * 1.3, 0, r ? 0.5 : 0.35);
  const k = l > 0.15 ? go / l : 0;
  c.x = x * k;
  c.z = z * k;
  const me = G.self();
  if (me) {
    p.yaw += turn(p.yaw, Math.atan2(p.p.x - me.p.x, p.p.z - me.p.z)) * Math.min(1, dt * 3);
  }
  // somebody blew it far away
  if (l > 14 && p.ground) {
    p.p.copy(p.home);
    p.v.set(0, 0, 0);
  }
  move(p, c, dt);
}

// ---------- the module ----------
export function init(g) {
  G = g;
  const api: BotsApi = {
    fill,
    remove,
    sparring: fill,
    dummies,
    map: () => (ready() ? nav : null),
    get skill() {
      return skill;
    },
    get rays() {
      return ray;
    },
    brain: (id) => brains.get(id),
  };
  G.bots = api;
  G.on('gone', (d) => {
    brains.delete(d.id);
    for (const b of brains.values()) {
      b.seen.delete(d.id);
      if (b.target == d.id) {
        b.target = null;
      }
    }
  });
  G.on('spawn', (d) => {
    const p = G.players.get(d.id),
      b = brains.get(d.id);
    if (b) {
      fresh(b);
    }
    if (p && isBot(p) && G.mine(p) && p.load.length) {
      p.w = dueling() ? p.load[0] : pick(p.load);
    }
  });
  // the next round is a little harder or easier
  G.on('duelend', (d) => {
    const win = G.players.get(d.win),
      data = G.save.data;
    if (!win || ![...G.players.values()].some(isBot)) {
      return;
    }
    data.duelSkill = clamp((data.duelSkill ?? 0.35) + (win.bot ? -0.07 : 0.06), 0.05, 0.95);
    G.save.write();
  });
  G.on('hurt', (d) => {
    const b = brains.get(d.id);
    if (!b || !d.by || d.by == d.id) {
      return;
    }
    b.hurtBy = d.by;
    b.hurtT = G.time;
    // the good ones change direction when hit
    if (level().dodge > 1 && Math.random() < 0.5) {
      b.side = -b.side;
      b.sideT = G.time + 0.4;
    }
  });
  G.on('die', (d) => {
    const k = G.players.get(d.by),
      p = G.players.get(d.id);
    if (!k || !p || k === p || p.dummy) {
      return;
    }
    // play a little softer after beating a person, a little sharper after losing to one
    if (G.mode == 'match') {
      if (isBot(k) && !p.bot) {
        skill -= 0.03;
      }
      if (isBot(p) && !k.bot) {
        skill += 0.014;
      }
      skill = clamp(skill, 0.04, 0.88);
    }
    const b = brains.get(k.id);
    if (!b || !isBot(k) || !G.mine(k) || G.vehicles?.of?.(k.id)) {
      return;
    }
    b.cheer = G.time + (dueling() ? 0.1 : 0.35);
  });
}
export function reset(g, mode) {
  newSpecials();
  brains.clear();
  dummies.length = closet.length = 0;
  W = G.world;
  tuneT = 0;
  if (mode == 'menu') {
    nav = navMap = null;
  }
  // whoever takes over as the host needs the paths at once
  if (mode == 'zombie' && !G.isHost && W?.collide) {
    ready();
  }
  if (mode == 'menu' || !G.isHost || !W?.collide) {
    return;
  }
  if (mode == 'den') {
    return;
  } // a hideout is for people
  if (mode == 'practice') {
    return addDummies();
  }
  // in Zombies they only fill up to four in all. js/duel.js asks for its one bot
  if (mode != 'duel') {
    fill(mode == 'zombie' ? 4 - [...G.players.values()].filter((p) => !p.bot).length : SEATS);
  }
  ready();
}
function ready() {
  if (nav && navMap === W.map && nav.size == W.bounds.x) {
    return true;
  }
  navMap = W.map;
  nav = W.free && W.map ? makeNav(W) : null;
  if (nav) {
    nav.size = W.bounds.x;
  }
  G.bots.nav = nav;
  return !!nav;
}
// keep the match close: compare the best person with the best bot
function tune() {
  let me = -1,
    bot = -1;
  for (const p of G.players.values()) {
    if (p.dummy) {
      continue;
    }
    if (p.bot) {
      bot = Math.max(bot, p.score);
    } else {
      me = Math.max(me, p.score);
    }
  }
  if (me >= 0 && bot >= 0) {
    skill = clamp(skill + clamp((me - bot + 4) / 450, -0.04, 0.03), 0.04, 0.88);
  }
}
function cheer(p, b) {
  b.cheer = 0;
  if (!p.ground || Math.random() > b.taunts * 0.7 || p.golden) {
    return;
  }
  for (const q of G.players.values()) {
    if (q !== p && q.alive && !q.dummy && visible(b, q.id, 1)) {
      return;
    }
  }
  if (chaosKind() == 'lava') {
    return;
  }
  b.taunt = G.time + 1.3;
  G.send('emote', { id: p.id, k: pick(EMOTES) });
}
// the match is over: put the controls down, land and stand there
function rest(dt) {
  for (const p of G.players.values()) {
    if (!p.bot || !p.alive || !G.mine(p)) {
      continue;
    }
    p.firing = p.jet = false;
    if (G.vehicles?.of?.(p.id)) {
      Object.assign(wheel, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false });
      G.vehicles.drive(p, wheel);
      continue;
    }
    // the clock stands still now, so nothing would wear off
    if (G.phase != 'play') {
      for (const k in p.st) {
        p.st[k] = 0;
      }
    }
    const b = brain(p),
      c = b.body;
    b.from = G.time;
    if (b.cheer && G.time > b.cheer) {
      b.cheer = 0;
      G.send('emote', { id: p.id, k: pick(EMOTES) });
    }
    c.x = c.z = 0;
    c.jump = c.jet = c.slide = c.slam = false;
    move(p, c, dt);
  }
}
export function update(g, dt) {
  if (G.mode == 'menu' || !dt || !W?.collide) {
    return;
  }
  const round = dueling() ? G.rules?.duel?.phase : '';
  if (G.phase != 'play' || round == 'ready' || round == 'end') {
    return rest(dt);
  }
  paths = 0;
  if (G.mode == 'match' && G.isHost && (tuneT += dt) > 5) {
    tuneT = 0;
    tune();
  }
  for (const p of G.players.values()) {
    if (!p.bot || !G.mine(p)) {
      continue;
    }
    if (p.dummy) {
      tickDummy(p, dt);
      continue;
    }
    if (!p.alive || !ready()) {
      continue;
    }
    // down: lie still
    if (G.zombies?.isDown(p)) {
      const c = brain(p).body;
      c.x = c.z = 0;
      c.jump = c.jet = c.slide = p.firing = false;
      move(p, c, dt);
      continue;
    }
    const b = brain(p),
      v = G.vehicles?.of?.(p.id);
    if ((b.think -= dt) <= 0) {
      b.think += THINK;
      if (b.think < 0) {
        b.think = THINK;
      }
      think(p, b);
      if (!v) {
        feel(p, b, b.body);
      }
    }
    if (b.cheer && G.time > b.cheer) {
      cheer(p, b);
    }
    const foe = G.target(b.target);
    if (v) {
      p.move = 'ride';
      b.body.on = false;
      b.anchor.copy(p.p);
      b.anchorT = G.time;
      drive(p, b, v, dt, foe?.alive ? foe : null);
      continue;
    }
    if (b.goal == 'car' && flat(b.goalP, p.p) < 4.3 && Math.abs(b.goalP.y - p.p.y) < 3) {
      b.goal = '';
      b.rideT = b.backT = 0;
      G.vehicles?.enter?.(p);
    }
    const H = G.horror?.on;
    steer(p, b, dt, !H && foe?.alive ? foe : null);
    heed(p, b.body);
    if (H) {
      G.horror.act(p, b, dt);
    } else if (G.time < b.taunt) {
      p.firing = false;
    } else {
      shoot(p, b, dt, foe?.alive ? foe : null);
    }
    move(p, b.body, dt);
  }
}
