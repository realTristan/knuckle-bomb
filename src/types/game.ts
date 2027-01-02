// The shapes that everything shares. A part of the game describes what it hangs on G in its own file next to this one and
// names it here, so that a wrong name is an error at once. What has no shape yet falls under the last line of Game.
import type { Object3D, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';

export type Dict<T = any> = Record<string, T>;

/** The whole game: one object, made in core.ts, that every part hangs its public functions on in its init(G). */
export interface Game {
  me: string;
  isHost: boolean;
  online: boolean;
  players: Map<string, any>;
  mode: string;
  phase: string;
  screen: string | null;
  time: number;
  dt: number;
  scene: Scene | null;
  cam: PerspectiveCamera | null;
  gl: WebGLRenderer | null;
  self(): any;
  [part: string]: any;
}
export type { Object3D, Vector3 };
