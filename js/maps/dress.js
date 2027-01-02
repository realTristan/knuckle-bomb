// Little things on the big plain walls and under the ceilings: posters, lamps, plants, life rings. Each kind is one
// drawn shape, instanced. Nothing here is solid, and each piece goes when the blocks behind it go.
// dress(m, ['banana', 'lamp'], o) as the last thing a map does. o: max pieces, gap in metres between two,
// skip: names of plans that are not walls, ceil: metres between two ceiling lights (0 none)
import * as THREE from 'three';
import { V } from '../core.js';
import { Vinyl } from '../world/soft.js';
import { blockAt, cellAt, crowd, N, HALF, TALL, STATIC, INK, YEL, CREAM, PINK, CYAN, mats, hash } from '../world/build.js';

const STEEL = '#c3cbe0', DARK = '#3b2b66', RED = '#e8333f', LEAF = ['#2f9e57', '#47bd6a', '#237a47'];
const soft = (b, c, w, h, d, x, y, z, ink = .035, rz = 0) => b.cushion(c, w, h, d, x, y, z, { r: .06, puff: .015, ink, seg: 3, rz });
const frame = (b, paper, edge = CREAM) => { soft(b, edge, 1.5, 1.8, .08, 0, 0, .04); soft(b, paper, 1.3, 1.6, .05, 0, 0, .08, .015); for (const x of [-.64, .64]) for (const y of [-.79, .79]) b.egg(INK, x, y, .09, .035, .035, .02, 0, 0, 6); };
const star = (b, c, R, y, z) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.cyl(c, .005, R * .28, R * (i % 2 ? .7 : 1), Math.sin(a) * R * .45, y + Math.cos(a) * R * .45, z, .018, 5, [0, 0, -a]); } b.egg(c, 0, y, z, R * .4, R * .4, .05, .018, 0, 10); };

