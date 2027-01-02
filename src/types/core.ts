// Shapes of what the core parts hand out: G.assets (assets.ts), G.monkes (monkes.ts), the animator (anim.ts), a weapon
// skin as the shader code sees it (toon.ts) and the frame pacer (pace.ts). See types/game.ts for how G is typed.
import type * as THREE from 'three';
import type { Player, Vec, WeaponId } from './game.ts';

/** One weapon skin or fur pattern of skins/index.ts. The strings are pieces of GLSL, see src/skins/README.md. */
export interface Skin {
  name: string;
  rank?: number;
  /** body of skinC(), '' for a skin that is only a name and a price so far */
  color?: string;
  help?: string;
  metal?: string;
  /** body of the vertex shader that moves things */
  move?: string;
  /** colour of the outline */
  line?: string;
  /** the guns are sculpted for it: meshes of their own, named <gun><number> */
  own?: boolean | number;
  /** rest values of uL for a skin that changes during a match */
  idle?: [number, number, number, number];
  /** small meshes that sit on the gun, and how they move */
  gear?: string[];
  at?: (o: THREE.Object3D, i: number, t: number, box: any) => void;
  /** which of the gear is drawn before a see-through gun */
  under?: number[];
  /** a fur pattern: the four colours of the clothes */
  wear?: string[];
  tier?: number;
  pres?: number;
  won?: number;
}

/** The moving parts of a gun and what a skin or a show hangs on it. A THREE.Group with extras. */
export type GunModel = THREE.Group & {
  body: THREE.Mesh;
  parts: Record<string, THREE.Object3D>;
  moving: THREE.Object3D[];
  /** minigun: the part that turns */
  spin?: THREE.Group;
  /** the left one of a pair */
  second?: GunModel;
  /** a stand in until the real meshes are here */
  toy?: boolean;
  live?: { v: THREE.Vector4; t: number; skin: number };
  animate(t: number): void;
};

/** A skinned mesh with its outline on one skeleton: a monke, or a forearm in first person. */
export type RigModel = THREE.Group & {
  bones: Record<string, THREE.Bone>;
  /** where each bone rests, in model space */
  rest: Record<string, Vec>;
  mesh: THREE.SkinnedMesh;
  line: THREE.SkinnedMesh;
  /** own material: mat.userData.u holds the flash and fade uniforms */
  mat: THREE.MeshToonMaterial;
  inkMat: THREE.MeshBasicMaterial;
  mat2?: THREE.MeshToonMaterial;
  skeleton: THREE.Skeleton;
  dispose(): void;
  // monkes only
  hat?: THREE.Object3D | null;
  jet?: THREE.Object3D | null;
  /** moves ribbons and parrots (wear.ts). still stops it for monkes far away, statue holds the last pose */
  live?: ((dt: number, anim: any) => void) | null;
  still?: boolean;
  statue?: boolean;
  // forearms only
  setGrip?: (k: number) => void;
  grip?: number;
};

/** G.assets */
export interface AssetsApi {
  geo: Record<string, THREE.BufferGeometry>;
  ink: Record<string, THREE.BufferGeometry>;
  BODY: THREE.MeshToonMaterial;
  INK: THREE.MeshBasicMaterial;
  gunMat(skin: number): { m: THREE.Material; i: THREE.Material; used?: number };
  grips: Record<string, any>;
  has(k: string): boolean;
  want(k: string): void;
  light(k: string): THREE.BufferGeometry[] | undefined;
  ready(k: string): boolean;
  mesh(k: string, m?: THREE.Material, i?: THREE.Material): THREE.Mesh;
  swap(o: THREE.Object3D, k: string): void;
  gun(k: WeaponId, skin?: number, scene?: THREE.Scene): GunModel;
  wear(skin: number): Promise<unknown>;
  fitted(skin: number, scene: THREE.Scene): boolean;
  skinned(k: string, g: RigModel): THREE.SkinnedMesh[];
  body(char?: number, fit?: number): RigModel;
  furred(fit: number, scene: THREE.Scene, change?: (body: RigModel) => void): boolean;
  arm(side?: 'L' | 'R', char?: number, fit?: number, own?: string): RigModel;
  picture(key: string): boolean;
  watch(keys: Iterable<string>): { all: number; have: number; done: boolean };
  first(progress?: (k: number) => void): Promise<void>;
  rest(progress?: (k: number) => void): Promise<void>;
}

/** G.monkes */
export interface MonkesApi {
  fadeable(mat: THREE.Material, u: Record<string, any>, key?: string): void;
  endShows(): void;
  /** a network snapshot of somebody else, see monkes.ts */
  snap(id: string, s: any): void;
  flash(id: string, k?: number): void;
  get(id: string): any;
  pose(id: string, name: string): void;
  emotes: string[];
  colourOf(p: Player | null | undefined): string;
  /** height of the top of the head at scale 1 */
  top(p: Player): number;
  count(): number;
}

/** What makeAnim (anim.ts) gives. The numbers it keeps (speed, springs, phases) are for the poses in anim.ts only. */
export interface Animator {
  /** the gun rides here, and the left one of a pair in hold2 */
  hold: THREE.Group;
  hold2: THREE.Group;
  /** the gun that is held, picks the grip */
  gun: string | null;
  /** -1 or 1 in the step a foot landed */
  step: number;
  spd: number;
  update(dt: number, state: Record<string, any>): void;
  /** squash kick */
  pop(power: number): void;
  /** a blow from the direction x z, in the world */
  hit(x: number, z: number, power?: number, head?: boolean): void;
  recoil(side?: number): void;
  reload(seconds: number): void;
  toss(): void;
  /** the free arm grabs for a point */
  fling(point: Vec, parent?: THREE.Object3D): void;
  emote(name: string | number): void;
  stopEmote(): void;
  emoting(): string | null;
  spawn(): void;
  die(): void;
  revive(): void;
  [more: string]: any;
}

/** What makePace (pace.ts) gives. */
export interface Pace {
  /** place in SCALES, and that scale */
  tier: number;
  scale: number;
  /** average frame time of the last second, and the beat of the screen */
  ms: number;
  beat: number;
  /** the ladder of detail is in use, how far down it wants to be, and the level in force */
  help: boolean;
  extra: number;
  level: number;
  clear(): void;
  rest(frames?: number): void;
  /** one frame: its time and how long our code was busy. True when the sharpness changed */
  feed(ms: number, busy?: number): boolean;
}

declare module './game.ts' {
  interface Game {
    assets: AssetsApi;
    monkes: MonkesApi;
  }
}
