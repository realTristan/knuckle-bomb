import { KEYS as VARIANTS } from '../variants/list.ts';
// Every message from another player is hostile until it has been through here.
// A rule returns a fresh, checked value, or undefined when the input is bad. Nothing from the wire is passed on by reference.
// Goes up by one with every change to what pages say to each other, or to the lists those numbers point into.
// Pages with different numbers do not play together: the joining one leaves and says who has to refresh
export const PROTOCOL = 25;
import { GOALS, RULE_IDS } from '../options.ts';
import { SKIES, DRAWN } from '../weather.list.ts';
import { MAPS } from '../maps/list.ts';
import { cleanName } from '../names.ts';
import { LISTS, EXTRA } from '../extras/list.ts';
import { WEAPONS, GUNS, CHARS, FITS } from '../core.ts';
import { KINDS } from '../powers.ts';
import { IDS, ACTS } from '../zombies/kinds.ts';
import { RANGE as DEN, MOST as DEN_MOST, WALLS, FLOORS } from '../hideout/items.ts';
const own = Object.hasOwn;
const num = (a, b) => (x) => (typeof x === 'number' && x >= a && x <= b ? x : undefined); // NaN and infinities fail both tests
const int = (a, b) => (x) => (Number.isInteger(x) && x >= a && x <= b ? x : undefined);
const bool = (x) => {
  if (x === true || x === 1) {
    return true;
  }
  return x === false || x === 0 ? false : undefined;
};
const one = (list) => (x) => (typeof x === 'string' && list.includes(x) ? x : undefined);
const nul = (f) => (x) => (x === null ? null : f(x));
const or =
  (...fs) =>
  (x) => {
    for (const f of fs) {
      const v = f(x);
      if (v !== undefined) {
        return v;
      }
    }
  };
type Rule = ((x: unknown) => any) & { opt?: boolean };
const opt = (f): Rule => Object.assign((x) => f(x), { opt: true });
const list = (f, max) => (x) => {
  if (!Array.isArray(x) || x.length > max) {
    return;
  }
  const out = [];
  for (const y of x) {
    const v = f(y);
    if (v === undefined) {
      return;
    }
    out.push(v);
  }
  return out;
};
const tuple =
  (...fs) =>
  (x) => {
    if (!Array.isArray(x) || x.length !== fs.length) {
      return;
    }
    const out = [];
    for (let i = 0; i < fs.length; i++) {
      const v = fs[i](x[i]);
      if (v === undefined) {
        return;
      }
      out.push(v);
    }
    return out;
  };
const shape = (s: Record<string, Rule>) => {
  const keys = Object.entries(s);
  return (x) => {
    if (!x || typeof x !== 'object' || Array.isArray(x)) {
      return;
    }
    const out: Record<string, any> = {};
    for (const [k, f] of keys) {
      if (!own(x, k) || x[k] === undefined) {
        if (f.opt) {
          continue;
        }
        return;
      }
      const v = f(x[k]);
      if (v === undefined) {
        return;
      }
      out[k] = v;
    }
    return out;
  };
};
const text = (re, max) => (x) => (typeof x === 'string' && x.length <= max && re.test(x) ? x : undefined);

export const WKEYS = [...Object.keys(WEAPONS), ''],
  MOVES = ['ground', 'air', 'slide', 'climb', 'jet', 'slam', 'ride', 'swim'],
  STATUS = ['ice', 'bubble', 'dance', 'shrink', 'burn', 'lift'];
export const id = text(/^[A-Za-z0-9]{1,24}$/, 24);
const weapon = (x) => (typeof x === 'string' && own(WEAPONS, x) ? x : undefined);
const key = (x) =>
  typeof x === 'string' && /^([a-z][a-z0-9_]{0,15})?$/i.test(x) && !(x in Object.prototype) ? x : undefined; // short made up names such as a chaos event or a cause of death
const pos = tuple(num(-100, 100), num(-30, 160), num(-100, 100)),
  dir = tuple(num(-1.01, 1.01), num(-1.01, 1.01), num(-1.01, 1.01)),
  push = tuple(num(-90, 90), num(-90, 90), num(-90, 90));
