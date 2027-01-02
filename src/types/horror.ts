// The shapes of Horror: the state of the mode (what every screen keeps and a late joiner is sent), what horror.ts hangs on
// G.horror for the rest of the game, and the extra fields that the monster models carry on their three.js objects.
import type * as THREE from 'three';
import type { Dict, Vector3 } from './game.ts';

export type Kind = 'saw' | 'stalk' | 'howl' | 'puppet';
export type Role = 'monster' | 'runner' | 'ghost';
export type Phase = 'wait' | 'reveal' | 'hunt' | 'end';
export type Win = '' | 'monster' | 'runners' | 'left' | 'slain' | null;
/** A gun somebody holds: n shots left, dmg done to the monster so far, toss: when the empty one is thrown, end: when it was. */
export interface HorrorGun {
  w: string;
  n: number;
  dmg: number;
  toss?: number;
  end?: number;
}
/** Something lying about. k: 'bat' | 'peel' | 'gun'. back: game time it is there again. The rest only for guns. */
export interface HorrorItem {
  p?: Vector3;
  k: string;
  back: number;
  t?: number;
  up?: boolean;
  w?: string;
  n?: number;
}
export interface HorrorJob {
  p: Vector3;
  k: string;
  yaw: number;
  at: number;
  done: boolean;
  by?: number;
}
export interface Hide {
  p: Vector3;
  r: number;
  k?: string;
  yaw?: number;
  /** a bin or wardrobe of the mode itself: solid, unlike the bushes of a map */
  own?: boolean;
}
export interface Peel {
  p: Vector3;
  t: number;
}
export interface Puppet {
  p: Vector3;
  yaw: number;
  n: number;
}
/** What starts again with every round. Records are by player id. Times are game time (G.time). */
export interface HorrorRound {
  since: Dict<number>;
  stunAt: number;
  off: Dict<boolean>;
  hits: Dict<number>;
  safe: Dict<number>;
  free: Dict<number>;
  bag: Dict<{ bat: number; peel: number }>;
  used: Dict<number>;
  burst: Dict<number>;
  hid: Dict<boolean>;
  still: Dict<number>;
  peels: Peel[];
  items: HorrorItem[];
  spots: Dict<{ p: number[]; yaw: number }>;
  blind: number;
  mark: number;
  dash: number;
  paid: number;
  close: number;
  panic: boolean;
  smell: number;
  tick: number;
  ground: Vector3[];
  gun: Dict<HorrorGun>;
  had: Dict<HorrorGun>;
  pend: Dict<number>;
  sent: Dict<number>;
  paidHit: Dict<number>;
  last: string | null;
  hp: number;
  hpMax: number;
  sore: number;
  growl: number;
  kind: Kind;
  side: number;
  jobs: HorrorJob[];
  exit: { p: Vector3; yaw: number } | null;
  need: number;
  open: boolean;
  hides: Hide[];
  in: Dict<number>;
  out: Dict<number>;
  strings: Puppet[];
  sn: number;
  puppet: any;
  seen: Dict<number>;
  slow: Dict<number>;
  dazed: Dict<number>;
  swipe: number;
  watched: boolean;
  look: number;
}
export interface HorrorState extends HorrorRound {
  been: Dict<boolean>;
  n: number;
  of: number;
  phase: Phase;
  monster: string | null;
  seed: number;
  at: number;
  ids: string[];
  win: Win;
  endT: number;
  waitT: number;
  done: boolean;
}
/** Where a head is built from (horror/beast.ts, HEADS). */
export interface HeadShape {
  pre: string;
  jaw: [number, number, number];
  eye: [number, number, number];
  glow: string;
  slide?: boolean;
}
export interface BeastHead extends THREE.Group {
  skin: THREE.Mesh;
  eyes: THREE.Mesh;
  jaw: THREE.Group;
  open: (x: number) => void;
  blink: (x: number) => void;
  eyeAt: Vector3[];
  glow: any;
}
export interface BeastHand extends THREE.Mesh {
  side: number;
}
export interface BeastSet {
  kind: Kind;
  head: BeastHead;
  hands: BeastHand[];
  back?: THREE.Mesh;
  skin?: Map<any, any>;
  own?: any;
}
export interface ExitGate extends THREE.Group {
  left: THREE.Group;
  right: THREE.Group;
  lamp: THREE.Mesh;
  light: THREE.Mesh;
}
/** Many of one shape in one drawing (horror/look.ts). put adds one this frame, done shows what was put. */
export interface Many extends THREE.InstancedMesh {
  ink?: THREE.InstancedMesh;
  put: (p: Vector3, q: THREE.Quaternion, s: number | Vector3, c?: THREE.Color) => void;
  done: () => void;
}
export interface Glows extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  put?: (p: Vector3, c: THREE.Color, size: number, k?: number) => void;
  done?: () => void;
}
export interface Ghost extends THREE.Group {
  boo?: number;
}
/** Two rows of teeth that snap shut (the Howler and co.), k: 0 wide open, 1 shut. */
export interface Fangs extends THREE.Group {
  rows?: (THREE.Group & { way?: number })[];
  shut?: (k: number) => void;
}
/** The hands in front of my own eyes when I am a monster without a saw. */
export interface ClawRig extends THREE.Group {
  kind?: string;
  hands?: (THREE.Group & { side?: number })[];
  fangs?: Fangs;
}
export type GhostMaker = { mat?: THREE.Material; ink?: THREE.Material };
