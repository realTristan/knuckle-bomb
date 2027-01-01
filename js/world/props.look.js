// How the props look (js/world/props.js says what they do). One sculpted shape per kind and colour, drawn in one go
// however often the map has it. Every shape stands on y 0 and faces +z.
import * as THREE from 'three';
import { V } from '../core.js';
import { toon } from '../toon.js';
import { Vinyl } from './soft.js';
import { mats, INK, YEL, CREAM, PINK, CYAN } from './build.js';

const RED = '#e8333f', DARK = '#3b2b66', STEEL = '#c3cbe0', SOOT = '#2a2233', BRASS = '#ffb52e';

// turned on a wheel: a side view as [radius, height] from the bottom up
function lathe(b, c, side, x = 0, y = 0, z = 0, ink = .045, seg = 18) {
  return b.add(new THREE.LatheGeometry(side.map(p => new THREE.Vector2(p[0], p[1])), seg), c, b.at(x, y, z), ink);
}

const SHAPES = {
  pump(b, c = RED) {
    b.cushion(STEEL, 1.2, .2, .8, 0, .1, 0, { r: .08, puff: .02 });
    b.cushion(c, 1, 1.6, .6, 0, .98, 0, { r: .2, puff: .06 });
    b.cushion(CREAM, 1.14, .38, .72, 0, 1.92, 0, { r: .16, puff: .07 });
    lathe(b, YEL, [[0, 0], [.14, 0], [.12, .06], [.26, .14], [.26, .24], [.16, .3], [0, .31]], 0, 2.09);
    b.cushion(DARK, .68, .46, .1, 0, 1.4, .3, { r: .05, puff: .01, seg: 4 });
    b.cushion(CYAN, .54, .16, .06, 0, 1.48, .35, { r: .03, puff: 0, ink: .02, seg: 3 });
    for (const x of [-.18, 0, .18]) b.egg(CREAM, x, 1.28, .35, .06, .06, .04, .02, 0, 8);
    b.egg(YEL, 0, .7, .32, .22, .22, .05, .025);
    b.egg(c, 0, .68, .36, .09, .12, .04, .015, 0, 8);
    b.bend(INK, [[.46, 1.6, .1, .055], [.74, 1.3, .15, .055], [.72, .55, .2, .055], [.56, .45, .24, .055], [.52, 1, .28, .055]], 7, .02);
    b.tube(STEEL, .08, [.52, 1.02, .28], [.5, 1.24, .38], .03, 8);
  },
  pumpStump(b) {
    b.cushion(SOOT, 1.2, .2, .8, 0, .1, 0, { r: .08, puff: .02 });
    lathe(b, SOOT, [[.44, 0], [.38, .28], [.42, .52], [.28, .42], [.24, .66], [.12, .4], [0, .45]], 0, .16, 0, .04, 9);
    b.bend(INK, [[.3, .3, .1, .05], [.6, .6, .2, .05], [.66, .25, .35, .05]], 6, .02);
  },
  gas(b, c = '#2f7ff0') {
    lathe(b, STEEL, [[0, 0], [.34, 0], [.36, .1], [.3, .12]]);
    lathe(b, c, [[.28, .08], [.43, .17], [.45, .42], [.45, .8], [.4, .96], [.26, 1.06], [0, 1.09]]);
    lathe(b, CREAM, [[.458, .46], [.468, .55], [.458, .66]], 0, 0, 0, .015);
    lathe(b, c, [[.2, 1.04], [.22, 1.2], [.18, 1.24], [.16, 1.08]], 0, 0, 0, .03);
    b.tube(BRASS, .06, [0, 1.05, 0], [0, 1.18, 0], .025, 8);
    b.ring(RED, .1, .035, 0, 1.25, 0, 1, 0, 6.2832, .02, 14);
  },
  barrel(b, c = RED) {
    lathe(b, c, [[0, 0], [.49, 0], [.53, .04], [.49, .1], [.52, .4], [.57, .47], [.53, .54], [.55, .75], [.53, .96], [.57, 1.03], [.52, 1.1], [.49, 1.4], [.53, 1.46], [.49, 1.5], [.44, 1.44], [0, 1.44]], 0, 0, 0, .05, 20);
    lathe(b, CREAM, [[.556, .6], [.566, .75], [.556, .9]], 0, 0, 0, .015, 20);
    for (const s of [1, -1]) {
      lathe(b, YEL, [[0, 0], [.13, .06], [.14, .14], [.06, .26], [0, .34]], 0, .6, .56 * s, .02, 10);
      b.egg(PINK, 0, .7, .69 * s, .06, .08, .03, 0, 0, 8);
    }
    b.cyl(STEEL, .09, .11, .07, .22, 1.48, .1, .025, 10);
  },
  barrelStump(b, c = RED) {
    lathe(b, SOOT, [[0, 0], [.5, 0], [.54, .08], [.5, .3], [.58, .52], [.44, .3], [.42, .12], [0, .1]], 0, 0, 0, .045, 11);
    lathe(b, c, [[.52, .06], [.56, .14], [.52, .2]], 0, 0, 0, .015, 11);
  },
  tire(b, c = '#433a58') {
    for (let i = 0; i < 3; i++) {
      const y = .18 + i * .37, x = (i - 1) * .04;
      b.ring(c, .55, .25, x, y, 0, .74, 0, 6.2832, .045, 24);
      b.ring(INK, .785, .025, x, y, 0, 1, 0, 6.2832, 0, 24);
      b.ring(i == 2 ? YEL : STEEL, .3, .05, x, y + .06, 0, .9, 0, 6.2832, .02, 20);
    }
  },
  wheel(b, c = '#433a58') {          // one on its edge, round the middle, axle along x
    const m = b.at(0, 0, 0, 0, 0, Math.PI / 2);
    b.add(new THREE.TorusGeometry(.5, .25, 9, 22).rotateX(Math.PI / 2), c, m, .045);
    b.add(new THREE.CylinderGeometry(.28, .28, .22, 14), STEEL, m, .025);
    b.add(new THREE.BoxGeometry(.1, .25, .44), YEL, m, .02);
  },
  hydrant(b, c = '#ffb01f') {
    lathe(b, c, [[0, 0], [.4, 0], [.4, .12], [.27, .18], [.25, .7], [.33, .74], [.33, .84], [.27, .88], [.25, 1], [.16, 1.1], [0, 1.13]]);
    b.cyl(STEEL, .07, .09, .12, 0, 1.15, 0, .025, 6);
    for (const s of [1, -1]) { b.tube(c, .12, [.18 * s, .58, 0], [.33 * s, .58, 0], .03); b.egg(STEEL, .43 * s, .58, 0, .06, .12, .12, .025); }
    b.egg(STEEL, 0, .55, .27, .17, .17, .09, .025);
    b.egg(DARK, 0, .55, .36, .06, .06, .03, 0, 0, 8);
  },
  hydrantStump(b, c = '#ffb01f') {
    lathe(b, c, [[0, 0], [.4, 0], [.4, .12], [.27, .18], [.28, .32], [.2, .26], [0, .24]], 0, 0, 0, .04, 10);
    b.egg(DARK, 0, .27, 0, .18, .03, .18, 0);
  },
  vend(b, c = PINK) {
    b.cushion(c, 1.4, 2.46, .84, 0, 1.25, 0, { r: .16, puff: .04 });
    b.cushion(CREAM, 1.2, .38, .1, 0, 2.24, .4, { r: .05, puff: .02, seg: 4 });
    for (const x of [-.32, 0, .32]) b.egg(YEL, x, 2.24, .48, .1, .1, .03, .02, 0, 10);
    b.cushion(DARK, .9, 1.28, .1, -.16, 1.36, .39, { r: .04, puff: .01, seg: 4 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) lathe(b, [CYAN, YEL, '#35c46a'][(i + j) % 3], [[0, 0], [.08, .01], [.085, .22], [.06, .26], [0, .26]], -.42 + i * .27, .8 + j * .4, .46, .02, 8);
    b.cushion(STEEL, .24, .7, .08, .48, 1.4, .42, { r: .03, puff: 0, seg: 3 });
    for (let j = 0; j < 4; j++) b.egg(j ? CREAM : RED, .48, 1.62 - j * .15, .47, .05, .05, .03, .015, 0, 8);
    b.cushion(INK, .84, .28, .08, -.14, .42, .41, { r: .03, puff: 0, ink: .02, seg: 3 });
    for (const x of [-.5, .5]) b.egg(DARK, x, .05, .2, .14, .08, .14, .025, 0, 8);
  },
  trash(b, c = '#35b48a') {
    lathe(b, c, [[0, 0], [.36, 0], [.39, .05], [.44, .5], [.47, .55], [.45, .6], [.47, 1], [.46, 1.05], [0, 1.05]]);
    lathe(b, STEEL, [[.46, 1.01], [.52, 1.05], [.5, 1.11], [.3, 1.2], [0, 1.23]]);
    b.ring(DARK, .11, .035, 0, 1.24, 0, 1, 0, 6.2832, .025, 14);
    b.egg(CREAM, 0, .78, .45, .13, .13, .03, .02);
  },
  cone(b, c = '#ff7a1f') {
    b.cushion(c, .7, .12, .7, 0, .06, 0, { r: .05, puff: .02, seg: 4 });
    lathe(b, c, [[.27, .1], [.2, .34]], 0, 0, 0, .035, 14);
    lathe(b, CREAM, [[.2, .34], [.14, .54]], 0, 0, 0, .035, 14);
    lathe(b, c, [[.14, .54], [.07, .82], [.05, .89], [0, .9]], 0, 0, 0, .035, 14);
  },
  ball(b, c = RED) {
    const list = [c, CREAM, CYAN, CREAM, YEL, CREAM];
    list.forEach((col, i) => b.add(new THREE.SphereGeometry(.69, 5, 14, i * Math.PI / 3, Math.PI / 3), col, b.at(0, .7, 0), .04));
    for (const y of [.02, 1.38]) b.egg(CREAM, 0, y, 0, .17, .04, .17, .02);
  },
  glass(b, c = '#2fbf6a') {         // a soda bottle: tall neck, paper label with a banana, red crown cap
    lathe(b, c, [[0, .01], [.12, 0], [.165, .035], [.15, .1], [.165, .17], [.165, .27], [.13, .32], [.065, .38], [.056, .46], [0, .46]], 0, 0, 0, .025, 14);
    lathe(b, CREAM, [[.169, .15], [.174, .21], [.169, .27]], 0, 0, 0, .012, 14);
    b.bend(YEL, [[-.065, .24, .17, .014], [-.025, .195, .182, .027], [.03, .19, .182, .027], [.07, .225, .17, .014]], 6, .012);
    lathe(b, RED, [[.06, .445], [.085, .455], [.07, .5], [0, .51]], 0, 0, 0, .018, 10);
    b.egg('#d6fff0', -.07, .335, .095, .018, .045, .012, 0, 0, 6);
  },
  bell(b, c = BRASS) {
    for (const s of [1, -1]) { b.bend(DARK, [[.44 * s, 0, 0, .075], [.47 * s, .5, 0, .06], [.4 * s, .9, 0, .055]], 7, .03); }
    b.tube(DARK, .06, [-.42, .93, 0], [.42, .93, 0], .03, 8);
    lathe(b, c, [[0, .36], [.34, .24], [.41, .2], [.38, .28], [.28, .38], [.24, .62], [.18, .76], [.07, .82], [0, .83]]);
    b.tube(c, .05, [0, .8, 0], [0, .92, 0], .025, 8);
    b.egg(DARK, 0, .22, 0, .09, .09, .09, .025, 0, 10);
    b.ring(CREAM, .285, .022, 0, .4, 0, 1, 0, 6.2832, .012, 20);
  },
  can(b) { lathe(b, '#ffffff', [[0, -.16], [.1, -.15], [.11, -.1], [.11, .1], [.1, .15], [0, .16]], 0, 0, 0, .025, 10); lathe(b, STEEL, [[.085, .15], [.085, .18], [0, .18]], 0, 0, 0, .012, 10); },
};

// an instanced shape and its outline, `n` places. Geometry is made once per map and dropped with it
export class Many {
  constructor(root, kind, colour, n, mat) {
    const b = new Vinyl(); SHAPES[kind](b, colour || undefined);
    const o = b.mesh(mat), g = o.geometry, count = g.attributes.position.count, aM = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) aM[i * 4] = .5;
    g.setAttribute('aM', new THREE.BufferAttribute(aM, 4));
    this.body = new THREE.InstancedMesh(g, mat, n);
    this.ink = o.children[0] ? new THREE.InstancedMesh(o.children[0].geometry, mats.ink, n) : null;
    const white = new THREE.Color('#ffffff');
    for (let i = 0; i < n; i++) this.body.setColorAt(i, white);
    for (const t of [this.body, this.ink]) if (t) { t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.frustumCulled = false; root.add(t); }
    this.body.receiveShadow = true;
    this.on = new Set();
    for (let i = 0; i < n; i++) this.hide(i);
  }
  set(i, m) {
    if (m == NONE) this.on.delete(i); else this.on.add(i);
    for (const t of [this.body, this.ink]) if (t) { t.setMatrixAt(i, m); t.instanceMatrix.needsUpdate = true; t.visible = this.on.size > 0; }   // nothing shown, nothing drawn
  }
  hide(i) { this.set(i, NONE); }
  tint(i, c) { this.body.setColorAt(i, col.set(c)); this.body.instanceColor.needsUpdate = true; }
  drop() {
    for (const t of [this.body, this.ink]) if (t) { t.removeFromParent(); t.geometry.dispose(); t.dispose(); }
  }
}
const NONE = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color();

