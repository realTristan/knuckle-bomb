// The looks of the pieces: a few bevelled and turned shapes merged into one mesh with an ink outline, parts that move
// on their own. Every kind is built once, the room gets clones that share the shapes.
// Origin: on the floor in the middle (wall things: the middle of their back, hanging things: where they hang from). Front is +z.
import * as THREE from 'three';
import { G, GUNS, WEAPONS, SKINS, FITS, CHARS, clamp } from '../core.js';
import { Batch, mats, INK, YEL, CREAM, PINK, CYAN } from '../world/build.js';
import { pic, showGun, showMonke } from '../locker.js';
import { badge } from '../career.js';
import { badge as medal } from '../mastery.js';
import { RANKS } from '../ranks.js';
import { ITEMS } from './items.js';
import { rounded } from '../maps/den.js';

const WOOD = '#b0703c', DARK = '#6b3f24', LIGHT = '#e0a463', PURPLE = '#7c3df0', BLUE = '#2f6df6', GREEN = '#35c46a', ORANGE = '#ff8a1e', GREY = '#aab4cc', NAVY = '#3a2a66', RED = '#e3264a', GOLD = '#ffc01f';
const PI = Math.PI, TAU = PI * 2;

// a box with soft edges
const soft = (b, c, w, h, d, x, y, z, r = .12, turn, ink = .045) => b.add(rounded(w, h, d, r), c, b.at(x, y, z, ...(turn || [0, 0, 0])), ink);
// turned on a lathe: [radius, height] from the bottom up
const turned = (b, c, l, x = 0, y = 0, z = 0, ink = .045, seg = 16) => b.add(new THREE.LatheGeometry(l.map(p => new THREE.Vector2(p[0], p[1])), seg), c, b.at(x, y, z), ink);
const ring = (b, c, r, t, x, y, z, rx = 0, ink = .03, arc = TAU) => b.add(new THREE.TorusGeometry(r, t, 8, 20, arc), c, b.at(x, y, z, rx, 0, 0), ink);
// a part of its own, turning about x, y, z
function part(g, name, x, y, z, make) {
  const b = new Batch(); make(b);
  const o = b.mesh(mats.decor); o.name = name; o.position.set(x, y, z); g.add(o);
  return o;
}
// what shines by itself
const lit = {};
const light = (c, o) => lit[c + (o || '')] ||= new THREE.MeshBasicMaterial({ color: c, ...o && { transparent: true, opacity: o, depthWrite: false } });
function glow(g, name, geo, c, x, y, z, o) {
  const q = new THREE.Mesh(geo, light(c, o)); q.name = name; q.position.set(x, y, z); g.add(q);
  return q;
}
// one smooth volume along a path: half width w and half thickness t at every point. up: the width lies square to it,
// fold lets the edges hang, rib cuts grooves along it
function swept(pts, w, t = w, { up = [0, 1, 0], fold = 0, rib = 0, n = 8 } = {}) {
  const pos = [], ix = [], T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(...up), last = pts.length - 1;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], e = pts[Math.min(last, i + 1)];
    T.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize(); S.crossVectors(T, U).normalize(); N.crossVectors(S, T);
    for (let k = 0; k < n; k++) {
      const q = k / n * TAU, g = rib && k % 2 ? 1 - rib : 1, u = Math.cos(q) * w[i] * g, v = (Math.sin(q) * t[i] - fold * Math.abs(Math.cos(q)) * w[i]) * g;
      pos.push(p[0] + S.x * u + N.x * v, p[1] + S.y * u + N.y * v, p[2] + S.z * u + N.z * v);
      if (i < last) { const A = i * n + k, C = i * n + (k + 1) % n; ix.push(A, A + n, C, A + n, C + n, C); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
// shading without a crease where the skin of a ball meets itself
function smooth(g) {
  g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, sum = new Map(), at = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < P.count; i++) { const k = at(i), v = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); }
  for (let i = 0; i < P.count; i++) { const v = sum.get(at(i)); const l = v.length() || 1; N.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  return g;
}
// a ball pushed about: f moves each point of a ball of one metre
function lump(f, n = 14) {
  const g = new THREE.SphereGeometry(1, n, Math.ceil(n * .65)), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f(P.getX(i), P.getY(i), P.getZ(i)));
  return smooth(g);
}
const cloud = (rx, ry, rz, bumps = .09) => lump((x, y, z) => { const k = 1 + bumps * Math.sin(x * 3.4 + 1) * Math.sin(y * 3.4 + 2) * Math.sin(z * 3.4 + 3) * 2; return [x * rx * k, (y < 0 ? y * .6 : y) * ry * k, z * rz * k]; }, 24);
// a flat outline with bevelled edges, its back at z
function slab(b, c, shape, z, depth, bevel, ink = .04, y = 0) {
  b.add(new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 7 }), c, b.at(0, y, z + bevel), ink);
}
// the sculpted banana (or the golden one), shared by everybody
function nana(g, s, x, y, z, rx = 0, ry = 0, rz = 0, k = 'banana') {
  const o = G.assets.mesh(k);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); g.add(o);
  return o;
}
// a four point glint
let glint = null;
function sparkle() {
  if (glint) return glint;
  const s = new THREE.Shape();
  s.moveTo(0, .16);
  for (const [x, y] of [[.16, 0], [0, -.16], [-.16, 0], [0, .16]]) s.quadraticCurveTo(0, 0, x, y);
  return glint = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.015);
}
// light that lands on the floor: bright in the middle, gone at the edge
let spot = null;
function pool(g, name, r, c, y, o) {
  if (!spot) {
    const q = canvas(64, 64), x = q.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fff'); f.addColorStop(.45, '#fff8'); f.addColorStop(1, '#fff0');
    x.fillStyle = f; x.fillRect(0, 0, 64, 64);
    spot = flat(q);
  }
  const m = lit['pool' + c + o] ||= new THREE.MeshBasicMaterial({ color: c, map: spot, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return shared(g, name, new THREE.CircleGeometry(r, 20).rotateX(-PI / 2), m, 0, y, 0);
}
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * .6));
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
// the screen of every arcade and telly, painted again a few times a second
export const screens = { arcade: light('#4be1ff'), tv: light('#ffd968'), neon: light('#ffe23d'), disco: light('#fff6e6') };
const shared = (g, name, geo, mat, x, y, z) => { const q = new THREE.Mesh(geo, mat); q.name = name; q.position.set(x, y, z); g.add(q); return q; };

const pot = (b, c, r, h) => { turned(b, c, [[0, 0], [r * .7, 0], [r, h * .82], [r * 1.14, h * .84], [r * 1.14, h], [r * .9, h], [0, h * .92]]); };
const legs = (b, c, w, d, h, r = .1) => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) turned(b, c, [[0, 0], [r * .7, 0], [r, h], [0, h]], x, 0, z, .03, 8); };

