// Once at start: puts G.player (PlayerApi in types/body.ts) on G and listens to spawn, die, slam, slap, emote and hurt.
// slam and slap are sent by whoever did it and drawn on every screen.
import type { Game } from '../types/game.ts';
import type { PlayerApi } from '../types/body.ts';
import { G, V } from '../core.ts';
import { clean, a, death, S } from './state.ts';
import { fling } from './fling.ts';
import { knock, teleport } from './life.ts';
import { T } from './tuning.ts';
import { strength } from './walls.ts';
import { slamLook, slapLook } from './effects.ts';

/** Called once by main.ts before anything else of this part. */
export function init(_g: Game) {
  clean();
  const api: PlayerApi = {
    fling,
    knock,
    teleport,
    zoom: 0,
    charges: 2,
    T,
    view: { recoil: 0, punch: 0 },
    // strength left in the arms, 1 to 0, and is this a run along a wall
    get arms() {
      return Math.max(0, 1 - a.climbT / strength());
    },
    get onRun() {
      return a.wallRun !== 0;
    },
    get atWall() {
      return a.wallT > 0;
    },
    get pops() {
      return a.pops;
    },
    // still flying from a fling (goals), and when a fling was last refused (src/status.ts)
    flung: 0,
    noFling: 0,
  };
  G.player = api;
  G.on('spawn', (d) => {
    if (d.id != G.me || !G.self()) {
      return;
    }
    death.on = false;
    teleport(V(d.p[0], d.p[1], d.p[2]), d.yaw || 0);
  });
  G.on('die', (d) => {
    if (d.id != G.me || !G.self()) {
      return;
    }
    S.P = G.self();
    death.on = true;
    death.t = 0;
    death.by = d.by;
    death.p.copy(S.P.p);
    death.yaw = S.P.yaw;
    death.pitch = -0.28;
    death.own = 0;
    G.player.zoom = 0;
  });
  // effects others should see too
  G.on('slam', (d) => slamLook(V(...d.p), d.k, d.r, d.id));
  G.on('slap', (d) => slapLook(V(...d.p)));
  // my own dance is watched from outside for a moment
  G.on('emote', (d) => {
    if (d.id === G.me) {
      a.showT = G.time + 2.5;
    }
  });
  G.on('hurt', (d) => {
    if (d.id === G.me) {
      a.showT = 0;
    }
  });
}
