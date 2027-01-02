// What everything else stands on: G (the one object of the game), Player records, small maths, the saved progress and
// the lists of characters, outfits and weapons. Imported by nearly every file, so it imports next to nothing.
//
// Runs on every screen. G.isHost and G.mine(p) say who may simulate what: the host runs the match, bots and zombies,
// every client runs its own player. Messages: G.on to listen, G.send for everybody, G.local for here only.
// State it owns: G's clock and flags (written by main.ts, net.ts and rules.ts), G.players (main.ts, net.ts, bots),
// G.extra (variants), G.save.
// Careful:
// - The order of CHARS, FITS and SKINS is saved and sent: add at the end, never move one.
// - A new weapon needs a name here (through guns/*.names.ts) and its DEFS in weapons.ts or guns/. GUNS is every weapon
//   that can be in a loadout.
// - A new setting goes into DEF.set, or a player who saved before gets undefined.
// - Raising VERSION throws progress away except name and settings, see save.load.
// - A handler that throws is caught in G.local and logged; the others still run.
import * as THREE from 'three';
import type { Game, Player, Look, WeaponName, WeaponId } from './types/game.ts';
import a from './guns/a.names.ts';
import b from './guns/b.names.ts';
import c from './guns/c.names.ts';
import d from './guns/d.names.ts';
import e from './guns/e.names.ts';
import f from './guns/f.names.ts';
import g from './guns/g.names.ts';
import h from './guns/h.names.ts';
import j from './guns/j.names.ts';
import packI from './guns/i.names.ts';
import { ALL, ORDER, PATTERNS, drawn } from './skins/index.ts';
import { SEASON_FURS } from './season.ts';
// a new vector. G.V is the same, for files that must not import this one
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// maths used everywhere
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)),
  lerp = (a: number, b: number, t: number) => a + (b - a) * t,
  rr = (a: number, b: number) => a + Math.random() * (b - a),
  pick = <T>(a: readonly T[]): T => a[(Math.random() * a.length) | 0];
// vectors go over the network as [x,y,z] with two decimals: arr to send, vec to read
export const arr = (v: { x: number; y: number; z: number }) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)],
  vec = (a: ArrayLike<number>) => V(a[0], a[1], a[2]);
// the same random numbers on every screen from one seed: for anything all players must see alike
export const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** the colours of the menus. comfort.ts adds the ones for colour blind eyes */
export const PAL: Record<
  'ink' | 'panel' | 'yel' | 'pink' | 'blue' | 'orange' | 'purple' | 'green' | 'cyan' | 'cream',
  string