const seed = num(-4294967296, 4294967296),
  time = num(-10, 100000),
  why = key;
// a skin this page does not know is plain, see skinOf
const SIZES = ['s', 'm', 'l'];
const skin = int(0, 9999),
  skins = shape(Object.fromEntries(GUNS.map((k) => [k, opt(skin)])));
const look = shape({
  char: int(0, CHARS.length - 1),
  fit: int(0, FITS.length - 1),
  tag: opt(int(0, 99)),
  title: opt(int(0, 99)),
  skin,
  skins: opt(skins),
  ...Object.fromEntries(EXTRA.map((k) => [k, opt(int(0, LISTS[k].length - 1))])),
});
const name = (x) => (typeof x === 'string' && x.length <= 40 && cleanName(x)) || undefined;

// events. by, id and who may send them are checked in guard.js
// what the kinds of a match say to each other, see js/variants.js
const vmsg = shape({
  a: opt(nul(id)),
  b: opt(nul(id)),
  i: opt(int(0, 1e6)),
  n: opt(int(0, 1e6)),
  p: opt(pos),
  q: opt(pos),
  v: opt(list(num(-1e6, 1e6), 24)),
  k: opt(key),
  l: opt(list(id, 8)),
});
export const EVENTS = {
  shot: shape({ id, w: weapon, o: pos, d: dir, s: opt(seed), x: opt(or(num(-1000, 1000), bool, id)) }),
  hit: shape({
    to: id,
    by: id,
    dmg: num(0, 400),
    w: opt(nul(key)),
    head: opt(bool),
    dir: opt(nul(dir)),
    k: opt(nul(or(num(-90, 90), push))),
    st: opt(one(STATUS)),
    stT: opt(num(0, 20)),
  }),
  hurt: shape({
    id,
    by: opt(nul(id)),
    dmg: num(0, 1000),
    head: opt(bool),
    hp: num(-1000, 1000),
    p: opt(nul(pos)),
    w: opt(nul(key)),
    s: opt(num(0, 100)),
  }),
  die: shape({
    id,
    by: opt(nul(id)),
    w: opt(nul(key)),
    head: opt(bool),
    p: opt(nul(pos)),
    dir: opt(nul(push)),
    f: opt(nul(or(num(-200, 200), push, bool))),
  }),
  spawn: shape({ id, p: pos, yaw: opt(num(-1000, 1000)) }),
  boom: shape({ p: pos, r: num(0, 30), w: opt(nul(key)), by: opt(nul(id)), s: opt(seed) }),
  status: shape({ id, k: one(STATUS), t: num(0, 20), by: opt(nul(id)) }),
  take: shape({ i: int(0, 1e6), id }),
  brings: shape({ id, l: list(key, 24) }),
  pow: shape({ i: int(0, 4), id: nul(id), g: nul(one(KINDS)), k: one(KINDS), p: pos, t: num(0, 30) }),
  emote: shape({ id, k: or(int(0, 15), key) }),
  // a reload or a drawn bow, so others see and hear it: t = seconds it takes, or may be held
  act: shape({ id, w: weapon, k: one(['reload', 'pull']), t: num(0, 10) }),
  // js/guns/h.js: a block put by the wall gun (c = its cell), one shot to bits, and a decoy that somebody (id) popped
  hput: shape({ id, c: int(0, 999999) }),
  hbrk: shape({ id, c: int(0, 999999) }),
  hpop: shape({ id, o: id, s: seed }),
  // things on the map that react, see js/world/props.js
  prop: shape({ i: int(0, 254), e: int(0, 3), by: opt(nul(id)), s: opt(seed), p: opt(pos), d: opt(dir) }),
  phit: shape({ id, i: int(0, 254), dmg: num(0, 400) }),
  // the gun lying in a shop of js/maps/mall.js is taken. No id: only that it is gone
  shopgun: shape({ i: int(0, 3), id: nul(id) }),
  score: shape({ id, n: num(-20, 300), why: opt(nul(why)), p: opt(nul(pos)), total: opt(num(-1000, 10000)) }),
  rebuild: shape({ b: or(int(0, 65535), list(int(0, 65535), 400)), s: opt(seed) }),
  chaos: shape({ k: key, at: opt(time), s: opt(seed), m: opt(seed) }),
  chaosgo: shape({ k: key, s: opt(or(seed, nul(id))), id: opt(nul(id)) }),
  nana: shape({ i: int(0, 255), id }),
  slap: shape({ p: pos }),
  slam: shape({ id, p: pos, k: num(0, 10), r: num(0, 30) }),
  chaosend: shape({ k: key }),
  // a hideout (js/hideout): the whole layout as numbers, and somebody using a thing in it
  den: shape({
    w: int(0, WALLS.length - 1),
    f: int(0, FLOORS.length - 1),
    p: list(tuple(...DEN.map(([a, b]) => int(a, b))), DEN_MOST),
  }),
  denuse: shape({ id, i: int(0, DEN_MOST - 1) }),
  brk: shape({ i: list(int(0, 65535), 64), e: opt(int(0, 1023)) }),
  crate: shape({ i: int(0, 1e6), p: pos, k: weapon }),
  golden: shape({ id: nul(id), p: opt(nul(pos)) }),
  over: shape({
    win: opt(list(id, 8)),
    team: opt(int(-1, 1)),
    ranks: list(
      shape({
        id,
        score: num(-1000, 10000),
        splats: int(0, 10000),
        deaths: int(0, 10000),
        bot: opt(bool),
        look: opt(look),
      }),
      8,
    ),
  }),
  vteam: shape({ a: list(id, 8), b: list(id, 8) }),
  vpoint: shape({ t: int(0, 1), n: int(0, 9999) }),
  vx: shape({ w: key, d: vmsg }),
  vq: shape({ w: key, d: vmsg }),
  rematch: shape({ s: opt(seed) }),
  duelround: shape({ n: int(1, 40), seed, at: time, rule: opt(one(RULE_IDS)), hardcore: opt(bool) }),
  // a 1v1 is over and this one wants another
  dagain: shape({ id }),
  // where a remote duck is, ten times a second, see js/guns/i.js
  drone: shape({ id, p: pos, y: num(-1e4, 1e4), s: seed }),
  duelend: shape({ n: int(1, 40), win: nul(id), why: one(['splat', 'time', 'draw', 'coin', 'left']) }),
  // Horror, see js/horror.js
  hround: shape({ wx: opt(one(DRAWN)), n: int(1, 12), of: int(1, 12), seed, m: id, at: time, ids: list(id, 8) }),
  hswing: shape({ id, to: id }),
  hhit: shape({ id, left: int(0, 2), p: pos, d: dir }),
  hend: shape({ n: int(1, 12), win: one(['monster', 'runners', 'left', 'slain']) }),
  // the train map: wagon i was unhooked at that second, see js/maps/train.js
  wagon: shape({ i: int(0, 7), at: time, by: opt(nul(id)) }),
  hitem: shape({ n: int(1, 12), i: int(0, 15), id }),
  hdo: shape({
    k: one(['blind', 'slip', 'boo', 'mark', 'hurt', 'hide', 'unhide', 'cough', 'open', 'job', 'out', 'snag']),
    id,
    by: opt(id),
    hp: opt(num(0, 2000)),
    i: opt(int(0, 63)),
  }),
  hshot: shape({ id, dmg: num(0, 400), p: pos }),
  huse: shape({
    id,
    k: one([
      'bat',
      'peel',
      'lunge',
      'boo',
      'smash',
      'lamp',
      'pick',
      'hide',
      'open',
      'work',
      'miss',
      'claw',
      'step',
      'scream',
      'string',
      'puppet',
    ]),
    p: pos,
    d: opt(dir),
    s: opt(seed),
    i: opt(int(0, 63)),
    q: opt(pos),
  }),
  // Zombies, see js/zombies.js. A zombie goes by a number: see pack() there
  zbreak: shape({ n: int(1, 999), until: time, wx: opt(one(DRAWN)) }),
  zwave: shape({ n: int(1, 999) }),
  zover: shape({ n: int(0, 999) }),
  zdown: shape({ id }),
  zup: shape({ id, by: opt(nul(id)) }),
  zdie: shape({ id, k: one(IDS), p: pos, by: opt(nul(id)), w: opt(nul(key)) }),
  zbite: shape({ id, dmg: num(0, 150), d: dir, k: num(0, 30) }),
  zhit: shape({
    id,
    z: id,
    dmg: num(0, 1000),
    w: opt(nul(key)),
    head: opt(bool),
    d: opt(nul(dir)),
    k: num(0, 45),
    x: opt(num(-3, 3)),
    y: opt(num(-2, 6)),
  }),
  zs: shape({
    t: int(0, 5000),
    l: list(
      tuple(
        int(1, 1e6),
        int(0, IDS.length - 1),
        num(-100, 100),
        num(-30, 160),
        num(-100, 100),
        num(-7, 7),
        int(0, ACTS.length - 1),
        int(0, 100),
        int(0, 63),
        int(0, 8191),
        int(0, 7),
      ),
      48,
    ),
  }),
  zspit: shape({ id, p: pos, aim: pos, t: num(0, 8), rock: bool }),
  zpop: shape({ p: pos }),
  zstock: shape({
    c: list(int(0, 9), 40),
    l: list(list(num(-1000, 10000), 5), 12),
    got: opt(shape({ id, k: int(0, 2) })),
  }),
  zneed: shape({ id, v: int(0, 2) }),
  zstomp: shape({ p: pos }),
  zbag: shape({ p: pos, aim: pos, t: num(0, 8) }),
  zpull: shape({ id, to: id }),
  zzap: shape({ p: pos, ids: list(id, 8) }),
  // what a zombie throws, and what one does that has to be seen
  zlob: shape({
    k: one(['tnt', 'bundle', 'gas', 'pie', 'needle', 'ball']),
    p: pos,
    aim: pos,
    t: num(0, 8),
    by: opt(nul(id)),
  }),
  zfx: shape({
    k: one(['fire', 'slime', 'pie', 'jam', 'heal', 'honk', 'leap', 'thud', 'whip']),
    id: opt(id),
    p: opt(pos),
    l: opt(list(id, 8)),
  }),
  // the shop, the secret and the boss tricks of a run, see js/zombies/shop.js, secret.js and bosses.js
  zbuy: shape({ id, i: int(0, 15) }),
  zbought: shape({ id, i: int(0, 15), t: int(0, 1e6), c: int(0, 999), k: opt(weapon), s: opt(int(0, 11)) }),
  zuse: shape({ id }),
  // the way out, see js/zombies/escape.js: something done (fit, start, get on, pump, spill), and the whole state
  zride: shape({ id, k: int(0, 4) }),
  zesc: shape({
    s: int(0, 1e6),
    trip: int(0, 999),
    n: int(0, 5),
    q: list(tuple(int(0, 5), int(0, 15), nul(id), nul(pos), int(0, 1e6), num(0, 1)), 3),
    r: nul(tuple(num(-90, 90), num(-30, 160), num(-90, 90), num(-7, 7))),
    hp: num(0, 2e4),
    max: num(0, 2e4),
    t: time,
    left: num(0, 100),
    boss: bool,
    ab: list(id, 8),
    out: list(tuple(id, int(0, 999)), 32),
  }),
  zsec: shape({ s: int(0, 1e6), n: int(0, 4), i: int(0, 7), j: int(0, 4), l: list(int(0, 2), 4), e: int(0, 4) }),
  zboss: shape({
    id,
    k: one(['copy', 'car', 'lob', 'shot', 'raise']),
    w: opt(weapon),
    p: opt(pos),
    aim: opt(pos),
    t: opt(num(0, 8)),
    l: opt(list(pos, 4)),
  }),
  veh: shape({
    i: opt(or(int(0, 63), key)),
    id: opt(nul(id)),
    k: opt(key),
    p: opt(pos),
    v: opt(push),
    yaw: opt(num(-1000, 1000)),
    pitch: opt(num(-10, 10)),
    by: opt(nul(id)),
    hp: opt(num(-1000, 5000)),
    soft: opt(int(0, 1)),
  }),
  // quick chat and stickers: only a number, see js/wheel.js
  say: shape({ id, i: int(0, 19) }),
  // the next map, see js/party.js: three places in MAPS, and a vote for one of them
  ballot: shape({ l: list(int(0, MAPS.length - 1), 3) }),
  vote: shape({ id, i: int(0, 2) }),
  // a tournament, see js/cup.js: who was drawn where, who won so far, and what happens now
  cup: shape({ l: list(id, 8), w: list(id, 7), k: one(['draw', 'fight', 'done']), at: time, n: int(0, 1e6) }),
};
export const HOST_ONLY = new Set([
  'den',
  'zstock',
  'vteam',
  'vpoint',
  'vx',
  'score',
  'rebuild',
  'chaos',
  'chaosgo',
  'chaosend',
  'nana',
  'crate',
  'golden',
  'over',
  'take',
  'pow',
  'rematch',
  'duelround',
  'duelend',
  'hround',
  'hhit',
  'hend',
  'hitem',
  'hdo',
  'zbreak',
  'zwave',
  'zover',
  'zdown',
  'zup',
  'zdie',
  'zbite',
  'zs',
  'zspit',
  'zpop',
  'zstomp',
  'zbag',
  'zpull',
  'zzap',
  'zlob',
  'zfx',
  'prop',
  'shopgun',
  'ballot',
  'cup',
  'wagon',
  'zbought',
  'zsec',
  'zboss',
  'zesc',
]);
// what only exists in one kind of room
export const MATCH_ONLY = new Set([
    'vteam',
    'vpoint',
    'vx',
    'vq',
    'chaos',
    'chaosgo',
    'chaosend',
    'nana',
    'crate',
    'golden',
    'take',
    'pow',
    'veh',
    'spawn',
    'over',
    'rematch',
    'brings',
    'shopgun',
  ]),
  DUEL_ONLY = new Set(['duelround', 'duelend', 'dagain']);
