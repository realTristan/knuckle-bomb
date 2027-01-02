// The shapes that everything shares: a player, a weapon in the lists, and G, the one object the whole game hangs on.
//
// Who uses this: every file that takes a Player or G. Nothing here runs, it is only types.
// Who makes the values: core.ts makes G and every Player (makePlayer), main.ts adds the game flow (start, leave,
// setScreen) and the picture settings, every other part adds itself in its init(G).
//
// How a part describes what it hangs on G: write an interface in src/types/<part>.ts and add it to Game from there,
// so nobody has to edit this file:
//
//   declare module './game.ts' {
//     interface Game { world: WorldApi }
//   }
//
// A part that has no shape yet falls under the last line of Game, as any.
//
// Careful:
// - A Player is the same object shape on every screen, but only its owner (G.mine(p)) may move it or take health.
// - Anything added to a Player lives as long as the match: G.start makes new ones, but a respawn does not, so a new
//   timer field must be cleared on death or spawn by the part that owns it.
// - Player.st, up and the "...T" fields are times on the match clock G.time, which starts at 0 in every match.
import type { Object3D, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';

export type { Object3D, Vector3 };
export type Vec = Vector3;
export type Dict<T = any> = Record<string, T>;
/** A key of WEAPONS in core.ts, for example 'rpg'. Sent over the network and saved, so a key never changes. */
export type WeaponId = string;

/** What the lists in core.ts know about a weapon. How it fires is DEFS in weapons.ts. */
export interface WeaponName {
  n: string;
  /** one use, from crates and the banana meter. Never in a loadout */
  power?: number | boolean;
  /** one in each hand */
  two?: number | boolean;
  [more: string]: any;
}

/** How somebody looks. The numbers are places in CHARS, FITS and SKINS (core.ts), saved and sent to others. */
export interface Look {
  char: number;
  fit: number;
  skin: number;
  /** guns with a skin of their own. A gun that is not in it wears `skin` */
  skins?: Record<WeaponId, number>;
  tag?: number;
  title?: number;
  /** creator level 0 to 4, see creators.ts */
  cre?: number;
  dance?: number;
  trail?: number;
  entry?: number;
  pet?: number;
  [more: string]: any;
}

/** How somebody is moving. Decides the animation on every screen, so it travels in snapshots. */
export type Move = 'ground' | 'air' | 'slide' | 'climb' | 'jet' | 'slam' | 'ride' | 'swim';

/**
 * A monke in a match: me, another person, a bot or a target dummy. Made by makePlayer in core.ts, kept in G.players.
 * Only the owner simulates it, the others get snapshots (monkes.ts snap) and events.
 */
export interface Player {
  id: string;
  name: string;
  bot: boolean;
  /** a target in practice: never thinks, never counts */
  dummy: boolean;
  /** the client id that simulates it: G.me for me, and for bots on the host */
  owner: string;
  /** where the feet are, metres. The eye is p.y + eye */
  p: Vec;
  /** velocity, metres a second */
  v: Vec;
  /** 0 looks along -z */
  yaw: number;
  pitch: number;
  /** height of the eye, radius and height of the body. Multiply each by scale */
  eye: number;
  r: number;
  h: number;
  /** body size, 1 is normal */
  scale: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  ground: boolean;
  jet: boolean;
  /** jetpack, 0 to 1 */
  fuel: number;
  /** seconds without control left */
  stun: number;
  look: Look;
  /** the weapon in hand */
  w: WeaponId;
  /** the weapons carried */
  load: WeaponId[];
  ammo: Dict<number>;
  /** a one use weapon in the pocket */
  power: WeaponId | null;
  score: number;
  splats: number;
  deaths: number;
  /** splats since the last death */
  streak: number;
  /** the banana meter that gives streak items */
  meter: number;
  crown: boolean;
  golden: boolean;
  /** status effects: name (ice, bubble, dance, shrink, burn, lift) to the G.time when it ends */
  st: Dict<number>;
  lastHit: string | null;
  lastHitT: number;
  respawnAt: number;
  firing: boolean;

  // Added later by the parts named. All are missing until then.
  move?: Move;
  /** -1 to 1, drivers */
  steer?: number;
  /** show my own body: the camera is outside (extras, pops) */
  third?: boolean;
  /** what the free arm reaches for */
  grab?: Vec | null;
  grabHand?: 'L' | 'R';
  /** which of a pair fired last (weapons.ts) */
  side?: number;
  /** cannot be hurt until this G.time, blinks white */
  safe?: number;
  /** the King and the Giant, see big() in core.ts */
  king?: boolean;
  giantT?: number;
  /** splats in quick succession (rules.ts) */
  multi?: number;
  nemesis?: string;
  smash?: number;
  /** power ups that run: kind to end time, and what the shield still takes (powerups.ts) */
  up?: Dict<number> | null;
  soak?: number;
  haze?: number;
  loudT?: number;
  shockT?: number;
  /** Horror: drawn bigger, longer or thinner, and a bigger jetpack tank */
  loom?: number;
  thin?: number;
  tall?: number;
  tank?: number;
  sneak?: boolean;
  /** what damage over time remembers (rules.ts, weapons, maps, zombies) */
  hurtT?: number;
  burnT?: number;
  burnW?: WeaponId;
  burnBy?: string;
  burnWait?: number;
  biteT?: number;
  voidT?: number;
  waveT?: number;
  lavaSafe?: number;
  tunnelT?: number;
  duckT?: number;
  jamT?: number;
  zapT?: number;
  slickT?: number;
  pieT?: number;
  oozeT?: number;
  fireT?: number;
  initAt?: number;
  /** what online play keeps on a player: src/net/ */
  net?: any;
  fresh?: any;
  rank?: any;
  pr?: any;
  diedAt?: number;
  grudge?: any;
  /** marks of single modes, zombies, missions and guns */
  giantS?: any;
  harm?: any;
  brings?: any;
  advBig?: any;
  stride?: any;
  multiT?: number;
  noT?: number;
  stEnd?: Record<string, number>;
  /** a decoy balloon that stands in the list of the players: whose it is */
  decoy?: any;
  by?: string;
  backAt?: number;
  /** aiming down the sights: slower (bots and player) */
  zoom?: number | boolean;
  /** when and how hard a bot came down, for the first person view of a watcher */
  landT?: number;
  landV?: number;
  /** what a mode took away and gives back (chaos.ts, hardcore.ts) */
  keepW?: { w: WeaponId; ammo?: number; extra?: boolean } | null;
  swapW?: { w: WeaponId; load: WeaponId[]; got?: WeaponId } | null;
  fullHp?: number;
  /** variants/props.ts: looks like a thing */
  disguised?: boolean;
  dud?: boolean;
  /** bots.ts: where a dummy stands and the line it walks */
  home?: Vec;
  rail?: { a: Vec; b: Vec; t: number } | null;
}

/** Anything a weapon can hit: a Player, a zombie, or a thing a variant put in G.extra. */
export interface Hittable {
  id: string;
  p: Vec;
  v: Vec;
  alive: boolean;
  /** true for things that are not players */
  extra?: boolean;
  [more: string]: any;
}

/** What is kept in this browser (localStorage 'knucklebomb'), see core.ts. cleanSave (ui/save.ts) keeps only what it knows. */
export interface Save {
  data: Dict;
  load(): Dict;
  write(): void;
  /** written a few seconds later: for what changes all the time */
  soon(): void;
}

export type Quality = 'auto' | 'low' | 'high';

/** The whole game: one object, made in core.ts, that every part hangs its public functions on in its init(G). */
export interface Game {
  V: (x?: number, y?: number, z?: number) => Vec;
  PAL: Dict;

  // ---------- who and what ----------
  /** my client id. 'me' until the relay gives another */
  me: string;
  /** do I run the match: bots, zombies, score and the clock */
  isHost: boolean;
  online: boolean;
  players: Map<string, Player>;
  /** menu | match | practice | den | duel, horror, zombie and the other kinds */
  mode: string;
  /** the mode before this menu, for the map behind it */
  was?: string;
  /** play | results */
  phase: string;
  /** the one open screen: home | locker | join | settings | pause | results | ..., null = playing */
  screen: string | null;

  // ---------- the clock ----------
  /** seconds on the match clock, synced from the host */
  time: number;
  /** seconds of this step, 0 while paused or frozen */
  dt: number;
  /** the same without pause, freeze and slow motion */
  raw?: number;
  endsAt: number;
  /** bananas to win */
  goal: number;
  /** slow motion factor, and seconds of hit stop left */
  slow: number;
  freeze: number;
  _slowT?: number;

  // ---------- the place ----------
  mapId: string;
  /** 's' | 'm' | 'l': how much of the map is open */
  mapSize?: string;
  /** how strong gravity is on this map, and with moon gravity and the like on top */
  air: number;
  grav: number;

  // ---------- the picture (main.ts) ----------
  scene: Scene | null;
  cam: PerspectiveCamera | null;
  gl: WebGLRenderer | null;
  /** window size in CSS pixels, and device pixels per CSS pixel drawn */
  W: number;
  H: number;
  dpr: number;
  fps?: number;
  quality?: Quality;
  /** low detail is on */
  low?: boolean;
  /** pixels on screen below which a mesh is drawn light, and loses its outline */
  farSize?: number;
  noInk?: number;
  /** how far the camera sees */
  far?: number;
  /** objects kept so their shaders are not thrown away */
  kept?: Object3D;

  // ---------- flow (main.ts) ----------
  /** every file is here and a match can start */
  ready?: boolean;
  /** the curtain is still fetching looks: offline the match holds still, see maps.ts */
  held?: boolean;
  /** the curtain covers all and the next map is being put up: no picture is drawn (maps.ts) */
  building?: boolean;
  /** the home screen has been on screen once */
  shown?: boolean;
  start: (mode: string, o?: { map?: string; size?: string }) => void;
  leave: () => void;
  setScreen: (s: string | null) => void;

  // ---------- events ----------
  /** listen. `from` is the client that sent it */
  on(name: string, f: (data: any, from: string) => void): void;
  /** run the handlers here only */
  local(name: string, data?: object, from?: string): void;
  /** run the handlers here and on every other client. Plain JSON only */
  send(name: string, data?: object): void;
  /** do I simulate this one: me, or a bot while I host */
  mine: (p: Player | null | undefined) => boolean;
  self: () => Player | undefined;

  // ---------- what weapons can hit ----------
  /** things that are not players. A variant fills and empties it, see variants.ts */
  extra: Hittable[];
  targets: () => Iterable<any>;
  target: (id: string) => any;
  /** in a match and no screen in the way */
  canPlay: () => boolean;
  /** stop for a few frames, or slow down. Offline only */
  hitstop(seconds: number): void;
  slowmo(factor: number, seconds: number): void;

  save: Save;

  /** every other part: G.world, G.fx, G.ui ... until it has a type of its own */
  [part: string]: any;
}
