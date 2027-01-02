// Horror, the look: the hands in front of my own eyes while I am a monster without a saw. Hangs on the camera.
// Careful: it stays on the camera between rounds and matches, so it has to be hidden (update, reset).
import * as THREE from 'three';
import type { ClawRig } from '../../types/horror.ts';
import { paint } from '../../rules.ts';
import { toon, inkMat } from '../../toon.ts';
import { part, talons } from '../beast.ts';
import { fangs } from './marks.ts';
import { L, S } from './shared.ts';
import { casting } from './monster.ts';
import { pose } from '../../guns/melee.ts';

// ---------- my own hands, when I am the one ----------

const ARM_COL = { stalk: '#aaa2a8', howl: '#7a4636', puppet: '#a8704a' };
// [seconds, x, y, z, rx, ry, rz] for the right hand, the left one is the mirror
const STILL = [0, 0, 0, 0, 0, 0];
const SWIPE = [
  [0, ...STILL],
  [0.07, 0.16, 0.3, 0.05, 0.5, -0.4, -0.4],
  [0.16, -0.34, -0.02, -0.3, -0.15, 0.65, 0.7],
  [0.25, -0.46, -0.18, -0.22, -0.4, 0.85, 0.9],
  [0.48, ...STILL],
];
const PAWS = [
  [0, ...STILL],
  [0.07, 0.2, 0.18, 0.1, 0.35, -0.5, -0.3],
  [0.17, -0.22, 0.04, -0.32, -0.1, 0.35, 0.2],
  [0.45, ...STILL],
];
const RAISE = [
  [0, ...STILL],
  [0.14, 0.1, 0.24, -0.08, 0.8, -0.35, -0.5],
  [0.6, 0.1, 0.26, -0.08, 0.85, -0.4, -0.5],
  [0.9, ...STILL],
];
const inFront = (o) =>
  o.traverse((q) => {
    if (q.isMesh) {
      q.frustumCulled = false;
      q.castShadow = q.receiveShadow = false;
      q.onBeforeRender = (r) => r.getContext().depthRange(0, 0.1);
      q.onAfterRender = (r) => r.getContext().depthRange(0, 1);
    }
  });
function makeClaws(kind) {
  const o = new THREE.Group() as ClawRig,
    pre = kind == 'puppet' ? 'beast_doll' : 'beast_' + kind;
  o.kind = kind;
  o.hands = [1, -1].map((side) => {
    const h = new THREE.Group() as ClawRig['hands'][number],
      q = paint([
        [new THREE.CylinderGeometry(0.115, 0.062, 0.8, 14).rotateX(Math.PI / 2).translate(0, 0, 0.42), ARM_COL[kind]],
        [new THREE.SphereGeometry(0.07, 12, 10).translate(0, 0, 0.02), ARM_COL[kind]],
      ]),
      arm = new THREE.Mesh(q.geo, toon()),
      hand = part(pre + '_hand', toon(), inkMat(0.014));
    arm.add(new THREE.Mesh(q.ink, inkMat(0.012)));
    // it hangs from the wrist in the model, here the fingers point ahead
    hand.rotation.x = Math.PI / 2;
    hand.scale.setScalar(0.6);
    if (kind == 'stalk') {
      hand.add(talons());
    }
    h.add(arm, hand);
    h.side = side;
    o.add(h);
    return h;
  });
  inFront(o);
  o.fangs = fangs();
  o.fangs.position.set(0, 0, -1.1);
  o.fangs.visible = false;
  inFront(o.fangs);
  o.add(o.fangs);
  L.G.cam.add(o);
  return o;
}
// Every frame: my hands, if I am a monster without a saw.
export function myClaws() {
  const D = S(),
    me = L.G.self(),
    on =
      D.phase != 'wait' &&
      D.monster === L.G.me &&
      D.kind != 'saw' &&
      D.win != 'slain' &&
      me?.alive &&
      !L.G.screen &&
      L.G.phase == 'play';
  if (L.claws) {
    L.claws.visible = false;
  }
  if (!on) {
    return;
  }
  if (L.claws?.kind != D.kind) {
    L.claws?.removeFromParent();
    L.claws = makeClaws(D.kind);
  }
  L.claws.visible = true;
  const f = Math.tan((L.G.cam.fov * Math.PI) / 360) / Math.tan((31 * Math.PI) / 180),
    thin = L.G.cam.aspect < 1 ? 0.6 : 1;
  const walk = me.ground ? Math.min(1, Math.hypot(me.v.x, me.v.z) / 11) : 0,
    s = L.G.time - D.swipe,
    cast = casting(D),
    dazed = D.blind > L.G.time;
  L.claws.scale.set(f, f, 1);
  for (const h of L.claws.hands) {
    const side = h.side;
    let p = STILL;
    if (D.kind == 'howl') {
      if (s >= 0 && s < 0.45) {
        p = pose(PAWS, s);
      }
    } else if (side == D.side && s >= 0 && s < 0.48) {
      p = pose(SWIPE, s);
    }
    if (cast < 0.9) {
      p = pose(RAISE, cast);
    }
    const [x, y, z, rx, ry, rz] = p,
      step = (me.stride || 0) + (side > 0 ? 0 : Math.PI);
    // back of the hand up, elbows low and out
    h.position.set(
      side * (0.46 + x) * thin + Math.sin(step) * 0.02 * walk,
      -0.42 + y + Math.sin(L.t * 2.2 + side) * 0.012 + Math.abs(Math.cos(step)) * 0.03 * walk - (dazed ? 0.25 : 0),
      -0.9 + z,
    );
    h.rotation.set(0.42 + rx, side * (0.24 + ry), side * (rz - 0.12) + (dazed ? Math.sin(L.t * 13) * 0.2 : 0), 'YXZ');
  }
  // the Howler is blind, and sees its own teeth shut
  const b = L.claws.fangs;
  b.visible = D.kind == 'howl' && s >= 0 && s < 0.34;
  if (b.visible) {
    b.scale.set(1.5 * thin, 1.3, 1);
    b.shut(s < 0.14 ? s / 0.14 : 1 - Math.max(0, s - 0.22) / 0.12);
  }
}