// Horror has its own, and a few that are good everywhere
export const ZOMBIE_ONLY = new Set([
  'zstock',
  'zneed',
  'zbreak',
  'zwave',
  'zover',
  'zdown',
  'zup',
  'zdie',
  'zbite',
  'zhit',
  'zs',
  'zspit',
  'zpop',
  'zstomp',
  'zbag',
  'zpull',
  'zzap',
  'zlob',
  'zfx',
  'zbuy',
  'zbought',
  'zuse',
  'zsec',
  'zboss',
  'zride',
  'zesc',
]);
// what a match has and Zombies has not: nobody hurts anybody there, and no event comes by
export const NOT_ZOMBIE = new Set([
  'hit',
  'die',
  'chaos',
  'chaosgo',
  'chaosend',
  'nana',
  'golden',
  'duelround',
  'duelend',
  'dagain',
]);
export const HORROR_ONLY = new Set(['hround', 'hswing', 'hhit', 'hend', 'hitem', 'hdo', 'huse', 'hshot']),
  HORROR_TOO = new Set([
    'shot',
    'boom',
    'score',
    'over',
    'rebuild',
    'emote',
    'act',
    'slap',
    'slam',
    'brk',
    'rematch',
    'prop',
    'phit',
    'say',
    'wagon',
    'hput',
    'hbrk',
    'hpop',
  ]);
