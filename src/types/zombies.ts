// The shapes of Zombies (src/zombies.ts and src/zombies/). G.zombies and G.escape are made in the init() of those files
// and read all over the game: HUD, weapons, bots, the net. Names here are the contract; renaming one breaks callers.
import type { Vector3 } from 'three';

/** One zombie. It carries the fields weapons read from a player too, so that everything that can be shot looks alike. */
export interface Zombie {
  /** 'z' + n */
  id: string;
  /** the number that goes over the network */
  n: number;
  /** its kind, a key of KINDS */
  k: string;
  zombie: true;
  name: string;
  p: Vector3;
  v: Vector3;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  scale: number;
  r: number;
  h: number;
  eye: number;
  alive: boolean;
  bot: boolean;
  dummy: boolean;
  king: boolean;
  look: { char: number; fit: number; skin: number };
  /** status name to the game time it ends, see STATUS */
  st: Record<string, number>;
  w: string | null;
  load: string[];
  move: 'ground' | 'climb';
  ground: boolean;
  jet: boolean;
  firing: boolean;
  stun: number;
  fuel: number;
  /** what it is doing, one of ACTS */
  act: string;
  /** game time act began */
  actT: number;
  hitT: number;
  hitDir: Vector3;
  /** id of who hit it last */
  by: string | null;
  burnBy: string | null;
  seed: number;
  /** guests glide from `from` to `to` between two states of the host */
  from: Vector3;
  to: Vector3;
  blend: number;
  yawTo: number;
  /** special move and how far it is (moves.born) */
  sk?: string | null;
  sp?: number;
  /** what has been shot off, and how much it takes to shoot it off (moves2.born) */
  off?: number;
  sh?: number;
  /** whatever moves, brain, look and the rest keep on it for themselves */
  [own: string]: any;
}

/** The state of a run. Every page has it, so any page can go on as the host (see snapshot and restore). */
export interface ZombieState {
  wave: number;
  phase: 'wait' | 'break' | 'wave' | 'over';
  /** game time the phase began, and when a break ends */
  at: number;
  until: number;
  /** zombies of this wave still to come out */
  todo: number;
  /** player id to the time they went down, and how far the lift is (0 to 1) */
  down: Record<string, number>;
  lift: Record<string, number>;
  /** Hardcore: who has had the one lift of this wave */
  used: Record<string, boolean>;
  splats: Record<string, number>;
  /** goo, rocks, cases and cars in the air */
  shots: Lob[];
  waitT: number;
  spawnT: number;
  boss?: boolean;
  survived?: number;
  puddles?: { p: Vector3; at: number; next: number }[];
  pulls?: { id: string; to: string; until: number }[];
  lobs?: any[];
  patches?: any[];
}

/** Something flying in an arc: where from, where to, when it left and how long it flies. */
export interface Lob {
  k: 'rock' | 'goo' | 'case' | 'car';
  from: Vector3;
  to: Vector3;
  p: Vector3;
  at: number;
  t: number;
}

/** One hit on a zombie as it goes from a client to the host ('zhit'). */
export interface ZombieHit {
  /** who did it */
  id: string | null;
  /** which zombie */
  z: string;
  dmg: number;
  w: string | null;
  head: boolean;
  /** direction of the shot */
  d: number[] | null;
  /** knock back */
  k: number;
  /** where on the body it went in: height and side in the zombie's own space */
  x?: number;
  y?: number;
}
