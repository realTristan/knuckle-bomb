// What you see when the water, the lava or open space bites: a shark or a crocodile that jumps out after you, a splash, a spring of light
import * as THREE from 'three';
import { G, V, clamp } from '../core.js';
import { thing } from './build.js';

const all = [], MOST = 3, TIME = .95;
const at = V();
// the beast and its lower jaw, which hinges at `at`. From `open` it snaps to `shut`
const JAW = { shark: { at: [0, -.05, .55], open: .5, shut: -.12 }, croc: { at: [0, .02, .5], open: .55, shut: 0 } };
function beast(w) {
  const g = new THREE.Group(), jaw = thing(`match_${w}_jaw`, '', false);
  jaw.position.set(...JAW[w].at);
  g.add(thing('match_' + w, '', false), jaw);
  g.visible = false;
  G.scene.add(g);
  return { g, jaw, w, t: 9, x: 0, z: 0, yaw: 0, y: 0 };
}
const LOOK = {
  shark: ['#ffffff', '#7fdcff', 'splash'], croc: ['#dfffb0', '#4fb58a', 'splash'], magma: ['#ffcb1f', '#ff5a1f', 'toast'],
  void: ['#9ff5ff', '#8c5cf0', 'bubble'], spike: ['#e9edf8', '#8d93b8', 'punch'], boulder: ['#b9ae94', '#8a8068', 'land'], icicle: ['#e4f8ff', '#7fcdf0', 'punch'],
  train: ['#fff6e6', '#ffcb1f', 'punch'],
};
// d is a 'hurt' event
export function bite(d) {
  if (!Array.isArray(d.p)) return;
  at.fromArray(d.p);
  const w = d.w, near = d.id == G.me ? null : at;
  // the train map's own: off the train, and the tunnel beam
  const c = Object.hasOwn(LOOK, w) ? LOOK[w] : w == 'rails' ? ['#ffffff', '#b9ae94', 'land'] : w == 'tunnel' ? ['#ffcb1f', '#8c566a', 'punch'] : null;
  if (!c) return;
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283;
    G.fx?.cube?.({ p: V(at.x + Math.cos(a) * .7, at.y + .3, at.z + Math.sin(a) * .7), v: V(Math.cos(a) * 3, 6 + i % 3 * 2, Math.sin(a) * 3), s: .2, c: c[i % 2], life: .9, g: 18, b: 0, fl: -2 });
  }
  G.audio?.play?.(c[2], { p: near });
  if (w != 'shark' && w != 'croc') return;
  G.audio?.play?.('chomp', { p: near });
  let s = all.find(q => q.w == w && q.t >= TIME);
  if (!s) { if (all.filter(q => q.w == w).length >= MOST) return; all.push(s = beast(w)); }
  const p = G.players.get(d.id);
  Object.assign(s, { t: 0, x: at.x, z: at.z, y: G.world.map.sea || 0, yaw: p ? p.yaw + Math.PI : 0 });
}
export function tick(dt) {
  for (const s of all) {
    s.g.visible = s.t < TIME;
    if (!s.g.visible) continue;
    s.t += dt;
    // up, a snap in the air, and down again nose first
    const k = clamp(s.t / TIME, 0, 1), up = Math.sin(k * Math.PI), f = (k - .5) * 6;
    s.g.position.set(s.x + Math.sin(s.yaw) * f, s.y - 2.6 + up * 5, s.z + Math.cos(s.yaw) * f);
    s.g.rotation.set(-Math.cos(k * Math.PI) * 1.2, s.yaw, Math.sin(k * 9) * .15, 'YXZ');
    const J = JAW[s.w], open = k < .5 ? clamp(k * 4, 0, 1) : clamp(1 - (k - .5) * 10, 0, 1);
    s.jaw.rotation.x = J.shut + (J.open - J.shut) * open;
  }
}
export function clear() { for (const s of all) { s.t = 9; s.g.visible = false; } }
