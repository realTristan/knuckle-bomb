// The people and things of the missions: the baron, his helpers, banana, crate, rings
import * as THREE from 'three';
import { toon, inkMat } from '../toon.js';
import { toy } from '../weapons/util.js';
import { G } from '../core.js';
import { fadeable } from '../monkes.js';
import { makeAnim } from '../anim.js';
import { paint } from '../rules.js';
import { slab, star } from '../extras/models.js';

const at = (g, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);
const ball = (r, x, y, z, sx, sy, sz) => at(new THREE.SphereGeometry(r, 16, 12), x, y, z, sx, sy, sz);

// parts in toon colours with an ink line around them
export function sculpt(parts, line = .045) {
  const geo = toy(parts), g = new THREE.Group(), body = new THREE.Mesh(geo, toon());
  body.castShadow = true;
  g.add(body, new THREE.Mesh(geo, inkMat(line)));
  return g;
}

// The people of the story are monkes like everybody else: [monke, outfit], places in CHARS and FITS of core.js
export const CAST = { hero: [0, 0], baron: [7, 4], nut: [4, 38], bolt: [2, 9] };
// looks along +z. act(dt, state) moves it, see js/anim.js. gold: a statue of it
export function monke(kind, gold) {
  const [char, fit] = CAST[kind], g = new THREE.Group(), body = G.assets.body(char, fit), anim = makeAnim(body), u = body.mat.userData.u;
  // painted like somebody who turned to gold, see js/skins/ends.js
  if (gold) { const c = new THREE.Color('#ffc21f'); fadeable(body.mat, u); u.eM.value.y = 1; u.eS.value.set(c.r, c.g, c.b, .9); u.eK.value.x = 1; u.eZ.value.y = .12; }
  body.traverse(o => { if (o.isMesh) o.castShadow = true; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 2.8); });
  g.add(body);
  g.userData = { body, anim, act: (dt, s) => anim.update(dt, { move: 'ground', ...s, yaw: (s?.yaw || 0) + Math.PI }) };
  return g;
}
// the shapes below are made once and shared: the layer of a mission must not throw them away
const kept = new Map(), lines = new Map(), keep = (id, make) => kept.get(id) || kept.set(id, make()).get(id);
const line = w => lines.get(w) || lines.set(w, inkMat(w)).get(w);
const shared = o => o.traverse(c => { c.userData.shared = true; });
let body;
// one cel mesh with its outline from [geometry, colour, x, y, z] parts. shine: how glossy, glow: how much its own light
function solid(id, parts, w = .03, shine = 0, glow = 0) {
  const q = keep(id, () => {
    const q = paint(parts()), a = q.geo.attributes.aM;
    for (let i = 0; i < a.count; i++) { a.setX(i, shine); a.setZ(i, glow); }
    return q;
  });
  const m = new THREE.Mesh(q.geo, body ||= toon());
  m.castShadow = true;
  m.add(new THREE.Mesh(q.ink, line(w)));
  shared(m);
  return m;
}
const group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);

// the sculpted banana, as wide as a crate is. Any colour asks for the golden one
export function banana(gold) {
  const o = G.assets.mesh(gold ? 'goldban' : 'banana', G.assets.BODY, line(.04));
  o.scale.setScalar(.75); o.rotation.z = .25;
  // the golden one stands up on what holds it
  if (gold) o.position.y = .36;
  shared(o);
  return group(o);
}
// the sculpted crate, its middle at the origin
export function crate() {
  const o = G.assets.mesh('crate');
  o.scale.setScalar(.72); o.position.y = -.54;
  shared(o);
  return group(o);
}
// a carved stone stand with a gold band and a little banana on its plaque. 1.12 high before k
function pedestal(k) {
  const y = l => l.map(([r, h]) => [r, h * k]);
  const o = solid('stand' + k, () => [
    [lathe(y([[0, 0], [1.04, 0], [1.1, .05]])), '#6d6088'], [lathe(y([[1.1, .05], [1.1, .19], [1.03, .25]])), '#8d7f99'], [lathe(y([[1.03, .25], [.84, .28], [.8, .34]])), '#a99cb8'],
    [lathe(y([[.8, .34], [.66, .46], [.62, .66], [.68, .82], [.82, .9]])), '#8d7f99'], [lathe(y([[.82, .9], [.98, .91], [1.04, .96]])), '#ffcb1f'], [lathe(y([[1.04, .96], [1.04, 1.06], [.98, 1.12]])), '#ffb01f'],
    [lathe(y([[.98, 1.12], [0, 1.12]])), '#a99cb8'],
    [slab(.74, .46 * k, .1, .04), '#ffcb1f', 0, .58 * k, .66], [slab(.62, .34 * k, .04, .02), '#3a2a55', 0, .58 * k, .72],
  ], .03, .4);
  const b = G.assets.mesh('banana', G.assets.BODY, line(.05));
  b.scale.setScalar(.24 * Math.min(1, k + .15)); b.position.set(0, .6 * k, .77); b.rotation.z = .3;
  shared(b);
  return group(o, b);
}
export function statue() {
  const g = new THREE.Group(), top = monke('baron', true);
  top.scale.setScalar(.9); top.position.y = .7;
  top.userData.anim.emote('flex');
  for (let i = 0; i < 24; i++) top.userData.act(1 / 30, {});
  g.add(pedestal(.625), top);
  return g;
}
// the stand of the golden banana: the stone with a velvet cushion on it, a tassel on each side
export function plinth() {
  const cushion = solid('cushion', () => [
    [lathe([[0, 1.1], [.76, 1.12], [.86, 1.19], [.8, 1.27], [.55, 1.33], [0, 1.3]]), '#ee2f78'], [lathe([[.84, 1.15], [.89, 1.19], [.84, 1.23]]), '#ffcb1f'],
    ...[0, 1, 2, 3].flatMap(i => {
      const a = i * Math.PI / 2 + Math.PI / 4, x = Math.sin(a), z = Math.cos(a);
      return [[ball(.085, 0, 0, 0), '#ffcb1f', x * .98, 1.17, z * .98], [at(new THREE.CylinderGeometry(.04, .11, .26, 10)), '#ffb01f', x * 1.07, 1.02, z * 1.07]];
    }),
  ], .025, .3);
  return group(pedestal(1), cushion);
}

