// The mech, its attacks' warning marks and the helpers, as meshes. Built once per page (M) and reused.
// Careful: stop() takes it out of the kit layer before variants.ts disposes the layer.
import * as THREE from 'three';
import { paint } from '../../rules.ts';
import { toon, inkMat } from '../../toon.ts';
import { V } from '../../core.ts';
import { PI, M, setMState, C, PARTS, parts, FIRES, MINIS } from './state.ts';

// ---------- shapes ----------
// a block with bevelled edges
function bev(w, h, d, r = 0.16) {
  r = Math.min(r, w * 0.3, h * 0.3, d * 0.3);
  const s = new THREE.Shape(),
    x = w / 2 - r,
    y = h / 2 - r,
    c = r * 1.2;
  s.moveTo(-x + c, -y);
  s.lineTo(x - c, -y);
  s.lineTo(x, -y + c);
  s.lineTo(x, y - c);
  s.lineTo(x - c, y);
  s.lineTo(-x + c, y);
  s.lineTo(-x, y - c);
  s.lineTo(-x, -y + c);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: d - r * 2,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 1,
    curveSegments: 1,
  }).translate(0, 0, r - d / 2);
}
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 10) => new THREE.SphereGeometry(r, n, 8);
const cone = (r, h) => new THREE.ConeGeometry(r, h, 8);
const across = (g) => g.rotateZ(PI / 2);
const ahead = (g) => g.rotateX(PI / 2);
const hoop = (r, t) => new THREE.TorusGeometry(r, t, 8, 16);
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
function solid(parent, list, thin?) {
  const g = paint(list),
    o = new THREE.Mesh(g.geo, M.mat);
  o.castShadow = true;
  o.add(new THREE.Mesh(g.ink, thin ? M.thin : M.ink));
  parent.add(o);
  return o;
}
const flat = (geo, colour, op) => {
  const o = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity: op,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  o.visible = false;
  o.frustumCulled = false;
  return o;
};

