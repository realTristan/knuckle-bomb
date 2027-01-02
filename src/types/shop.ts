// The shapes of the "shop" part: locker, reward road, ranks, goals, seasons, extras and the tournament.
// Owned by the files listed in src/locker.ts and src/extras. Other files may import these types, none of them run any code.
import type { Group, Blending, Side, Scene, PerspectiveCamera } from 'three';
import type { Game } from './game.ts';

/** What somebody looks like: numbers are places in CHARS, FITS, SKINS, STYLES and TITLES, which are saved and sent. */
export interface Look {
  char: number;
  fit: number;
  skin: number;
  skins?: Record<string, number>;
  tag?: number;
  title?: number;
  /** creator level 0 to 4, see creators.ts */
  cre?: number;
  [extra: string]: any;
}

/** A skin or outfit as the lists have it. Which of these fields it has says how it is won (see road.ts). */
export interface SkinEntry {
  name: string;
  need?: number;
  rank?: number;
  /** only that creator level (or a fan link, 9) opens it, see creators.ts */
  cre?: number;
  /** a beta tester reward, see beta.ts */
  beta?: boolean;
  /** only that ranked rank opens it, 1..7 */
  tier?: number;
  /** only that prestige opens it, 1..10 */
  pres?: number;
  /** only that Zombies or Horror goal opens it, the place in TROPHIES */
  won?: number;
}

/** A monke on show (locker stage, home screen, podium, pictures). Call drop() when done with it. */
export interface ShownMonke {
  g: Group;
  look: Partial<Look>;
  rig?: any;
  anim?: any;
  /** rebuilds only when the monke or the outfit changed */
  set(look: Partial<Look>): void;
  tick(dt: number, state: any): void;
  drop(): void;
}

/** A weapon model centred on its own box and scaled to one length. */
export interface ShownGun {
  g: Group;
  k: string;
  s: number;
  m?: any;
  f?: { c: any; s: number };
  id?: string;
  animate(t: number): void;
}

/** One thing on the reward road (road.ts). price: all of the road up to here. cost: this step alone. */
export interface RoadItem {
  id: string;
  kind: string;
  key: string;
  name: string;
  price?: number;
  cost?: number;
}

/** What the locker hangs on G.locker (src/locker.ts). Tests and other screens use it. */
export interface LockerApi {
  active: boolean;
  pic(key: string, w?: number, first?: any): HTMLCanvasElement;
  setPic(canvas: any, key: string, first?: any): void;
  showMonke(look: Partial<Look>): ShownMonke;
  /** put the saved look (and with guns the saved weapons) on me right away */
  wear(guns?: boolean): void;
  state(): { mode: string; x: number; y: number; hw: number; top: number; back: number }[];
  readonly fire: { on: boolean; k: number; shots: number };
  arm(k: string): void;
  press(on: boolean): void;
  readonly stage: { held: boolean; busy: boolean; flying: any; hits: number };
  open(): void;
  /** opens the locker trying on skin i, whether it is yours or not */
  preview(i: number): void;
  /** opens the outfits at the beta tester rewards */
  beta(): void;
  close(): void;
}

/** G.rewards (src/rewards.ts). */
export interface RewardsApi {
  open(id?: string): void;
  use(item: { kind: string; key: string }): void;
  road: typeof import('../road.ts');
}

/** G.cup (src/cup.ts): the tournament, read by duel.ts. */
export interface CupApi {
  readonly on: boolean;
  pair(): string[];
  two(): any[];
  won(winner: string): void;
  snapshot(): CupState | null;
  restore(state: any): void;
}

/** The whole tournament. Host only writes it, every page draws the bracket from it. */
export interface CupState {
  /** player ids in the drawn order */
  l: string[];
  /** winners of the real fights, in the order fought */
  w: string[];
  k: 'draw' | 'fight' | 'done';
  /** G.time at which the next step happens */
  at: number;
  /** goes up with every change, older ones are ignored */
  n: number;
}

/** What career.ts keeps about the match in progress, paid out at its end. */
export interface Tally {
  /** nothing more is paid for this match */
  done: boolean;
  level?: string;
  people?: boolean;
  ko?: number;
  koWas?: number;
  told?: boolean;
  rounds?: number;
  wins?: number;
  round?: number;
  beast?: boolean;
}

/** One layer of a prestige trail (extras/smoke.ts). */
export interface TrailLayer {
  geo?: () => any;
  mat?: () => any;
  /** [hot, middle, cold, ink, lumpiness, glow edge] */
  puff?: [string, string, string, string, number, number];
  thing?: string;
  pack?: string;
  n?: number;
  on?: number;
  life: number;
  fall: number;
  drag: number;
  size: (k: number) => number;
  spread?: number;
  wide?: number;
  lift?: number;
  carry?: number;
  vy?: [number, number];
  bounce?: number;
  tumble?: number;
  face?: boolean;
  back?: boolean;
  upright?: boolean;
  gore?: boolean;
}

/** What makeExtras() needs from the locker (extras/locker.ts). */
export interface ExtrasHost {
  G: Game;
  cards: HTMLElement;
  pics: { pic(key: string, w?: number): HTMLCanvasElement; set(c: any, key: string): void; clear(): void };
  LOCK: string;
  BANANA: string;
  TICK: string;
  wear(guns?: boolean): void;
  done(name: string, won: number): void;
  dress(fit?: number, skin?: number): void;
}

export type { Group, Blending, Side, Scene, PerspectiveCamera };