// a fat racing hoop: eight cream clamps hold it together, the light is painted on so it shows in any dark
function hoopShape(colour) {
  const N = 96, M = 12, P = [], Nn = [], C = [], c = new THREE.Color(), base = new THREE.Color(colour), white = new THREE.Color('#fff6e6'), pale = base.clone().lerp(white, .35);
  const step = Math.PI / 4, off = a => Math.abs(((a % step) + step) % step - step / 2), clamp = a => off(a) < .1;
  return r => {
    P.length = Nn.length = C.length = 0;
    const put = (i, j, tone) => {
      const a = i / N * Math.PI * 2, b = j / M * Math.PI * 2, t = .21 + .085 * THREE.MathUtils.smoothstep(.13 - off(a), 0, .05);
      // a cross section with flat sides and round corners
      const u = Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** .75, v = Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** .75;
      P.push(Math.cos(a) * (r + u * t), Math.sin(a) * (r + u * t), v * t);
      Nn.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      C.push(tone.r, tone.g, tone.b);
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const a = (i + .5) / N * Math.PI * 2, b = (j + .5) / M * Math.PI * 2, flat = Math.abs(Math.sin(b));
      c.copy(clamp(a) ? white : Math.floor(a / step + .5) & 1 ? pale : base).multiplyScalar(.68 + .32 * flat);
      if (flat > .6 && Math.cos(b) > 0 && a > 1.7 && a < 2.7) c.lerp(white, .75);
      put(i, j, c); put(i + 1, j, c); put(i + 1, j + 1, c);
      put(i, j, c); put(i + 1, j + 1, c); put(i, j + 1, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  };
}
let flat;
export function hoop(r, colour = '#ffcb1f') {
  const geo = keep('hoop' + r + colour, () => hoopShape(colour)(r));
  const m = new THREE.Mesh(geo, flat ||= new THREE.MeshBasicMaterial({ vertexColors: true }));
  m.add(new THREE.Mesh(geo, line(.09)));
  shared(m);
  return group(m);
}
// a weak point: a fat glowing battery with a bolt on both faces and sparks round it
export function weakSpot(colour = '#4be1ff') {
  const o = solid('spot' + colour, () => {
    const zap = () => {
      const s = new THREE.Shape();
      [[.06, .27], [-.17, -.03], [-.02, -.03], [-.08, -.27], [.17, .05], [.02, .05], [.14, .27]].forEach(([x, y], n) => s[n ? 'lineTo' : 'moveTo'](x, y));
      return new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 });
    };
    return [
      [lathe([[0, -.56], [.34, -.56], [.41, -.5]]), '#3a2a55'], [lathe([[.41, -.5], [.41, -.34], [.37, -.3]]), '#473a6c'],
      [lathe([[.37, -.3], [.4, -.24], [.4, .26], [.37, .32]]), colour],
      [lathe([[.37, .32], [.41, .36], [.41, .48], [.34, .54]]), '#473a6c'], [lathe([[.34, .54], [0, .54]]), '#3a2a55'],
      [lathe([[.16, .54], [.16, .66], [.11, .71], [0, .71]], 16), '#cfd8ee'],
      [zap(), '#2a1c4a', 0, 0, .37], [zap().rotateY(Math.PI), '#2a1c4a', 0, 0, -.37],
      [new THREE.CapsuleGeometry(.035, .3, 3, 8), '#fff6e6', -.25, .02, .31],
      ...[[.66, .42, 0], [-.68, .1, .15], [.52, -.46, -.2]].map(([x, y, z]) => [star(.16, .05, .05, 4), '#fff6e6', x, y, z]),
    ];
  }, .035, .6, .55);
  return group(o);
}
// a mark on the floor that says: not here. A red ring, arrows that point in and a cross
export function mark() {
  const geo = keep('mark', () => {
    const ring = (a, b, y) => at(new THREE.RingGeometry(a, b, 36).rotateX(-Math.PI / 2), 0, y);
    const flatOf = (pts, y, turn) => {
      const s = new THREE.Shape();
      pts.forEach(([x, z], n) => s[n ? 'lineTo' : 'moveTo'](x, z));
      return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(turn).translate(0, y, 0);
    };
    const bar = (w, h) => [[-w, -h], [w, -h], [w + h / 2, 0], [w, h], [-w, h], [-w - h / 2, 0]];
    return toy([
      [ring(.71, 1.05, 0), '#1c1230'], [ring(.75, 1, .004), '#ff3d6e'],
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [[flatOf([[.93, -.2], [.48, 0], [.93, .2]], .008, i * Math.PI / 3), '#1c1230'], [flatOf([[.89, -.13], [.57, 0], [.89, .13]], .012, i * Math.PI / 3), '#ffcb1f']]),
      ...[1, -1].map(k => [flatOf(bar(.3, .12), .008, k * Math.PI / 4), '#1c1230']),
      ...[1, -1].map(k => [flatOf(bar(.27, .075), .012, k * Math.PI / 4), '#ff3d6e']),
    ]);
  });
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false;
  return m;
}
