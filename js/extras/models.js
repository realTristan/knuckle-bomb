// Everything here that is made of meshes: pets, what you arrive in, what a jetpack leaves behind.
import * as THREE from 'three';
import { toon } from '../toon.js';
import { paint } from '../rules.js';
import { G } from '../core.js';

const INK = '#1c1230', WHITE = '#fff6e6';
export const ball = (r, x = 1, y = 1, z = 1, d = 18) => new THREE.SphereGeometry(r, d, Math.round(d * .7)).scale(x, y, z);
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 10);
const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const torus = (r, t, n = 18, arc) => new THREE.TorusGeometry(r, t, 7, n, arc);
// a box with its edges taken off
export function slab(w, h, d, r = .08) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2 + r / 2); s.lineTo(x, -h / 2 + r / 2); s.lineTo(w / 2 - r / 2, -y); s.lineTo(w / 2 - r / 2, y); s.lineTo(x, h / 2 - r / 2);
  s.lineTo(-x, h / 2 - r / 2); s.lineTo(-w / 2 + r / 2, y); s.lineTo(-w / 2 + r / 2, -y);
  return new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - r), bevelEnabled: true, bevelSize: r / 2, bevelThickness: r / 2, bevelSegments: 1 }).translate(0, 0, -(d - r) / 2);
}
export function star(R, r, d, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, k = i & 1 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 1 }).translate(0, 0, -d / 2);
}
let mat;
export const skin = () => mat ||= toon();
// one mesh with its outline from [geometry, colour, x, y, z] parts. gloss makes it shine
const made = new Map();
export function part(id, parts, gloss) {
  let g = made.get(id);
  if (!g) {
    // a sixth value of 1: no ink round it. Small things lying on bigger ones (pupils, a mouth) turn into black smears with it
    const list = parts();
    if (list.some(q => q[5])) {
      const lined = list.filter(q => !q[5]).map(([g, ...q]) => [g.clone(), ...q]);
      g = { geo: paint(list).geo, ink: paint(lined).ink };
    } else g = paint(list);
    if (gloss) for (const o of [g.geo]) { const a = o.attributes.aM; for (let i = 0; i < a.count; i++) a.setX(i, gloss); }
    made.set(id, g);
  }
  const m = new THREE.Mesh(g.geo, skin());
  m.add(new THREE.Mesh(g.ink, G.assets.INK));
  return m;
}
const group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
const eyes = (x, y, z, r = .085) => [-1, 1].flatMap(i => [[ball(r, 1, 1.1, .7, 16), WHITE, i * x, y, z], [ball(r * .55, 1, 1.1, .5, 14), INK, i * x, y, z + r * .55, 1],
  [ball(r * .18, 1, 1, .6, 8), '#ffffff', i * x + r * .2, y + r * .24, z + r * .86, 1]]);

