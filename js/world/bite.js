// What you see when the water, the lava or open space bites: a shark or a crocodile that jumps out after you, a splash, a spring of light
import * as THREE from 'three';
import { G, V, clamp } from '../core.js';
import { Batch, mats } from './build.js';

const all = [], MOST = 3, TIME = .95;
const at = V();
function shark() {
  const b = new Batch(), g = new THREE.Group(), blue = '#4f7fb5', white = '#f4f7ff';
  // nose to +z
  b.cyl(blue, .78, 1, 1.5, 0, 0, .1, .07, 9, [Math.PI / 2, 0, 0]);
  b.cyl(blue, .2, .78, 1.5, 0, .1, -1.35, .06, 9, [-Math.PI / 2, 0, 0]);
  b.box(blue, .18, 1, .8, 0, 1.15, -.1, .06, [-.5, 0, 0]);
  b.box(blue, .16, 1.5, .5, 0, .35, -2.3, .06, [-.35, 0, 0]);
  for (const s of [1, -1]) {
    b.box(blue, 1.1, .14, .6, s * 1.1, -.35, .1, .05, [0, s * .5, -s * .35]);
    b.box(white, .34, .38, .2, s * .5, .55, 1, .04);
    b.box('#1c1230', .17, .2, .1, s * .5, .53, 1.12, 0);
  }
  // wide open
  b.box(blue, 1.6, .45, 1.2, 0, .5, 1.35, .06, [-.45, 0, 0]);
  b.box(white, 1.4, .35, 1.1, 0, -.6, 1.2, .06, [.4, 0, 0]);
  b.box('#d9304f', 1.1, .7, .3, 0, -.05, .85, 0);
  for (let i = -2; i < 3; i++) { b.box('#fff', .2, .26, .12, i * .28, .42, 1.86, .02); b.box('#fff', .2, .24, .12, i * .26, -.42, 1.7, .02); }
  g.add(b.mesh(mats.decor));
  g.visible = false;
  G.scene.add(g);
  return { g, t: 9, x: 0, z: 0, yaw: 0, y: 0 };
}
function croc() {
  const b = new Batch(), g = new THREE.Group(), green = '#4f9a3f', dark = '#3a7a33', white = '#fffbe6';
  b.cyl(green, .7, .95, 1.8, 0, 0, -.3, .07, 8, [Math.PI / 2, 0, 0]); b.cyl(green, .12, .7, 2.2, 0, .05, -2.3, .06, 8, [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) b.box(dark, .5 - i * .05, .35, .25, 0, .85 - i * .1, .3 - i * .55, .04);
  b.box(green, 1.1, .4, 2.3, 0, .85, 1.5, .06, [-.55, 0, 0]); b.box(green, 1, .35, 2.1, 0, -.5, 1.5, .06, [.3, 0, 0]); b.box('#d9304f', .8, .8, .3, 0, .1, .7, 0);
  for (const s of [1, -1]) {
    b.ball(white, .28, s * .38, 1.15, .7, .04); b.box('#1c1230', .1, .3, .1, s * .38, 1.17, .96, 0); b.box(green, .9, .25, .4, s * .95, -.5, -.2, .05, [0, 0, -s * .4]);
    for (let i = 0; i < 4; i++) { b.box(white, .12, .25, .14, s * .42, .55 + i * .27, 1 + i * .42, .02); b.box(white, .12, .25, .14, s * .38, -.15 - i * .12, 1 + i * .4, .02); }
  }
  g.add(b.mesh(mats.decor)); g.visible = false; G.scene.add(g);
  return { g, t: 9, x: 0, z: 0, yaw: 0, y: 0 };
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
  if (!s) { if (all.filter(q => q.w == w).length >= MOST) return; all.push(s = w == 'croc' ? croc() : shark()); s.w = w; }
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
  }
}
export function clear() { for (const s of all) { s.t = 9; s.g.visible = false; } }
