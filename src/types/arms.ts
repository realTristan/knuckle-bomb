// The shapes of the weapon code: the numbers of a weapon, what a shot in the air carries, what the weapon packs reach
// through `kit`, and what G.weapons offers to the rest of the game.
// The functions are typed with `typeof import(...)`, so a changed signature is an error at every caller at once.
import type { Object3D, Vector3 } from 'three';
import type { Dict } from './game.ts';

/** The numbers of one weapon. The core ones are in DEFS (weapons/defs), the rest come from the packs in src/guns. */
export interface WeaponDef {
  cd: number;
  kick: number;
  shake: number;
  punch: number;
  range: number;
  clip?: number;
  rel?: number;
  speed?: number;
  spin?: number;
  batch?: number | boolean;
  power?: boolean | number;
  zoom?: { fov: number; spread?: number; move?: number };
  k?: string;
  n?: string;
  [more: string]: any;
}

/** One thing in the air or standing in the world. Made by add(), gone after drop(). */
export interface Shot {
  type: string;
  by: string;
  mine: boolean;
  p: Vector3;
  d: Vector3;
  v: Vector3;
  off: Vector3;
  t: number;
  seed: number;
  f: () => number;
  g: any;
  skip: string | null;
  life: number;
  r: number;
  n: number;
  hit: any[];
  state: number;
  tick: number;
  done: boolean;
  o0: Vector3;
  d0: Vector3;
  x0: any;
  born: number;
  dye?: any;
  [own: string]: any;
}

/** The group of meshes of a flying thing, with the parts some kinds hang on it. */
export type ShotGroup = Object3D & {
  rim?: Object3D;
  rope?: Object3D;
  extra?: Object3D;
  shadow?: Object3D;
  keys?: Object3D;
  m?: Object3D;
  toy?: boolean;
};

/** What the weapon packs use inside their functions. Filled when kit.ts, shots, combat, weapons and view load. */
export type ArmsKit = typeof import('../guns/kit.ts').BASE &
  Pick<
    typeof import('../weapons/shots.ts'),
    | 'live'
    | 'owners'
    | 'add'
    | 'drop'
    | 'reel'
    | 'sweep'
    | 'bounce'
    | 'face'
    | 'boom'
    | 'strike'
    | 'owner'
    | 'rope'
    | 'muzzle'
    | 'near'
    | 'hitCar'
    | 'rayShots'
    | 'shootDown'
    | 'pushShots'
    | 'sendBack'
    | 'basic'
    | 'shared'
    | 'EDGE'
  > &
  Pick<typeof import('../weapons/combat.ts'), 'hurt' | 'hurtVehicle' | 'explode' | 'shove' | 'slow'> &
  Pick<
    typeof import('../weapons.ts'),
    | 'bullet'
    | 'spill'
    | 'scatter'
    | 'toss'
    | 'kickBack'
    | 'aimOf'
    | 'after'
    | 'rounds'
    | 'swing'
    | 'state'
    | 'hitLook'
    | 'wallLook'
    | 'tight'
    | 'plain'
  > & {
    status: typeof import('../weapons/combat.ts').give;
    toys: Dict;
    LOAD: Dict;
    // set by pack h (portal pipes), so they are missing until it has loaded
    warp?: (s: Shot, dir: Vector3, len: number) => any;
    through?: (o: Vector3, d: Vector3, max: number) => any;
  };

/** One weapon skin, an entry of ALL in skins/index. Its place in that list is what is saved and sent. */
export interface Skin {
  name: string;
  need?: number;
  rank?: number;
  /** only that creator level (or a fan link, 9) opens it, see creators.ts */
  cre?: number;
  /** a beta tester reward, see beta.ts */
  beta?: boolean;
  own?: boolean;
  won?: number;
  pres?: number;
  tier?: number;
  mastery?: any;
  color?: string;
  live?: (...args: any[]) => void;
  [more: string]: any;
}
