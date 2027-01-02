// What the screens, the HUD, the replay, spectating and photo mode hang on G.
// G.ui is made in src/ui.ts (init), G.replay in src/replay.ts, G.watch in src/watch.ts, G.photo in src/photo.ts.
// G.rsHold is set by the results screen (src/results) and read by whoever must not move the camera away meanwhile.

import type { Object3D } from 'three';

/** One line over the weapons that says what can be done here. G.ui.hint wins over what stands close by. */
export interface Hint {
  /** the words */
  text?: string;
  /** a key cap to draw; '' for a thing that is walked into */
  key?: string;
  /** an action of src/keys.ts whose real key is drawn instead */
  act?: string;
  [more: string]: unknown;
}

/** the creator panel, made in creatorsui.ts */
export interface CreatorsApi {
  open(): void;
}
export interface UiApi {
  /** from the menus: pick a mode and show the home page */
  playMode(mode: string): void;
  /** a short message, over the HUD or over a menu. keep: news from the network, nothing takes its place for a while.
   *  As a function: a tap on the message does this, and it stays longer */
  toast(text: string, color?: string, keep?: boolean | (() => void)): void;
  /** the power weapon key was pressed with nothing to give */
  noPower(text?: string): void;
  /** the big line in the middle of the top, with a smaller one under it */
  banner(title: string | number, sub?: string | number): void;
  /** one step back from the screen that is open (Esc, gamepad B) */
  back(): unknown;
  /** asks once "mouse or trackpad" before running f */
  ask(f: () => unknown): unknown;
  /** makes G.save.data safe again */
  cleanSave(): void;
  /** set by modes each frame or when something can be done; cleared at the start of a match */
  hint: Hint | string | null;
  /** what the HUD shows right now: hint, or what stands close by */
  now?: Hint | string | null;
  /** redraws the name boxes */
  names(except?: Element): void;
  /** id of who splatted me last, null while alive */
  readonly killer: string | null;
}

export interface ReplayApi {
  readonly on: boolean;
  busy(): boolean;
  camera(raw: number): unknown;
  stop(): void;
  skip(): void;
  owner(id: unknown): any;
  /** the stand-ins on the stage: { id, p (shaped like a player, see traits.wear), m (the body) } */
  cast(): { id: string; p: any; m: any }[];
}

export interface WatchApi {
  readonly on: boolean;
  readonly viewer: boolean;
  readonly id: string | null;
  follow(id?: string): void;
  stop(): void;
  camera(raw: number): unknown;
  joining(on: boolean): void;
  ghost(): unknown;
}

/** what showMonke (src/locker.ts) really returns: a monke that can be shown anywhere */
export interface Show {
  g: Object3D;
  look: Record<string, any>;
  rig: any;
  anim: any;
  set(look: unknown): void;
  tick(dt: number, state: unknown): void;
  drop(): void;
}

export interface PhotoApi {
  readonly on: boolean;
  camera(raw: number): unknown;
  enter(): void;
}

declare module './game.ts' {
  interface Game {
    ui: UiApi;
    creators: CreatorsApi;
    replay: ReplayApi;
    watch: WatchApi;
    photo: PhotoApi;
    /** true while the results show their stage */
    rsHold: boolean;
  }
}
