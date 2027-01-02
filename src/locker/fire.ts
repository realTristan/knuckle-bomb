// The Fire button of the locker, and what the shots do to your own monke, up to the knockout of a skin. Read things.ts
// first. The weapon itself (what really flies) is src/locker.fire.ts, this is the button and the monke.
//
// Careful:
// - The button is let go by pointerup, leave, cancel, blur, a hidden page: a weapon must not go on firing.
// - The knockout show (skins/ends.ts) moves the monke out of his springs into the scene. stopEnd() must run before he
//   is dressed again or the page is left. It also borrows Ends.stage from the game and gives G.scene back.
// - A hit arrives while the stage plays at being a match, so the show is only started in update (ST.due).
import * as THREE from 'three';
import { G, V, clamp, rr, tallOf } from '../core.ts';
import { calm } from '../comfort.ts';
import * as Ends from '../skins/ends.ts';
import { ST, FIRE, play, act, puff, cloud } from './things.ts';
import { fling } from './hands.ts';
import { S } from './state.ts';

/** seconds of fire in a full button, and seconds to fill it again */
const HOLD = 4,
  REFILL = 1;
const aimAt = V(),
  spot = V(),
  e0 = new THREE.Euler();
/** how much the monke has taken, at 1 he flies */
let sore = 0;

// what the barrel points at
const barrel = () => aimAt.set(0, 0, 1).applyQuaternion(ST.N.turn.quaternion);
// one go of the real weapon: recoil
function fired(at) {
  if (at == null) {
    return;
  }
  const N = ST.N,
    hard = G.weapons.defs[S.gunKey]?.kick ?? 8;
  FIRE.shots++;
  N.back = Math.min(0.55, N.back + 0.03 + hard * 0.012);
  N.idle = 0;
  if (N.mode == 'fly') {
    N.v.addScaledVector(barrel(), -hard * 0.12);
  }
}
/** The barrel follows the monke while Fire is held, unless you turn the gun yourself. */
export function track(dt: number) {
  const { M, N } = ST;
  if (!FIRE.on || N.mode != 'rest' || ST.grab?.o == N || M.mode == 'back') {
    return;
  }
  spot.subVectors(M.p, N.p);
  const yaw = Math.atan2(spot.x, spot.z),
    ease = 1 - Math.exp(-dt * 16);
  N.yaw += Math.atan2(Math.sin(yaw - N.yaw), Math.cos(yaw - N.yaw)) * ease;
  N.pitch += (clamp(-Math.atan2(spot.y, Math.hypot(spot.x, spot.z)), -1.2, 1.2) - N.pitch) * ease;
  N.yawV = 0;
  N.idle = 0;
}
// enough hits, and the skin on show does to him what it does in a match. d: the way the last hit came
function startEnd(d: { x: number; z: number }) {
  const M = ST.M,
    a = M.show,
    u = a.rig?.mat.userData.u,
    skin = S.look.skin;
  if (ST.ending || !Ends.endOf(skin) || !u || Ends.running() || !G.monkes?.fadeable) {
    return false;
  }
  if (!u.uA) {
    G.monkes.fadeable(a.rig.mat, u);
  }
  a.rig.mat.needsUpdate = true;
  const p = V(M.p.x, M.p.y - M.half, M.p.z);
  Ends.stage(ST.scene);
  // the show moves him in the world, so he leaves the springs for as long as it runs
  ST.scene.add(a.g);
  a.g.position.copy(p);
  a.g.rotation.set(0, 0, 0);
  a.g.scale.setScalar(1);
  u.uF.value = 0;
  ST.ending = Ends.play({ g: a.g, body: a.rig, anim: a.anim, u }, skin, {
    p,
    yaw: Math.PI,
    sc: 1,
    top: tallOf(S.look),
    dir: d,
    force: 0.8,
    cam: ST.cam,
    floor: 0,
    fx: ST.arm.fx,
    play: (n) => play(n, { own: 1 }),
  });
  if (!ST.ending) {
    stopEnd();
  }
  return !!ST.ending;
}
/** Cut the knockout short and put the monke back on his springs. */
export function stopEnd() {
  const was = ST.ending,
    M = ST.M;
  ST.ending = null;
  was?.stop();
  Ends.begin();
  Ends.end();
  Ends.stage(G.scene);
  if (!M.show) {
    return;
  }
  M.body.add(M.show.g);
  M.show.g.position.set(0, -M.half, 0);
  M.show.g.rotation.set(0, 0, 0);
  M.show.g.scale.setScalar(1);
  M.show.g.visible = true;
}
/** Start the knockout that a hit asked for. A monke who cannot have one flies off instead. */
export function endDue() {
  const due = ST.due;
  if (!due) {
    return;
  }
  if (ST.M.mode == 'rest' && !startEnd(due)) {
    fling(ST.M, V(due.x * 10, 10, 2));
  }
  ST.due = null;
}
export function endStep(dt: number) {
  Ends.begin();
  const on = ST.ending.step(dt, 1);
  Ends.end();
  if (on) {
    return;
  }
  stopEnd();
  puff(ST.M.p, 6, 0.45);
  play('pop', { own: 1 });
}
const chipAt = V(),
  chipV = V();