// ---------- pets, about .8 tall, feet at 0, looking along +z ----------
export function duckParts(s = 1) {
  return [[ball(.3, 1, .82, 1.15), '#ffd21f', 0, .33, -.04], [ball(.22), '#ffd21f', 0, .66, .16],
    [cone(.1, .2).rotateX(Math.PI / 2).scale(1.2, .55, 1), '#ff8a1e', 0, .63, .42], [ball(.07, 1.2, .5, 1), '#e86a10', 0, .575, .37, 1],
    [cone(.11, .22).rotateX(-1), '#ffd21f', 0, .45, -.38], [cone(.045, .14).rotateX(-.4), '#ffb01f', 0, .89, .12],
    ...[-1, 1].flatMap(i => [[ball(.17, .35, .7, 1.1).rotateX(.3), '#ffb91f', i * .29, .36, -.07], [ball(.09, 1.1, .35, 1.5), '#ff8a1e', i * .13, .045, .08]]),
    ...eyes(.1, .72, .33, .06)].map(([g, c, x, y, z]) => [g.scale(s, s, s), c, x * s, y * s, z * s]);
}
const PETS = [null,
  () => group(part('duck', () => duckParts())),
  () => group(part('bot', () => [[slab(.46, .38, .36, .1), '#2fb7c6', 0, .42, 0], [slab(.5, .34, .4, .12), '#cfd8ee', 0, .81, 0], [slab(.36, .2, .05, .05), INK, 0, .81, .2], [cyl(.12, .12, .08, 14), '#3a2f5c', 0, .63, 0],
    ...[-1, 1].flatMap(i => [[ball(.055, 1, 1.3, .4, 10), '#7cf08a', i * .09, .82, .235, 1], [cyl(.115, .115, .09, 18).rotateZ(Math.PI / 2), '#3a2f5c', i * .15, .12, 0], [cyl(.05, .05, .11, 12).rotateZ(Math.PI / 2), '#ffcb1f', i * .155, .12, 0, 1],
      [cap(.055, .18).rotateZ(i * .5), '#8a94b8', i * .33, .42, .03], [ball(.075), '#ffcb1f', i * .26, .53, .02], [cyl(.05, .05, .08, 12).rotateZ(Math.PI / 2), '#ffcb1f', i * .27, .83, 0]]),
    [cyl(.018, .018, .16, 8), '#8a94b8', 0, 1.05, 0], [ball(.065), '#ff3d5f', 0, 1.15, 0], [slab(.18, .1, .05, .03), '#ffcb1f', 0, .44, .19]], .5)),
  () => group(part('blob', () => [[new THREE.LatheGeometry([[0, 0], [.3, .01], [.41, .12], [.38, .33], [.25, .54], [.1, .68], [0, .71]].map(([x, y]) => new THREE.Vector2(x, y)), 28), '#8dff3a', 0, 0, 0],
    ...eyes(.13, .4, .31), [torus(.085, .024, 14, Math.PI).rotateZ(Math.PI), '#1f5a0c', 0, .28, .395, 1], [cyl(.02, .025, .14, 6), '#2fa34a', 0, .74, 0], [ball(.1, 1.3, .35, .7).rotateZ(.4), '#35d85a', .1, .82, 0], [ball(.08, 1.2, .3, .7).rotateZ(-.5), '#35d85a', -.08, .8, 0]], .9)),
  () => {
    const body = part('bat', () => [[ball(.25, 1, 1.05, .9), '#6a3de0', 0, .4, 0], [ball(.14, 1, 1.1, .6), '#a98bff', 0, .34, .17],
      ...[-1, 1].flatMap(i => [[cone(.1, .28, 6).rotateZ(-i * .35), '#6a3de0', i * .16, .7, 0], [cone(.05, .17, 6).rotateZ(-i * .35).scale(1, 1, .5), '#ff8ac0', i * .155, .68, .07, 1], [cone(.03, .11, 8).rotateX(Math.PI), WHITE, i * .055, .3, .245, 1], [ball(.05, 1, .8, 1.4), '#46289c', i * .1, .14, .05]]),
      ...eyes(.1, .47, .2, .075)]);
    // a wing hangs on its shoulder, three points along the bottom
    const wing = i => {
      const w = part('wing' + i, () => {
        const s = new THREE.Shape();
        [[0, .1], [.25, .27], [.62, .2], [.5, .04], [.44, -.08], [.34, .02], [.24, -.14], [.14, -.01], [0, -.12]].forEach(([x, y], n) => s[n ? 'lineTo' : 'moveTo'](x * i, y));
        return [[new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), '#46289c', 0, 0, -.015]];
      });
      w.position.set(i * .2, .42, -.03); w.name = 'wing' + i;
      return w;
    };
    return group(body, wing(1), wing(-1));
  },
  () => group(part('crab', () => {
    // the shell: whorls, each smaller and further up and back than the last, with a band where they meet
    const lean = -.62, whorl = [[.29, 0, .43, -.17], [.2, .01, .64, -.3], [.13, .02, .79, -.4]];
    return [...whorl.flatMap(([r, x, y, z], n) => [[ball(r, 1, .86, 1, 22).rotateX(lean), '#c9a06a', x, y, z], [torus(r * .93, r * .16, 26).rotateX(Math.PI / 2 + lean), '#f0d49c', x, y + r * .22, z - r * .16, 1]]),
      [cone(.075, .17, 14).rotateX(lean), '#a87c48', .025, .9, -.48],
      [ball(.22, 1.1, .7, .9), '#ff6a3a', 0, .24, .16],
      ...[-1, 1].flatMap(i => [[cyl(.032, .04, .24, 10).rotateZ(-i * .25), '#ff6a3a', i * .1, .45, .27], [ball(.082, 1, 1, 1, 16), WHITE, i * .135, .58, .28], [ball(.046, 1, 1.1, .6, 12), INK, i * .135, .58, .35, 1], [ball(.015), '#ffffff', i * .135 + .016, .6, .38, 1],
        // a claw: an arm, a palm and two blunt fingers with a gap between them
        [cap(.05, .1).rotateZ(i * 1.2).rotateY(-i * .5), '#e85a2c', i * .24, .2, .22], [ball(.12, 1, .85, 1.05), '#f0452a', i * .37, .23, .32], [cap(.048, .1).rotateX(1.05).rotateY(-i * .85), '#f0452a', i * .3, .34, .44], [cap(.037, .08).rotateX(1.85).rotateY(-i * .85), '#c8331c', i * .3, .13, .44],
        ...[0, 1].map(k => [cap(.04, .2).rotateZ(i * .9), '#e85a2c', i * (.28 + k * .03), .11, .07 - k * .19])])];
  })),
  () => group(part('dog', () => {
    const c = '#ff3d8a', seg = (r, len, x, y, z, rx = 0, rz = 0) => [cap(r, len).rotateX(rx).rotateZ(rz), c, x, y, z];
    return [seg(.125, .26, 0, .38, -.06, Math.PI / 2), seg(.11, .16, 0, .55, .22, .35), seg(.125, .06, 0, .76, .29, Math.PI / 2), seg(.085, .14, 0, .73, .5, Math.PI / 2), [ball(.045), INK, 0, .74, .66],
      ...[-1, 1].flatMap(i => [seg(.07, .2, i * .12, .92, .25, -.25, -i * .35), seg(.08, .16, i * .15, .15, .17, .1, i * .2), seg(.08, .16, i * .15, .15, -.3, -.1, i * .2), [ball(.042, 1, 1.3, .6, 12), INK, i * .095, .805, .42, 1], [ball(.014), '#ffffff', i * .095 + .012, .828, .447, 1]]),
      seg(.06, .2, 0, .55, -.38, -.5), [ball(.08), c, 0, .7, -.47], [ball(.05), c, 0, .38, -.34]];
  }, 1)),
];
export const pet = i => PETS[i]();

