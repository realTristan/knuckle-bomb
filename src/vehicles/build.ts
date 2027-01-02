// The model of each kind, putting a vehicle at a spot, its fresh state and removing it.
// Careful: every field a vehicle uses while alive must be set back in fresh(), which is what a respawn is.
import { G, V } from '../core.ts';
import * as THREE from 'three';
import { toon } from '../toon.ts';
import type { VehicleModel } from '../types/body.ts';
import { KINDS } from './kinds.ts';
import { list, S } from './state.ts';
import { pose } from './looks.ts';

// ---------- making and clearing ----------
export function build(kind) {
  const A = G.assets,
    K = KINDS[kind],
    g = new THREE.Group(),
    m = { mat: toon(), ink: A.INK } as VehicleModel;
  const part = (k, parent, p?) => {
    const o = A.mesh(k, m.mat, m.ink);
    if (p) {
      o.position.set(...(p as [number, number, number]));
    }
    parent.add(o);
    return o;
  };
  const body = (m.body = new THREE.Group());
  body.scale.setScalar(K.size);
  g.add(body);
  if (kind == 'buggy') {
    part('buggyB', body);
    m.wheels = [
      [1.18, 0.68, -1.2],
      [-1.18, 0.68, -1.2],
      [1.18, 0.62, 1.35],
      [-1.18, 0.62, 1.35],
    ].map(([x, y, z], i) => {
      const hub = new THREE.Group(),
        w = part('buggyW', hub);
      hub.position.set(x, y, z);
      hub.scale.setScalar(i > 1 ? 0.91 : 1);
      if (x < 0) {
        w.scale.x = -1;
      }
      body.add(hub);
      return { hub, w, y, front: i > 1 };
    });
    m.gun = A.gun('minigun');
    m.gun.position.set(0, 3.2, -0.75);
    m.gun.rotation.order = 'YXZ';
    m.gun.scale.setScalar(0.72);
    body.add(m.gun);
  } else if (kind == 'tank') {
    part('tankB', body);
    m.turret = part('tankT', body, [0, 1.7, -0.2]);
    m.turret.rotation.order = 'YXZ';
  } else if (kind == 'boat') {
    part('boatB', body);
    m.motor = part('boatM', body, [0, 0.75, -2.45]);
    m.gun = A.gun('minigun');
    m.gun.position.set(0, 1.42, 1.5);
    m.gun.rotation.order = 'YXZ';
    m.gun.scale.setScalar(0.72);
    body.add(m.gun);
  } else if (kind == 'mech') {
    part('mechdrop.body', body);
    m.legs = [-1, 1].map((s) => part('mechdrop.leg', g, [s * 0.95, 2.7, 0]));
    m.arms = [-1, 1].map((s) => {
      const o = part('mechdrop.arm', body, [s * 2.05, 4.75, 0]);
      o.scale.x = s;
      return o;
    });
  } else {
    part('chopB', body);
    m.rotor = part('chopR', body, [0, 3.3, -0.1]);
    m.tail = part('chopT', body, [0.16, 2.78, -4.1]);
  }
  return Object.assign(m, { g });
}

/** Vehicle number i of this kind now stands here, brand new (makes or reuses the model). */
export function place(i, kind, p, yaw) {
  let v = list.find((q) => q.i == i);
  if (v && v.kind != kind) {
    drop(v);
    v = null;
  }
  if (!v) {
    const K = KINDS[kind];
    v = {
      i,
      kind,
      K,
      p: V(),
      v: V(),
      home: V(),
      homeYaw: 0,
      r: K.r,
      maxHp: K.hp,
      m: build(kind),
      hits: new Map(),
      discs: [V(), V()],
    }; // the world remembers each disc between calls
    G.scene.add(v.m.g);
    list.push(v);
  }
  v.home.copy(p);
  v.homeYaw = yaw;
  fresh(v);
  return v;
}

/** Kinds whose rider always looks where they go. */
export const faced = (v) => v.kind == 'buggy' || v.kind == 'boat'; // the rider looks where it goes

function fresh(v) {
  v.p.copy(v.home);
  v.v.set(0, 0, 0);
  v.hits.clear();
  Object.assign(v, {
    yaw: v.homeYaw,
    hp: v.maxHp,
    driver: null,
    dead: false,
    backAt: 0,
    by: null,
    lastBy: null,
    lastByT: -99,
    steer: 0,
    pitch: 0,
    roll: 0,
    ground: true,
    climb: 0,
    fuel: 1,
    boosting: false,
    aimYaw: v.homeYaw,
    aimPitch: 0,
    seatYaw: faced(v) ? v.homeYaw : undefined,
    hideRider: !!v.K.hide,
    twirl: 0,
    slide: 0,
    bounce: 0,
    bounceV: 0,
    lean: 0,
    leanV: 0,
    tilt: 0,
    kick: 0,
    spin: 0,
    roll0: 0,
    flash: 0,
    gunT: 0,
    bombT: 0,
    sndT: 0,
    smokeT: 0,
    smashT: 0,
    sendT: 0,
    restT: 0,
    hpT: 0,
    stuckT: 0,
    stuck: 0,
    stuckP: v.p.clone(),
    padT: 0,
    netT: -9,
    netAt: -9,
    emptyT: S.now,
    yawV: 0,
    toYawV: 0,
    touchF: 0,
    touchB: 0,
    nf: V(),
    nb: V(),
    dry: false,
    bumpT: 0,
    edgeSide: 0,
    wallTurn: 0,
    brakeT: 0,
    brake: 0,
    free: 0,
    freeTurn: 0,
    freeDir: 1,
    tries: 0,
    wasAir: false,
    wasBoost: false,
    wasDash: false,
    fallV: 0,
    brokeT: 0,
    to: v.p.clone(),
    toV: V(),
    toYaw: v.homeYaw,
    lastYaw: v.homeYaw,
    turnV: 0,
    vx: 0,
    vz: 0,
  });
  v.m.g.visible = true;
  pose(v, 0);
}

/** Remove a vehicle and its model for good. */
export function drop(v) {
  const i = list.indexOf(v);
  if (i >= 0) {
    list.splice(i, 1);
  }
  G.scene.remove(v.m.g);
  v.m.mat.dispose();
}

// a mode keeps a place free: what is parked where at(p) says so goes away for this game
export function clear(at) {
  for (const v of [...list]) {
    if (!v.driver && at(v.p)) {
      drop(v);
    }
  }
}