const MAKE = {
  sofa(b) {
    legs(b, DARK, 2.9, 1, .25);
    soft(b, RED, 2.75, .45, 1.4, 0, .48, .03);
    soft(b, RED, 3.3, 1.1, .45, 0, 1.1, -.52, .18, [-.08, 0, 0]);
    for (const s of [-1, 1]) { soft(b, '#c21d5b', .45, .97, 1.46, s * 1.5, .73, .02, .2); soft(b, '#ff5a74', 1.24, .3, 1.02, s * .64, .82, .14, .13); soft(b, '#ff5a74', 1.2, .62, .24, s * .63, 1.28, -.26, .11, [-.12, 0, 0]); }
    soft(b, YEL, .55, .5, .22, -1.05, 1.18, -.04, .1, [-.2, .2, .25]);
  },
  armchair(b) {
    legs(b, DARK, 1.35, 1, .28);
    soft(b, '#1fa98a', 1.3, .45, 1.35, 0, .5, 0);
    soft(b, '#1fa98a', 1.6, 1.15, .42, 0, 1.15, -.5, .2, [-.1, 0, 0]);
    for (const s of [-1, 1]) soft(b, '#14806c', .4, .98, 1.37, s * .76, .735, 0, .19);
    soft(b, '#52d8b4', 1.06, .28, 1, 0, .82, .12, .12);
  },
  beanbag(b) {
    // one sack: flat underneath, sat into at the front, slumped up at the back
    const sack = (x, y, z) => {
      const up = Math.max(0, y), back = clamp((.25 - z) / 1.1, 0, 1) ** 1.4, seat = Math.exp(-(x * x + (z - .35) ** 2) / .22), k = .82 * (1 - .12 * up);
      return [x * k, .34 + y * (y < 0 ? .3 : .34) + up ** .6 * back * .52 - up * seat * .2 + up * Math.sin(x * 9 + z * 5) * .012, z * k];
    };
    b.add(lump(sack, 24), ORANGE, b.at(0, 0, 0), .045);
    // the seams it was sewn with
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + .3, from = new THREE.Vector3(Math.cos(-.7) * Math.sin(a), Math.sin(-.7), Math.cos(-.7) * Math.cos(a)), to = new THREE.Vector3(0, .86, -.51).normalize();
      const pts = steps(18, t => { const d = from.clone().lerp(to, t).normalize().multiplyScalar(1.015); return sack(d.x, d.y, d.z); });
      b.add(swept(pts, pts.map(() => .022), undefined, { up: [Math.cos(a), 0, -Math.sin(a)], n: 5 }), '#d96400', b.at(0, 0, 0), 0);
    }
    const [x, y, z] = sack(0, .86, -.51);
    b.ball(YEL, .11, x, y + .02, z, .03, .6);
  },
  table(b, g) {
    for (const s of [-1, 1]) { soft(b, DARK, .16, .8, 1, s * .68, .4, 0, .05); soft(b, DARK, .3, .14, 1.15, s * .68, .08, 0, .05); }
    soft(b, LIGHT, 2, .18, 1.4, 0, .9, 0, .08);
    soft(b, DARK, 1.3, .1, .14, 0, .45, 0, .04);
    turned(b, CYAN, [[0, 0], [.14, 0], [.17, .28], [.13, .3], [0, .05]], -.4, .99, .1);
    nana(g, .27, .48, 1.06, -.14, -PI / 2, 0, .25);
    nana(g, .27, .5, 1.07, .13, -PI / 2, 0, -.3);
  },
  stool(b) {
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; b.beam(DARK, .08, [Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .2, .85, Math.sin(a) * .2]); }
    ring(b, GREY, .28, .035, 0, .35, 0, PI / 2);
    turned(b, YEL, [[0, .8], [.4, .82], [.46, .9], [.4, 1], [0, 1.03]]);
  },
  bed(b) {
    legs(b, DARK, 1.85, 3.05, .3, .14);
    soft(b, WOOD, 2.2, .32, 3.4, 0, .44, 0, .1);
    soft(b, CREAM, 2.02, .34, 3.15, 0, .72, .04, .16);
    soft(b, BLUE, 2.14, .24, 2.15, 0, .92, .55, .11); soft(b, '#6fa8ff', 2.15, .14, .34, 0, 1.03, -.42, .06);
    for (const s of [-1, 1]) soft(b, '#fff', .82, .26, .6, s * .48, 1.02, -1.15, .12, [.12, s * .1, 0]);
    soft(b, WOOD, 2.25, 1.2, .24, 0, .9, -1.65, .1);
    for (const s of [-1, 1]) turned(b, DARK, [[0, 0], [.14, 0], [.14, 1.6], [.2, 1.68], [0, 1.85]], s * 1.05, 0, -1.65);
  },
  hammock(b, g) {
    for (const s of [-1, 1]) {
      b.beam(DARK, .11, [s * 1.78, 0, 0], [s * 1.6, 1.5, 0]); b.beam(DARK, .08, [s * 1.75, .06, -.55], [s * 1.75, .06, .55]); b.ball(YEL, .15, s * 1.6, 1.52, 0, .04);
      for (const z of [-.5, 0, .5]) b.beam(CREAM, .025, [s * 1.6, 1.45, 0], [s * 1.05, .92, z], .02, 5);
    }
    part(g, 'swing', 0, 1.45, 0, p => {
      // one cloth that sags, striped along its length and gathered at both ends
      for (let j = -3; j <= 3; j++) {
        const gather = t => 1 - .5 * (t * 2 - 1) ** 4, pts = steps(12, t => { const x = (t - .5) * 2.2; return [x, -.9 + x * x * .3 + j * j * .012 * gather(t), j * .165 * gather(t)]; });
        const w = steps(12, t => .092 * gather(t));
        p.add(swept(pts, w, w.map(() => .035), { n: 6 }), j % 2 ? CREAM : CYAN, p.at(0, 0, 0), .035);
      }
      for (const s of [-1, 1]) { p.beam(WOOD, .055, [s * 1.08, -.53, -.38], [s * 1.08, -.53, .38]); for (const z of [-.4, .4]) p.ball(GOLD, .07, s * 1.08, -.53, z, .025, 1, 8); }
      soft(p, YEL, .34, .15, .6, -.72, -.66, 0, .07, [0, 0, -.42]);
    });
  },
  shelf(b) {
    for (const s of [-1, 1]) soft(b, DARK, .16, 2.95, .72, s * 1.12, 1.5, 0, .06);
    soft(b, '#5a321c', 2.2, 2.9, .1, 0, 1.48, -.34, .03);
    const c = [PINK, YEL, CYAN, GREEN, PURPLE, ORANGE, CREAM];
    for (let r = 0; r < 4; r++) {
      soft(b, LIGHT, 2.4, .12, .8, 0, .1 + r * .93, 0, .04);
      if (r < 3) for (let i = 0, x = -.95; x < (r == 1 ? .2 : .85); i++) { const w = .14 + (i * 7 + r) % 3 * .04, h = .5 + (i * 5 + r * 3) % 4 * .07; soft(b, c[(i + r * 2) % 7], w, h, .5, x + w / 2, .16 + r * .93 + h / 2, .04, .035, [0, 0, i == 4 ? -.18 : 0], .018); x += w + .035; }
    }
    turned(b, ORANGE, [[0, 0], [.14, 0], [.2, .24], [.23, .25], [.23, .31], [0, .3]], .68, 1.09, .06, .03);
    b.add(cloud(.27, .24, .24, .07), GREEN, b.at(.68, 1.57, .06), .035);
  },
  lamp(b, g) {
    turned(b, NAVY, [[0, 0], [.42, 0], [.4, .08], [.12, .16], [0, .16]]);
    turned(b, GOLD, [[.05, .1], [.05, 1.2], [.12, 1.3], [.05, 1.4], [.05, 2.35]]);
    turned(b, PINK, [[.46, 2.25], [.44, 2.35], [.3, 2.85], [.22, 2.9], [0, 2.9]]);
    glow(g, 'glow', ball(.23), '#fff2a8', 0, 2.25, 0);
    ring(b, YEL, .45, .035, 0, 2.29, 0, PI / 2, .015); ring(b, YEL, .28, .028, 0, 2.86, 0, PI / 2, .012);
    pool(g, 'halo', 1.5, '#ffb938', .05, .55);
  },
  lava(b, g) {
    turned(b, NAVY, [[0, 0], [.45, 0], [.24, .55], [0, .55]]);
    turned(b, NAVY, [[0, 1.75], [.28, 1.75], [.18, 2], [0, 2.02]]);
    glow(g, 'glow', new THREE.LatheGeometry([[.26, .55], [.34, .85], [.24, 1.4], [.3, 1.75]].map(p => new THREE.Vector2(...p)), 16), '#a46bff', 0, 0, 0, .55);
    for (let i = 0; i < 3; i++) glow(g, 'blob' + i, ball(.13 + i * .03, 10), '#ff5ea8', 0, .7 + i * .4, 0);
  },
  palm(b, g) {
    pot(b, ORANGE, .42, .6); b.cyl(DARK, .38, .38, .06, 0, .54, 0, 0, 12);
    for (let i = 0; i < 4; i++) turned(b, i % 2 ? '#a8663c' : '#8f5230', [[.12 - i * .008, 0], [.16 - i * .012, .1], [.19 - i * .015, .38], [.17 - i * .015, .45], [0, .45]], i * i * .012, .53 + i * .41, 0, .035, 10);
    const crown = part(g, 'sway', .15, 2.17, 0, p => {
      // long arched leaves with ragged edges and a pale rib
      const leaf = (a, len, rise, drop, wide, c) => {
        const x = Math.cos(a), z = Math.sin(a), pts = steps(12, t => [x * t * len, Math.sin(t * 2.3) * rise - t * t * drop, z * t * len]);
        const w = steps(12, (t, i) => i == 12 ? 0 : wide * Math.sin(PI * (t * .82 + .09)) * (i % 2 ? 1 : .68));
        p.add(swept(pts, w, w.map(v => v * .14 + (v && .012)), { fold: .42 }), c, p.at(0, .04, 0), .035);
        p.add(swept(pts.slice(0, 11), steps(10, t => .03 * (1 - t) + .008), undefined, { n: 5 }), '#a6e563', p.at(0, .075, 0), 0);
      };
      for (let i = 0; i < 7; i++) leaf(i * TAU / 7, i % 2 ? 1.12 : 1.34, i % 2 ? .55 : .38, i % 2 ? .5 : .68, .27, i % 2 ? '#3fcf72' : '#22a862');
      for (let i = 0; i < 3; i++) leaf(i * TAU / 3 + .45, .5, .68, .05, .15, '#5fdc7c');
      p.ball('#8f5230', .17, 0, 0, 0, .035, .8);
    });
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 1.1; nana(crown, .3, Math.cos(a) * .24, -.2, Math.sin(a) * .24, 0, -a, -1.25); }
  },
  cactus(b) {
    pot(b, BLUE, .4, .55); ring(b, CYAN, .43, .025, 0, .42, 0, PI / 2, 0);
    const limb = (pts, w) => b.add(swept(pts, w, w, { up: [0, 0, 1], rib: .13, n: 16 }), GREEN, b.at(0, 0, 0), .045);
    limb([[0, .45, 0], [0, .65, 0], [0, 1, 0], [0, 1.4, 0], [0, 1.66, 0], [0, 1.83, 0], [0, 1.92, 0], [0, 1.95, 0]], [.22, .25, .27, .27, .25, .18, .09, 0]);
    for (const [s, y] of [[-1, .95], [1, 1.2]]) limb([[s * .1, y, 0], [s * .29, y - .01, 0], [s * .41, y + .07, 0], [s * .46, y + .22, 0], [s * .46, y + .42, 0], [s * .46, y + .52, 0], [s * .46, y + .57, 0]], [.13, .125, .14, .145, .13, .08, 0]);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .72 + i * .075; b.beam(CREAM, .011, [Math.sin(a) * .23, y, Math.cos(a) * .23], [Math.sin(a) * .34, y + .04, Math.cos(a) * .34], 0, 4); }
    for (const [x, y, r] of [[0, 1.94, 1], [.46, 1.79, .7]]) {
      for (let i = 0; i < 5; i++) b.ball(PINK, .085 * r, x + Math.cos(i * TAU / 5) * .09 * r, y, Math.sin(i * TAU / 5) * .09 * r, .022, .55, 8);
      b.ball(YEL, .065 * r, x, y + .035, 0, .018, .9, 8);
    }
  },
  flowers(b, g) {
    turned(b, CYAN, [[0, 0], [.22, 0], [.4, .3], [.2, .62], [.24, .75], [0, .7]]);
    part(g, 'sway', 0, .65, 0, p => {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, x = Math.cos(a) * .3 * (i ? 1 : 0), z = Math.sin(a) * .3 * (i ? 1 : 0), y = i ? .42 + i % 2 * .14 : .66;
        p.beam(GREEN, .03, [0, 0, 0], [x, y, z], .02, 5);
        const bloom = lump((u, v, w) => { const k = .14 + .055 * Math.abs(Math.cos(Math.atan2(w, u) * 2.5)) * Math.hypot(u, w) ** 2; return [u * k, v * .055, w * k]; }, 30);
        p.add(bloom, [PINK, YEL, CREAM, ORANGE, PURPLE][i], p.at(x, y, z, z * .9, i, -x * .9), .022);
        p.ball(i == 1 ? ORANGE : YEL, .07, x, y + .05, z, .016, .8, 8);
      }
    });
  },
  bonsai(b) {
    soft(b, NAVY, 1.35, .3, .85, 0, .3, 0, .08); legs(b, DARK, 1.05, .55, .18, .08); soft(b, '#5a3a28', 1.15, .08, .68, 0, .47, 0, .03);
    const wood = (pts, w) => b.add(swept(pts, w, w, { up: [0, 0, 1] }), '#8f5230', b.at(0, 0, 0), .035);
    wood([[-.2, .44, 0], [-.18, .55, 0], [-.02, .68, .02], [.15, .84, 0], [.1, 1.02, -.04], [-.14, 1.15, -.03], [-.28, 1.22, 0]], [.2, .14, .115, .1, .085, .07, .045]);
    wood([[.12, .86, 0], [.3, .98, .01], [.47, 1.05, .02]], [.07, .055, .04]);
    wood([[.1, 1, -.04], [.02, 1.22, -.09], [-.04, 1.36, -.1]], [.065, .05, .035]);
    for (const [x, y, z, r] of [[-.34, 1.28, 0, .34], [.5, 1.11, .03, .27], [-.04, 1.48, -.1, .27]]) {
      b.add(cloud(r, r * .55, r * .8), '#249b5c', b.at(x, y, z), .045);
      b.add(cloud(r * .66, r * .34, r * .56), '#4fd07c', b.at(x - r * .12, y + r * .28, z + r * .18), 0);
    }
    b.add(cloud(.13, .09, .11, .08), GREY, b.at(.38, .54, .22), .03);
  },
  tv(b, g) {
    soft(b, WOOD, 2.6, .55, .9, 0, .4, 0, .08); legs(b, DARK, 2.25, .6, .14, .08);
    for (const s of [-1, 1]) { soft(b, DARK, 1, .3, .05, s * .58, .4, .46, .02); b.ball(YEL, .06, s * .16, .4, .52, .02); }
    soft(b, NAVY, 2.2, 1.35, .35, 0, 1.4, -.05, .14);
    for (const s of [-1, 1]) { b.beam(GREY, .025, [s * .1, 2.05, 0], [s * .55, 2.5, 0], .02, 5); b.ball(PINK, .08, s * .55, 2.5, 0, .025); }
    shared(g, 'glow', plane(1.85, 1.05), screens.tv, 0, 1.4, .135);
    part(g, 'show', 0, 1.25, .16, p => { p.ball(INK, .17, 0, .2, 0, 0, 1, 10); soft(p, INK, .46, .3, .03, 0, -.08, 0, .01, undefined, 0); for (const s of [-1, 1]) p.ball(INK, .08, s * .18, .22, 0, 0, 1, 8); });
  },
  arcade(b, g) {
    soft(b, PURPLE, 1.4, 1.5, 1.15, 0, .75, -.05, .09);
    soft(b, PURPLE, 1.4, 1.5, .7, 0, 2.15, -.28, .09);
    for (const s of [-1, 1]) soft(b, PINK, .12, 3.05, 1.2, s * .72, 1.55, -.06, .05);
    soft(b, NAVY, 1.34, .18, .65, 0, 1.6, .33, .07, [.28, 0, 0]);
    b.beam(GREY, .04, [-.3, 1.68, .38], [-.3, 1.94, .42]); b.ball(RED, .11, -.3, 1.96, .42, .03);
    for (let i = 0; i < 3; i++) b.ball([YEL, CYAN, GREEN][i], .08, .06 + i * .23, 1.72, .4, .02, .6);
    soft(b, NAVY, 1.2, 1.05, .08, 0, 2.28, .09, .03);
    soft(b, YEL, 1.36, .42, .5, 0, 3, -.13, .1);
    soft(b, DARK, .42, .55, .05, 0, .7, .54, .02); b.box(YEL, .06, .16, .04, 0, .74, .58, 0);
    shared(g, 'glow', plane(1.02, .86), screens.arcade, 0, 2.28, .14);
    shared(g, 'marquee', plane(1.05, .22), screens.neon, 0, 3, .13);
    part(g, 'hero', 0, 2.1, .17, p => { p.ball(INK, .13, 0, .12, 0, 0, 1, 10); soft(p, INK, .22, .18, .02, 0, -.06, 0, .01, undefined, 0); });
    part(g, 'foe', .25, 2.45, .17, p => { p.cyl(INK, .02, .14, .2, 0, 0, 0, 0, 4); });
  },
  aquarium(b, g) {
    soft(b, DARK, 2.7, .85, 1, 0, .43, 0, .09);
    for (const s of [-1, 1]) soft(b, WOOD, 1.1, .55, .06, s * .62, .42, .5, .025);
    soft(b, NAVY, 2.8, .14, 1.1, 0, .9, 0, .05); soft(b, NAVY, 2.8, .2, 1.1, 0, 2.2, 0, .07);
    for (const x of [-1.34, 1.34]) for (const z of [-.5, .5]) b.box(NAVY, .09, 1.25, .09, x, 1.55, z, .02);
    b.box('#e9c98f', 2.6, .12, .9, 0, 1, 0, 0);
    for (const [x, h] of [[-1, .7], [-.85, .45], [.95, .6]]) b.beam(GREEN, .05, [x, 1, -.2], [x + .08, 1 + h, -.2], .02, 6);
    turned(b, PINK, [[.2, 0], [.16, .16], [0, .2]], .4, 1.05, -.1, .03, 8);
    glow(g, 'water', new THREE.BoxGeometry(2.62, 1.12, .92), '#3fd0ff', 0, 1.55, 0, .28);
    for (let i = 0; i < 4; i++) part(g, 'fish' + i, 0, 1.3 + i * .22, (i % 2 - .5) * .36, p => {
      const c = [ORANGE, YEL, PINK, CREAM][i];
      p.add(ball(.17, 10).scale(1.25, .85, .55), c, p.at(0, 0, 0), .03);
      p.cyl(c, .13, .01, .17, -.28, 0, 0, .025, 4, [0, 0, -PI / 2]); p.ball(INK, .035, .12, .04, .09, 0); p.ball(INK, .035, .12, .04, -.09, 0);
    });
  },
  jukebox(b, g) {
    const body = new THREE.Shape();
    body.moveTo(-.85, 0); body.lineTo(.85, 0); body.lineTo(.85, 1.9); body.absarc(0, 1.9, .85, 0, PI, false); body.lineTo(-.85, 0);
    b.add(new THREE.ExtrudeGeometry(body, { depth: .71, bevelThickness: .07, bevelSize: .07, bevelOffset: -.07, bevelSegments: 2, curveSegments: 16 }), '#b5301f', b.at(0, 0, -.355), .045);
    ring(b, YEL, .72, .09, 0, 1.9, .44, 0, .03, PI); ring(b, CYAN, .52, .06, 0, 1.9, .45, 0, .02, PI);
    for (const s of [-1, 1]) b.beam(YEL, .09, [s * .72, .2, .44], [s * .72, 1.9, .44]);
    soft(b, NAVY, 1.1, .75, .08, 0, .65, .43, .03);
    for (let i = 0; i < 5; i++) b.box(GREY, .9, .04, .04, 0, .42 + i * .12, .49, 0);
    soft(b, CREAM, 1.15, .4, .08, 0, 1.35, .43, .03);
    part(g, 'disc', 0, 1.98, .45, p => { p.cyl(INK, .34, .34, .05, 0, 0, 0, 0, 20, [PI / 2, 0, 0]); p.cyl(PINK, .12, .12, .07, 0, 0, 0, 0, 12, [PI / 2, 0, 0]); p.box(CREAM, .04, .18, .06, 0, .2, 0, 0); });
    shared(g, 'glow', new THREE.RingGeometry(.6, .66, 20, 1, 0, PI), screens.neon, 0, 1.9, .47);
  },
  fridge(b, g) {
    // a fridge with a stalk: one big banana
    soft(b, YEL, 1.55, 3, 1.15, 0, 1.55, -.1, .34);
    soft(b, '#8a6a1f', .3, .3, .3, .12, 3.15, -.1, .1, [0, 0, -.35]);
    for (const [x, y] of [[-.4, 2.9], [.5, .35], [-.55, 1.1]]) b.ball('#c98f17', .07, x, y, .47, 0, .6);
    b.box(CREAM, 1.1, 2.3, .03, 0, 1.45, .47, 0);
    for (let i = 0; i < 3; i++) { b.box(GREY, 1.1, .05, .1, 0, .75 + i * .65, .49, 0); for (let k = 0; k < 3; k++) b.beam(YEL, .09, [-.4 + k * .32, .86 + i * .65, .52], [-.2 + k * .32, 1.06 + i * .65, .52]); }
    part(g, 'door', -.68, 1.5, .56, p => {
      soft(p, '#ffd83d', 1.38, 2.75, .18, .68, 0, .06, .08);
      for (const y of [-.13, .63]) p.ball(GREY, .075, 1.31, y, .18, .025);
      for (const s of [-1, 1]) p.ball(INK, .07, .68 + s * .22, .75, .15, 0, 1.4);
      ring(p, INK, .2, .035, .68, .5, .16, PI, .0, PI);
    });
    // its handle is a banana, what else
    nana(g.getObjectByName('door'), .44, 1.16, .25, .27, 0, 0, -PI / 2);
    legs(b, DARK, 1.1, .7, .12);
  },
  drums(b, g) {
    const drum = (p, c, r, h, turn) => { p.cyl(c, r, r, h, 0, 0, 0, .04, 18, turn); const u = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...turn)); for (const s of [-1, 1]) p.cyl(s > 0 ? CREAM : GREY, r * 1.04, r * 1.04, .06, u.x * s * h / 2, u.y * s * h / 2, u.z * s * h / 2, .02, 18, turn); };
    part(g, 'kick', 0, .66, .2, p => { drum(p, RED, .6, .6, [PI / 2, 0, 0]); p.ball(YEL, .2, 0, 0, .34, .02, 1); });
    for (const [n, x, y, z, r, h] of [['snare', -.8, 1.15, -.1, .36, .3], ['tomL', -.34, 1.52, .16, .3, .34], ['tomR', .34, 1.52, .16, .3, .34], ['floor', .88, .85, -.1, .42, .6]]) {
      part(g, n, x, y, z, p => drum(p, RED, r, h, [.2, 0, 0]));
      b.beam(GREY, .035, [x, 0, z], [x, y - h / 2, z]);
    }
    for (const [n, x, y] of [['crashL', -1.08, 1.85], ['crashR', 1.08, 1.75]]) { b.beam(GREY, .03, [x, 0, -.3], [x, y, -.3]); part(g, n, x, y, -.3, p => { turned(p, GOLD, [[0, .06], [.14, .05], [.44, -.02], [.43, -.04], [0, .02]]); p.ball(GREY, .05, 0, .09, 0, .02); }); }
    turned(b, NAVY, [[0, .75], [.3, .77], [.32, .87], [0, .92]], 0, 0, -.75); b.beam(GREY, .05, [0, 0, -.75], [0, .75, -.75]);
    b.beam(LIGHT, .03, [-1.14, 1.37, -.24], [-.55, 1.35, .02], .018, 6); b.beam(LIGHT, .03, [-1.1, 1.36, .04], [-.56, 1.39, -.28], .018, 6);
  },
  guitar(b) {
    b.beam(NAVY, .05, [-.38, 0, .2], [0, .7, -.18]); b.beam(NAVY, .05, [.38, 0, .2], [0, .7, -.18]);
    // one body with a waist, a pale top on it
    const body = k => {
      const s = new THREE.Shape(), P = (x, y) => [x * k, .8 + (y - .8) * k];
      s.moveTo(...P(0, .16));
      for (const m of [1, -1]) {
        const c = m > 0 ? [[.3, .16, .47, .34, .47, .6], [.47, .82, .28, .84, .27, .98], [.27, 1.08, .35, 1.1, .35, 1.24], [.35, 1.4, .18, 1.45, 0, 1.45]] : [[-.18, 1.45, -.35, 1.4, -.35, 1.24], [-.35, 1.1, -.27, 1.08, -.27, .98], [-.28, .84, -.47, .82, -.47, .6], [-.47, .34, -.3, .16, 0, .16]];
        for (const [a, e, f, h, i, j] of c) s.bezierCurveTo(...P(a, e), ...P(f, h), ...P(i, j));
      }
      return s;
    };
    slab(b, ORANGE, body(1), -.12, .14, .05);
    slab(b, '#ffb547', body(.83), .11, .004, .008, 0);
    b.cyl(INK, .13, .13, .02, 0, .85, .13, 0, 16, [PI / 2, 0, 0]);
    soft(b, DARK, .17, 1, .12, 0, 1.65, 0, .04); soft(b, LIGHT, .3, .36, .11, 0, 2.18, 0, .06);
    for (const s of [-1, 1]) for (const y of [2.1, 2.25]) b.ball(GREY, .045, s * .19, y, 0, .02);
    for (const x of [-.045, 0, .045]) b.beam(CREAM, .007, [x, .5, .17], [x, 2.1, .09], 0, 4);
    soft(b, DARK, .34, .07, .05, 0, .5, .13, .02);
  },
  globe(b, g) {
    turned(b, DARK, [[0, 0], [.45, 0], [.4, .1], [.1, .2], [.07, .75], [0, .75]]);
    ring(b, GOLD, .56, .035, 0, 1.3, 0, 0, .02);
    part(g, 'spin', 0, 1.3, 0, p => {
      p.ball(BLUE, .46, 0, 0, 0, .03, 1, 18);
      [[0, .4, .42], [1.2, -.2, .5], [2.6, .5, .36], [3.9, 0, .47], [5, -.6, .3], [.6, -.7, .28]].forEach(([a, e, r], n) => {
        // a cap of a slightly bigger ball with a ragged coast
        const land = new THREE.SphereGeometry(.466, 18, 3, 0, TAU, 0, r), P = land.attributes.position, v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i);
          const q = Math.atan2(v.z, v.x), t = Math.acos(clamp(v.y / .466, -1, 1)) * (1 + .24 * Math.sin(q * 3 + n) + .13 * Math.sin(q * 5 + n * 2));
          v.set(Math.sin(t) * Math.cos(q), Math.cos(t), Math.sin(t) * Math.sin(q)).multiplyScalar(.466);
          P.setXYZ(i, v.x, v.y, v.z);
        }
        land.computeVertexNormals();
        land.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))));
        p.add(land, GREEN, p.at(0, 0, 0), 0);
      });
    });
  },
  chest(b, g) {
    soft(b, WOOD, 1.75, .72, 1, 0, .38, 0, .07);
    for (const x of [-.65, .65]) soft(b, GOLD, .16, .8, 1.06, x, .4, 0, .03);
    b.box(INK, 1.55, .04, .8, 0, .74, 0, 0);
    for (let i = 0; i < 14; i++) b.cyl(i % 4 ? GOLD : CYAN, .14, .14, .06, -.6 + (i % 7) * .2, .77 + (i % 3) * .03, -.18 + (i >> 3) * .28, .015, 8, [(i % 3) * .2, 0, (i % 5) * .1]);
    part(g, 'lid', 0, .76, -.5, p => {
      p.add(new THREE.CylinderGeometry(.5, .5, 1.75, 16, 1, false, 0, PI), DARK, p.at(0, 0, .5, 0, 0, PI / 2), .05);
      for (const x of [-.65, .65]) p.add(new THREE.CylinderGeometry(.53, .53, .16, 16, 1, false, 0, PI), GOLD, p.at(x, 0, .5, 0, 0, PI / 2), .03);
      soft(p, GOLD, .28, .3, .12, 0, .04, 1.02, .04);
    });
  },
  bag(b, g) {
    soft(b, NAVY, 1.3, .14, 1.3, 0, .07, 0, .05);
    b.beam(GREY, .08, [-.55, 0, -.45], [-.55, 3.1, -.45]); b.beam(GREY, .08, [-.55, 3.1, -.45], [0, 3.1, 0]);
    part(g, 'swing', 0, 3.05, 0, p => {
      p.beam(INK, .025, [0, 0, 0], [0, -.5, 0], 0, 5);
      turned(p, RED, [[0, -2.4], [.3, -2.35], [.42, -2.05], [.42, -.85], [.3, -.55], [0, -.48]]);
      for (const y of [-1, -1.95]) ring(p, CREAM, .43, .04, 0, y, 0, PI / 2, .015);
      soft(p, YEL, .36, .36, .06, 0, -1.45, .43, .03, [0, 0, PI / 4]);
    });
  },
  bath(b, g) {
    legs(b, GOLD, 1.5, .72, .36, .15);
    const from = b.p.length, edge = b.q.length;
    turned(b, CREAM, [[0, .22], [.62, .25], [.76, .6], [.82, 1.05], [.88, 1.1], [.82, 1.17], [.7, 1.08], [.6, .6], [0, .5]]);
    // stretched to a tub
    for (let i = from; i < b.p.length; i += 3) b.p[i] *= 1.6;
    for (let i = edge; i < b.q.length; i += 3) b.q[i] *= 1.6;
    glow(g, 'water', new THREE.CircleGeometry(.72, 24).rotateX(-PI / 2).scale(1.6, 1, 1), '#4be1ff', 0, .94, 0);
    b.beam(GREY, .06, [-1.32, .9, 0], [-1.32, 1.45, 0]); b.beam(GREY, .06, [-1.32, 1.45, 0], [-1.02, 1.4, 0]);
    part(g, 'duck', .35, 1.02, 0, p => {
      p.add(ball(.28, 12).scale(1.2, .8, .9), YEL, p.at(0, .06, 0), .035); p.ball(YEL, .18, .2, .36, 0, .035);
      p.cyl(ORANGE, .03, .09, .18, .42, .34, 0, .025, 8, [0, 0, -PI / 2]); for (const s of [-1, 1]) p.ball(INK, .03, .3, .42, s * .12, 0);
    });
    for (const [x, z, r] of [[-.6, .3, .13], [-.42, .18, .09], [-.75, .1, .08], [.9, -.25, .1]]) b.ball('#ffffff', r, x, .98, z, .02);
  },
  fire(b, g) {
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9; b.add(cloud(.21 - i % 3 * .02, .17 + i % 2 * .03, .19, .07), i % 2 ? GREY : '#8a93ad', b.at(Math.cos(a) * .64, .11, Math.sin(a) * .64, 0, i * 1.7, 0), .04); }
    for (let i = 0; i < 3; i++) {
      const a = i * PI / 3, x = Math.cos(a) * .5, y = .12 + i * .07, z = Math.sin(a) * .5;
      b.beam(DARK, .11, [x, y, z], [-x, y, -z], .035, 9);
      for (const s of [-1, 1]) b.beam(LIGHT, .075, [x * s, y, z * s], [x * s * 1.05, y, z * s * 1.05], 0, 9);
    }
    // three layers of tongues, each one licks on its own
    const layer = (name, colour, list, opacity) => {
      const l = new THREE.Group(); l.name = name; l.position.y = .24; g.add(l);
      for (const [x, z, h, r, lx, lz] of list) {
        const pts = steps(8, t => [lx * t + Math.sin(t * TAU) * r * .38 * (lx < 0 ? -1 : 1), t * h, lz * t]), w = [.5, .88, 1, .9, .7, .5, .32, .16, 0].map(v => v * r);
        glow(l, 'tongue', swept(pts, w, w.map(v => v * .8), { up: [0, 0, 1] }), colour, x, 0, z, opacity);
      }
    };
    layer('flame0', '#ff4a24', steps(5, (t, i) => { const a = i * TAU / 6 + .5, x = Math.cos(a), z = Math.sin(a); return [x * .24, z * .24, i % 2 ? .52 : .68, .13, x * .13, z * .13]; }));
    layer('flame2', '#ffd21f', [[0, .04, .66, .19, -.06, .02], [-.11, -.08, .46, .12, -.09, -.03], [.13, -.03, .42, .11, .11, 0]]);
    layer('flame2', '#fff3c4', [[.01, .09, .34, .1, .03, .03]]);
    layer('flame1', '#ff8a14', [[0, 0, 1.08, .27, .07, 0], [-.18, .06, .74, .16, -.17, .05], [.17, -.1, .82, .16, .17, -.07]], .6);
    for (let i = 0; i < 5; i++) glow(g, 'ember', sparkle(), i % 2 ? '#ffd21f' : '#ff8a14', 0, .8, 0).scale.setScalar(.4);
  },
  rug(b) { for (const [r, c, y] of [[1.5, PURPLE, .02], [1.15, CREAM, .03], [.8, PINK, .04], [.35, YEL, .05]]) b.cyl(c, r, r, .04, 0, y, 0, r > 1.4 ? .03 : 0, 32); },
  bananarug(b, g) {
    // the sculpted banana, squashed flat
    const o = nana(g, 1, 0, .085, 0, -PI / 2);
    o.scale.set(1.74, 1.74, .27);
    o.castShadow = false;
  },
  striperug(b) {
    b.box(INK, 4, .02, 2.6, 0, .012, 0, 0);
    for (let i = 0; i < 7; i++) b.box([RED, CREAM, ORANGE, YEL, GREEN, CYAN, PURPLE][i], .54, .04, 2.48, -1.65 + i * .55, .025, 0, 0);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(CREAM, .22, .03, .09, s * 2.06, .02, -1.12 + i * .28, 0);
  },
  disco(b, g) {
    b.beam(GREY, .03, [0, 0, 0], [0, -.85, 0], .02, 6);
    const s = part(g, 'spin', 0, -1.5, 0, p => {
      p.ball('#8d97b8', .66, 0, 0, 0, .04, 1, 18);
      for (let j = -3; j <= 3; j++) { const e = j * .39, n = Math.max(4, Math.round(Math.cos(e) * 16)); for (let i = 0; i < n; i++) { const a = (i + j * .5) * TAU / n; p.box([CREAM, GREY, CYAN, '#c9d2ee'][(i + j + 8) % 4], .2, .2, .06, Math.sin(a) * Math.cos(e) * .66, Math.sin(e) * .66, Math.cos(a) * Math.cos(e) * .66, 0, [-e, a, 0]); } }
    });
    for (let i = 0; i < 6; i++) {
      const q = shared(s, 'spark', sparkle(), screens.disco, Math.cos(i * 2.4) * .84, Math.sin(i * 1.7) * .55, Math.sin(i * 2.4) * .84);
      q.lookAt(q.position.x * 2, q.position.y * 2, q.position.z * 2);
    }
    for (let i = 0; i < 6; i++) pool(g, 'dot' + i, .55, [PINK, CYAN, YEL, GREEN, PURPLE, ORANGE][i], -2.2, .8);
  },
  lantern(b, g) {
    b.beam(INK, .025, [0, 0, 0], [0, -.8, 0], 0, 5);
    part(g, 'sway', 0, -.75, 0, p => {
      turned(p, NAVY, [[0, 0], [.2, -.02], [.42, -.16], [0, -.18]]);
      turned(p, NAVY, [[0, -.95], [.3, -.92], [.2, -1.05], [0, -1.08]]);
      turned(p, CREAM, [[0, -.95], [.11, -.93], [.11, -.74], [0, -.72]], 0, 0, 0, .02, 10);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; p.beam(NAVY, .03, [Math.cos(a) * .34, -.15, Math.sin(a) * .34], [Math.cos(a) * .27, -.93, Math.sin(a) * .27], .02, 5); }
    });
    glow(g.getObjectByName('sway'), 'glow', ball(.25), '#ffd968', 0, -.55, 0);
  },
  neon(b, g) {
    soft(b, NAVY, 2.6, 1.4, .14, 0, 0, .07, .06);
    const tube = (pts, mat, closed) => shared(g, 'glow', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], .2)), closed), pts.length * 5, .045, 6, closed), mat, 0, 0, 0);
    // the outline of the sculpted banana, with its ridge
    tube([[-1.06, .6], [-.9, .63], [-.76, .44], [-.5, .21], [-.2, .11], [.15, .11], [.48, .2], [.76, .34], [.96, .44], [1.08, .31], [1, .06], [.78, -.24], [.45, -.47], [.05, -.57], [-.34, -.51], [-.67, -.3], [-.88, -.02], [-.97, .3]], screens.neon, true);
    tube([[-.66, .04], [-.36, -.2], [.05, -.29], [.44, -.2], [.74, .03]], screens.neon);
    tube([[-1.14, -.42], [-.95, -.52], [-.75, -.48]], screens.disco);
    for (const [x, y] of [[.85, -.4], [-.15, .42], [.35, .34]]) shared(g, 'spark', sparkle(), screens.disco, x, y, .2);
  },
  clock(b, g) {
    b.cyl(RED, .65, .65, .18, 0, 0, .09, .045, 26, [PI / 2, 0, 0]); b.cyl(CREAM, .52, .52, .06, 0, 0, .18, 0, 26, [PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.ball(INK, i % 3 ? .025 : .045, Math.sin(a) * .42, Math.cos(a) * .42, .22, 0, 1, 6); }
    part(g, 'min', 0, 0, .24, p => soft(p, INK, .05, .4, .02, 0, .17, 0, .005, undefined, .01));
    part(g, 'hour', 0, 0, .25, p => soft(p, PINK, .08, .28, .02, 0, .11, 0, .005, undefined, .012));
    b.ball(YEL, .06, 0, 0, .27, .015);
  },
  flags(b) {
    b.rope(INK, .03, [-1.5, .4, .1], [1.5, .4, .1], .35, 10);
    for (let i = 0; i < 7; i++) { const t = (i + .5) / 7; b.cyl([PINK, YEL, CYAN, GREEN, PURPLE, ORANGE, RED][i], .01, .2, .5, -1.5 + 3 * t, .14 - Math.sin(t * PI) * .35, .12, .025, 3, [PI, 0, 0]); }
    for (const s of [-1, 1]) b.ball(GOLD, .09, s * 1.5, .4, .1, .03);
  },
  mirror(b, g) {
    // round the two half circles and down the sides without a joint
    const path = (r, h, n = 16) => [...steps(n, t => [Math.cos(t * PI) * r, h + Math.sin(t * PI) * r]), ...steps(n, t => [-Math.cos(t * PI) * r, -h - Math.sin(t * PI) * r])];
    const frame = new THREE.CatmullRomCurve3(path(.62, .38, 12).map(([x, y]) => new THREE.Vector3(x, y, .1)), true, 'centripetal');
    b.add(new THREE.TubeGeometry(frame, 72, .09, 8, true), GOLD, b.at(0, 0, 0), .03);
    b.add(new THREE.ExtrudeGeometry(new THREE.Shape(path(.6, .38).map(([x, y]) => new THREE.Vector2(x, y))), { depth: .06, bevelEnabled: false }), '#9fdcf5', b.at(0, 0, .02), 0);
    for (const [x, y, w] of [[-.22, .34, .5], [0, .12, .28]]) soft(b, '#eafaff', .09, w, .03, x, y, .09, .012, [0, 0, -.7], 0);
    b.ball(PINK, .13, 0, 1.04, .14, .03);
  },
  cup(b) {
    soft(b, DARK, 1.1, .6, 1.1, 0, .3, 0, .09); soft(b, CREAM, .6, .22, .04, 0, .32, .57, .015);
    turned(b, GOLD, [[0, .6], [.36, .6], [.3, .74], [.1, .86], [.1, 1.12], [.28, 1.24], [.48, 1.55], [.55, 2.05], [.6, 2.1], [.52, 2.14], [.42, 1.6], [0, 1.45]]);
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(.27, .07, 8, 16, PI * 1.3), GOLD, b.at(s * .58, 1.75, 0, 0, 0, s > 0 ? -PI * .6 : PI * .3), .03);
    soft(b, '#fff2b0', .08, .36, .03, -.28, 1.72, .415, .014, [-.1, -.6, -.04], 0);
  },
  throne(b) {
    soft(b, GOLD, 1.7, .6, 1.4, 0, .3, 0, .1); soft(b, RED, 1.25, .24, 1.1, 0, .7, .08, .11);
    soft(b, GOLD, 1.5, 2.2, .3, 0, 1.7, -.58, .14); soft(b, RED, 1.05, 1.5, .18, 0, 1.75, -.42, .08);
    for (const s of [-1, 1]) {
      soft(b, GOLD, .3, .55, 1.3, s * .82, .9, 0, .12); b.ball(CYAN, .17, s * .82, 1.25, .6, .03);
      turned(b, GOLD, [[.13, 0], [.13, 2.7], [.22, 2.8], [.1, 3], [0, 3.05]], s * .82, 0, -.6);
    }
    for (const [x, y] of [[-.4, 2.95], [0, 3.1], [.4, 2.95]]) b.cyl(GOLD, .02, .2, .45, x, y, -.58, .03, 5);
    b.ball(PINK, .15, 0, 2.55, -.38, .03);
  },
  goldnana(b, g) {
    turned(b, NAVY, [[0, 0], [.7, 0], [.66, .18], [.45, .3], [.4, .95], [.55, 1.05], [0, 1.08]]);
    ring(b, GOLD, .56, .03, 0, 1.03, 0, PI / 2, .012); ring(b, GOLD, .64, .03, 0, .2, 0, PI / 2, .012);
    soft(b, CREAM, .42, .24, .08, 0, .62, .41, .03);
    const spin = new THREE.Group(); spin.name = 'spin'; spin.position.y = 1.9; g.add(spin);
    nana(spin, .82, 0, 0, 0, 0, 0, -PI / 2 + .12, 'goldban');
    for (let i = 0; i < 3; i++) glow(g, 'twinkle' + i, sparkle(), '#fff6c9', [-.55, .6, .1][i], [2.4, 1.7, 2.75][i], .25);
  },
  fountain(b, g) {
    turned(b, GREY, [[0, 0], [1.05, 0], [1.1, .45], [.98, .52], [.9, .4], [0, .35]]);
    turned(b, GREY, [[.16, .3], [.13, 1.05], [.5, 1.2], [.55, 1.35], [.4, 1.3], [0, 1.25]]);
    glow(g, 'water', new THREE.CircleGeometry(.93, 24).rotateX(-PI / 2), '#4be1ff', 0, .44, 0);
    part(g, 'spin', 0, 1.95, 0, p => { p.cyl('#8ff5ff', 0, .36, .42, 0, .21, 0, .035, 6); p.cyl('#5fd6ff', .36, 0, .42, 0, -.21, 0, .035, 6); });
    for (let i = 0; i < 8; i++) glow(g, 'drop' + i, ball(.08, 6), '#bff1ff', 0, 1.3, 0);
  },
};

