// One frame of my monke, called by main.ts. The order matters: replays, photo mode, watching and the ghost of Horror take
// the camera first; dead people get the death camera; a vehicle moves me itself; down in Zombies or frozen removes the keys;
// then the physics runs in fixed steps of STEP (so a slow computer moves the same) and the camera is drawn in between.
// Careful: a new way to hold someone still must clear ALL the keys here, see the lists of I.fire, I.jump and so on.
import { run } from '../powerups.ts';
import { feetOf, fuelOf } from '../upgrades.ts';
import { lerp, clamp, G } from '../core.ts';
import { aim, firing } from '../aim.ts';
import { less as calm } from '../comfort.ts';
import { S, death, a, ease, has, prev, safe } from './state.ts';
import { FLAT, T, STEP } from './tuning.ts';
import { cut, lens, camera } from './camera.ts';
import { deadCam } from './deadcam.ts';
import { fling } from './fling.ts';
import { step } from './step.ts';

/** Run speed factor from power ups and upgrades. */
export const boost = (p) => run(p) * feetOf(p);

/** Every frame: move my monke and place the camera, unless something else owns the camera right now. */
export function update(G, dt) {
  S.P = G.self();
  if (G.mode == 'menu' || !S.P) {
    return;
  }
  S.W = G.world?.collide ? G.world : FLAT;
  const I = G.input,
    raw = G.raw || dt;
  // the play of the match, a photo, or watching somebody: their own camera
  cut(0);
  if (G.replay?.camera(raw) || G.photo?.camera(raw) || G.watch?.camera(raw) || G.escape?.camera(raw)) {
    return;
  }
  if (G.horror?.control(raw)) {
    lens(0);
    return;
  } // a ghost flies by itself
  if (!S.P.alive) {
    deadCam(raw);
    return;
  }
  death.on = false;
  if (G.drone && I) {
    G.drone.take(I);
  } // a remote controlled thing has my keys, I just stand

  // look, slower while zoomed in
  const z = a.zoom,
    held = frozen(),
    glass = zoomOf(S.P.w);
  a.mag = ease(a.mag, glass.mag, 20, raw);
  const slow = 1 / lerp(1, a.mag, z);
  a.walk = lerp(1, glass.move, z);
  const ride = !!G.vehicles?.of?.(G.me);
  if (I) {
    const h = ride || G.drone ? null : aim(S.P, I, raw),
      k = slow * (h ? h.slow : 1);
    S.P.yaw += (h ? h.yaw : 0) - I.lookX * k;
    S.P.pitch = clamp(S.P.pitch + (h ? h.pitch : 0) + I.lookY * k, -1.54, 1.54);
    if (h && firing()) {
      I.fire = true;
    }
  }
  if (has('dance') && !calm.matches) {
    S.P.yaw += 0.7 * dt;
  }
  if (S.P.yaw > Math.PI) {
    S.P.yaw -= 2 * Math.PI;
  } else if (S.P.yaw < -Math.PI) {
    S.P.yaw += 2 * Math.PI;
  }
  if (!isFinite(S.P.yaw + S.P.pitch)) {
    S.P.yaw = S.P.pitch = 0;
  }

  if (ride) {
    S.P.move = 'ride';
    S.P.sink = 0;
    S.P.grab = null;
    S.P.jet = S.P.ground = false;
    prev.copy(S.P.p);
    safe.copy(S.P.p);
    a.acc = a.slam = a.climbT = 0;
    a.sliding = false;
    return; // the vehicle moves us and the camera
  }

  // down: crawl, and nothing else
  if (G.zombies?.isDown(S.P) && I) {
    I.fire = I.fireHit = I.jump = I.jumpHit = I.slide = I.slideHit = I.flingHit = I.jet = false;
  }
  if (I) {
    G.escape?.control(S.P, I);
  }

  if (held && I) {
    I.fwd = I.strafe = 0;
    I.fire = I.fireHit = I.jump = I.jumpHit = I.slide = I.slideHit = I.flingHit = I.jet = false;
    S.P.v.x = S.P.v.z = 0;
  }
  // remember presses, they also survive hit stop
  if (I?.jumpHit) {
    a.jump = T.buffer;
  }
  if (I?.slideHit) {
    a.slide = 0.2;
  }
  if (I?.flingHit && fling()) {
    a.noZoom = 0.35;
  }
  // sliding, flinging and slamming need both hands
  a.noZoom -= dt;
  if (I?.alt && (a.sliding || a.slam > 0 || a.noZoom > 0)) {
    I.alt = false;
    I.unzoom?.();
  }

  // a map may carry me along (escalators) or hold me on a ride, see src/maps/park.ts
  if (S.W.map?.carry?.(S.P, dt, I?.jumpHit)) {
    prev.copy(S.P.p);
    safe.copy(S.P.p);
    a.acc = a.jump = a.slam = 0;
    a.sliding = false;
    camera(raw, dt);
    return;
  }
  a.acc = Math.min(a.acc + dt, 0.1);
  while (a.acc >= STEP) {
    a.acc -= STEP;
    prev.copy(S.P.p);
    step(STEP);
  }
  camera(raw, dt);
}

// before a duel round nobody moves, looking is fine
/** True while nobody may move (before a duel round, a Horror freeze, a variant). Looking still works. */
export const frozen = () =>
  (G.mode == 'duel' && G.rules?.duel?.phase == 'ready') ||
  !!G.horror?.frozen(G.self()) ||
  !!G.variant?.still?.(G.self());

// how long a full jetpack burns
/** Seconds of jetpack for this player: upgrades and mode shorten or lengthen it. Also used by HUD and bots. */
export function jetTime(p) {
  const horror = G.mode == 'horror' ? p.tank || 1 : 1;
  return T.jetTime * fuelOf(p) * (G.mode == 'duel' || G.variant?.rounds ? 0.5 : horror);
}

// zoom of a weapon: how much bigger things look and how fast you walk
const ZOOM = { mag: 1.35, move: 0.8 };

/** How much a weapon zooms and slows walking. Returns one shared object, read it at once. */
export function zoomOf(w) {
  const q = G.weapons?.defs?.[w]?.zoom;
  const own = q?.fov < 1 ? 1 / q?.fov : q?.fov,
    usual = w == 'sniper' ? 4.5 : 1.35;
  ZOOM.mag = q?.fov > 0 ? own : usual;
  ZOOM.move = q?.move ?? 0.8;
  return ZOOM;
}