// drawn with the wall at z = 0 and the piece standing out towards +z, round the middle of it. b: lit, g: glows
const SHAPES = {
  // a banana for sale
  banana(b) {
    frame(b, '#7c3df0');
    b.bend(['#8d5a3a', YEL, YEL, YEL, YEL, '#8d5a3a'], [[-.42, .42, .15, .035], [-.34, .12, .15, .13], [-.08, -.1, .15, .17], [.24, -.08, .15, .15], [.44, .14, .15, .08], [.5, .3, .15, .03]], 8, .022);
    soft(b, PINK, .9, .2, .04, 0, -.55, .12, .015);
    for (const x of [-.25, 0, .25]) b.egg(CREAM, x, -.55, .16, .07, .05, .02, 0, 0, 8);
  },
  // a wanted monke
  wanted(b) {
    frame(b, '#f2d797', '#a8623a');
    for (const s of [-1, 1]) { b.egg('#8a5638', s * .38, .18, .1, .15, .15, .05, .025); b.egg('#f0b98a', s * .39, .18, .14, .08, .08, .03, 0); }
    b.egg('#8a5638', 0, .14, .11, .38, .38, .08, .025);
    b.egg('#f0b98a', 0, .02, .16, .28, .24, .06, .018);
    for (const s of [-1, 1]) { b.egg(CREAM, s * .11, .18, .2, .075, .09, .03, .015, 0, 10); b.egg(INK, s * .1, .17, .23, .035, .045, .02, 0, 0, 8); soft(b, INK, .2, .05, .04, s * .13, .31, .22, 0, -s * .3); }
    soft(b, INK, .24, .045, .03, 0, -.09, .22, 0, .12);
    soft(b, RED, 1, .18, .04, 0, -.48, .12, .015); soft(b, INK, .6, .07, .03, 0, -.69, .11, 0);
    soft(b, INK, .8, .1, .03, 0, .66, .11, 0);
  },
  // something went off
  boom(b) {
    frame(b, '#1fb8d8');
    star(b, RED, .62, .1, .11); star(b, YEL, .38, .1, .15);
    b.egg(INK, 0, .08, .21, .15, .15, .05, 0); b.tube(INK, .025, [.08, .2, .22], [.2, .34, .22], 0, 5); b.egg(CREAM, -.05, .13, .26, .04, .05, .02, 0, 0, 6);
    soft(b, CREAM, .85, .16, .04, 0, -.56, .12, .015);
  },
  flowers(b) {
    soft(b, '#c8622f', 1.5, .32, .34, 0, -.55, .18); soft(b, '#e0864a', 1.58, .09, .4, 0, -.37, .19, .025);
    for (let i = 0; i < 9; i++) { const x = -.64 + i * .16, y = -.28 + Math.sin(i * 2.3) * .07; b.egg(LEAF[i % 3], x, y, .2 + Math.sin(i * 5) * .07, .15, .13, .13, .025, 0, 8); if (i % 2) { const c = [PINK, YEL, CYAN, '#ff8a1e'][i >> 1 & 3]; b.egg(c, x, y + .17, .3, .085, .085, .06, .018, 0, 8); b.egg(CREAM, x, y + .17, .36, .03, .03, .02, 0, 0, 6); } }
    for (const x of [-.5, .15, .6]) b.bend(LEAF[0], [[x, -.38, .34, .025], [x + .07, -.62, .4, .02], [x + .02, -.85, .38, .012]], 5, .012);
  },
  vine(b) {
    for (const [x, top, len, k] of [[-.55, .95, 1.7, 0], [-.1, .9, 1.1, 2], [.3, .98, 1.9, 4], [.66, .85, .9, 1]]) {
      const at = t => [x + Math.sin(t * 7 + k) * .1, top - t * len, .07];
      b.bend('#2f7a45', [0, .33, .66, 1].map(t => [...at(t), .035 - t * .022]), 5, .014);
      for (let i = 1; i < 7; i++) { const t = i / 7, [u, v] = at(t), s = i % 2 ? 1 : -1; b.egg(LEAF[(i + k) % 3], u + s * .11, v, .1, .13, .075, .035, .018, s * .3, 8); }
      if (k % 2 == 0) { const [u, v] = at(1); b.egg(PINK, u, v, .11, .08, .08, .05, .018, 0, 8); b.egg(YEL, u, v, .16, .03, .03, .02, 0, 0, 6); }
    }
    b.tube('#6f4a34', .07, [-.75, .98, .06], [.75, .94, .06], .025, 7);
  },
  // an old stone face with gold in it
  mask(b, g) {
    soft(b, '#9a8c6c', 1.15, 1.35, .16, 0, 0, .08, .045);
    soft(b, '#c6b78f', 1.3, .24, .28, 0, .42, .14, .035);
    for (let i = -2; i < 3; i++) soft(b, i % 2 ? '#2fb58f' : '#c8452f', .2, .42 - Math.abs(i) * .08, .12, i * .22, .73 - Math.abs(i) * .05, .1, .025);
    for (const s of [-1, 1]) { b.egg(INK, s * .26, .14, .17, .17, .14, .04, .018); g.egg('#ffb02e', s * .26, .13, .21, .075, .065, .03, 0, 0, 10); b.egg(YEL, s * .64, -.05, .1, .12, .2, .08, .03); }
    soft(b, '#c6b78f', .22, .42, .22, 0, -.06, .2, .025);
    soft(b, INK, .66, .22, .06, 0, -.44, .17, 0);
    for (const x of [-.22, 0, .22]) soft(b, CREAM, .13, .13, .06, x, -.4, .2, .012);
  },
  ring(b) {
    const m = b.at(0, 0, .16, Math.PI / 2);
    for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(.58, .17, 8, 8, Math.PI / 2).rotateZ(i * Math.PI / 2 + .39).rotateX(-Math.PI / 2), i % 2 ? CREAM : '#ff5a3c', m, .035);
    b.tube(STEEL, .05, [0, .82, .04], [0, .74, .18], .018, 6);
    b.bend('#d9a866', [[-.5, .3, .18, .025], [-.72, -.2, .16, .025], [-.45, -.72, .14, .025], [0, -.9, .12, .025], [.45, -.72, .14, .025], [.72, -.2, .16, .025], [.5, .3, .18, .025]], 5, .012);
  },
  hazard(b) {
    soft(b, YEL, 1.3, 1.1, .1, 0, 0, .05, .045);
    for (const y of [-.42, .42]) { soft(b, INK, 1.2, .16, .03, 0, y, .11, 0); for (let i = -2; i < 3; i++) soft(b, YEL, .1, .2, .03, i * .25, y, .12, 0, -.6); }
    b.egg(INK, 0, .05, .11, .22, .2, .03, 0); soft(b, INK, .24, .14, .04, 0, -.14, .11, 0);
    for (const s of [-1, 1]) b.egg(YEL, s * .08, .06, .14, .06, .06, .02, 0, 0, 8);
  },
  // a box with a screen and a few pipes
  panel(b, g) {
    soft(b, '#8a93b8', 1.1, 1.2, .18, 0, .05, .09, .04);
    soft(b, INK, .8, .46, .04, 0, .3, .19, 0);
    for (let i = 0; i < 5; i++) g.cushion(i % 2 ? '#7dffb0' : CYAN, .09, .1 + (i * 7 % 5) * .06, .02, -.26 + i * .13, .18 + (i * 7 % 5) * .03, .22, { r: .02, puff: 0, ink: 0, seg: 1 });
    for (let i = 0; i < 3; i++) b.egg([RED, YEL, '#35c46a'][i], -.3 + i * .3, -.22, .2, .09, .09, .06, .025, 0, 10);
    for (const x of [-.4, .4]) b.bend('#23a99b', [[x, -.5, .14, .07], [x, -.82, .14, .07], [x * 1.6, -.9, .08, .07]], 7, .022);
  },
  // under a ceiling, hanging down from y = 0
  light(b, g) {
    soft(b, '#5d5480', 2.2, .14, .9, 0, -.07, 0, .04);
    g.cushion('#fff6d0', 1.9, .08, .62, 0, -.16, 0, { r: .03, puff: .01, ink: 0, seg: 3 });
    for (const x of [-.65, 0, .65]) soft(b, '#5d5480', .05, .04, .66, x, -.21, 0, 0);
  },
};