// the water out of a broken hydrant, see-through. Height 1, drawn as tall as it should be
function waterShape() {
  const b = new Vinyl();
  lathe(b, '#8fe4ff', [[.24, 0], [.2, .12], [.27, .24], [.2, .4], [.3, .55], [.24, .7], [.34, .82], [.6, .93], [.75, .9], [.62, 1], [.3, 1.04], [0, 1.05]], 0, 0, 0, 0, 14);
  lathe(b, '#ffffff', [[.1, 0], [.09, .3], [.13, .6], [.1, .86], [.26, .99], [0, 1.02]], 0, 0, 0, 0, 10);
  for (let i = 0; i < 7; i++) { const a = i * .9; b.egg('#e6fbff', Math.cos(a) * .6, .9 - (i % 3) * .05, Math.sin(a) * .6, .17, .05, .17, 0, 0, 8); }
  return b;
}
export function water(root, n) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .52, depthWrite: false });
  const o = waterShape().mesh(mat), m = new THREE.InstancedMesh(o.geometry, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 4; m.visible = false;
  for (let i = 0; i < n; i++) m.setMatrixAt(i, NONE);
  root.add(m);
  return {
    mesh: m,
    set(i, M) { m.setMatrixAt(i, M || NONE); m.instanceMatrix.needsUpdate = true; },
    drop() { m.removeFromParent(); m.geometry.dispose(); mat.dispose(); m.dispose(); },
  };
}
export const material = () => toon();
