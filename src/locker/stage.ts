// Building the stage, fitting it to the window and dressing the two things on it. Read src/locker.ts and things.ts first.
//
// Careful: dress() is called after every choice. It reuses the monke and keeps every gun it has built (guns) so that
// looking through skins is quick; stop() in src/locker.ts throws all but the one on show away.
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { FX } from '../toon.ts';
import { DANCES } from '../anim.ts';
import { meshesOf } from '../skins/ammo.ts';
import { flier } from '../weapons/shots.ts';
import { makeStage } from '../locker.fire.ts';
import { here, lights } from './pictures.ts';
import { showMonke, showGun } from './monke.ts';
import { ST, view, rect, FIRE, act, type Thing } from './things.ts';
import { struck, stopEnd } from './fire.ts';
import { S } from './state.ts';
import type { ShownGun } from '../types/shop.ts';

/** every weapon in every skin that has been on the pedestal during this visit, by weapon + skin */
export const guns = new Map<string, ShownGun>();

function thing(o: { r: number; half: number; big: number }): Thing {
  const g = new THREE.Group(),
    turn = new THREE.Group(),
    body = new THREE.Group();
  g.add(turn);
  turn.add(body);
  const s = new THREE.Mesh(
    new THREE.CircleGeometry(1, 32),
    new THREE.MeshBasicMaterial({ color: '#1c1230', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  s.rotation.x = -Math.PI / 2;
  ST.scene.add(s, g);
  return {
    g,
    turn,
    body,
    blob: s,
    mode: 'rest',
    p: V(),
    v: V(),
    yaw: 0,
    pitch: 0,
    yawV: 0,
    w: V(),
    ax: 0,
    axv: 0,
    ay: 0,
    ayv: 0,
    t: 0,
    still: 0,
    idle: 9,
    from: V(),
    act: '',
    actT: 0,
    home: V(),
    bounces: 0,
    kick: 0,
    back: 0,
    ...o,
  };
}
function pedestal(colour: string, x: number, r: number) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r + 0.18, 0.3, 48),
    new THREE.MeshLambertMaterial({ color: colour }),
  );
  const ink = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.05, r + 0.23, 0.36, 48),
    new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }),
  );
  m.position.set(x, -0.15, 0);
  m.add(ink);
  ST.scene.add(m);
}
// shots and blasts shove the monke about
function nudge(v: THREE.Vector3, dt: number) {
  if (v.lengthSq() < 0.04) {
    return;
  }
  if (ST.M.mode == 'rest') {
    ST.M.p.addScaledVector(v, dt * 2);
  } else {
    ST.M.v.addScaledVector(v, 0.5);
  }
}
// what a hit can leave on him
function status(k: string, t: number) {
  const M = ST.M;
  if (k == 'dance') {
    act('dance', t);
    if (M.show.anim) {
      M.show.anim.danceK = 0;
    }
  }
  if (k == 'shrink') {
    M.small = t;
  }
  if (k == 'lift') {
    M.up = t;
  }
}
/** Once, at the first visit: the scene, the floor, the two pedestals and the shooting. */
export function build() {
  ST.scene = new THREE.Scene();
  ST.scene.background = new THREE.Color('#2c1c5c');
  lights(ST.scene);
  ST.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshLambertMaterial({ color: '#3a2778' }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.3;
  ST.scene.add(floor);
  const M = (ST.M = thing({ r: 1.05, half: 1.5, big: 1 })),
    N = (ST.N = thing({ r: 0.75, half: 0.7, big: 0 }));
  M.home.set(-1.9, 1.5, 0);
  N.home.set(2.1, 1.95, 0);
  pedestal('#ffcb1f', M.home.x, 1.75);
  pedestal('#ee2f78', N.home.x, 1.35);
  M.p.copy(M.home);
  N.p.copy(N.home);
  ST.fx = FX(110);
  ST.scene.add(ST.fx.m);
  ST.arm = makeStage({
    scene: ST.scene,
    cam: ST.cam,
    mount: N.body,
    struck,
    late: () => 1 + (FIRE.on ? clamp((0.34 - FIRE.k) / 0.34, 0, 1) : 0) * 0.6,
    status,
    monke: () => ({ p: M.p, away: M.mode == 'back', nudge }),
  });
}
/** Put what S.look says on the monke and the pedestal. pop: 'gun' or 'monke' gives that one a hop. */
export function dress(pop?: 'gun' | 'monke') {
  const { M, N } = ST,
    { look, gunKey } = S;
  if (ST.ending) {
    stopEnd();
  }
  if (!M.show) {
    M.show = showMonke(look);
    M.show.g.position.y = -M.half;
    M.body.add(M.show.g);
  } else {
    M.show.set(look);
  }
  mountGun();
  ST.arm.arm(gunKey, look, ST.gun);
  if (pop == 'gun') {
    N.ayv += 7;
    N.kick = 0;
  }
  if (pop == 'monke') {
    M.ayv += 7;
    act('dance', 2.2);
    if (M.show.anim) {
      M.show.anim.danceK = (Math.random() * DANCES.length) | 0;
    }
  }
}
function mountGun() {
  const { N } = ST,
    { look, gunKey } = S;
  const id = gunKey + look.skin;
  if (ST.gun?.id === id) {
    return;
  }
  // null: the same gun again, its mesh has arrived
  if (ST.gun) {
    N.body.remove(ST.gun.g);
    ST.arm.clear();
  }
  here(`gun:${gunKey}:${look.skin}`);
  for (const k of [...meshesOf(look.skin), flier(gunKey)?.[0]]) {
    if (k) {
      G.assets.want?.(k);
    }
  }
  if (!guns.has(id)) {
    guns.set(id, Object.assign(showGun(gunKey, look.skin, ST.scene), { id }));
  }
  ST.gun = guns.get(id);
  N.body.add(ST.gun.g);
}
/** Fit the camera to the stage element, after the page or the window changed. */
export function layout() {
  if (!ST.el) {
    return;
  }
  const b = ST.el.getBoundingClientRect(),
    cam = ST.cam;
  rect.x = b.left;
  rect.y = b.top;
  rect.w = Math.max(80, b.width);
  rect.h = Math.max(80, b.height);
  const a = rect.w / rect.h,
    k = Math.tan((15 * Math.PI) / 180);
  // room for the buttons above and below
  view.d = Math.max(((2.3 / k) * rect.h) / Math.max(150, rect.h - 150), 4.35 / (k * a));
  view.hw = view.d * k * a;
  view.hh = view.d * k;
  cam.aspect = a;
  cam.position.set(0, 1.9 + view.d * 0.07, view.d);
  cam.lookAt(0, 1.75, 0);
  cam.setViewOffset(rect.w, rect.h, -rect.x, -rect.y, G.W, G.H);
  cam.updateMatrixWorld();
  ST.arm.bounds(view.hw, 1.8 + view.hh, view.d);
}