// the sculpted ones (js/things.js): name, size and how far out of the wall
const THINGS = { lamp: ['common_bulkhead', 1.2, .22] };

const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];
// every place on a wall where a piece fits, from what the plans and the solid cells say
function walls(m, skip) {
  const full = new Map(), taken = new Set();
  for (const p of m.plans) for (const [k, q] of p.cells) { taken.add(k); if (!skip.includes(p.name) && q.a == 1 && !q.bx && !q.bz && !q.glass) full.set(k, q); else full.delete(k); }
  const fixed = (x, y, z) => x >= -HALF && x < HALF && z >= -HALF && z < HALF && y < TALL && m.grid[cellAt(x + HALF, y, z + HALF)] == STATIC;
  const solid = (x, y, z) => full.has(x + ',' + y + ',' + z), empty = (x, y, z) => !taken.has(x + ',' + y + ',' + z) && !fixed(x, y, z);
  const out = [];
  for (const q of full.values()) {
    const y = q.y - 1, { x, z } = q;                               // the floor it is seen from
    if (y < 0) continue;
    for (const [dx, dz] of FACES) {
      const X = x + dx, Z = z + dz, tx = dz, tz = -dx;
      if (Math.abs(X + .5) > m.bx - 1 || Math.abs(Z + .5) > m.bz - 1 || m.deep && y + 1 < m.deep) continue;
      if (y && !solid(X, y - 1, Z)) continue;                     // somebody can stand in front of it
      let ok = true;
      for (let u = -1; u < 2 && ok; u++) for (let h = 0; h < 3; h++) {
        if (h && !solid(x + tx * u, y + h, z + tz * u) || !empty(X + tx * u, y + h, Z + tz * u)) { ok = false; break; }
      }
      if (ok) out.push({ x: x + .5 + dx * .5, y: y + 1.9, z: z + .5 + dz * .5, ry: Math.atan2(dx, dz), hold: [-1, 0, 1].map(u => [x + tx * u, y + 1, z + tz * u]) });
    }
  }
  return out;
}
function ceilings(m, step) {
  const all = new Map();
  for (const p of m.plans) for (const [k, q] of p.cells) all.set(k, q);
  const out = [];
  for (const q of all.values()) {
    const { x, y, z } = q;
    if (y < 4 || q.glass || q.a != 1 || q.bx || q.bz || (x + 600) % step || (z + 600) % step || Math.abs(x) > m.bx - 2 || Math.abs(z) > m.bz - 2) continue;
    let ok = true;
    for (let u = -1; u < 2 && ok; u++) for (const h of [1, 2]) if (all.has((x + u) + ',' + (y - h) + ',' + z)) { ok = false; break; }
    if (ok && [-1, 1].every(u => all.has((x + u) + ',' + y + ',' + z))) out.push({ x: x + .5, y, z: z + .5, ry: 0, hold: [[x, y, z]] });
  }
  return out;
}

