// Horror, the look: what every player carries or is: torches and their cones of light, guns, ghost sheets, my own
// torch hand. drawPlayers runs every frame.
import { geo } from '../../things.ts';
import * as THREE from 'three';
import type { Ghost, GhostMaker } from '../../types/horror.ts';
import {
  basic,
  L,
  UP,
  M,
  S,
  sightless,
  ghosts,
  A,
  K,
  BLIND,
  Q,
  E,
  PV,
  ONE,
  SV,
  ripples,
  RINGS,
  flashes,
} from './shared.ts';
import { paint } from '../../rules.ts';
import { toon, inkMat, TORCH } from '../../toon.ts';
import { V, clamp } from '../../core.ts';
import * as noise from '../noise.ts';
import { MONSTERS } from '../monsters.ts';

// ---------- ghosts, torches, things ----------
// one sheet, see-through. Its outline is drawn behind it, so only the rim of it shows
export function makeGhost() {
  const [g, q] = geo('horror_ghost'),
    o = new THREE.Group() as Ghost;
  const body = new THREE.Mesh(g, ((makeGhost as GhostMaker).mat ||= basic({ transparent: true, opacity: 0.68 })));
  const line = new THREE.Mesh(
    q,
    ((makeGhost as GhostMaker).ink ||= new THREE.MeshBasicMaterial({
      color: '#1c1230',
      side: THREE.BackSide,
      fog: false,
      transparent: true,
      opacity: 0.68,
    })),
  );
  body.renderOrder = 3;
  line.renderOrder = 4;
  body.scale.setScalar(0.93);
  line.scale.setScalar(0.93);
  o.add(body, line);
  o.visible = false;
  o.boo = 0;
  L.root.add(o);
  return o;
}
// Geometry of a torch.
export function torchShape() {
  const z = (g, k) => g.rotateX(-Math.PI / 2).translate(0, 0, k);
  return paint([
    [z(new THREE.CylinderGeometry(0.075, 0.085, 0.5, 12), 0), '#ffcb1f'],
    [z(new THREE.CylinderGeometry(0.15, 0.09, 0.16, 14), -0.32), '#1c1230'],
    [z(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 14), -0.43), '#ee2f78'],
    [z(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14), -0.47), '#fff6d0'],
    [z(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), 0.25), '#1c1230'],
    [new THREE.BoxGeometry(0.05, 0.03, 0.1).translate(0, 0.09, -0.08), '#ee2f78'],
  ]);
}
// a gun that lies about: the real thing, turning slowly. Made the first time one turns up in its place
export const lying = new Map();
// The small gun shown on a player or on the floor.
export function gunMesh(i, w) {
  if (!L.G.assets.has(w)) {
    return null;
  }
  let o = lying.get(i + w);
  if (!o) {
    const g = L.G.assets.gun(w),
      s = L.G.assets.geo[w].boundingSphere;
    g.position.copy(s.center).negate();
    o = new THREE.Group();
    o.add(g);
    o.scale.setScalar(0.8 / s.radius);
    L.root.add(o);
    lying.set(i + w, o);
  }
  return o;
}
// my own torch, in a hand, drawn in front of everything like the guns are
function holdTorch(p) {
  const key = p.look.char + '.' + p.look.fit;
  if (L.hand?.key != key) {
    L.hand?.arm.dispose?.();
    L.hand?.removeFromParent();
    L.hand = new THREE.Group();
    L.hand.key = key;
    const arm = (L.hand.arm = L.G.assets.arm('R', p.look.char | 0, p.look.fit | 0)),
      s = torchShape(),
      o = new THREE.Mesh(s.geo, toon());
    o.add(new THREE.Mesh(s.ink, inkMat(0.012)));
    // small and low: at full size it filled a quarter of the screen and read as a rocket launcher
    o.scale.setScalar(0.55);
    o.position.set(0.36, -0.34, -0.74);
    o.rotation.set(0.05, 0.06, 0);
    const from = V(0.52, -0.74, 0.02),
      z = V(0.36, -0.4, -0.7).sub(from).normalize(),
      x = V().crossVectors(UP, z).normalize(),
      y = V().crossVectors(z, x);
    arm.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
    arm.rotateZ(-1.35);
    arm.scale.setScalar(0.25);
    arm.position.set(0.36, -0.365, -0.72).addScaledVector(z, -0.05);
    arm.setGrip(0.95);
    L.hand.add(arm, o);
    L.hand.traverse((q) => {
      if (q.isMesh) {
        q.frustumCulled = false;
        q.castShadow = q.receiveShadow = false;
        q.onBeforeRender = (r) => r.getContext().depthRange(0, 0.1);
        q.onAfterRender = (r) => r.getContext().depthRange(0, 1);
      }
    });
    L.G.cam.add(L.hand);
  }
  const f = Math.tan((L.G.cam.fov * Math.PI) / 360) / Math.tan((31 * Math.PI) / 180),
    walk = p.ground ? Math.min(1, Math.hypot(p.v.x, p.v.z) / 11) : 0,
    low = p.move == 'climb' || p.move == 'swim' ? 0.45 : 0;
  L.hand.scale.set(f * (L.G.cam.aspect < 1 ? 0.6 : 1), f, 1);
  L.hand.position.set(
    Math.sin(p.stride || 0) * 0.018 * walk,
    Math.abs(Math.cos(p.stride || 0)) * 0.018 * walk - low * f,
    0,
  );
}

