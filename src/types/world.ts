// Shapes of the map, of what builds it and of what the rest of the game may call on G.world and G.maps.
// The map object is made by newMap (src/world/build.ts), filled by a map file in src/maps, turned into blocks by
// finish() (src/world/grid.ts) and then lives in G.world.map until another map is used.
//
// Careful: a new property that a map file sets on m has to be named here. If Small or Medium rooms must cut it to the
// border, it also belongs into KEPT and shrink() in src/world/size.ts.
import type * as THREE from 'three';
import type { Vector3 } from 'three';
import type { Plan } from '../world/build.ts';

/** A place with a facing: spawns, crates, vehicle spots. */
export type Spot = Vector3 & { yaw?: number };

/** What a block is while a map is still being planned (Plan.cells). */
export interface Cell {
  x: number;
  y: number;
  z: number;
  /** css colour */
  c: string;
  glass: number;
  /** height in the middle of the block, below 1 for ramps and steps */
  a: number;
  /** slope along x and z */
  bx: number;
  bz: number;
  [extra: string]: any;
}

/** One building at run time: a run of block ids (s..e) drawn by one instanced mesh. */
export interface Building {
  name: string;
  i: number;
  s: number;
  e: number;
  mesh: THREE.InstancedMesh;
  aS: THREE.InstancedBufferAttribute;
  box: THREE.Box3;
  hard: boolean;
  carries: number;
  lost: number;
  due: number;
  burnt: number;
  hitAt: number;
  wait: number;
  grow: any;
  lo: number;
  hi: number;
  ulo: number;
  uhi: number;
  stop?: any;
}

/** The map in use: G.world.map. */
export interface MapData {
  kind: string;
  /** half the size of the arena in metres */
  bx: number;
  bz: number;
  /** seconds of quiet before broken blocks grow back */
  wait: number;
  root: THREE.Group;
  grid: Uint16Array;
  builds: Building[];
  posts: any[];
  pads: any[];
  spawns: Spot[];
  crates: Spot[];
  spots: Record<string, any>;
  /** null once finish() has made the blocks */
  plans: Plan[] | null;
  labels: any[];
  signs: any[];
  // set by finish(): one entry per block
  n?: number;
  X?: Int8Array;
  Y?: Uint8Array;
  Z?: Int8Array;
  B?: Uint8Array;
  on?: Uint8Array;
  due?: Uint8Array;
  hp?: Uint8Array;
  A?: Float32Array;
  SX?: Float32Array;
  SZ?: Float32Array;
  C?: Float32Array;
  glass?: Uint8Array;
  sc?: Uint8Array;
  slope?: Uint8Array;
  doom?: Float32Array;
  seen?: Uint8Array;
  stack?: Int32Array;
  base?: Uint8Array;
  rest?: Uint16Array;
  popT?: Float32Array;
  pops?: any[];
  flat?: any;
  rip?: any[];
  /** 1 for blocks with bent corners, and their offsets (src/world/bend.ts). null: a map without shapes */
  bent?: Uint8Array;
  K?: Int8Array;
  put?: Map<number, any>;
  // set by make() and use()
  no?: number;
  id?: string;
  part?: string;
  day?: any[];
  full?: Record<string, any>;
  open?: any;
  cut?: boolean;
  // what a map file may set
  /** own materials, disposed with the map */
  own?: THREE.Material[];
  /** half size of the floor the sea leaves free */
  land?: [number, number];
  /** a closed hall: nothing goes above this */
  roof?: number;
  /** top of sky, horizon, sun colour, sun strength */
  sky?: any[];
  sea?: number;
  /** water deep enough to swim in, its surface */
  deep?: number;
  air?: number;
  night?: any;
  stars?: any;
  haze?: [number, number];
  sight?: number;
  /** what lies at these feet and hurts, see G.world.hazard */
  hazard?: (x: number, y: number, z: number, t?: number) => string | false | undefined;
  slick?: (x: number, y: number, z: number) => any;
  closed?: () => boolean;
  after?: (m: MapData) => void;
  tick?: (t: number, dt: number, now: number) => void;
  paint?: (...a: any[]) => any;
  ball?: THREE.Object3D;
  props?: any[];
  lairs?: any[];
  things?: any[];
  hides?: any[];
  lanes?: [number, number][][];
  shortLanes?: (bx: number, bz: number) => [number, number][][];
  minX?: number;
  minZ?: number;
  [extra: string]: any;
}

/** The options of G.audio.play and of the sound building blocks (tone, noise, struck ...). Most are used by few of them. */
export interface SoundOpts {
  /** where in the world it happens; without it the sound is flat */
  p?: Vector3;
  /** made by the player of this screen: louder, never placed, never cut first */
  own?: boolean;
  /** weapon id, picks that weapon's recipe */
  w?: string;
  skin?: any;
  vol?: number;
  pan?: number;
  pitch?: number;
  /** delay in seconds */
  dl?: number;
  /** absolute start on the audio clock, and the node it goes to (used when painting off line) */
  at?: number;
  to?: any;
  /** attack, sweep time, sustain */
  a?: number;
  sw?: number;
  stay?: number;
  hard?: number;
  lp?: number;
  /** vibrato [rate, depth], flutter [rate, depth], fm [ratio, depth, end] */
  vib?: number[];
  flut?: number[];
  fm?: number[];
  q?: number;
  rv?: number;
  takes?: number;
  wild?: number;
  rate?: number;
  size?: number;
  [more: string]: any;
}

/** One sound that is playing (audio voice pool). */
export interface Voice {
  name: string;
  prio: number;
  at: number;
  end: number;
  cost: number;
  pitch: number;
  src: any[];
  nodes: AudioNode[];
  out?: GainNode;
  send?: GainNode;
  bus?: AudioNode;
  key?: string;
}

/** The live audio engine made by build(): the context and the mix buses, see src/audio.ts. */
export interface Engine {
  ctx: AudioContext;
  voices: Voice[];
  sources: number;
  motors: Map<any, any>;
  beds: Map<any, any>;
  /** 1 while the world is heard, lower while it is turned down */
  level?: number;
  master?: GainNode;
  world?: GainNode;
  sfx?: GainNode;
  ui?: GainNode;
  hush?: GainNode;
  own?: GainNode;
  side?: GainNode;
  rest?: GainNode;
  far?: AudioNode;
  /** explosions: past the compressor, so nothing is as loud */
  bang?: GainNode;
  /** curve of the soft clipper */
  soft?: Float32Array<ArrayBuffer>;
  /** the looping weather bed */
  bed?: any;
  duck?: GainNode;
  music?: GainNode;
  rev?: GainNode;
  slap?: GainNode;
  noise?: AudioBuffer;
}