> & {
  blind?: boolean;
  health?: string[];
  foe?: string;
  mark?: string;
  team?: string[];
} = {
  ink: '#1c1230',
  panel: '#231a3a',
  yel: '#ffcb1f',
  pink: '#ee2f78',
  blue: '#2f6df6',
  orange: '#ff8a1e',
  purple: '#7c3df0',
  green: '#35c46a',
  cyan: '#4be1ff',
  cream: '#fff6e6',
};
const L: Record<string, any> = {};
// G is the whole game. Modules hang their public functions on it: G.world, G.fx, G.audio...
export const G = {
  V,
  PAL,
  me: 'me',
  isHost: true,
  online: false, // my client id, whether I run the match
  players: new Map(), // id -> Player (see makePlayer)
  mode: 'menu',
  phase: 'play',
  screen: 'home', // menu|match|practice, play|results, home|locker|join|settings|pause|results|null
  time: 0,
  dt: 0,
  endsAt: 0,
  goal: 150,
  slow: 1,
  freeze: 0, // time = match clock in seconds (host synced)
  mapId: 'city',
  air: 1, // the map, and how strong gravity is there
  grav: 1, // the same, with moon gravity and the like on top
  scene: null,
  cam: null,
  gl: null,
  W: 1,
  H: 1,
  dpr: 1,
  input: null,
  world: null,
  player: null,
  weapons: null,
  vehicles: null,
  monkes: null,
  bots: null,
  rules: null,
  chaos: null,
  fx: null,
  audio: null,
  ui: null,
  locker: null,
  net: null,
  assets: null,
  save: null,
  // filled in by main.ts before anything calls them
  start: null,
  leave: null,
  setScreen: null,
  on(t: string, f: (data: any, from: string) => void) {
    (L[t] || (L[t] = [])).push(f);
  },
  // run handlers here only
  local(t: string, d: object = {}, from: string = G.me) {
    for (const f of L[t] || []) {
      try {
        f(d, from);
      } catch (e) {
        console.error('handler ' + t, e);
      }
    }
  },
  // run handlers here now AND on every other client. Data must be plain JSON.
  send(t: string, d: object = {}) {
    G.local(t, d, G.me);
    if (G.online && G.net) {
      G.net.broadcast(t, d);
    }
  },
  mine: (p: Player) => !!p && p.owner === G.me, // do I simulate this player (me, or a bot if I host)
  self: () => G.players.get(G.me),
  // what weapons can hit: the players, and in Zombies the zombies too
  extra: [], // things that are not players but can be hit: {id,extra,p,v,alive,hit(dmg,o),...}. A variant fills and empties it
  targets: (): Iterable<any> => {
    if (G.mode == 'zombie') {
      return G.zombies.targets;
    }
    return G.extra.length ? withExtra() : G.players.values();
  },
  target: (id: string): any =>
    G.players.get(id) || (G.mode == 'zombie' ? G.zombies.get(id) : G.extra.find((e) => e.id === id)) || undefined,
  canPlay: () => G.mode != 'menu' && G.phase == 'play' && !G.screen,
  hitstop(s: number) {
    if (!G.online) {
      G.freeze = Math.max(G.freeze, s * G.save.data.set.freeze);
    }
  },
  slowmo(k: number, s: number) {
    if (!G.online) {
      G.slow = k;
      G._slowT = s;
    }
  },
} as unknown as Game;
function* withExtra() {
  yield* G.players.values();
  yield* G.extra;
}
// the King and the Giant are too big to be thrown about or trapped
export const big = (p: Player) => !!p.king || p.giantT > G.time;
// the only way to make a Player (main, bots, net, dummies), so every field exists
export function makePlayer(o: Partial<Player>): Player {
  return Object.assign(
    {
      id: '',
      name: 'Monke',
      bot: false,
      dummy: false,
      owner: G.me,
      p: V(),
      v: V(),
      yaw: 0,
      pitch: 0, // p = feet. yaw 0 looks along -z. eye is p.y + eye
      eye: 2.3,
      r: 0.62,
      h: 2.9,
      scale: 1, // body size, multiply by scale
      hp: 100,
      maxHp: 100,
      alive: true,
      ground: false,
      jet: false,
      fuel: 1,
      stun: 0,
      look: { char: 0, fit: 0, skin: 0 }, // also tag and title, how the name looks: js/names.js
      // char and outfit are places in CHARS and FITS, weapon skin, a number in SKINS. skins: {gun:skin} for guns that have their own
      w: 'minigun',
      load: ['minigun', 'rpg', 'shotgun'],
      ammo: {},
      power: null,
      score: 0,
      splats: 0,
      deaths: 0,
      streak: 0,
      meter: 0,
      crown: false,
      golden: false,
      st: {}, // status effects: name -> G.time when it ends (ice, bubble, dance, shrink, burn)
      lastHit: null,
      lastHitT: 0,
      respawnAt: 0,
      firing: false,
    },
    o,
  );
}
// saved progress, in this browser only
// bananas = all you ever earned, own = what is yours, see road.js. Wins and matches are only numbers to look at
const VERSION = 2,
  DEF = {
    v: VERSION,
    name: '',
    char: 0,
    fit: 0,
    tag: 0,
    title: 0,
    skin: 0,
    skins: {},
    dance: 0,
    trail: 0,
    entry: 0,
    pet: 0,
    load: ['minigun', 'shotgun', 'boomerang'],
    hints: [],
    bananas: 0,
    own: [],
    ups: {},
    season: null,
    goals: null,
    wins: 0,
    matches: 0,
    mastery: {},
    stats: null,
    story: {},
    den: { own: [], w: 0, f: 0, p: [] },
    streaksOff: [],
    set: {
      vol: 0.8,
      music: 0.6,
      sens: 1,
      shake: 1,
      freeze: 1,
      fov: 85,
      invert: false,
      pad: '',
      aim: 'auto',
      autofire: false,
      blood: false,
      chat: true,
      quality: 'auto',
      bots: 'medium',
      ups: true,
      pows: true,
      strk: true,
      wild: true,
      goal: 150,
      sky: 'mix',
      rule: 'all',
      blind: 'off',
      big: '0',
      calm: false,
      keys: {},
    },
  };
