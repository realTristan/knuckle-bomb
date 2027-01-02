// Starting over and being thrown. reset runs at every match start, teleport at every spawn (through the 'spawn' event) and
// when a vehicle throws me out. Runs only for my own monke, on every screen for its own.
import { V, G } from '../core.ts';
import { reset as resetAim } from '../aim.ts';
import { clean, death, S, prev, safe, a } from './state.ts';

/** At every match start (and back to the menu): fresh movement state and a random spawn spot. */
export function reset(G, mode) {
  clean();
  death.on = false;
  G.player.zoom = G.player.view.recoil = G.player.view.punch = G.player.flung = G.player.noFling = 0;
  if (mode == 'menu' || !G.self()) {
    return;
  }
  S.P = G.self();
  const s = G.world?.spawns;
  if (s?.length) {
    const q = s[(Math.random() * s.length) | 0];
    teleport(q, Math.atan2(q.x, q.z));
  } else {
    teleport(V(0, 0, 8), 0);
  }
}

/** Put me at p with nothing left over from before. */
export function teleport(p, yaw) {
  S.P = G.self();
  if (!S.P) {
    return;
  }
  clean();
  resetAim();
  S.P.p.copy(p);
  S.P.v.set(0, 0, 0);
  if (yaw != null) {
    S.P.yaw = yaw;
  }
  S.P.pitch = 0;
  S.P.sink = 0;
  S.P.fuel = 1;
  S.P.grab = null;
  S.P.grabHand = 'R';
  S.P.landT = -9;
  S.P.landV = S.P.stride = 0;
  S.P.move = 'air';
  S.P.ground = S.P.jet = false;
  prev.copy(p);
  safe.copy(p);
}

// push from hits and blasts
export function knock(v) {
  S.P = G.self();
  if (!S.P?.alive || !isFinite(v.x + v.y + v.z)) {
    return;
  }
  if (v.lengthSq() < 30) {
    S.P.v.add(v);
    return;
  } // small hits only nudge
  S.P.v.x += v.x;
  S.P.v.y = Math.max(S.P.v.y, 0) * 0.5 + v.y;
  S.P.v.z += v.z;
  if (v.y > 2) {
    leave();
  }
  a.sliding = false;
  a.slam = 0;
  a.out = 0.3;
  a.climbing = false; // a hard hit tears you off a wall
  a.loose = 0.25;
}

/** Note that I left the ground. */
export function leave() {
  S.P.ground = false;
  a.coyote = 0;
  a.airT = 0;
  a.sliding = false;
}