// Makes all meshes the first time a fight starts on this page
export function build() {
  setMState({
    mat: toon(),
    ink: inkMat(0.09),
    thin: inkMat(0.045),
    root: new THREE.Group(),
    fx: new THREE.Group(),
    rings: [],
    marks: [],
    rockets: [],
    balls: [],
    minis: [],
    downs: [],
    fires: [],
  });
  const body = (M.body = group(M.root));
  solid(body, [
    [bev(3.5, 1.2, 2.2, 0.3), C.dark, 0, 5.2, 0],
    [bev(1.5, 1, 2.5, 0.25), C.yel, 0, 5, 0],
    [across(cyl(0.6, 0.6, 4)), C.light, 0, 5.1, 0],
  ]);
  for (const [name, s] of [
    ['legL', 1],
    ['legR', -1],
  ] as const) {
    const leg = (M[name] = group(body, s * 1.45, 5, 0));
    solid(leg, [
      [bev(1.3, 2.5, 1.45, 0.25), C.steel, 0, -1.25, 0],
      [bev(0.5, 1.6, 1.6, 0.15), C.orange, s * 0.5, -1.2, 0],
      [across(cyl(0.62, 0.62, 1.6)), C.dark, 0, -2.55, 0],
      [across(cyl(0.28, 0.28, 1.75)), C.yel, 0, -2.55, 0],
      [bev(1.55, 2.1, 1.65, 0.3), C.steel, 0, -3.65, 0],
      [cyl(0.16, 0.16, 1.9), C.light, s * 0.5, -3.4, -0.85],
      [bev(2.1, 0.85, 2.9, 0.3), C.dark, 0, -4.57, 0.35],
      [bev(0.75, 0.55, 0.8, 0.2), C.yel, -0.55, -4.66, 1.75],
      [bev(0.75, 0.55, 0.8, 0.2), C.yel, 0.55, -4.66, 1.75],
    ]);
  }
  const torso = (M.torso = group(body, 0, 5.6, 0));
  solid(torso, [
    [cyl(1.15, 1.35, 1.1, 12), C.dark, 0, 0.25, 0],
    [cyl(1.3, 1.3, 0.22, 12), C.yel, 0, 0.45, 0],
    [bev(4.6, 3.1, 2.7, 0.55), C.steel, 0, 2.35, 0],
    [bev(1.5, 2.4, 0.5, 0.18), C.light, -1.4, 2.35, 1.3],
    [bev(1.5, 2.4, 0.5, 0.18), C.light, 1.4, 2.35, 1.3],
    [bev(3.4, 0.55, 2.9, 0.2), C.orange, 0, 3.8, 0],
    [hoop(1.05, 0.24), C.dark, 0, 2.3, 1.42],
    [cyl(0.55, 0.55, 2.6), C.dark, -1, 2.4, -1.65],
    [cyl(0.55, 0.55, 2.6), C.dark, 1, 2.4, -1.65],
    [ball(0.55), C.pink, -1, 3.7, -1.65],
    [ball(0.55), C.pink, 1, 3.7, -1.65],
    [ball(0.85), C.dark, -2.6, 3.1, 0],
    [ball(0.85), C.dark, 2.6, 3.1, 0],
    [ball(0.16, 6), C.yel, -1.9, 3.3, 1.45],
    [ball(0.16, 6), C.yel, 1.9, 3.3, 1.45],
    [ball(0.16, 6), C.yel, -1.9, 1.35, 1.45],
    [ball(0.16, 6), C.yel, 1.9, 1.35, 1.45],
  ]);
  const head = (M.head = group(torso, 0, 4.25, 0));
  solid(head, [
    [cyl(0.6, 0.75, 0.5), C.dark, 0, 0.05, 0],
    [bev(2.5, 2, 2.2, 0.6), C.steel, 0, 1.15, 0],
    [bev(1.9, 1.45, 0.35, 0.15), C.skin, 0, 1.05, 1.1],
    [bev(1.7, 0.8, 0.8, 0.3), C.skin, 0, 0.6, 1.4],
    [bev(2.2, 0.4, 0.5, 0.15), C.dark, 0, 1.75, 1.15],
    [ball(0.1, 6), C.dark, -0.2, 0.75, 1.82],
    [ball(0.1, 6), C.dark, 0.2, 0.75, 1.82],
    [bev(1.1, 0.14, 0.1, 0.03), C.dark, 0, 0.4, 1.81],
    [across(cyl(0.62, 0.62, 0.4, 12)), C.orange, -1.4, 1.15, 0],
    [across(cyl(0.62, 0.62, 0.4, 12)), C.orange, 1.4, 1.15, 0],
    [across(cyl(0.3, 0.3, 0.55)), C.skin, -1.4, 1.15, 0],
    [across(cyl(0.3, 0.3, 0.55)), C.skin, 1.4, 1.15, 0],
    [cyl(0.07, 0.07, 1), C.light, 0.6, 2.55, -0.3],
    [ball(0.2, 8), C.red, 0.6, 3.05, -0.3],
    [bev(0.5, 0.5, 1.6, 0.2), C.yel, 0, 2.2, 0],
  ]);
  M.eyes = solid(
    head,
    [
      [ball(0.25, 8), C.red, -0.45, 1.35, 1.25],
      [ball(0.25, 8), C.red, 0.45, 1.35, 1.25],
    ],
    true,
  );
  for (const [name, s] of [
    ['armL', 1],
    ['armR', -1],
  ] as const) {
    const arm = (M[name] = group(torso, s * 3, 3.1, 0));
    solid(arm, [
      [ball(1.05, 12), C.orange, s * 0.1, 0.1, 0],
      [bev(0.6, 0.5, 1.9, 0.2), C.yel, s * 0.3, 1, 0],
      [bev(1, 2, 1.05, 0.25), C.steel, s * 0.2, -1.2, 0],
      [across(cyl(0.48, 0.48, 1.25)), C.dark, s * 0.2, -2.2, 0],
      [bev(1.35, 2, 1.4, 0.35), C.steel, s * 0.25, -3.25, 0],
      [cyl(0.8, 0.8, 0.35), C.yel, s * 0.25, -4.1, 0],
      [bev(1.55, 1.15, 1.55, 0.4), C.dark, s * 0.25, -4.75, 0],
      [bev(0.35, 0.6, 0.6, 0.12), C.light, s * 0.25 - 0.45, -5.35, 0.35],
      [bev(0.35, 0.6, 0.6, 0.12), C.light, s * 0.25, -5.4, 0.35],
      [bev(0.35, 0.6, 0.6, 0.12), C.light, s * 0.25 + 0.45, -5.35, 0.35],
    ]);
  }
  // the parts one shoots off
  PARTS.forEach((q, i) => {
    const o = group(M[q.on], ...q.at),
      s = q.at[0] > 0 ? 1 : -1;
    if (q.n == 'cannon') {
      solid(o, [
        [ahead(cyl(0.6, 0.7, 1.6, 12)), C.dark, 0, 0, -0.2],
        [ahead(cyl(0.42, 0.42, 1.5, 12)), C.light, 0, 0, 1],
        [ahead(cyl(0.58, 0.58, 0.35, 12)), C.yel, 0, 0, 1.65],
        [ahead(cyl(0.3, 0.3, 0.1, 10)), C.red, 0, 0, 1.86],
        [bev(0.5, 0.45, 1.2, 0.15), C.pink, 0, 0.65, -0.2],
        [bev(0.7, 0.7, 0.7, 0.2), C.steel, -s * 0.55, 0, -0.3],
      ]);
    } else if (q.n == 'rocket') {
      const l = [
        [bev(1.9, 1.35, 1.5, 0.3), C.pink, 0, 0, 0],
        [bev(2.05, 0.3, 1.6, 0.1), C.yel, 0, -0.55, 0],
        [bev(0.9, 0.7, 0.9, 0.2), C.dark, 0, -0.9, -0.1],
      ];
      for (let a = -1; a < 2; a++) {
        for (const b of [-0.28, 0.28]) {
          l.push(
            [ahead(cyl(0.22, 0.22, 0.3, 8)), C.dark, a * 0.55, b, 0.8],
            [ahead(cone(0.2, 0.5)), C.white, a * 0.55, b, 1.05],
          );
        }
      }
      solid(o, l);
    } else if (q.n == 'knee') {
      solid(o, [
        [bev(1.75, 1.6, 0.65, 0.28), C.yel, 0, 0, 0],
        [bev(1.1, 0.28, 0.2, 0.08), C.dark, 0, 0.2, 0.36],
        [bev(0.75, 0.28, 0.2, 0.08), C.dark, 0, -0.25, 0.36],
        [ball(0.15, 6), C.dark, -0.62, 0.55, 0.34],
        [ball(0.15, 6), C.dark, 0.62, 0.55, 0.34],
        [ball(0.15, 6), C.dark, -0.62, -0.55, 0.34],
        [ball(0.15, 6), C.dark, 0.62, -0.55, 0.34],
      ]);
    } else {
      solid(
        o,
        [
          [ball(0.85, 14), C.cyan, 0, 0, -0.1],
          [hoop(0.88, 0.13), C.white, 0, 0, 0.25],
          [ball(0.3, 8), C.white, 0.2, 0.2, 0.65],
        ],
        true,
      );
      // two shutters over it until the rest is off
      M.lids = [-1, 1].map((k) => {
        const lid = group(torso, k * 0.5, 2.3, 2.62);
        solid(
          lid,
          [
            [bev(1.02, 1.9, 0.3, 0.12), C.steel, 0, 0, 0],
            [bev(0.22, 1.4, 0.15, 0.05), C.yel, -k * 0.25, 0, 0.18],
          ],
          true,
        );
        return lid;
      });
    }
    parts[i] = { o, home: o.position.clone(), parent: o.parent, v: V(), w: V(), off: 0 };
  });
  // the things it does
  const ringGeo = new THREE.RingGeometry(0.9, 1, 56).rotateX(-PI / 2),
    discGeo = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
  for (let i = 0; i < 4; i++) {
    M.fx.add((M.rings[i] = flat(ringGeo, C.yel, 0.85)));
  }
  for (let i = 0; i < 16; i++) {
    const o = flat(ringGeo, C.red, 0.9),
      d = flat(discGeo, C.red, 0.28);
    o.add(d);
    d.visible = true;
    M.fx.add((M.marks[i] = o));
  }
  for (let i = 0; i < FIRES; i++) {
    M.fx.add((M.fires[i] = flat(discGeo, C.orange, 0.7)));
  }
  for (let i = 0; i < 12; i++) {
    const o = solid(
      M.fx,
      [
        [cyl(0.3, 0.3, 1.2), C.white, 0, 0.9, 0],
        [cone(0.3, 0.6).rotateX(PI), C.red, 0, 0, 0],
        [bev(1, 0.4, 0.12, 0.04), C.pink, 0, 1.4, 0],
        [bev(0.12, 0.4, 1, 0.04), C.pink, 0, 1.4, 0],
      ],
      true,
    );
    o.visible = false;
    M.rockets[i] = o;
  }
  for (let i = 0; i < 5; i++) {
    const o = solid(
      M.fx,
      [
        [ball(0.6, 8), C.orange, 0, 0, 0],
        [ball(0.4, 8), C.yel, 0.2, 0.15, 0.2],
      ],
      true,
    );
    o.visible = false;
    M.balls[i] = o;
  }
  const beam = ahead(cyl(1, 1, 1, 8)).translate(0, 0, 0.5);
  M.beam = flat(beam, C.red, 0.75);
  M.beamIn = flat(beam, C.white, 0.95);
  M.line = flat(new THREE.BoxGeometry(0.5, 0.04, 1).translate(0, 0, 0.5), C.red, 0.6);
  M.fx.add(M.beam, M.beamIn, M.line);
  // small helpers
  const g = paint([
    [bev(1.1, 0.95, 0.9, 0.22), C.steel, 0, 1.05, 0],
    [bev(0.75, 0.5, 0.2, 0.08), C.skin, 0, 1.1, 0.5],
    [ball(0.12, 6), C.red, -0.18, 1.22, 0.6],
    [ball(0.12, 6), C.red, 0.18, 1.22, 0.6],
    [across(cyl(0.28, 0.28, 0.18)), C.orange, -0.65, 1.15, 0],
    [across(cyl(0.28, 0.28, 0.18)), C.orange, 0.65, 1.15, 0],
    [cyl(0.04, 0.04, 0.45), C.light, 0, 1.7, 0],
    [ball(0.12, 6), C.yel, 0, 1.95, 0],
    [bev(0.32, 0.65, 0.4, 0.1), C.dark, -0.32, 0.32, 0],
    [bev(0.32, 0.65, 0.4, 0.1), C.dark, 0.32, 0.32, 0],
    [bev(0.25, 0.6, 0.25, 0.08), C.yel, -0.72, 0.7, 0.1],
    [bev(0.25, 0.6, 0.25, 0.08), C.yel, 0.72, 0.7, 0.1],
  ]);
  for (let i = 0; i < MINIS; i++) {
    const o = new THREE.Mesh(g.geo, M.mat);
    o.add(new THREE.Mesh(g.ink, M.thin));
    o.castShadow = true;
    o.visible = false;
    o.rotation.order = 'YXZ';
    M.fx.add(o);
    M.minis[i] = o;
  }
  // a ring with a cross where somebody fell
  const barX = new THREE.BoxGeometry(0.9, 0.05, 0.28),
    barZ = new THREE.BoxGeometry(0.28, 0.05, 0.9);
  for (let i = 0; i < 8; i++) {
    const o = flat(ringGeo, C.cyan, 0.9),
      a = flat(barX, C.cyan, 0.9),
      b = flat(barZ, C.cyan, 0.9);
    a.visible = b.visible = true;
    o.add(a, b);
    M.fx.add(o);
    M.downs[i] = o;
  }
}