G.save = {
  data: structuredClone(DEF),
  load() {
    try {
      let d = JSON.parse(localStorage.getItem('knucklebomb') || '{}');
      if (d?.v !== VERSION) {
        d = { name: d?.name, set: d?.set };
      }
      G.save.data = { ...structuredClone(DEF), ...d, set: { ...DEF.set, ...d.set } };
    } catch {}
    return G.save.data;
  },
  write() {
    clearTimeout(saveT);
    saveT = 0;
    try {
      localStorage.setItem('knucklebomb', JSON.stringify(G.save.data));
    } catch {
      // full or blocked storage: say it once, or everything is lost without a word
      if (!warned && G.ui?.toast) {
        warned = true;
        G.ui.toast('This browser cannot save your progress');
      }
    }
  },
  // for what changes all the time (every splat): written a few seconds later, or when the page goes
  soon() {
    saveT ||= setTimeout(G.save.write, 5000);
  },
};
let saveT: any = 0,
  warned = false;
globalThis.addEventListener?.('pagehide', () => saveT && G.save.write());
// name and rank: how far down the reward road it waits (road.js sets the price)
// skins: the number of a skin is its place in js/skins/index.js. SHELF has those you can wear, common ones first
export const SKINS = ALL.map((s: { name: string; rank?: number }) => [s.name, s.rank]),
  SHELF = ORDER;
// What a monke wears. The place in the list is saved and sent: add at the end, never move one. c = what it bursts into, top = how tall.
// An outfit is a mesh (tools/bodies.js). A fur has skin, a pattern from js/skins/furs.js over the street clothes
const fur = (n, rank, c, by = n) => [
  n,
  rank,
  { c, skin: PATTERNS.findIndex((s, i) => i >= ALL.length && s.name == by) },
];
export const FITS = [
  ['Street', 0, {}],
  ['Banana', 1, { c: '#ffc61a', top: 4.1 }],
  ['Dino', 3, { c: '#35c46a', top: 3.5 }],
  ['Space monke', 10, { c: '#f4f1ff', top: 3.35 }],
  ['King', 30, { c: '#e3264a', top: 3.5 }],
  fur('Lava monke', 100, '#ff5a1e', 'Lava'),
  ['Chef', 6, { c: '#fffaf0', top: 3.65 }],
  ['Pirate', 13, { c: '#3558c8', top: 3.6 }],
  ['Shark', 20, { c: '#5d93c4', top: 3.45 }],
  ['Ninja', 26, { c: '#57507c', top: 3.05 }],
  ['Rock star', 37, { c: '#ffc83d', top: 3.55 }],
  ['Wizard', 61, { c: '#6a3de0', top: 3.8 }],
  ['Knight', 79, { c: '#aab4cc', top: 3.65 }],
  ['Deep diver', 51, { c: '#d9952f', top: 3.5 }],
  ['Bone pyjamas', 44, { c: '#eafff4', top: 3.55 }],
  ['Chimney sweep', 67, { c: '#d2483a', top: 3.75 }],
  ['Space racer', 73, { c: '#ff6a1e', top: 3.35 }],
  ['Robot', 85, { c: '#2fb7c6', top: 3.75 }],
  ['Mech', 97, { c: '#ffb01f', top: 3.6 }],
  fur('Zebra', 8, '#fffaf0'),
  fur('Candy cane', 16, '#f02345'),
  fur('Tie dye', 23, '#ff3d7f'),
  fur('Tiger', 33, '#ff8a24', 'Tiger stripe'),
  fur('Comic book', 41, '#ffdf1f'),
  fur('Rainbow', 48, '#35d85a'),
  fur('Leopard', 55, '#f59a25'),
  fur('Ice', 58, '#62ccff', 'Ice crystal'),
  fur('Slime', 64, '#8dff3a'),
  fur('Neon', 70, '#ff2fc0'),
  fur('Glitch', 76, '#1ff4ff'),
  fur('Galaxy', 82, '#8a3dff'),
  fur('Solid gold', 88, '#ffc83d', 'Liquid gold'),
  fur('Aurora', 91, '#3dff95'),
  fur('Black hole', 94, '#ff8a22'),
  fur('Chrome', 99, '#d4eeff'),
  // outfits 35 to 46: tools/wear_av.js, js/avatars.data.js
  ['Yeti', 36, { c: '#bfe4ff', top: 3.5 }],
  ['Vampire', 50, { c: '#c1143c', top: 3.35 }],
  ['Mummy', 12, { c: '#e0d3ac', top: 3.15 }],
  ['Samurai', 75, { c: '#c2262e', top: 3.75 }],
  ['Astronaut chef', 57, { c: '#ff6a1e', top: 3.95 }],
  ['Beekeeper', 29, { c: '#ffcb1f', top: 3.45 }],
  ['Disco ball head', 86, { c: '#ff8ad4', top: 3.65 }],
  ['Cardboard robot', 4, { c: '#c99a5b', top: 3.6 }],
  ['Scarecrow', 21, { c: '#f0cd5e', top: 3.75 }],
  ['Snow globe', 65, { c: '#d6f1ff', top: 3.5 }],
  ['Cursed plush', 43, { c: '#f29ab4', top: 3.2 }],
  ['Statue', 93, { c: '#b9bdca', top: 3.1 }],
  // the furs of the seasons, see js/season.js
  ...SEASON_FURS.map(([n, , c]) => fur(n, 101, c[0])),
  // outfits 59 to 68, one for each prestige, see js/prestige.js: tools/wear_av.js, js/avatars.data.js
  ['Hazmat', 102, { c: '#a8ff3d', top: 3.6, pres: 1 }],
  ['Cobra king', 102, { c: '#0f8f6a', top: 3.6, pres: 2 }],
  ['Hitman', 102, { c: '#2a2a36', top: 3.6, pres: 3 }],
  ['Demon', 102, { c: '#b3121f', top: 3.6, pres: 4 }],
  ['Kraken', 102, { c: '#5a3dff', top: 3.6, pres: 5 }],
  ['Clockmaker', 102, { c: '#b0662a', top: 3.8, pres: 6 }],
  ['Warlord', 102, { c: '#ff4632', top: 4, pres: 7 }],
  ['Star eater', 102, { c: '#ff7ae0', top: 3.75, pres: 8 }],
  ['Reaper', 102, { c: '#4a5a8c', top: 3.75, pres: 9 }],
  ['Ape god', 102, { c: '#ffe27a', top: 4.35, pres: 10 }],
  // 69 and 70, only for Zombies and Horror, see js/trophies.js
  ['Patient zero', 103, { c: '#9fe04a', top: 3.9, won: 4 }],
  ['Slasher', 103, { c: '#c21f2c', top: 3.6, won: 10 }],
  // 71, for the first ten splats, see js/trophies.js
  ['Blue Monk', 2, { c: '#2a46f2', top: 3.45, won: 13 }],
  // 72, for the highest creator level, see js/creators.js
  ['Director', 104, { c: '#ffc21f', top: 3.75, cre: 4 }],
  // 73, for beta testers, see beta.ts
  ['Crash test', 105, { c: '#ffcb1f', top: 3.8, beta: 1 }],
];
// the place of the mesh somebody wears
export const meshFit = (f: number) => (FITS[f]?.[2].skin ? 0 : f);
export const CHARS = [
  ['Tank Top', '#2f6df6', 3.15],
  ['Fuse', '#ee2f78', 3.2],
  ['Shades', '#7c3df0', 3.25],
  ['Demo', '#ff8a1e', 3.75],
  ['Loudmouth', '#e8352e', 3.5],
  ['Handlebar', '#12b5a6', 3.35],
  ['Zen', '#1fa35a', 3.6],
  ['Deadeye', '#d9a11f', 3.3],
  ['Feral', '#86d11f', 3.2],
];
// height of a monke with this outfit or character, for tags and crowns
export const tallOf = (l: Partial<Look>): number => FITS[l?.fit]?.[2].top || CHARS[l?.char]?.[2] || 3.2;