// which field names the player that the sender must own
export const ACTOR = {
  denuse: 'id',
  drone: 'id',
  dagain: 'id',
  shot: 'id',
  hit: 'by',
  hurt: 'id',
  die: 'id',
  spawn: 'id',
  status: 'id',
  emote: 'id',
  act: 'id',
  brings: 'id',
  boom: 'by',
  hswing: 'id',
  huse: 'id',
  hshot: 'id',
  zhit: 'id',
  phit: 'id',
  say: 'id',
  vote: 'id',
  zbuy: 'id',
  zneed: 'id',
  zuse: 'id',
  zride: 'id',
  hput: 'id',
  hbrk: 'id',
  hpop: 'id',
  slam: 'id',
};

// control messages of the net module itself
const score3 = [num(-1000, 10000), int(0, 10000), int(0, 10000)];
const row = tuple(id, bool, name, look, ...score3); // id, bot, name, look, score, splats, deaths
const json = (max) => (x) => plain(x, { n: max }, 0);
const mapId = one([...MAPS, 'den']);
export const LEVELS = ['easy', 'medium', 'hard']; // how good the bots of a room are
const opts = shape({
  ups: bool,
  pows: bool,
  strk: bool,
  wild: bool,
  goal: (x: number) => (GOALS.includes(x) ? x : undefined),
  sky: opt(one(SKIES)),
  kind: opt(one(['', ...VARIANTS])),
  rule: opt(one(RULE_IDS)),
  hardcore: opt(bool),
}); // see js/options.js
export const CONTROL = {
  hi: shape({ v: int(0, 999), n: name, look, rank: opt(int(0, 7)), pr: opt(int(0, 10)), view: opt(bool) }), // view: only watching, see net.js
  look,
  // my rank changed while in the room: a prestige
  rank: shape({ rank: int(0, 7), pr: int(0, 10) }),
  sync: shape({
    vs: opt(int(0, 1e7)),
    wx: opt(one(DRAWN)),
    t: time,
    end: time,
    phase: one(['play', 'results']),
    rows: list(row, 8),
    golden: nul(id),
    round: int(0, 1e6),
    bots: bool,
    opts,
    level: one(LEVELS),
    map: mapId,
    want: one(['', ...MAPS]),
    size: one(SIZES),
    game: opt(one(['horror', 'zombie', 'cup', 'den'])),
  }),
  lobby: shape({
    bots: bool,
    opts,
    level: one(LEVELS),
    map: one(['', ...MAPS]),
    size: one(SIZES),
    game: opt(one(['horror', 'zombie', 'cup', 'den'])),
  }),
  // the room goes back to its lobby, and who is ready for the next one
  back: shape({}),
  ready: shape({ r: bool }),
  init: shape({ world: nul(text(/^[\x20-\x7e]*$/, 60000)), mods: json(6000) }),
};
// one player in a frame, as a flat list: id (0 = the sender), p, v, yaw, pitch, hp, weapon, move, flags, then maybe the grab point
const ST = [
  or(id, int(0, 0)),
  num(-100, 100),
  num(-30, 160),
  num(-100, 100),
  num(-90, 90),
  num(-90, 90),
  num(-90, 90),
  num(-10, 10),
  num(-2, 2),
  num(-1000, 1000),
  int(0, WKEYS.length - 1),
  int(0, MOVES.length - 1),
  int(0, 4095),
  num(-100, 100),
  num(-30, 160),
  num(-100, 100),
];
export const STATE = list((x) => {
  if (!Array.isArray(x) || (x.length !== 13 && x.length !== 16)) {
    return;
  }
  for (let i = 0; i < x.length; i++) {
    if (ST[i](x[i]) === undefined) {
      return;
    }
  }
  return [
    x[0],
    [x[1], x[2], x[3]],
    [x[4], x[5], x[6]],
    x[7],
    x[8],
    x[9],
    x[10],
    x[11],
    x[12],
    x.length === 16 ? [x[13], x[14], x[15]] : null,
  ];
}, 8);

// small, shallow, plain data for other modules: no odd keys, no long strings, a limited number of values
function plain(x, left, deep) {
  if (--left.n < 0 || deep > 5) {
    return;
  }
  if (x === null || typeof x === 'boolean') {
    return x;
  }
  if (typeof x === 'number') {
    return Number.isFinite(x) && Math.abs(x) < 1e10 ? x : undefined;
  }
  if (typeof x === 'string') {
    return /^[A-Za-z0-9_]{0,24}$/.test(x) ? x : undefined;
  }
  if (typeof x !== 'object') {
    return;
  }
  if (Array.isArray(x)) {
    const out = [];
    for (const y of x) {
      const v = plain(y, left, deep + 1);
      if (v === undefined) {
        return;
      }
      out.push(v);
    }
    return out;
  }
  const out: Record<string, any> = {};
  for (const k of Object.keys(x)) {
    if (k === 'name') {
      continue;
    } // names are looked up here, never taken from others
    if (!/^[A-Za-z0-9]{1,24}$/.test(k) || k in Object.prototype) {
      return;
    }
    const v = plain(x[k], left, deep + 1);
    if (v === undefined) {
      return;
    }
    out[k] = v;
  }
  return out;
}