// ---------- what others carry ----------
export function drawPlayers(raw) {
  const D = S(),
    me = L.G.self(),
    mine = D.phase == 'wait' ? '' : L.G.horror.role(L.G.me);
  let g = 0;
  const none = sightless();
  for (const p of L.G.players.values()) {
    if (p.dummy || D.phase == 'wait') {
      continue;
    }
    const r = L.G.horror.role(p.id);
    // who got away is gone
    if (p.id in D.out) {
      continue;
    }
    if (r == 'ghost' && L.G.time - (D.free[p.id] ?? -9) > 1.2) {
      const o = ghosts[g++];
      if (!o) {
        continue;
      }
      // in front of my own eyes there is nothing
      o.visible = p !== me;
      o.boo = Math.max(0, (o.who == p.id ? o.boo : 0) - raw);
      o.who = p.id;
      o.position.set(p.p.x, p.p.y + 0.5 + Math.sin(L.t * 2.4 + g) * 0.14, p.p.z);
      o.rotation.set(0, p.yaw + Math.PI, Math.sin(L.t * 1.9 + g) * 0.1);
      o.scale.setScalar(0.9 + o.boo * 0.9).y *= 1 + Math.sin(L.t * 5 + g) * 0.03;
      if (o.visible) {
        L.glows.put(A.copy(o.position).setY(o.position.y + 1.1), K.set('#5f8fff'), 3.2, 0.28);
      }
      continue;
    }
    // without eyes there are no lights to see
    if (
      r == 'runner' &&
      p !== me &&
      p.alive &&
      !D.hid[p.id] &&
      !D.off[p.id] &&
      !(none && p.p.distanceTo(me.p) > BLIND)
    ) {
      const k =
        clamp(1.3 - p.p.distanceTo(L.G.cam.position) / 42, 0, 1) * (Math.sin(L.t * 43 + p.p.x) > -0.96 ? 1 : 0.2);
      Q.setFromEuler(E.set(p.pitch, p.yaw, 0));
      A.set(0.55, 0, -0.5)
        .applyAxisAngle(UP, p.yaw)
        .add(p.p)
        .setY(p.p.y + 1.5);
      // with a gun the hands are full, the light stays
      if (!D.gun[p.id]) {
        L.torches.put(A, Q, 1.15);
      }
      // a small warm light round everybody who runs
      L.pools.put(
        PV.set(p.p.x, L.G.world.float(p.p.x, p.p.z, p.p.y + 0.6) + 0.08, p.p.z),
        ONE,
        SV.set(4, 1, 4),
        K.set('#ffb45c').multiplyScalar(0.3 * k),
      );
      const tip = PV.set(0, 0, -0.52).applyQuaternion(Q).add(A);
      L.cones.put(tip, Q, SV.set(2.4, 2.4, 8), K.set('#ffe9b0').multiplyScalar(0.16 * k));
      L.glows.put(tip, K.set('#ffe9b0'), 1.1, 0.9 * k);
    }
  }
  for (; g < ghosts.length; g++) {
    ghosts[g].visible = false;
  }
  // what is heard: the monster sees rings go out from there, through walls
  for (const q of noise.list) {
    if (q.n <= L.heard) {
      continue;
    }
    L.heard = q.n;
    if (
      mine == 'monster' &&
      D.phase == 'hunt' &&
      me &&
      q.p.distanceTo(me.p) < MONSTERS[D.kind].hear * (q.loud > 1 ? 1.8 : 1) &&
      ripples.length < RINGS - 4
    ) {
      ripples.push({ p: V(q.p.x, q.p.y + 1.3, q.p.z), t: 0, big: q.loud });
    }
  }
  for (let i = ripples.length; i--;) {
    const q = ripples[i],
      k = (q.t += raw) / 1.1;
    if (k >= 1) {
      ripples.splice(i, 1);
      continue;
    }
    L.rings.put(
      q.p,
      L.G.cam.quaternion,
      (0.5 + k * 2.6) * (q.big > 1 ? 1.8 : 1),
      K.set(q.big > 1 ? '#ffcb1f' : '#ff7a3c').multiplyScalar((1 - k) * 0.8),
    );
  }
  // a string, the puppet or a scream has given a runner away
  if (mine == 'monster') {
    for (const p of L.G.players.values()) {
      if (!p.alive || !(D.seen[p.id] > L.G.time) || D.in[p.id] != null || L.G.horror.role(p.id) != 'runner') {
        continue;
      }
      const q = (L.t * 1.2) % 1;
      L.rings.put(
        A.set(p.p.x, p.p.y + 1.4, p.p.z),
        L.G.cam.quaternion,
        0.6 + q * 1.3,
        K.set('#ff5ad0').multiplyScalar(1 - q),
      );
    }
  }
  // a ghost has called: for a while everybody sees where the monster is, through walls
  const m = L.G.players.get(D.monster);
  if (D.mark > L.G.time && m && m !== me) {
    for (const k of [0, 0.5]) {
      const q = (L.t * 1.2 + k) % 1;
      L.rings.put(
        V(m.p.x, m.p.y + 1.6, m.p.z),
        L.G.cam.quaternion,
        0.8 + q * 1.8,
        K.set('#ff3d6a').multiplyScalar(1 - q),
      );
    }
  }
  for (let i = flashes.length; i--;) {
    const q = flashes[i],
      k = 1 - (q.t += raw) / 0.35;
    if (k <= 0) {
      flashes.splice(i, 1);
      continue;
    }
    L.glows.put(q.p, K.set('#eaf6ff'), 9 * k, k);
    if (!q.mine) {
      L.cones.put(q.p, q.q, V(9, 9, 15), K.set('#dff0ff').multiplyScalar(k * 0.7));
    }
  }
  // my own torch
  const on_ = mine == 'runner' && me?.alive && !L.G.screen && L.G.phase == 'play';
  const off = !!D.off[L.G.me];
  L.stow += ((off ? 1 : 0) - L.stow) * Math.min(1, raw * 11);
  if (on_) {
    holdTorch(me);
    L.hand.position.y -= L.stow * 0.9;
  }
  if (L.hand) {
    L.hand.visible = on_ && !D.gun[L.G.me] && L.stow < 0.97;
  }
  // my torch flickers when the monster is close
  const scared = D.close < 9 && Math.sin(L.t * 37) + Math.sin(L.t * 13.7) > 1.15 ? 0.25 : 1,
    f = flashes.find((q) => q.mine);
  const carried = D.hid[L.G.me] ? 0.2 : scared;
  const lit = off ? 0.05 : carried; // switched off, almost nothing
  const want = on_ || (mine == 'runner' && me?.alive) ? lit : 0.22;
  TORCH.value += (want - TORCH.value) * Math.min(1, raw * 22);
  if (f) {
    TORCH.value = Math.max(TORCH.value, 3.4 * (1 - f.t / 0.35));
  }
}
