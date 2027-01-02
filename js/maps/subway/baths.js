// Baths: the old grand baths under the city. A half drained pool with the diving tower standing in it, a hot pool that
// still steams, an arcade with a walk on top, changing cabins and a bar. Marble, turquoise, coral and gold
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Plan, Batch, rise, palm, umbrella, mats, INK, CREAM } from '../../world/build.js';
import { tiles, flat, disc, word, tube } from './kit.js';

const MARBLE = '#f6ead6', SHADE = '#dccbb8', AQUA = '#35bcae', DEEP = '#1d6a78', CORAL = '#ff7466', GOLD = '#f4b63c';
const STONE = '#e9e4ee', SLIME = '#93d62c', NEON = '#5ff2ff', PLANKC = '#b57d52';

const POOL = { x0: 63, z0: 62, x1: 84, z1: 80 };       // outer edge of the deck round it
const SPRING = [87, 55];                               // the hot pool
const COLS = [54, 60, 67, 73, 79, 85];

function pool() {
  const s = new Plan('bath pool'), { x0, z0, x1, z1 } = POOL;
  for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
    const d = Math.min(x - x0, x1 - 1 - x, z - z0, z1 - 1 - z);
    if (d < 2) s.set(x, 0, z, d ? AQUA : MARBLE);
  }
  // wide steps over the rim, outside and in
  const step = i => (i % 2 ? MARBLE : SHADE);
  rise(s, 61, 0, 67, 2, 7, 'e', 2, step); rise(s, 65, 0, 67, 2, 7, 'w', 2, step);
  rise(s, 69, 0, 60, 2, 6, 's', 2, step); rise(s, 69, 0, 64, 2, 6, 'n', 2, step);
  rise(s, 68, 0, 80, 2, 6, 'n', 2, step); rise(s, 68, 0, 76, 2, 6, 's', 2, step);

  // ---------- the diving tower: two decks and two boards, up from the deep end
  for (const [x, z] of [[78, 69], [82, 69], [78, 77], [82, 77]]) s.fill(x, 0, z, 1, 4, 1, (i, j) => (j % 2 ? CORAL : MARBLE));
  s.fill(78, 4, 69, 5, 1, 9, (i, j, k) => (i == 0 || i == 4 || k == 8 ? CORAL : MARBLE));
  for (const [x, z] of [[78, 69], [82, 69], [78, 72], [82, 72]]) s.fill(x, 5, z, 1, 3, 1, (i, j) => (j % 2 ? MARBLE : CORAL));
  s.fill(78, 8, 69, 5, 1, 4, CORAL);
  s.fill(75, 4, 70, 3, 1, 1, GOLD); s.fill(76, 8, 70, 2, 1, 1, GOLD);
  rise(s, 79, 0, 64, 5, 2, 's', 1, i => (i % 2 ? DEEP : AQUA));
  rise(s, 81, 5, 73, 4, 2, 'n', 1, i => (i % 2 ? DEEP : AQUA));
  return s;
}

function hall() {
  const s = new Plan('bath hall');
  // ---------- the arcade in the south, walked on top
  for (const x of COLS) for (const z of [86, 89]) {
    s.fill(x, 0, z, 1, 4, 1, (i, j) => (j == 0 ? DEEP : j == 3 ? GOLD : MARBLE));
    for (const d of [-1, 1]) if (x + d > 53 && x + d < 86) s.set(x + d, 3, z, MARBLE);
  }
  s.fill(54, 4, 86, 32, 1, 4, (i, j, k) => (k == 0 || k == 3 ? AQUA : (i + k) & 1 ? MARBLE : SHADE));
  const up = i => (i % 2 ? MARBLE : SHADE);
  rise(s, 49, 0, 86, 5, 3, 'e', 1, up); rise(s, 86, 0, 86, 5, 3, 'w', 1, up);

  // ---------- the rim of the hot pool, open to the west and the south
  const [cx, cz] = SPRING;
  for (let x = cx - 5; x < cx + 5; x++) for (let z = cz - 5; z < cz + 5; z++) {
    const u = x + .5 - cx, v = z + .5 - cz, d = Math.hypot(u, v);
    if (d > 3 && d <= 4.3 && !(u < 0 && Math.abs(v) < 1.2) && !(v > 0 && Math.abs(u) < 1.2)) s.set(x, 0, z, (x + z) & 1 ? CORAL : MARBLE);
  }

  // ---------- changing cabins between the two gates
  const wall = (i, j) => (j == 2 ? GOLD : j ? AQUA : DEEP);
  s.fill(64, 0, 46, 13, 3, 1, wall);
  for (const x of [64, 68, 72, 76]) s.fill(x, 0, 47, 1, 3, 2, wall);
  s.fill(64, 3, 46, 13, 1, 3, (i, j, k) => (k == 2 ? MARBLE : i & 1 ? CORAL : '#ff9487'));

  // ---------- the counter of the bar
  const counter = (i, j, k) => ((i + k) & 1 ? CORAL : MARBLE);
  s.fill(51, 0, 67, 5, 1, 1, counter); s.fill(51, 0, 68, 1, 1, 5, counter);
  return s;
}

