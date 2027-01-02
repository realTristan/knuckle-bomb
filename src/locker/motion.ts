// How the two things move every frame: resting, hanging from the cursor, flying about and coming home. Read things.ts first.
//
// Careful: update() in src/locker.ts calls step() in short fixed steps, so that the springs stay steady on slow
// machines. A position that stops being a number would stick forever, fly() sends it home.
import * as THREE from 'three';
import { V, clamp, rr, pick } from '../core.ts';
import { calm } from '../comfort.ts';
import { ST, view, FIRE, play, act, puff, clampV, type Thing } from './things.ts';
import { fling } from './hands.ts';

const FW = V(0, 0, 1),
  tmp = V(),
  q0 = new THREE.Quaternion(),
  e0 = new THREE.Euler();

// n: 'x' or 'y', the wall that was hit
function bounce(o: Thing, n: 'x' | 'y', s: number) {
  o.bounces++;
  const k = clamp(s / 10, 0.15, 1.2);
  if (n == 'x') {
    o.axv -= 11 * k;
    o.ayv += 4 * k;
  } else {
    o.ayv -= 12 * k;
    o.axv += 3 * k;
  }
  play(o.big ? pick(['land', 'jump', 'bubble']) : 'hit', { own: 1, vol: 0.3 + 0.5 * k, pitch: rr(0.9, 1.4) });
  if (k > 0.35) {
    puff(tmp.copy(o.p).setY(Math.max(-0.2, o.p.y - o.half * 0.8)), 4, 0.35);
  }
}
function rest(o: Thing, dt: number, ease: number) {
  const held = ST.grab?.o == o;
  if (!held) {
    o.yaw += o.yawV * dt;
    o.yawV *= Math.exp(-dt * 2.2);
    if (o.idle > 3.5) {
      // drift back to a good angle, the short way round
      const base = o.big ? 0.3 : 1.05;
      const want = base + (calm ? 0 : Math.sin(o.t * 0.6) * (o.big ? 0.35 : 0.5));
      const d = Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw));
      o.yaw += d * (1 - Math.exp(-dt * 1.6));
      o.pitch += ((o.big ? 0 : 0.2) - o.pitch) * ease;
    }
  }
  o.p.lerp(o.home, 1 - Math.exp(-dt * 12));
  if (!o.big && !calm) {
    o.p.y += Math.sin(o.t * 1.6) * 0.05 * ease;
  }
  q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
  o.turn.quaternion.slerp(q0, 1 - Math.exp(-dt * 24));
}
function held(o: Thing, dt: number) {
  const at = ST.grab.at;
  const sag = o.big ? 1.15 : 0.5;
  tmp.set(at.x, Math.max(at.y - sag, o.half * 0.55 - 0.3), at.z).sub(o.p);
  o.v.addScaledVector(tmp, 190 * dt).multiplyScalar(Math.exp(-dt * 15));
  clampV(o.v, 30);
  o.p.addScaledVector(o.v, dt);
  // hang from the cursor: the top of the body points at it
  const lean = Math.atan2(-(at.x - o.p.x), Math.max(0.6, at.y - o.p.y)) - o.v.x * 0.02;
  q0.setFromEuler(e0.set(clamp(o.v.y * 0.02, -0.5, 0.5), o.yaw, 0, 'XYZ'));
  o.turn.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(FW, lean).multiply(q0), 1 - Math.exp(-dt * 14));
  o.ay += (clamp(tmp.length() * 0.16, 0, 0.35) - o.ay) * (1 - Math.exp(-dt * 16));
}
// off the walls, the top and the floor of the stage
function walls(o: Thing, dt: number) {
  const wall = Math.max(1, view.hw - 1.55),
    low = -0.3 + o.r * 0.8,
    high = Math.max(low + 1, 1.8 + view.hh - o.r);
  if (Math.abs(o.p.x) > wall && o.p.x * o.v.x > 0) {
    o.p.x = Math.sign(o.p.x) * wall;
    bounce(o, 'x', Math.abs(o.v.x));
    o.v.x *= -0.72;
    o.w.z *= -0.8;
  }
  if (o.p.y > high && o.v.y > 0) {
    o.p.y = high;
    bounce(o, 'y', o.v.y);
    o.v.y *= -0.6;
  }
  if (o.p.y < low) {
    o.p.y = low;
    if (o.v.y < -1.6) {
      bounce(o, 'y', -o.v.y);
      o.v.y *= -0.58;
      o.v.x *= 0.86;
      o.w.z = -o.v.x * 0.9;
    } else {
      o.v.y = 0;
    }
    o.v.x *= Math.exp(-dt * 2.5);
    o.w.multiplyScalar(Math.exp(-dt * 2.5));
  }
  return low;
}
function fly(o: Thing, dt: number) {
  o.v.y -= 25 * dt;
  o.v.z += ((o.home.z + 0.9 - o.p.z) * 8 - o.v.z * 2) * dt;
  o.p.addScaledVector(o.v, dt);
  const a = o.w.length();
  if (a > 0.01) {
    o.turn.quaternion.premultiply(q0.setFromAxisAngle(tmp.copy(o.w).divideScalar(a), a * dt));
  }
  const low = walls(o, dt);
  o.still = o.v.length() < 1.3 && o.p.y < low + 0.15 ? o.still + dt : 0;
  const lost = !isFinite(o.p.x + o.p.y);
  if (o.still <= 0.45 && o.t <= 9 && !lost) {
    return;
  }
  if (lost) {
    o.p.copy(o.home);
    o.v.set(0, 0, 0);
  }
  o.mode = 'back';
  o.t = 0;
  o.from.copy(o.p);
  o.ayv += 8;
  if (o.big) {
    act('jump', 0.7);
  }
  play('jump', { own: 1, vol: 0.7 });
}
// a hop back onto the pedestal
function goHome(o: Thing) {
  const k = Math.min(1, o.t / 0.6),
    s = k * k * (3 - 2 * k);
  o.p.lerpVectors(o.from, o.home, s);
  o.p.y += Math.sin(k * Math.PI) * 1.5;
  o.yaw = o.big ? 0.3 : 1.05;
  o.pitch = o.big ? 0 : 0.2;
  q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
  o.turn.quaternion.slerp(q0, k * 0.35);
  if (k < 1) {
    return;
  }
  o.mode = 'rest';
  o.v.set(0, 0, 0);
  o.yawV = 0;
  o.ayv -= 10;
  if (o.big) {
    act('land', 0.35);
  }
  play('land', { own: 1, vol: 0.6 });
  puff(tmp.copy(o.p).setY(0.1), 4, 0.32);
}
// two springs: squash up and down, squash side to side. Then everything is put where it is
function place(o: Thing, dt: number) {
  o.ayv += (-o.ay * 260 - o.ayv * 13) * dt;
  o.ay = clamp(o.ay + o.ayv * dt, -0.45, 0.55);
  o.axv += (-o.ax * 260 - o.axv * 13) * dt;
  o.ax = clamp(o.ax + o.axv * dt, -0.45, 0.55);
  const m = calm ? 0.35 : 1,
    x = o.ax * m,
    y = o.ay * m;
  o.g.scale.set(1 + x - y * 0.5, 1 + y - x * 0.5, 1 - (x + y) * 0.5);
  o.kick *= Math.exp(-dt * 11);
  o.g.position.copy(o.p);
  // squash against the pedestal, not around the middle
  if (o.big && o.mode == 'rest') {
    o.g.position.y += (o.g.scale.y - 1) * o.half;
  }
  // shots shove it back on its stand, and it creeps forward again
  o.back *= Math.exp(-dt * (FIRE.on ? 2 : 6));
  o.body.position.z = -o.kick * 0.3 - o.back;
  o.body.rotation.x = -o.kick * 0.2;
  const near = Math.abs(o.p.x - ST.M.home.x) < 1.75 || Math.abs(o.p.x - ST.N.home.x) < 1.35;
  o.blob.position.set(o.p.x, near ? 0.012 : -0.285, o.p.z);
  o.blob.scale.setScalar(Math.max(0.2, o.r * (1.05 - (o.p.y - o.half) * 0.09)));
}
export function step(o: Thing, dt: number) {
  o.actT -= dt;
  o.idle += dt;
  o.t += dt;
  const ease = 1 - Math.exp(-dt * 5);
  if (o.mode == 'rest') {
    rest(o, dt, ease);
  } else if (o.mode == 'held') {
    held(o, dt);
  } else if (o.mode == 'fly') {
    fly(o, dt);
  } else {
    goHome(o);
  }
  place(o, dt);
}
/** A flying thing knocks the other one off its stand. */
export function bump() {
  const { M, N } = ST;
  const gun = N.mode == 'fly' ? N : null,
    a = M.mode == 'fly' ? M : gun;
  if (!a) {
    return;
  }
  const b = a == M ? N : M;
  if (b.mode == 'back' || a.mode == 'back') {
    return;
  }
  tmp.subVectors(b.p, a.p);
  const d = tmp.length(),
    rel = a.v.clone().sub(b.v).dot(tmp) / (d || 1);
  if (d > M.r + N.r || rel < 3.5) {
    return;
  }
  tmp.divideScalar(d || 1);
  a.v.addScaledVector(tmp, -rel * 0.8);
  a.axv -= 6;
  if (b.mode != 'held') {
    fling(
      b,
      b.v
        .clone()
        .addScaledVector(tmp, rel * 0.9)
        .add(V(0, 4, 0)),
    );
  }
  play('hit', { own: 1 });
}
const POSE: any = { play: 'rest', move: 'ground', v: V(), fx: null, yaw: Math.PI };
/** What anim.js should play on the monke, from where he is. The extras page may still change it. */
export function monkeState() {
  const M = ST.M;
  const loose = M.mode == 'fly' || M.mode == 'held',
    hop = M.mode == 'back';
  POSE.play = loose || hop ? null : 'rest';
  POSE.move = loose || hop ? 'air' : 'ground';
  // a fast fall is the pose with the most flailing
  let fall = 0;
  if (loose) {
    fall = -16;
  } else if (hop) {
    fall = M.t < 0.3 ? 6 : -6;
  }
  POSE.v.set(0, fall, 0);
  POSE.fx = M.actT > 0 && M.act == 'dance' && M.mode == 'rest' ? 'dance' : null;
  return POSE;
}
