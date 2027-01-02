// The giant rubber duck that walks across the map: its shape, its path (from the seed) and what it steps on.
import * as THREE from 'three';
import { thing } from '../world/build.ts';
import { hide } from './props.ts';
import { rng, arr, clamp, V } from '../core.ts';
import { edge, topAt, sound, G } from './state.ts';
import { hurtNear, hurtCars } from './fall.ts';
import { EV } from '../chaos.ts';

// ---------- the giant duck ----------
// Its way follows from the seed: in from one side, three things to sit on, out on the other.
const STRIDE = 3.4;

const SIT = 2.2;

const DUCK_SIZE = 1.25;

export let duck = null;

export function buildDuck() {
  const group = new THREE.Group(),
    top = new THREE.Group(),
    body = thing('extra_duck');
  body.position.y = 1.15;
  body.scale.setScalar(5.8);
  top.add(body);
  const feet = [-1.15, 1.15].map((x) => {
    const f = new THREE.Group(),
      q = thing('extra_duck_foot');
    q.position.z = -0.1;
    q.scale.setScalar(5.8);
    f.add(q);
    f.position.x = x;
    return f;
  });
  group.add(top, ...feet);
  group.scale.setScalar(DUCK_SIZE);
  duck = { group: hide(group), top, feet };
}

export function planDuck(a) {
  const r = rng(a.s),
    hx = edge('x', 5),
    hz = edge('z', 5),
    side = r() < 0.5 ? 1 : -1;
  a.path = [{ x: -side * hx, z: (r() * 2 - 1) * hz }];
  // of a few places, the one that stands highest: something to sit on
  for (let i = 0; i < 3; i++) {
    let best = null,
      high = -1e9;
    for (let n = 0; n < 7; n++) {
      const x = (r() * 2 - 1) * hx,
        z = (r() * 2 - 1) * hz,
        y = topAt(x, z);
      if (Number.isFinite(y) && y > high) {
        high = y;
        best = { x, z };
      }
    }
    a.path.push(best || { x: 0, z: 0 });
  }
  a.path.push({ x: side * hx, z: (r() * 2 - 1) * hz });
  a.sat = [];
  // joined late: what it sat on before we came is done with
  for (let i = 0; i < 3; i++) {
    if (a.t > (i + 1) * STRIDE + i * SIT + 0.5) {
      a.sat[i] = true;
    }
  }
  a.y = null;
  a.step = 0;
}

export function quack(p, pitch = 0.55) {
  sound('duck_quack', p, pitch);
}

function squash(a, i, p) {
  a.sat[i] = true;
  G.local('boom', { p: arr(p), r: 4.5, w: 'duck', by: null, s: a.s + i });
  hurtNear(p, 5.5, 80, 'duck');
  hurtCars((v) => 200 * (1 - Math.max(0, v.p.distanceTo(p) - v.r) / 5.5));
  G.fx?.shake?.(0.45);
  quack(p);
}

export function walkDuck(a, dt) {
  const leg = STRIDE + SIT,
    i = Math.min(3, (a.t / leg) | 0),
    t = a.t - i * leg,
    walk = t < STRIDE || i == 3;
  const from = a.path[i],
    to = a.path[i + 1],
    k = walk ? clamp(t / STRIDE, 0, 1) : 1,
    x = from.x + (to.x - from.x) * k,
    z = from.z + (to.z - from.z) * k;
  let ground = topAt(x, z);
  if (!Number.isFinite(ground)) {
    ground = 0;
  }
  a.y = a.y == null ? ground : a.y + (ground - a.y) * Math.min(1, dt * 7);
  const { group, top, feet } = duck,
    step = a.t * 8,
    sit = walk ? 0 : Math.min(1, (t - STRIDE) / 0.3, (leg - t) / 0.3);
  group.visible = true;
  group.position.set(x, a.y, z);
  group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  group.scale.setScalar(DUCK_SIZE * Math.max(0.01, Math.min(1, a.t / 0.6, (EV.duck.dur - a.t) / 0.6)));
  top.position.y = walk ? Math.abs(Math.sin(step)) * 0.45 : -1.25 * sit;
  top.rotation.z = walk ? Math.sin(step) * 0.11 : 0;
  top.scale.set(1 + 0.14 * sit, 1 - 0.14 * sit + (walk ? 0 : Math.sin(a.t * 14) * 0.02), 1 + 0.1 * sit);
  feet.forEach((f, n) => {
    f.position.y = walk ? Math.max(0, Math.sin(step + n * Math.PI)) * 0.9 : 0;
    f.position.z = walk ? Math.cos(step + n * Math.PI) * 0.7 : sit * 1.2;
  });
  if (walk) {
    const n = (step / Math.PI) | 0;
    if (n != a.step) {
      a.step = n;
      sound('giant_step', group.position, 0.7);
      if (G.cam.position.distanceToSquared(group.position) < 500) {
        G.fx?.shake?.(0.1);
      }
    }
    return;
  }
  // down it goes
  if (t - STRIDE > 0.2 && !a.sat[i]) {
    squash(a, i, V(x, ground + 0.6, z));
  }
}