// ---------- small things
const seg8 = (b, c, r, x, y, z, ink = .03, sy = 1) => b.ball(c, r, x, y, z, ink, sy, 8);
function duck(b, x, y, z, s, ry) {
  const c = Math.cos(ry), n = Math.sin(ry), at = (u, v) => [x + u * c * s + v * n * s, z - u * n * s + v * c * s];
  b.ball('#ffd52e', .6 * s, x, y + .4 * s, z, .04 * Math.min(1.5, s), .75, 10);
  let [px, pz] = at(.38, 0); seg8(b, '#ffd52e', .36 * s, px, y + .98 * s, pz, .035);
  [px, pz] = at(.76, 0); b.box('#ff8a2a', .3 * s, .13 * s, .3 * s, px, y + .92 * s, pz, .025, ry);
  for (const q of [-.17, .17]) { [px, pz] = at(.65, q); seg8(b, INK, .06 * s, px, y + 1.08 * s, pz, 0); }
  [px, pz] = at(-.52, 0); seg8(b, '#ffd52e', .19 * s, px, y + .66 * s, pz, .02);
}
// a marble athlete with swimming goggles, looking to ry
function statue(b, x, z, ry, pose) {
  const k = new Batch();
  k.box(DEEP, 1.4, 1.1, 1.4, 0, .55, 0, .06); k.box(GOLD, 1.55, .18, 1.55, 0, 1.18, 0, .03);
  for (const q of [-.24, .24]) { k.cyl(STONE, .17, .14, 1.15, q, 1.85, 0, .035, 8); k.box(STONE, .3, .14, .46, q, 1.34, .08, .025); }
  k.cyl(CORAL, .42, .36, .42, 0, 2.5, 0, .04, 10);                       // trunks, the only colour they got
  k.cyl(STONE, .55, .38, 1, 0, 3.15, 0, .05, 10);
  k.ball(STONE, .42, 0, 4.05, 0, .045, 1, 12);
  for (const q of [-.44, .44]) seg8(k, STONE, .16, q, 4.08, 0);
  for (const q of [-.17, .17]) { k.add(new TorusGeometry(.14, .045, 5, 10), INK, k.at(q, 4.12, .39), .02); seg8(k, NEON, .11, q, 4.12, .37, 0, 1); }
  k.beam(INK, .03, [-.3, 4.12, .33], [-.4, 4.14, -.1], 0, 4); k.beam(INK, .03, [.3, 4.12, .33], [.4, 4.14, -.1], 0, 4);
  const arm = (a, e, h) => { k.beam(STONE, .13, a, e, .035, 6); k.beam(STONE, .11, e, h, .035, 6); seg8(k, STONE, .14, ...h); };
  if (pose == 0) {                                                       // ready to dive
    for (const q of [-1, 1]) arm([q * .5, 3.45, 0], [q * .75, 3.9, .35], [q * .2, 4.5, .75]);
  } else if (pose == 1) {                                                // in a ring, hands on hips
    for (const q of [-1, 1]) arm([q * .5, 3.45, 0], [q * 1, 2.95, -.1], [q * .45, 2.65, .1]);
    k.add(new TorusGeometry(.75, .24, 7, 14).rotateX(Math.PI / 2), CORAL, k.at(0, 2.72, 0), .04);
    duck(k, 0, 2.8, .8, .45, -Math.PI / 2);
  } else {                                                               // with a plunger held high
    arm([-.5, 3.45, 0], [-.85, 2.9, 0], [-.55, 2.55, .25]);
    arm([.5, 3.45, 0], [.95, 3.8, .1], [.9, 4.55, .15]);
    k.beam(PLANKC, .06, [.9, 4.1, .15], [.9, 5.5, .15], .03, 6); k.cyl(CORAL, .14, .34, .34, .9, 5.62, .15, .04, 10);
  }
  const m = k.mesh(mats.decor, true);
  m.position.set(x, 0, z); m.rotation.y = ry;
  return m;
}
// the half pipe from the top deck into the pool
function flume(b, post) {
  const curve = new CatmullRomCurve3([[78.1, 9.2, 72], [75.2, 8.4, 72.6], [72.4, 7, 74.2], [73, 5.4, 77], [75.8, 4, 76.6], [75.4, 2.7, 74.2], [72.6, 1.6, 73.6], [69.6, .75, 75], [67.4, .55, 75]].map(p => new Vector3(...p)));
  const N = 34, M = 8, side = new Vector3(), UP = new Vector3(0, 1, 0), at = [];
  for (let i = 0; i <= N; i++) { const t = i / N, p = curve.getPoint(t); side.crossVectors(curve.getTangent(t), UP).normalize(); at.push([p, side.clone()]); }
  const ring = ([p, s], a, R) => [p.x + s.x * Math.cos(a) * R, p.y + .75 - Math.sin(a) * R, p.z + s.z * Math.cos(a) * R];
  const skin = (R, c, ink) => {
    for (let half = 0; half < 2; half++) {
      const p = [], ix = [];
      for (let i = half; i <= N; i += 1) for (let j = 0; j <= M; j++) p.push(...ring(at[i], j / M * Math.PI, R));
      for (let i = half; i < N; i += 2) { const o = (i - half) * (M + 1); for (let j = 0; j < M; j++) ix.push(o + j, o + j + M + 1, o + j + 1, o + j + 1, o + j + M + 1, o + j + M + 2); }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
      b.add(g, half ? MARBLE : c, b.at(0, 0, 0), ink);
    }
  };
  skin(.85, CORAL, 0); skin(.94, CORAL, 0);
  for (const a of [0, Math.PI]) for (let i = 0; i < N; i++) b.beam(GOLD, .1, ring(at[i], a, .9), ring(at[i + 1], a, .9), .025, 5);
  for (const i of [5, 11, 17, 23, 29]) {
    const p = at[i][0];
    b.beam(DEEP, .11, [p.x, 0, p.z], [p.x, p.y - .1, p.z], .035, 7);
    post(p.x, p.z, .18, Math.max(.6, p.y - .2));
    if (p.y < 3) post(p.x, p.z, .8, .8, Math.max(0, p.y - .2));
  }
}
// an arch of gold between two posts, flat against a wall or a face. across: it spans along z
function arch(b, x, z, y, rx, ry, across, c = GOLD, r = .11) {
  const P = i => { const a = i / 10 * Math.PI, u = Math.cos(a) * rx; return [across ? x : x + u, y + Math.sin(a) * ry, across ? z + u : z]; };
  for (let i = 0; i < 10; i++) b.beam(c, r, P(i), P(i + 1), .025, 5);
}