// every weapon. power weapons come from crates and the banana meter, one use each
export const WEAPONS: Record<WeaponId, WeaponName> = {
  minigun: { n: 'Minigun' },
  rpg: { n: 'RPG' },
  shotgun: { n: 'Double barrel' },
  sniper: { n: 'Sniper' },
  glove: { n: 'Spring glove' },
  boomerang: { n: 'Nanarang' },
  jam: { n: 'Walking jam' },
  bees: { n: 'Bee blaster' },
  flame: { n: 'Hot sauce' },
  freeze: { n: 'Brain freeze' },
  toaster: { n: 'Toaster' },
  bubble: { n: 'Bubble blaster' },
  plunger: { n: 'Plunger hook' },
  boombox: { n: 'Boom box' },
  disco: { n: 'Disco bomb' },
  piano: { n: 'Piano strike', power: 1 },
  blackhole: { n: 'Pocket black hole', power: 1 },
  nuke: { n: 'Mini nuke', power: 1 },
  // the packs in js/guns
  ...a,
  ...b,
  ...c,
  ...d,
  ...e,
  ...f,
  ...g,
  ...h,
};
Object.assign(WEAPONS, j);
Object.assign(WEAPONS, packI);
// every weapon that can be carried: the power ones cannot
export const GUNS = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].power);
// the skin on one gun. Those without one of their own take the one picked last. One this page does not know is plain
// the saw of the monster in Horror is always the plain one
export const skinOf = (l: Partial<Look>, w?: WeaponId) => {
  if (w == 'chainsaw' && G.horror?.on) {
    return 0;
  }
  const s = l?.skins?.[w] ?? l?.skin;
  return drawn(s) ? s : 0;
};