// ---------- what you arrive in. Each returns a group with the parts that move by name ----------
const named = (o, name, x = 0, y = 0, z = 0) => { o.name = name; o.position.set(x, y, z); return o; };
const plank = '#d8943f', dark = '#9a5c24';
const side = () => [[slab(1.9, 3, .14), plank, 0, 1.5, 0], ...[.18, 2.82].map(y => [slab(2, .3, .22), dark, 0, y, .02]), ...[-.86, .86].map(x => [slab(.28, 2.9, .2), dark, x, 1.5, .01]),
  [slab(.24, 2.9, .17).rotateZ(-.54), dark, 0, 1.5, .02], ...[-.86, .86].flatMap(x => [.18, 2.82].map(y => [ball(.06, 1, 1, .6, 8), '#d7def2', x, y, .15]))];
// a line from one place to another
function line(a, b, r) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
// the big banana: how far its middle leans to the side at height y, how fat it is there, where a strip hinges
const bend = y => .17 * (y - 1.9) ** 2 - .25, FOOT = .42;
const FAT = [[0, .17], [.22, .36], [.7, .74], [1.5, .93], [2.3, .9], [3, .66], [3.6, .36], [4, .15]];
// one strip, yellow outside with darker edges like the real one, pale inside, brown at the foot
function peel(i) {
  const turn = i * Math.PI / 2, OUT = ['#d99a0c', '#ffcb1f', '#ffcb1f', '#ffe35a', '#ffe35a', '#ffcb1f', '#ffcb1f', '#d99a0c'], parts = [];
  // a: round the banana from -45 to 45 degrees of this strip, the corners a little proud
  const point = (a, [y, r], less) => {
    const k = (r - less) * (1 - .08 * Math.cos(4 * a)), x = Math.sin(a + turn) * k + bend(y), z = Math.cos(a + turn) * k;
    return [x * Math.cos(turn) - z * Math.sin(turn), y, x * Math.sin(turn) + z * Math.cos(turn) - FOOT];
  };
  const band = (a0, a1, from, to, less, colour) => {
    const P = [], ix = [], n = to - from + 1;
    for (const a of [a0, a1]) for (let k = from; k <= to; k++) P.push(...point(a, FAT[k], less));
    for (let k = 0; k < n - 1; k++) less ? ix.push(k, k + 1, k + n, k + 1, k + n + 1, k + n) : ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    parts.push([g, colour]);
  };
  for (let s = 0; s < 8; s++) {
    const a0 = -Math.PI / 4 + s * Math.PI / 16, a1 = a0 + Math.PI / 16;
    band(a0, a1, 0, 1, 0, '#6b4320'); band(a0, a1, 1, FAT.length - 1, 0, OUT[s]); band(a0, a1, 0, FAT.length - 1, .07, '#fff0b8');
  }
  const wall = (P, colour) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); parts.push([g, colour]); };
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...c, ...b, ...d], last = FAT.length - 1;
  for (const [a, flip] of [[-Math.PI / 4, false], [Math.PI / 4, true]]) {
    const P = [];
    for (let k = 0; k < last; k++) {
      const o0 = point(a, FAT[k], 0), o1 = point(a, FAT[k + 1], 0), i0 = point(a, FAT[k], .07), i1 = point(a, FAT[k + 1], .07);
      P.push(...(flip ? quad(o0, i0, o1, i1) : quad(o0, o1, i0, i1)));
    }
    wall(P, '#e8c25a');
  }
  for (let s = 0; s < 8; s++) {
    const a0 = -Math.PI / 4 + s * Math.PI / 16, a1 = a0 + Math.PI / 16;
    wall(quad(point(a0, FAT[last], 0), point(a1, FAT[last], 0), point(a0, FAT[last], .07), point(a1, FAT[last], .07)), '#d99a0c');
  }
  return parts;
}
const ENTRIES = [null,
  () => group(named(part('piano', () => [[slab(2.5, 1.5, 1.1, .2), '#2a2140', 0, 1.25, 0], [slab(2.6, .18, 1.25, .08), '#473a6c', 0, 2.08, .02], [slab(2.3, .2, .5, .06), '#473a6c', 0, 1.15, .72], [slab(2.1, .07, .34, .02), WHITE, 0, 1.28, .77],
    ...[-.84, -.6, -.24, 0, .24, .6, .84].map(x => [slab(.11, .08, .22, .02), INK, x, 1.33, .7]), ...[-1.05, 1.05].flatMap(x => [[cyl(.14, .09, .55), '#2a2140', x, .3, .35], [ball(.12), '#ffcb1f', x, .07, .35], [cyl(.14, .09, .55), '#2a2140', x, .3, -.35], [ball(.12), '#ffcb1f', x, .07, -.35]]),
    [slab(.6, .3, .05, .04), '#ffcb1f', 0, 1.7, .57]], .6), 'all')),
  () => group(...[0, 1, 2, 3].map(i => {
    const hinge = new THREE.Group(), s = part('crate', side);
    hinge.add(named(group(s), 'flap', 0, 0, 1)); hinge.rotation.y = i * Math.PI / 2;
    return named(hinge, 'w' + i);
  }), named(part('lid', () => [[slab(2.25, .2, 2.25, .08), plank, 0, 0, 0], [slab(2.3, .14, .34), dark, 0, .11, 0], [slab(.34, .15, 2.3), dark, 0, .12, 0]]), 'lid', 0, 3.05)),
  () => group(named(part('chute', () => {
    const gore = (i, c) => [new THREE.SphereGeometry(1.9, 5, 10, i * Math.PI / 4, Math.PI / 4, 0, 1.15).scale(1, .75, 1), c, 0, 0, 0];
    return [...[0, 1, 2, 3, 4, 5, 6, 7].map(i => gore(i, i & 1 ? WHITE : '#ff3d5f')), [ball(.14), '#ffcb1f', 0, 1.43, 0],
      // it is also seen from underneath
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const [g, c] = gore(i, i & 1 ? '#d9cbb8' : '#c4203c'); g.scale(-.97, .97, .97); return [g, c, 0, 0, 0]; }),
      // the lines run from the rim down to one knot
      ...[0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return [line([Math.cos(a) * 1.72, .58, Math.sin(a) * 1.72], [0, -1.1, 0], .022), INK, 0, 0, 0]; }), [ball(.11), '#ffcb1f', 0, -1.1, 0]];
  }), 'chute', 0, 4.4)),
  () => {
    const leaf = part('leaf', () => [[slab(1.6, 3.1, .16), '#ff8a1e', .8, 1.55, 0], ...[.75, 2.15].map(y => [slab(1.15, 1, .24, .06), '#ffab3a', .8, y, 0]), [ball(.13), '#ffcb1f', 1.36, 1.45, .17], [ball(.13), '#ffcb1f', 1.36, 1.45, -.17]]);
    return group(part('frame', () => [...[-1, 1].map(i => [slab(.36, 3.4, .42, .1), '#7c3df0', i * 1.02, 1.7, 0]), [slab(2.6, .4, .46, .12), '#7c3df0', 0, 3.45, 0], [star(.3, .14, .12), '#ffcb1f', 0, 3.95, 0], [slab(2.4, .1, .7, .03), '#4d3a86', 0, .05, 0]]), named(leaf, 'leaf', -.8, .05));
  },
  () => {
    const r = part('rocket', () => [[new THREE.LatheGeometry([[0, 0], [.45, .02], [.68, .5], [.72, 1.4], [.62, 2.1], [.4, 2.65], [0, 3.1]].map(([x, y]) => new THREE.Vector2(x, y)), 20), WHITE, 0, .4, 0],
      [cone(.42, .75, 20), '#ff3d5f', 0, 3.22, 0], [torus(.34, .09), '#ffcb1f', 0, 1.9, .65], [ball(.3, 1, 1, .4), '#4be1ff', 0, 1.9, .65], [torus(.66, .08, 20).rotateX(Math.PI / 2), '#ff3d5f', 0, .85, 0], [cyl(.34, .46, .3), '#6a6488', 0, .32, 0],
      ...[0, 1, 2].map(i => { const a = i * 2.094 + 1.05; return [slab(.14, .9, .6, .08).rotateX(.25).rotateY(a), '#ff3d5f', Math.sin(a) * .8, .55, Math.cos(a) * .8]; })], .5);
    const f = part('fire', () => [[cone(.36, 1.2, 12).rotateX(Math.PI), '#ff6a1e', 0, -.6, 0], [cone(.22, .75, 10).rotateX(Math.PI), '#ffcb1f', 0, -.36, .02]]);
    return group(named(group(r, named(f, 'fire', 0, .25)), 'all'));
  },
  // a banana as high as a door. Its skin comes down in four strips
  () => group(...[0, 1, 2, 3].map(i => {
    const hinge = new THREE.Group(), flap = part('peel' + i, () => peel(i));
    hinge.rotation.y = i * Math.PI / 2;
    const at = new THREE.Group();
    at.position.z = FOOT; at.add(named(flap, 'flap')); hinge.add(at);
    return named(hinge, 'w' + i);
  }), named(part('stalk', () => [[cyl(.11, .17, .34, 8), '#8f9a2a', 0, .1, 0], [cyl(.13, .11, .22, 8).rotateZ(-.25), '#6b4320', .03, .36, 0]]), 'lid', bend(4), 4)),
];
export const entry = i => ENTRIES[i]();
// what a picture of one is taken of
export function exModel(kind, i) {
  if (kind == 'pet') return pet(i);
  const o = entry(i);
  if (i == 3) o.getObjectByName('chute').position.y = 0;
  if (i == 4) o.getObjectByName('leaf').rotation.y = -.9;
  if (i == 6) for (let n = 0; n < 2; n++) o.getObjectByName('w' + n).getObjectByName('flap').rotation.x = .6;
  if (i == 2) o.getObjectByName('lid').rotation.set(.25, 0, .15);
  return o;
}
