// The shapes of the "body" part: movement (player), keys and fingers (input), vehicles and computer monkes (bots).
// Other parts import these so that a wrong field name is an error at once. Only types here, nothing runs.
import type * as THREE from 'three';
import type { Vector3 } from 'three';
import type { Dict } from './game.ts';

export type Vec = Vector3;

/** What a ray against the world gives back. kind 'bound' is the edge of the map, 'block' something solid. */
export interface RayHit {
  t: number;
  p: Vec;
  n: Vec;
  kind?: string;
  post?: any;
}

/** What movement, vehicles and bots need from a map. world/*.ts is the real one, the FLAT stand-ins have the first few. */
export interface World {
  /** puts up the map of a match before it starts (world.ts) */
  prepare?(mode: string, map: string): void;
  pads?: { p: Vec; r: number; up?: number }[];
  bounds?: { x: number; z: number };
  floor?: string;
  spots?: Dict<any>;
  spawns?: Vec[];
  map?: Dict<any>;
  tough?: boolean;
  ground(x: number, z: number, from?: number): number;
  float?(x: number, z: number, from?: number): number;
  solid(x: number, y: number, z?: number): boolean;
  free?(p: Vec, r?: number, h?: number): boolean;
  collide(p: Vec, r: number, h: number, v: Vec): { ground: boolean; wallN: Vec | null; ceil: boolean };
  ray(from: Vec, dir: Vec, max: number): RayHit | null;
  hazard?(x: number, y: number, z: number, at?: number): any;
  slick?(p: Vec): any;
  soft?(p: Vec): { flow?: number[]; k?: number; most?: number } | undefined;
  blast?(p: Vec, r: number, seed: number): number;
  chip?(hit: RayHit, dmg: number, real: boolean): void;
  fence?(v: any): void;
  drive?(v: any, p: any, order: Order, dt: number): void;
}

/** Why a vehicle lost health or blew up, and who did it. */
export interface HurtBy {
  by?: string | { id: string } | null;
  w?: string;
}

/** One message of the 'veh' event. k says which kind of message, or names a vehicle kind: then it stands at p, brand new. */
export interface VehMsg {
  i: number;
  k: string;
  id?: string;
  by?: string | null;
  p?: number[];
  v?: number[];
  yaw?: number;
  pitch?: number;
  hp?: number;
  soft?: number;
}

/** What a driver asks of a vehicle this moment, from the keys or from a bot (G.vehicles.drive). -1..1 and on/off. */
export interface Order {
  fwd: number;
  strafe: number;
  up: number;
  fire: boolean;
  alt: boolean;
  boost: boolean;
  drift: boolean;
  /** when a bot gave it; orders fade after 0.4 s */
  t?: number;
}

/** The parts of one vehicle's model that move. Which ones exist depends on the kind, see vehicles/build.ts. */
export interface VehicleModel {
  g: THREE.Group;
  body: THREE.Group;
  mat: any;
  ink: any;
  wheels?: { hub: THREE.Group; w: any; y: number; front: boolean }[];
  gun?: any;
  turret?: any;
  motor?: any;
  legs?: any[];
  arms?: any[];
  rotor?: any;
  tail?: any;
}

/** G.player: what others may ask of my own body, besides the monke itself (G.self()). See player/ */
export interface PlayerApi {
  fling(): boolean;
  /** push from a hit or a blast */
  knock(v: Vec): void;
  /** put my monke somewhere new with a clean slate (spawn, map change, thrown out of a vehicle) */
  teleport(p: Vec, yaw?: number): void;
  /** 0 not zooming, 1 zoomed; written by the weapons, read by the camera */
  zoom: number;
  /** flings left before touching the ground: 0 to 2 */
  charges: number;
  /** the movement numbers, player/tuning.ts */
  T: Dict<number>;
  /** camera kick written by the weapons */
  view: { recoil: number; punch: number };
  /** strength left for climbing, 1 to 0 */
  readonly arms: number;
  readonly onRun: boolean;
  readonly atWall: boolean;
  readonly pops: number;
  /** match time until which a fling still counts (goals), and when one was last refused (the HUD shakes) */
  flung: number;
  noFling: number;
}

/** G.input, filled once a frame by input/. For every name in HITS there is name (held) and name + 'Hit' (pressed). */
export interface InputState {
  fwd: number;
  strafe: number;
  jet: boolean;
  lookX: number;
  lookY: number;
  locked: boolean;
  score: boolean;
  pad: boolean;
  /** how much aim help, 0 to 1 */
  assist: number;
  touch: boolean;
  /** something wants the arrow of the mouse (the Zombies shop) */
  free: boolean;
  stick: Dict<any>;
  keyOf(action: string): string;
  lock(): void;
  unlock(): void;
  cursor(on: boolean): void;
  rumble(strength?: number, ms?: number): void;
  clear(): void;
  unzoom(): void;
  peek(): void;
  [key: string]: any;
}

/** G.vehicles, see vehicles/. Vehicles and players are left loose here: the callers pass them on as they got them. */
export interface VehiclesApi {
  list: any[];
  KINDS: Dict<any>;
  ghost(kind: string): VehicleModel;
  of(id: string): any;
  hurt(v: any, dmg: number, o?: HurtBy): void;
  drive(p: any, order: Partial<Order>): void;
  simulates(v: any): boolean;
  snapshot(): { v: Dict<any>[] };
  restore(s: any): void;
  why(p: any): string;
  label(p: any): { text: string; key?: string } | null;
  reach(p: any): any;
  enter(p: any, calledDown?: boolean): boolean;
  exit(p: any): boolean;
  shore(v: any): boolean;
  armor(id: string): number;
  clear(which: number | ((p: Vec) => boolean)): void;
  spawn(kind: string, p: Vec, yaw?: number, by?: string | null): number;
}

/** G.bots, see bots/. Only the host has any bots to think for. */
export interface BotsApi {
  fill(n: number): void;
  remove(id: string): void;
  sparring(n: number): void;
  dummies: any[];
  map(): any;
  readonly skill: number;
  readonly rays: number;
  brain(id: string): any;
  /** measures the paths of the map in use now, not at the start of the match */
  prepare(): void;
  nav?: any;
}