export function dress(m, kinds, { max = 30, gap = 8, skip = [], ceil = 0 } = {}) {
  const near = p => Math.min(...m.spawns.map(s => Math.hypot(s.x - p.x, s.y + 2 - p.y, s.z - p.z)));
  const signed = p => m.labels.some(l => !l.flat && Math.hypot(l.x - p.x, l.z - p.z) < l.w / 2 + 1.2 && Math.abs(l.y - p.y) < l.w / 8 + 1.4);
  // what is near where people start comes first
  const list = walls(m, skip).filter(p => !signed(p)).map((p, i) => [near(p) + hash(71, i) * 7, p]).sort((a, b) => a[0] - b[0]);
  const got = [], sets = new Map();
  const put = (k, p) => { (sets.get(k) || sets.set(k, []).get(k)).push(p); };
  for (const [, p] of list) {
    if (got.length >= max) break;
    if (got.some(q => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < gap)) continue;
    put(kinds[got.length % kinds.length], p); got.push(p);
  }
  if (ceil) for (const p of ceilings(m, ceil)) put('light', p);
  const was = m.after;
  m.after = q => {
    was?.(q);
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    (m.own ||= []).push(glow);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V(), UP = V(0, 1, 0);
    for (const [kind, places] of sets) {
      const b = new Vinyl(), g = new Vinyl(), [name, size = 1, out = 0] = THINGS[kind] || [], parts = [];
      if (name) {
        const o = crowd(name, places.map(p => [0, 0, 0]));
        parts.push(o, ...o.children);
        for (const t of parts) { t.frustumCulled = false; m.root.add(t); }
      } else SHAPES[kind](b, g);
      for (const [batch, mat] of [[b, mats.decor], [g, glow]]) {
        if (!batch.p.length) continue;
        const o = batch.mesh(mat);
        for (const [geo, mm] of [[o.geometry, mat], ...o.children.map(c => [c.geometry, mats.ink])]) {
          const t = new THREE.InstancedMesh(geo, mm, places.length);
          t.frustumCulled = false; parts.push(t); m.root.add(t);
        }
      }
      places.forEach((p, i) => {
        const show = k => { M.compose(P.set(p.x + Math.sin(p.ry) * out, p.y, p.z + Math.cos(p.ry) * out), Q.setFromAxisAngle(UP, p.ry), S.setScalar(k * size)); for (const t of parts) { t.setMatrixAt(i, M); t.instanceMatrix.needsUpdate = true; } };
        show(1);
        const hold = p.hold.map(h => blockAt(m, ...h)).filter(id => id >= 0);
        // the world shrinks and grows `obj` when the blocks in `hold` go and come back
        const scale = { x: 1, setScalar(k) { if (Math.abs(k - this.x) < .001) return; this.x = k; show(k < .02 ? 0 : k); } };
        if (hold.length) m.signs.push({ hold, on: true, want: true, still: 1, obj: { scale, visible: true, rotation: { y: 0 } } });
      });
    }
  };
  return m;
}