export default {
  at: 'se', name: 'Baths', wave: 16, sign: NEON, skin: ['#a8d8d0', '#d8f0e6'], kinds: ['sewage', 'nurse'],
  // waves along the top of the wall, and here and there a duck that sits them out
  top(b, x, l, n) {
    b.box(MARBLE, l, .22, 1, x, 3.44, 0, .03);
    for (let u = .5; u < l - .2; u += 1) b.cyl(u % 2 < 1 ? AQUA : DEEP, .46, .46, .84, x - l / 2 + u, 3.55, 0, .03, 10, [Math.PI / 2, 0, 0]);
    if (n % 3 == 1) duck(b, x, 3.92, 0, .65, n % 2 ? 0 : Math.PI);
  },
  spawns: [[89.5, 47.5, 'gap'], [89.5, 66, 'gap'], [70, 90.8, 'hole'], [47.6, 90.5, 'gap'], [47.6, 69.5, 'hole'], [73.5, 71, 'grave'], [70, 53, 'hole']],
  crates: [[80, 70.5, 9], [76.5, 87.5, 5], [67, 77], [89, 81], [47.5, 49]],
  power: [[79.5, 75.5, 5], [58, 87.5, 5], [83, 87.5, 5], [68, 66], [87, 58], [54, 70], [70, 48], [89, 73]],
  players: [[55, 56], [73, 57], [57, 80], [88, 71]],
  props: [
    { k: 'ball', x: 73, z: 66.5 }, { k: 'ball', x: 66, z: 72.5 }, { k: 'ball', x: 58, z: 51 },
    { k: 'barrel', x: 85.4, z: 63.5 }, { k: 'barrel', x: 52.5, z: 83 }, { k: 'gas', x: 60.5, z: 84.8 }, { k: 'gas', x: 74.5, z: 51 },
    { k: 'vend', x: 63, z: 47.4, yaw: 0 }, { k: 'glass', x: 53, z: 67.5, y: 1 }, { k: 'glass', x: 51.5, z: 71, y: 1 },
    { k: 'cone', x: 66.5, z: 59 }, { k: 'trash', x: 56.5, z: 74 }, { k: 'tire', x: 89.5, z: 78 }, { k: 'hydrant', x: 48, z: 53 },
  ],
  plans() { return [pool(), hall()]; },
  dress({ m, root, b, lights, g, glow, r, post, hang, group, neon, lamp }) {
    const made = (draw, mat = mats.decor) => { const k = new Batch(); draw(k); return k.mesh(mat, mat == mats.decor); };
    const on = (hold, draw, mat) => hang(made(draw, mat), hold);
    const { x0, z0, x1, z1 } = POOL, [hx, hz] = SPRING;

    // ---------- floors: marble with aqua checks, a carpet of tiles from every gate
    flat(g, SHADE, 46.6, 46.6, 68.5, 68.5, .006);
    tiles(g, [45, 45, 92, 92], r, '#d3c9b6', '#c6d2c4');
    for (const [x, z, across] of [[59.5, 51, 0], [79.5, 51, 0], [51, 59.5, 1], [51, 79.5, 1]]) {
      flat(g, DEEP, across ? 11 : 4.4, across ? 4.4 : 11, x, z, .018);
      flat(g, MARBLE, across ? 10.6 : 3.8, across ? 3.8 : 10.6, x, z, .024);
      for (let i = -2; i <= 2; i++) flat(g, i & 1 ? GOLD : CORAL, 1.25, 1.25, x + (across ? i * 2.1 : 0), z + (across ? 0 : i * 2.1), .03, Math.PI / 4);
    }
    // round the pool a border of deep blue with gold corners
    for (const [x, z, w, d] of [[(x0 + x1) / 2, z0 - 2.7, x1 - x0 + 6, .7], [(x0 + x1) / 2, z1 + 2.7, x1 - x0 + 6, .7], [x0 - 2.7, (z0 + z1) / 2, .7, z1 - z0 + 4.7], [x1 + 2.7, (z0 + z1) / 2, .7, z1 - z0 + 4.7]]) flat(g, AQUA, w, d, x, z, .036);
    for (const x of [x0 - 2.7, x1 + 2.7]) for (const z of [z0 - 2.7, z1 + 2.7]) flat(g, GOLD, 1.5, 1.5, x, z, .042, Math.PI / 4);
    // a sun of tiles in the open corner
    for (const [R, c, y] of [[5, DEEP, .044], [4.4, MARBLE, .049], [2.2, CORAL, .064], [1.4, GOLD, .069]]) disc(g, c, R, 54, 54.5, y, 24);
    for (let i = 0; i < 8; i++) flat(g, i & 1 ? AQUA : GOLD, 4.2, .55, 54 + Math.cos(i * .7854) * 2.6, 54.5 + Math.sin(i * .7854) * 2.6, .054 + (i & 1) * .004, -i * .7854);

    // ---------- the pool: pale at the shallow end, what is left of the water at the deep one
    flat(g, '#8fe0d6', 18, 14, 73.5, 71, .05);
    for (let x = 66; x < 82; x += 2) for (let z = 65; z < 78; z += 2) if ((x / 2 + (z - 1) / 2) & 1) flat(g, '#b6ece2', 1.94, 1.94, x + 1, z + 1, .056);
    for (const z of [68, 74]) { flat(g, DEEP, 12, .45, 71.5, z, .062); for (const x of [65.6, 77.4]) flat(g, DEEP, .45, 1.8, x, z, .068); }
    flat(g, '#2aa7b8', 7.2, 14, 78.9, 71, .074);
    for (const [x, z, q] of [[75.4, 66, 1.5], [75.2, 69.4, 1.1], [75.5, 73, 1.4], [75.3, 76.4, 1.2]]) disc(g, '#2aa7b8', q, x, z, .079, 10);
    for (let i = 0; i < 12; i++) flat(lights, '#d6fffa', .5 + r() * 1.2, .09, 76 + r() * 6, 64.6 + r() * 12.8, .082 + i * .0006, r() * .4 - .2);
    // the drain the dead come up
    disc(g, DEEP, 1.2, 73.5, 71, .088, 14); for (let i = -2; i <= 2; i++) flat(g, INK, .18, 1.9 - Math.abs(i) * .25, 73.5 + i * .42, 71, .093);
    // floats and a rope of corks across the deep end
    for (let z = 64.6; z < 69; z += .6) seg8(b, (z / .6 | 0) & 1 ? CORAL : MARBLE, .17, 74.6, .2, z, .02);
    duck(b, 76.8, .05, 66.4, 1.5, 2.4); post(76.8, 66.4, .8, 1.6);
    duck(b, 81, .05, 75.2, .7, 4); duck(b, 66.5, .02, 65.5, .55, .6);
    for (const [x, z, c] of [[77, 75.8, CORAL], [66.8, 75.8, GOLD]]) b.add(new TorusGeometry(.75, .28, 7, 16).rotateX(Math.PI / 2), c, b.at(x, .32, z), .045);

    // ---------- the flume and the tower's rails, sign and bulbs
    const top = [[78, 8, 69], [82, 8, 69], [78, 8, 72], [82, 8, 72]];
    const slide = new Batch(); flume(slide, post); hang(slide.mesh(mats.decor, true), [[78, 8, 72], [78, 4, 69]]);
    on(top, k => {
      for (const [a, c] of [[[78.1, 69.1], [82.9, 69.1]], [[82.9, 69.1], [82.9, 72.9]]]) {
        for (let i = 0; i <= 4; i++) { const x = a[0] + (c[0] - a[0]) * i / 4, z = a[1] + (c[1] - a[1]) * i / 4; k.beam(GOLD, .06, [x, 9, z], [x, 10.1, z], .02, 5); }
        k.beam(GOLD, .09, [a[0], 10.1, a[1]], [c[0], 10.1, c[1]], .025, 6);
      }
      // the mast with the flag of the house
      k.beam(DEEP, .1, [82.5, 9, 69.5], [82.5, 11.8, 69.5], .03, 6);
      k.box(CORAL, 1.7, .9, .08, 81.6, 11.25, 69.5, .03); k.box(MARBLE, 1.7, .24, .12, 81.6, 11.25, 69.5, 0);
    });
    // DIVE in lights, turned to the two west gates and the north ones
    const dive = group(79.6, 10.75, 69.6, ...neon(2.5, .9, (a, off) => { word(a, off, 'DIVE', 0, 0, .36, NEON, 2); tube(a, CORAL, [[-2.25, -.74], [2.25, -.74]], .08, .16); }, 31));
    dive.rotation.y = -Math.PI * .75; hang(dive, top);
    // tubes of light round both decks and up the legs, so that the tower shows from every gate
    for (const [y, z, hold, c] of [[4.5, 77, [[78, 4, 69], [82, 4, 76]], NEON], [8.5, 72, top, '#ff5a8a']]) on(hold, k => {
      tube(k, c, [[77.92, y], [83.08, y]], .09, 68.92); tube(k, c, [[77.92, y], [83.08, y]], .09, z + 1.08);
      for (const x of [77.92, 83.08]) k.beam(c, .09, [x, y, 68.92], [x, y, z + 1.08], 0, 5);
    }, glow);
    for (const [x, z] of [[77.9, 68.9], [83.1, 68.9]]) on([[x | 0, 3, 69]], k => k.beam('#ffd27a', .07, [x, .2, z], [x, 4.4, z], 0, 5), glow);

    // boards with springs and what hangs from them
    on([[76, 8, 70], [77, 8, 70]], k => { k.beam(INK, .03, [76.2, 8, 70.5], [76.2, 6.6, 70.5], 0, 4); k.add(new TorusGeometry(.55, .18, 6, 14), CORAL, k.at(76.2, 6, 70.5, 0, .5), .035); });

    // strings of bulbs from the tower down to posts at the corners of the pool
    const posts = [[x0 - .8, z0 - .8], [x0 - .8, z1 + .8], [x1 + .8, z1 + .8], [x1 + .8, z0 - .8]];
    for (const [x, z] of posts) { b.cyl(DEEP, .09, .15, 5, x, 2.5, z, .035, 7); seg8(b, GOLD, .22, x, 5.1, z); post(x, z, .16, 5); }
    const string = (a, c, sag) => {
      b.rope(INK, .025, a, c, sag, 7);
      for (let i = 1; i < 8; i++) { const t = i / 8; seg8(lights, ['#ffd27a', CORAL, NEON][i % 3], .14, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - .17, a[2] + (c[2] - a[2]) * t, 0); }
    };
    const P = posts.map(([x, z]) => [x, 5, z]);
    string(P[0], P[1], .9); string(P[0], P[3], 1); string(P[1], P[2], 1);

    // ---------- the hot pool: it glows, it steams, and the fountain in it still runs
    disc(lights, '#2fe0c0', 3.35, hx, hz, .05, 24); disc(lights, '#8dffe0', 2.2, hx + .2, hz - .1, .058, 18); disc(lights, '#e0fff4', .9, hx - .5, hz + .6, .066, 12);
    // a golden banana on a plinth, as big as the man who paid for it
    b.cyl(MARBLE, .6, .85, .9, hx + .8, .45, hz - .8, .05, 10);
    const peel = [[.25, .8, 0], [.85, 1.5, 0], [1.05, 2.4, 0], [.8, 3.3, 0], [.2, 3.95, 0]].map(([u, y]) => [hx + .6 + u * .75, y, hz - 1.4 + u * .95]);
    const thick = [.3, .58, .56, .3];
    for (let i = 0; i < 4; i++) { b.beam(GOLD, thick[i], peel[i], peel[i + 1], .05, 7); if (i) seg8(b, GOLD, Math.min(thick[i], thick[i - 1]) + .04, ...peel[i], 0); }
    b.beam('#6b4a2a', .14, peel[4], [peel[4][0] - .25, 4.25, peel[4][2] - .3], .03, 6);
    for (let i = 1; i < 6; i++) seg8(lights, '#bffff0', .12, peel[4][0] - .25 - i * .35, 4.25 + i * .12 - i * i * .14, peel[4][2] - .3 - i * .15, 0);
    post(hx + .8, hz - .8, .8, 2.2);
    // somebody's head, still enjoying it
    b.ball('#9dbb86', .45, hx - 1.4, .35, hz - 1.2, .04, 1, 10); b.ball(MARBLE, .47, hx - 1.4, .55, hz - 1.2, .03, .55, 10);
    for (const u of [-.17, .17]) seg8(b, INK, .09, hx - 1.75, .45, hz - 1.05 + u, 0);
    const mist = new MeshBasicMaterial({ color: '#e8fff8', transparent: true, opacity: .2, depthWrite: false });
    m.own.push(mist);
    const puff = new SphereGeometry(.6, 8, 6), steam = [...Array(9)].map((_, i) => { const o = new Mesh(puff, mist); o.position.set(hx + Math.cos(i * 2.4) * (1 + i % 3 * .6), 1, hz + Math.sin(i * 2.4) * (1 + i % 3 * .6)); root.add(o); return o; });

    // ---------- the arcade: gold arches, a rail on top
    for (let i = 0; i < COLS.length - 1; i++) {
      const a = COLS[i] + 1, c = COLS[i + 1], x = (a + c) / 2, half = (c - a) / 2;
      on([[COLS[i], 3, 86], [COLS[i + 1], 3, 86]], k => { arch(k, x, 85.94, 2, half, 2.2, false); seg8(k, CORAL, .3, x, 4.4, 85.9); });
    }
    for (let x = 54.5; x < 86; x += 6.2) on([[x | 0, 4, 89], [Math.min(85, x + 6 | 0), 4, 89]], k => {
      const w = Math.min(6.2, 85.8 - x);
      k.beam(GOLD, .1, [x, 6.05, 89.85], [x + w, 6.05, 89.85], .025, 6);
      for (let u = 0; u <= w; u += w / 4) k.beam(MARBLE, .09, [x + u, 5, 89.85], [x + u, 6, 89.85], .025, 6);
    });
    for (const x of [57, 63.5, 70, 76, 82]) on([[x | 0, 4, 87]], k => { k.beam(INK, .02, [x, 4, 87.8], [x, 3.6, 87.8], 0, 3); seg8(k, '#ffe6a8', .24, x, 3.45, 87.8, 0); }, glow);

    // ---------- the walls of the hall, east and south: pilasters, arched windows, a band of tiles
    for (const [across, from] of [[true, 47], [false, 47]]) for (let i = 0; i <= 7; i++) {
      const u = from + i * 6.2, w = 92.05, P = (v, y, off = 0) => (across ? [w - off, y, v] : [v, y, w - off]);
      b.box(MARBLE, across ? .35 : .8, 6, across ? .8 : .35, ...P(u, 3), .045);
      b.box(GOLD, across ? .5 : 1.1, .35, across ? 1.1 : .5, ...P(u, 6.15), .035);
      if (i == 7) continue;
      const [x, y, z] = P(u + 3.1, 4.6, .1);
      arch(b, x, z, y, 2.3, 2.3, across, i & 1 ? CORAL : GOLD, .16);
      for (const [dv, h] of [[-1.15, 2.2], [0, 2.7], [1.15, 2.2]]) lights.box((i + (across ? 0 : 1)) & 1 ? '#7fe9ff' : '#ffd9a0', across ? .08 : .95, h, across ? .95 : .08, ...P(u + 3.1 + dv, 3.5 + h / 2, .12), 0);
      for (let v = .5; v < 6; v += .78) b.box((v / .78 | 0) & 1 ? AQUA : DEEP, across ? .16 : .74, 1.1, across ? .74 : .16, ...P(u + v, 1.3, .05), 0);
    }

    // ---------- the cabins: one shut with feet under the curtain, one open, one nobody should open
    const curtain = (x, c1, c2, from, to, low) => on([[x - 2, 3, 48], [x + 1, 3, 48]], k => {
      k.beam(GOLD, .06, [x - 1.5, 2.85, 49.05], [x + 1.5, 2.85, 49.05], .02, 5);
      for (let u = from, i = 0; u < to - .1; u += .375, i++) k.box(i & 1 ? c1 : c2, .39, 2.85 - low, .09, x - 1.5 + u + .19, low + (2.85 - low) / 2, 49.05 + (i & 1 ? .07 : -.07), 0);
    });
    curtain(66.5, CORAL, '#ff9b8f', 0, 3, .65);
    curtain(70.5, GOLD, '#ffd06a', 0, 1.1, .15);
    curtain(74.5, '#7f5fb8', '#9778cc', .4, 3, .3);
    for (const q of [-.3, .3]) { b.cyl('#c98d6a', .13, .11, .8, 66.5 + q, .42, 48.5, .03, 7); b.box(CORAL, .28, .14, .55, 66.5 + q, .09, 48.65, .025); }
    on([[68, 2, 47]], k => { k.box(MARBLE, .7, 1, .12, 70.5, 1.6, 47.15, .03); k.box('#bfe9ff', .55, .84, .02, 70.5, 1.6, 47.23, 0); });
    b.box(PLANKC, 2.2, .14, .6, 70.5, .55, 47.6, .035); for (const q of [-.9, .9]) b.box(DEEP, .14, .5, .5, 70.5 + q, .25, 47.6, 0);
    b.box(AQUA, .7, .1, .55, 70, .68, 47.6, .02); seg8(b, CORAL, .24, 71.1, .82, 47.6);
    for (const q of [-.28, .28]) seg8(lights, SLIME, .1, 74.5 + q - 1.2, 1.9, 48.6, 0);
    disc(g, SLIME, .9, 73.8, 49.9, .098, 10); disc(g, SLIME, .35, 74.9, 50.8, .103, 8); disc(g, SLIME, .25, 74.2, 51.9, .108, 7);
    const cabins = new Batch(); word(cabins, cabins, 'DRESS', 0, 0, .2, NEON);
    const sign = group(70.5, 3.55, 49.05, new Batch().box(INK, 4, 1.05, .14, 0, 0, 0, .04).mesh(mats.decor), cabins.mesh(glow));
    hang(sign, [[68, 3, 48], [72, 3, 48]]);

    // ---------- the bar: a striped roof on four poles, stools, bottles
    const BAR = [[50.4, 65.6], [56.4, 65.6], [50.4, 73.4], [56.4, 73.4]];
    for (const [x, z] of BAR) { b.cyl(PLANKC, .13, .16, 3.5, x, 1.75, z, .04, 8); post(x, z, .18, 3.5); }
    on([[51, 0, 67], [55, 0, 67], [51, 0, 72]], k => {
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(i & 1 ? CORAL : MARBLE, .85, .14, 4.3, 50.45 + i * .85, 3.95, 69.5 + s * 2.05, .035, [s * .24, 0, 0]);
      for (let i = 0; i < 13; i++) for (const z of [65.4, 73.6]) k.ball(i & 1 ? MARBLE : CORAL, .27, 50.4 + i * .5, 3.38, z, .025, 1, 7);
    });
    for (const [x, z] of [[52.6, 68.6], [52.6, 70.4], [52.6, 72.2], [54.4, 68.4]]) { b.cyl(DEEP, .07, .2, .8, x, .4, z, .02, 6); b.cyl(CORAL, .38, .38, .18, x, .88, z, .035, 10); post(x, z, .3, .9); }
    on([[51, 0, 68], [55, 0, 67]], k => {
      for (const [x, z, c] of [[51.4, 68.6, SLIME], [51.5, 69.1, CORAL], [51.35, 69.7, GOLD], [54.4, 67.4, AQUA]]) { k.cyl(c, .13, .15, .5, x, 1.26, z, .02, 7); k.cyl(c, .05, .05, .2, x, 1.6, z, .015, 5); }
      seg8(k, '#7a4a30', .26, 55.2, 1.24, 67.5); k.beam(CORAL, .03, [55.2, 1.4, 67.5], [55.45, 1.9, 67.4], .015, 4);
    });

    // ---------- statues in goggles, palms, loungers
    for (const [x, z, ry, pose] of [[67.2, 58.6, Math.PI, 0], [75.6, 59, -2.6, 1], [49.8, 49.4, .8, 2], [56, 84.6, Math.PI, 0]]) { root.add(statue(b, x, z, ry, pose)); post(x, z, .85, 4.4); }
    for (const [x, z, h, lean] of [[63.4, 52.4, 4.6, .4], [48, 64.4, 5, 2], [48, 74.6, 4.4, 1], [90, 61.6, 4.8, -1.6], [86.5, 84.6, 5.2, -2], [63, 84.8, 4.2, 2.6]]) {
      b.cyl(CORAL, .78, .52, 1, x, .5, z, .05, 10); b.cyl(GOLD, .86, .86, .16, x, 1.02, z, .03, 10);
      palm(b, m, x, z, h, lean); post(x, z, .8, 1.1);
    }
    for (const [x, z, c] of [[86.6, 68.5, CORAL], [86.6, 76, AQUA], [66, 55, GOLD]]) { umbrella(b, m, x, z, c); post(x + 1.7, z - .6, .55, .6); post(x + 1.7, z + .6, .55, .6); }
    // the one who never left his lounger
    const sx = 88.3, sz = 68.9;
    seg8(b, CREAM, .27, sx, .72, sz - 1); for (const q of [-.1, .1]) seg8(b, INK, .08, sx + q, .82, sz - .8, 0);
    b.beam(CREAM, .07, [sx, .48, sz - .7], [sx, .45, sz + .1], .02, 5); for (let i = 0; i < 3; i++) b.box(CREAM, .55, .07, .1, sx, .52, sz - .55 + i * .22, .02);
    for (const q of [-.22, .22]) { b.beam(CREAM, .06, [sx + q, .45, sz + .1], [sx + q * 1.3, .45, sz + 1.1], .02, 5); b.beam(CREAM, .05, [sx + q * 1.5, .6, sz - .6], [sx + q * 3, .42, sz + .1], .02, 5); }

    // ---------- the warning nobody read
    for (const x of [62.3, 65.7]) { b.cyl(DEEP, .09, .12, 3, x, 1.5, 60.2, .035, 7); post(x, 60.2, .15, 3); }
    b.box(MARBLE, 4, 1.35, .2, 64, 2.75, 60.2, .05);
    for (const [z, ry] of [[60.08, Math.PI], [60.32, 0]]) { const t = new Batch(); word(t, t, 'NO DIVING', 0, 0, .14, '#d9434b'); const o = group(64, 2.75, z, t.mesh(mats.decor)); o.rotation.y = ry; root.add(o); }

    for (const [x, z, a, bad] of [[48.5, 55.5, 1.57, 0], [74, 53.5, 0, 0], [49, 83.8, .5, 1], [89, 63.5, 1.57, 0]]) lamp(x, z, a, bad, b);

    return t => {
      steam.forEach((o, i) => { const u = (t * (.16 + i % 4 * .02) + i * .31) % 1; o.position.y = .4 + u * 3.4; o.scale.setScalar(Math.max(.05, Math.sin(u * Math.PI)) * (.7 + u)); });
    };
  },
};