// ---------- the trophies that show something of yours ----------
const flat = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const coreGun = s => ['minigun', 'shotgun', 'sniper', 'rpg', 'boomerang'][s % 5];
const posters = new Map(), badges = new Map(), waiting = [];
function posterMat(s) {
  let m = posters.get(s);
  if (m) return m;
  const c = canvas(210, 280), x = c.getContext('2d'), src = pic(`gun:${coreGun(s)}:${s}`, 232, 1), name = SKINS[s]?.[0] || '';
  const draw = () => {
    x.fillStyle = `hsl(${s * 67 % 360} 75% 55%)`; x.fillRect(0, 0, 210, 280);
    x.fillStyle = '#ffffff33';
    for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(105, 125); x.arc(105, 125, 260, i * .5236, i * .5236 + .26); x.fill(); }
    if (src.dataset.ready) x.drawImage(src, -4, 50, 218, 179);
    x.fillStyle = INK; x.fillRect(0, 224, 210, 56);
    x.fillStyle = YEL; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${Math.min(28, 250 / Math.max(6, name.length) * 1.1)}px Bungee, sans-serif`;
    x.fillText(name.toUpperCase(), 105, 253, 196);
    m.map.needsUpdate = true;
  };
  m = new THREE.MeshBasicMaterial({ map: flat(c) });
  posters.set(s, m);
  draw();
  if (!src.dataset.ready) waiting.push(() => src.dataset.ready ? (draw(), true) : false);
  return m;
}
// an inline drawing as a flat picture
function drawn(key, svg) {
  let m = badges.get(key);
  if (m) return m;
  const c = canvas(192, 192), img = new Image();
  m = new THREE.MeshBasicMaterial({ map: flat(c), transparent: true, alphaTest: .4 });
  badges.set(key, m);
  img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, 192, 192); m.map.needsUpdate = true; };
  img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" '));
  return m;
}
// the brass plate under a gun
function plate(name) {
  let m = badges.get('plate' + name);
  if (m) return m;
  const c = canvas(336, 64), x = c.getContext('2d');
  m = new THREE.MeshBasicMaterial({ map: flat(c), transparent: true });
  badges.set('plate' + name, m);
  const draw = () => {
    x.clearRect(0, 0, 336, 64); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '36px Bungee, sans-serif';
    x.fillText(String(name).toUpperCase(), 168, 35, 320);
    m.map.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return m;
}
// pictures that were still on the way
export function tend() { for (let i = waiting.length; i--;) if (waiting[i]()) waiting.splice(i, 1); }

const gunOf = a => GUNS[a % GUNS.length];
function gunOn(g, k, s, len, z) {
  const q = showGun(k, SKINS[s] ? s : 0, G.scene, len), turn = new THREE.Group();
  turn.name = 'gun'; turn.rotation.y = PI / 2; turn.position.z = z; turn.add(q.g); g.add(turn);
  q.g.traverse(o => { o.castShadow = false; });
  g.userData.gun = q;
  // the real one may still be on its way
  if (!G.assets.has(k)) { G.assets.want(k); g.userData.toy = k; }
  return turn;
}
const SHOW = {
  poster(b, g, a) { soft(b, DARK, 1.5, 2, .12, 0, 0, .06, .05); shared(g, 'art', plane(1.3, 1.8), posterMat(SKINS[a] ? a : 0), 0, 0, .13); b.ball(YEL, .07, 0, .96, .14, .02); },
  mount(b, g, a, s) {
    // a trophy board with rounded ends, brass screws, two hooks and the name of what hangs there
    const board = (kx, ky) => {
      const q = new THREE.Shape(), P = (x, y) => [x * kx, y * ky];
      q.moveTo(...P(-1, .54)); q.quadraticCurveTo(...P(0, .6), ...P(1, .54));
      q.quadraticCurveTo(...P(1.04, .34), ...P(1.21, .3)); q.quadraticCurveTo(...P(1.3, 0), ...P(1.21, -.3)); q.quadraticCurveTo(...P(1.04, -.34), ...P(1, -.54));
      q.quadraticCurveTo(...P(0, -.6), ...P(-1, -.54));
      q.quadraticCurveTo(...P(-1.04, -.34), ...P(-1.21, -.3)); q.quadraticCurveTo(...P(-1.3, 0), ...P(-1.21, .3)); q.quadraticCurveTo(...P(-1.04, .34), ...P(-1, .54));
      return q;
    };
    slab(b, WOOD, board(1, 1), 0, .08, .045);
    slab(b, LIGHT, board(.88, .82), .125, .03, .015, 0);
    slab(b, DARK, board(.84, .74), .14, .03, .012, 0);
    for (const x of [-1.12, 1.12]) { b.cyl(GOLD, .075, .075, .06, x, 0, .18, .022, 12, [PI / 2, 0, 0]); soft(b, '#a86c00', .1, .022, .02, x, 0, .215, .005, [0, 0, x]); }
    for (const x of [-.5, .5]) { b.beam(GOLD, .035, [x, -.22, .16], [x, -.22, .4], .02); b.ball(GOLD, .055, x, -.2, .41, .02, 1, 8); }
    const k = gunOf(a);
    soft(b, GOLD, .92, .2, .06, 0, -.43, .19, .025);
    shared(g, 'art', plane(.84, .16), plate(WEAPONS[k]?.n || k), 0, -.43, .232);
    gunOn(g, k, s, 1.9, .42);
  },
  medal(b, g, a, n) {
    const l = clamp(n, 1, 5);
    // arched at the top
    const board = k => {
      const q = new THREE.Shape(), P = (x, y) => [x * k, y * k];
      q.moveTo(...P(-.48, -.8)); q.lineTo(...P(.48, -.8)); q.quadraticCurveTo(...P(.6, -.8), ...P(.6, -.68)); q.lineTo(...P(.6, .42));
      q.bezierCurveTo(...P(.6, .66), ...P(.34, .84), ...P(0, .84)); q.bezierCurveTo(...P(-.34, .84), ...P(-.6, .66), ...P(-.6, .42));
      q.lineTo(...P(-.6, -.68)); q.quadraticCurveTo(...P(-.6, -.8), ...P(-.48, -.8));
      return q;
    };
    slab(b, WOOD, board(1), 0, .08, .045);
    slab(b, GOLD, board(.87), .125, .03, .015, 0);
    slab(b, NAVY, board(.82), .128, .045, .012, 0);
    b.ball(GOLD, .09, 0, .86, .1, .03);
    for (const x of [-.46, .46]) b.ball(GOLD, .045, x, -.66, .18, .018, 1, 8);
    for (const x of [-.26, .26]) { b.beam(GOLD, .028, [x, -.66, .16], [x, -.66, .31], .018); b.ball(GOLD, .042, x, -.645, .31, .016, 1, 8); }
    shared(g, 'art', plane(.94, .96), drawn('medal' + l, medal(l)), 0, .2, .206);
    gunOn(g, gunOf(a), G.save.data.skin, .84, .3).position.y = -.5;
  },
  badge(b, g, a, c) {
    const i = clamp(a, 0, RANKS.length - 1);
    // a shield on a cord, two ribbon tails in the colour of the rank under it
    const shield = k => {
      const q = new THREE.Shape(), P = (x, y) => [x * k, y * k - .02 * (1 - k)];
      q.moveTo(...P(-.74, .68)); q.quadraticCurveTo(...P(0, .9), ...P(.74, .68)); q.lineTo(...P(.74, -.1));
      q.bezierCurveTo(...P(.72, -.5), ...P(.38, -.72), ...P(0, -.86)); q.bezierCurveTo(...P(-.38, -.72), ...P(-.72, -.5), ...P(-.74, -.1)); q.lineTo(...P(-.74, .68));
      return q;
    };
    const tail = s => {
      const q = new THREE.Shape();
      q.moveTo(s * .04, -.62); q.lineTo(s * .3, -.62); q.lineTo(s * .52, -1.04); q.lineTo(s * .36, -.98); q.lineTo(s * .27, -1.1);
      return q;
    };
    for (const s of [-1, 1]) slab(b, RANKS[i].c, tail(s), .045, .03, .012, .03);
    slab(b, WOOD, shield(1), .02, .08, .045);
    slab(b, LIGHT, shield(.88), .14, .03, .015, 0);
    slab(b, RANKS[i].dark, shield(.83), .15, .038, .012, 0);
    for (const s of [-1, 1]) { b.beam(INK, .016, [s * .42, .74, .08], [0, .93, .08], 0, 5); b.ball(GOLD, .055, s * .62, .61, .19, .02, 1, 8); }
    b.ball(GOLD, .06, 0, .93, .09, .022, 1, 8); b.ball(GOLD, .065, 0, -.75, .18, .022, 1, 8);
    shared(g, 'art', plane(1.14, 1.14), drawn(`rank${i}.${c | 0}`, badge(i, 0, clamp(c | 0, 0, 10))), 0, .02, .22);
  },
  stand(b, g, a, c) {
    turned(b, NAVY, [[0, 0], [.8, 0], [.76, .16], [.62, .22], [.66, .34], [0, .36]]);
    ring(b, YEL, .69, .04, 0, .3, 0, PI / 2, .015);
    const q = showMonke({ char: CHARS[c] ? c : 0, fit: FITS[a] ? a : 0 });
    q.g.position.y = .36; q.g.scale.setScalar(.92); g.add(q.g);
    g.userData.monke = q;
  },
};

const made = new Map();
// a new piece of kind t. Those that show something of yours are built each time
export function make(t, a = 0, c = 0) {
  const k = ITEMS[t].k, own = SHOW[k];
  if (!own && made.has(t)) return made.get(t).clone(true);
  const g = new THREE.Group(), b = new Batch();
  if (own) own(b, g, a, c); else MAKE[k](b, g);
  if (b.p.length) { const o = b.mesh(mats.decor); g.add(o); }
  g.userData.own = !!own;
  if (own) return g;
  made.set(t, g);
  return g.clone(true);
}
// what a piece made for itself goes, what came from files or is shared stays
export function free(o) {
  if (!o.userData.own) return;
  o.userData.monke?.drop();
  o.userData.gun?.g.removeFromParent();
  o.traverse(m => m.geometry?.dispose());
}
