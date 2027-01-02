// What you see when the water, the lava or open space bites: a shark or a crocodile that jumps out after you, a splash, a spring of light
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { thing } from './build.ts';

const all = [],
  MOST = 3,
  TIME = 0.95;
const at = V();
// the beast and its lower jaw, which hinges at `at`. From `open` it snaps to `shut`
const JAW = {
  shark: { at: [0, -0.05, 0.55], open: 0.5, shut: -0.12 },
  croc: { at: [0, 0.02, 0.5], open: 0.55, shut: 0 },
};
function beast(w) {
  const g = new THREE.Group(),
    jaw = thing(`match_${w}_jaw`, '', false);
  jaw.position.set(...(JAW[w].at as [number, number, number]));
  g.add(thing('match_' + w, '', false), jaw);
  g.visible = false;
  G.scene.add(g);
  return { g, jaw, w, t: 9, x: 0, z: 0, yaw: 0, y: 0 };
}
const LOOK = {
  shark: ['#ffffff', '#7fdcff', 'splash'],
  croc: ['#dfffb0', '#4fb58a', 'splash'],
  magma: ['#ffcb1f', '#ff5a1f', 'toast'],
  void: ['#9ff5ff', '#8c5cf0', 'bubble'],
  spike: ['#e9edf8', '#8d93b8', 'punch'],
  boulder: ['#b9ae94', '#8a8068', 'land'],
  icicle: ['#e4f8ff', '#7fcdf0', 'punch'],
  train: ['#fff6e6', '#ffcb1f', 'punch'],
};
// d is a 'hurt' event
export function bite(d) {
  if (!Array.isArray(d.p)) {
    return;
  }
  at.fromArray(d.p);
  const w = d.w,
    near = d.id == G.me ? null : at;
  // the train map's own: off the train, and the tunnel beam
  let c;
  if (Object.hasOwn(LOOK, w)) {
    c = LOOK[w];
  } else if (w == 'rails') {
    c = ['#ffffff', '#b9ae94', 'land'];
  } else if (w == 'tunnel') {
    c = ['#ffcb1f', '#8c566a', 'punch'];
  } else {
    c = null;
  }

  if (!c) {
    return;
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283;
    G.fx?.cube?.({
      p: V(at.x + Math.cos(a) * 0.7, at.y + 0.3, at.z + Math.sin(a) * 0.7),
      v: V(Math.cos(a) * 3, 6 + (i % 3) * 2, Math.sin(a) * 3),
      s: 0.2,
      c: c[i % 2],
      life: 0.9,
      g: 18,
      b: 0,
      fl: -2,
    });
  }
  G.audio?.play?.(c[2], { p: near });
  if (w != 'shark' && w != 'croc') {
    return;
  }
  G.audio?.play?.('chomp', { p: near });
  let s = all.find((q) => q.w == w && q.t >= TIME);
  if (!s) {
    if (all.filter((q) => q.w == w).length >= MOST) {
      return;
    }
    all.push((s = beast(w)));
  }
  const p = G.players.get(d.id);
  Object.assign(s, { t: 0, x: at.x, z: at.z, y: G.world.map.sea || 0, yaw: p ? p.yaw + Math.PI : 0 });
}
/** Each frame: moves the shark or spring that is out. */
export function tick(dt) {
  for (const s of all) {
    s.g.visible = s.t < TIME;
    if (!s.g.visible) {
      continue;
    }
    s.t += dt;
    // up, a snap in the air, and down again nose first
    const k = clamp(s.t / TIME, 0, 1),
      up = Math.sin(k * Math.PI),
      f = (k - 0.5) * 6;
    s.g.position.set(s.x + Math.sin(s.yaw) * f, s.y - 2.6 + up * 5, s.z + Math.cos(s.yaw) * f);
    s.g.rotation.set(-Math.cos(k * Math.PI) * 1.2, s.yaw, Math.sin(k * 9) * 0.15, 'YXZ');
    const J = JAW[s.w],
      open = k < 0.5 ? clamp(k * 4, 0, 1) : clamp(1 - (k - 0.5) * 10, 0, 1);
    s.jaw.rotation.x = J.shut + (J.open - J.shut) * open;
  }
}
/** New game: nothing bites any more. */
export function clear() {
  for (const s of all) {
    s.t = 9;
    s.g.visible = false;
  }
}