// chips in the colour of the weapon where the shot came in
function chips(h) {
  for (let i = calm ? 1 : 3; i--;) {
    const v = chipV.set(rr(-4, 4) - h.d.x * 3, rr(0, 5), rr(0, 3));
    cloud(chipAt.set(spot.x, spot.y, spot.z + 0.3), v, rr(0.1, 0.2) + h.k * 0.15, 0.4, h.c[0], h.c[1]);
  }
}
/** A shot of yours hit your monke. h: k strength, d direction, c two colours. Small ones shove him, too many and off he flies. */
export function struck(h: { k: number; d: THREE.Vector3; c: string[] }) {
  const M = ST.M;
  if (M.mode == 'back' || ST.ending || ST.due) {
    return;
  }
  sore += h.k;
  M.idle = 0;
  M.white = 1;
  spot.copy(M.p).addScaledVector(h.d, -0.9);
  spot.y += rr(-0.5, 0.9);
  chips(h);
  play('hit', { own: 1, w: S.gunKey, vol: 0.5, pitch: rr(0.9, 1.3) });
  if (M.mode == 'held') {
    M.v.addScaledVector(h.d, 9 * h.k);
    return;
  }
  if (M.mode == 'fly') {
    M.v.addScaledVector(h.d, 5 * h.k);
    M.v.y += 9 * h.k;
    M.w.z -= h.d.x * 6 * h.k;
    M.still = 0;
    return;
  }
  M.axv -= 5 * h.k + 2;
  M.ayv += rr(-4, 4) * h.k;
  M.p.addScaledVector(h.d, 0.25 + h.k * 0.4);
  act('flail', 0.35);
  if (sore < 1) {
    return;
  }
  sore = 0;
  if (M.mode == 'rest' && Ends.endOf(S.look.skin)) {
    ST.due = { x: h.d.x, z: h.d.z };
    return;
  }
  puff(spot, 5, 0.45);
  fling(M, V(h.d.x * (7 + h.k * 6), rr(8, 11), rr(1, 3)));
}
/** What the hits left on him wears off: flash, shrink, falling up. */
export function stepHits(dt: number) {
  const M = ST.M;
  sore = Math.max(0, sore - dt * 0.25);
  const u = M.show?.rig?.mat.userData.u;
  if (u) {
    M.white = Math.max(0, (M.white || 0) - dt * 7);
    u.uF.value = M.white * 0.6;
  }
  M.small = Math.max(0, (M.small || 0) - dt);
  if (ST.ending) {
    return;
  }
  M.show.g.scale.setScalar(M.small ? 0.6 : 1);
  // falling up: on its head and off the floor
  if (M.up > 0 || M.flip) {
    M.up = Math.max(0, (M.up || 0) - dt);
    M.flip = (M.flip || 0) + ((M.up ? 1 : 0) - (M.flip || 0)) * Math.min(1, dt * 9);
    if (!M.up && M.flip < 0.01) {
      M.flip = 0;
    }
    M.show.g.rotation.z = Math.PI * M.flip;
    M.show.g.position.y = -M.half + 3.4 * M.flip;
  }
}
export function trigger() {
  if (FIRE.on) {
    return;
  }
  // nothing left yet
  if (FIRE.k < 0.06) {
    play('empty', { own: 1, w: S.gunKey });
    return;
  }
  FIRE.on = true;
  FIRE.t = 0;
  const { M, N } = ST;
  // the very first shot goes at him too
  if (N.mode == 'rest' && ST.grab?.o != N && M.mode != 'back') {
    track(1);
    N.turn.quaternion.setFromEuler(e0.set(N.pitch, N.yaw, 0, 'XYZ'));
  }
  S.els.fire.classList.add('on');
  N.g.updateMatrixWorld(true);
  fired(ST.arm.press(N.p, barrel()));
  fireStep(0);
}
export function release() {
  if (!FIRE.on) {
    return;
  }
  FIRE.on = false;
  S.els.fire.classList.remove('on');
  // a charged one lets fly now
  if (G.locker.active && ST.arm.charging) {
    fired(ST.arm.step(0.001, false, ST.N.p, barrel()));
  }
}
export function fireStep(dt: number) {
  if (FIRE.on) {
    FIRE.t += dt;
    FIRE.k = Math.max(0, FIRE.k - dt / HOLD);
    if (FIRE.k <= 0) {
      release();
      play('empty', { own: 1, w: S.gunKey });
      puff(V(0, 0, 1.6).applyQuaternion(ST.N.turn.quaternion).add(ST.N.p), 3, 0.3);
    }
  } else if (FIRE.k < 1) {
    FIRE.k = Math.min(1, FIRE.k + dt / REFILL);
  }
  const k = Math.round(FIRE.k * 250) / 250;
  if (k !== FIRE.shown) {
    FIRE.shown = k;
    S.els.fire.style.setProperty('--k', String(k));
  }
}
/** One frame of the weapon. The gun on show steps aside while the hands' one (a swung weapon) is at work. */
export function armStep(dt: number) {
  fired(ST.arm.step(Math.min(dt, 0.05), FIRE.on, ST.N.p, barrel()));
  if (ST.arm.held) {
    ST.N.idle = 0;
  }
  ST.gun.g.visible = !ST.arm.held;
}
/** Nothing of the last visit stays: no fire, no anger, a full button. */
export function calmDown() {
  release();
  sore = 0;
}
const isKey = (e: KeyboardEvent) => /^(Space|Enter|NumpadEnter)$/.test(e.code);
/** Wire the button: hold it with the mouse, a finger, Space or Enter. */
export function fireButton(b: HTMLElement) {
  let pressed = -9e9;
  const go = () => {
    pressed = performance.now();
    trigger();
  };
  b.addEventListener('pointerdown', (e) => {
    if (e.button > 0) {
      return;
    }
    // a finger is normally tied to what it touched first. Untied, sliding off counts as leaving
    try {
      b.releasePointerCapture(e.pointerId);
    } catch {
      /* it was not tied */
    }
    go();
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) {
    b.addEventListener(t, release);
  }
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => {
    if (isKey(e)) {
      e.preventDefault();
      if (!e.repeat) {
        go();
      }
    }
  });
  b.addEventListener('keyup', (e) => {
    if (isKey(e)) {
      e.preventDefault();
      release();
    }
  });
  // a screen reader only sends a click
  b.addEventListener('click', () => {
    if (performance.now() - pressed > HOLD * 1000 + 800 && !FIRE.on && !FIRE.t) {
      trigger();
      release();
    }
    FIRE.t = 0;
  });
  for (const t of ['pointerup', 'blur', 'pagehide']) {
    addEventListener(t, release);
  }
  document.addEventListener('visibilitychange', release);
}
