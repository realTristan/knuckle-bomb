// The shapes of online play and of the match rules: what src/net.ts hangs on G.net, src/rules.ts on G.rules (with the
// 1v1 state of src/duel.ts on G.rules.duel) and src/party.ts on G.party. A wrong name on one of them is an error.
// Careful: a Player still has no shape of its own here (src/core.ts makes it), so it is any.
import type { Vector3 } from 'three';
import type { Dict } from './game.ts';

/** core.ts makePlayer() owns the real shape */
export type Player = any;
export type Vec = [number, number, number];

/** Rules of a room, see src/options.ts */
export type Options = Dict;

export interface RoomPerson {
  id: string;
  me: boolean;
  host: boolean;
  name: string;
  look: Dict;
  side?: number;
  rank: number;
  pr: number;
}
/** The lobby as the screens read it. null once the match runs */
export interface Room {
  random: boolean;
  duel: boolean;
  horror: boolean;
  zombie: boolean;
  cup: boolean;
  host: boolean;
  bots: boolean;
  opts: Options;
  level: string;
  map: string;
  size: string;
  full: boolean;
  people: RoomPerson[];
}

export interface Net {
  /** off, finding, joining, making, lobby, alone, on, again, failed */
  status: string;
  why: string;
  error: string;
  /** the kind of game that was tried last, for "try again" */
  last: string;
  MAX: number;
  blocked: Set<string>;
  offer: string;
  readonly viewer: boolean;
  watch(code: string): Promise<boolean | string>;
  quick(kind?: string): Promise<boolean | string>;
  host(pub?: boolean, kind?: string): Promise<boolean | string>;
  join(code: string, link?: boolean): Promise<boolean | string>;
  leave(): void;
  ranked(): void;
  readonly room: Room | null;
  start(): void;
  readonly private: boolean;
  toLobby(): void;
  setGame(game: string): void;
  readonly fillsBots: boolean;
  ready(id: string): boolean;
  setReady(ready: boolean): void;
  sideOf(id: string): number;
  setSide(side: number): void;
  setSize(): void;
  readonly size: string;
  setMap(id: string): void;
  readonly map: string;
  readonly level: string;
  readonly opts: Options;
  setOpts(change?: Options): void;
  readonly watchers: { id: string; name: string }[];
  readonly weak: string;
  setBots(on: boolean): void;
  setLevel(): void;
  broadcast(type: string, data: any): void;
  to(id: string, type: string, data: any): void;
  block(id: string): boolean;
  readonly busy: boolean;
  tick(): void;
  readonly had: number | undefined;
  readonly kind: string;
  readonly waiting: boolean;
  readonly code: string;
  readonly link: string;
  rules(id: string): boolean;
  readonly settling: boolean;
  readonly hostId: string | null;
  readonly ping: number;
  readonly peers: { id: string; host: boolean }[];
}

/** One hit as a weapon describes it to G.rules.hit */
export interface HitInfo {
  by?: string | Player | null;
  w?: string | null;
  head?: boolean;
  dir?: Vector3 | number[] | null;
  knock?: Vector3 | number[] | number;
}

export interface Golden {
  state: 'off' | 'ground' | 'held';
  id: string | null;
  p: Vector3;
  t: number;
  acc: number;
  y: number;
  last?: string;
}
export interface Crate {
  i: number;
  x: number;
  z: number;
  y: number;
  k: string;
  t: number;
  down: boolean;
}
export interface FeedLine {
  by: string | null;
  id: string;
  w: string | null;
  head: boolean;
  t: number;
}

/** G.rules.duel, see src/duel.ts. Both sides hold all of it */
export interface DuelState {
  n: number;
  round: number;
  best: number;
  phase: 'wait' | 'ready' | 'fight' | 'end';
  t: number;
  at: number;
  seed: number;
  load: string[];
  ids: string[];
  who: Dict<{ name: string; look: Dict; bot: boolean }>;
  wins: Dict<number>;
  dmg: Dict<number>;
  total: Dict<number>;
  ties: number;
  win: string | null;
  why: string;
  endT: number;
  down: Dict<number>;
  goneT: number;
  waitT: number;
  left: boolean;
  net: boolean;
  turn: number;
  len: number;
  rule: string;
  set: { me: number; him: number; over: boolean } | null;
  again: Dict<boolean>;
  keep: { t: number; hp: Dict<number>; dmg: Dict<number> } | null;
  cut: { at: number; hp?: number } | null;
  pauses: Dict<number>;
  sore: Dict<number>;
  held: boolean;
  away: string | null;
  told: boolean;
  backT: number;
  /** this page started the round itself */
  own?: boolean;
  /** nobody could have been hurt when the line broke */
  sure?: boolean;
}

export interface Rules {
  hit(target: string | Player, dmg: number, o?: HitInfo): any;
  status(target: string | Player, kind: string, time?: number, by?: string | Player): any;
  addScore(id: string, n: number, why?: string, p?: Vector3 | Vec | null): void;
  near(p: Player): { text: string; key: string } | null;
  smashed(id: string, n: number): void;
  splat(p: Player): void;
  meter(p: Player, n: number): void;
  powers(): string[];
  leader(): Player | null;
  ranks(): Player[];
  respawn(p: Player): any;
  give(p: Player, weapon: string): void;
  rematch(): void;
  snapshot(): Dict;
  restore(s: any): any;
  marked(id: string): boolean;
  duelAgain(): void;
  /** added right after G.rules is made */
  finish?(ranks: Dict[], won: boolean, mine: boolean): void;
  feed: FeedLine[];
  results: Dict | null;
  golden: Golden;
  crates: Map<number, Crate>;
  nextCrate: number;
  resT: number;
  shown: boolean;
  /** splats of this match that are mine, and how many of them are already in the save */
  mySplats: number;
  /** bananas collected this match, and seconds of it played */
  take: { got: number; t: number };
  /** true between the start of a match and the next reset */
  live?: boolean;
  duel?: DuelState | null;
}

export interface Party {
  lobby(room: Room | null): void;
  again(): boolean;
  nextMap(): string | undefined;
  esc(): boolean;
  snapshot(): any;
  restore(s: any): void;
}

declare module './game.ts' {
  interface Game {
    // optional only because core.ts makes G before the parts hang themselves on it
    net?: Net;
    rules?: Rules;
    party?: Party;
  }
}
