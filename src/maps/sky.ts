// Sky islands: rocks hanging over a sea of cloud, tied together with rope bridges. Shoot the knot that holds a bridge
// and it swings down, hangs there to be climbed and is hoisted back when the knot has grown again.
import * as THREE from 'three';
import { G, V } from '../core.ts';
import { TIME } from '../toon.ts';
import {
  Plan,
  Batch,
  pad,
  newMap,
  fix,
  spot,
  hash,
  thing,
  mats,
  blockAt,
  cellAt,
  HALF,
  STATIC,
  INK,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { cone, disc, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';
import { covering } from './cover.ts';
import * as covers from './mapcovers.ts';

export const SCULPTS = ['wild', 'extra', 'mapthings'];

const SKY = ['#1f86e0', '#cdeeff', '#fff2d2', 3.1],
  HEMI = ['#eefaff', '#8fa6d8', 1.45];
const GRASS = ['#6fc95a', '#7fd668', '#62b94f'],
  DIRT = ['#b0744a', '#9d6440', '#bb8054'],
  ROPE = '#d9a866',
  WOOD = ['#a8623a', '#c98a52'];
const HIGH = 7,
  OUT = 22; // the height of the bridges, and how far from the middle their hinges are

// a floating rock: two layers of blocks on a heart that never breaks, and a root of stone hanging below it
function island(s, m, b, cx, cz, R, h) {
  const core = Math.max(1.6, R - 3.5),
    n = Math.ceil(R);
  for (let i = -n; i < n; i++) {
    for (let k = -n; k < n; k++) {
      const d = Math.hypot(i + 0.5, k + 0.5),
        x = cx + i,
        z = cz + k,
        q = (i * 5 + k * 3 + 99) % 3;
      if (d <= R) {
        s.set(x, h - 1, z, GRASS[q]);
      }
      if (d <= R - 1) {
        s.set(x, h - 2, z, DIRT[q]);
      }
      if (d <= core) {
        fix(m, x, h - 3, z, 1, 1, 1);
      }
    }
  }
  // the smaller the island, the longer it hangs for its width. Under the middle one somebody sits
  const q = core + 0.5,
    y = h - 2.02;
  let colour;
  if (R > 9) {
    colour = 'wild_rock1';
  } else if (R > 7) {
    colour = 'wild_rock2';
  } else {
    colour = 'wild_rock3';
  }
  b.thing(colour, cx, y, cz, R > 9 ? 0 : hash(2, cx * 31 + cz + 999) * 6.28, q);
  if (R > 9) {
    sitter(b, cx, y - 0.74 * q, cz + 1.02 * q, 2.6);
  }
}
// the parts of a skeleton, legs over the edge
function sitter(b, x, y, z, s) {
  b.thing('extra_skel_ribs', x, y, z, [-0.15, 0, 0], s);
  b.thing('extra_skel_skull', x, y + 0.58 * s, z - 0.05 * s, [0, 0.35, 0.18], s);
  for (const e of [-1, 1]) {
    b.thing('extra_skel_arm', x + e * 0.24 * s, y + 0.48 * s, z, [-0.25, 0, e * 0.35], s);
    b.thing('extra_skel_leg', x + e * 0.13 * s, y + 0.04 * s, z + 0.1 * s, [-0.35, 0, e * 0.08], s);
  }
}
function tree(s, x, y, z, c) {
  s.fill(x, y, z, 1, 3, 1, '#8d5a3a');
  s.fill(x - 1, y + 3, z - 1, 3, 2, 3, (i, j, k) =>
    j && (i + k) % 2 == 0 && (i != 1 || k != 1) ? null : c[(i + j + k) % 2],
  );
  s.set(x, y + 5, z, c[0]);
}

// ---------- the four bridges. (ax, az): which way from the middle ----------
function bridge(m, P, b, n, ax, az) {
  const _deckY = HIGH - 1;
  // cell r metres out from the middle, q across
  const at = (r, q) => {
    let choice;
    if (ax) {
      if (ax > 0) {
        choice = r;
      } else {
        choice = -r - 1;
      }
    } else {
      choice = q;
    }
    let choice2;
    if (az) {
      if (az > 0) {
        choice2 = r;
      } else {
        choice2 = -r - 1;
      }
    } else {
      choice2 = q;
    }
    return [choice, choice2];
  };
  const taken = (x, y, z) => {
    const k = x + ',' + y + ',' + z;
    return P.some((s) => s.cells.has(k));
  };
  const free = new Set<number>();
  const key = (r, q, y) => {
    const [x, z] = at(r, q);
    return taken(x, y, z) ? -1 : cellAt(x + HALF, y, z + HALF);
  };
  // lay the cells of the deck as it hangs at angle a. Only cells of my own are ever taken away again
  const lay = (a) => {
    for (const i of free) {
      m.grid[i] = 0;
    }
    free.clear();
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let u = 0; u < 12; u++) {
      for (let q = -1; q < 2; q++) {
        const r = Math.floor(OUT - Math.max(0.5, (u + 0.5) * c)),
          y = Math.floor(HIGH - 0.5 - (u + 0.5) * s);
        if (y < 0 || r < 0) {
          continue;
        }
        const i = key(r, q, y);
        if (i >= 0 && !m.grid[i]) {
          m.grid[i] = STATIC;
          free.add(i);
        }
      }
    }
  };
  lay(0);

  // the knot that holds it, on two posts by the free end
  const knot = new Plan('knot' + n),
    ids = [],
    marks = [];
  for (const q of [-3, 2]) {
    const [x, z] = at(9, q);
    fix(m, x, HIGH, z, 1, 1, 1);
    // the winch, its crank away from the bridge, and the marks on the block that holds
    let colour2;
    if (ax) {
      if (q < 0) {
        colour2 = Math.PI / 2;
      } else {
        colour2 = -Math.PI / 2;
      }
    } else if (q < 0) {
      colour2 = Math.PI;
    } else {
      colour2 = 0;
    }
    b.thing('wild_winch', x + 0.5, HIGH, z + 0.5, colour2);
    const mark = thing('wild_bull');
    mark.position.set(x + 0.5, HIGH + 1, z + 0.5);
    m.root.add(mark);
    marks.push(mark);
    knot.set(x, HIGH + 1, z, '#ff5a3c');
    ids.push([x + 0.5, HIGH + 1.5, z + 0.5]);
    (m.knots ||= []).push(V(x + 0.5, HIGH + 1.5, z + 0.5));
  }
  // and the posts it turns on
  const dir = [-ax, -az],
    hx = ax ? ax * OUT : 0.5,
    hz = az ? az * OUT : 0.5,
    side = [az ? 1 : 0, ax ? 1 : 0];
  for (const e of [-1.75, 1.75]) {
    const x = hx + side[0] * e + ax * 0.6,
      z = hz + side[1] * e + az * 0.6;
    b.cyl('#8d5a3a', 0.24, 0.3, 1.5, x, HIGH + 0.75, z, 0.05, 8);
    b.ball(YEL, 0.24, x, HIGH + 1.6, z, 0.04, 1, 8);
    m.posts.push({ x, z, r: 0.28, y: HIGH, h: HIGH + 1.6 });
  }

  const deck = new Batch(),
    len = 11.2;
  for (let u = 0; u < 12; u++) {
    deck.box(WOOD[u % 2], 3.1, 0.16, 0.82, 0, -0.08, u * 0.92 + 0.46, 0.05, (hash(n, u) - 0.5) * 0.07);
  }
  for (const x of [-1.45, 1.45]) {
    deck.rope(ROPE, 0.09, [x, -0.2, 0], [x, -0.2, len], 0, 1);
    deck.rope(ROPE, 0.07, [x, 1.15, 0], [x, 1.15, len], 0.3, 8);
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      deck.beam(ROPE, 0.045, [x, -0.1, len * t], [x, 1.15 - Math.sin(t * Math.PI) * 0.3, len * t], 0, 5);
    }
  }
  const turn = new THREE.Group(),
    hang = deck.mesh(mats.decor);
  turn.position.set(hx, HIGH, hz);
  turn.rotation.y = Math.atan2(dir[0], dir[1]);
  turn.add(hang);
  m.root.add(turn);
  // the two ties, which are only there while the knot is
  const tie = new Batch();
  for (const e of [-1, 1]) {
    const q = e < 0 ? -3 : 2,
      [x, z] = at(9, q),
      ex = hx + dir[0] * len + side[0] * e * 1.45,
      ez = hz + dir[1] * len + side[1] * e * 1.45;
    tie.rope(ROPE, 0.11, [x + 0.5, HIGH + 1.5, z + 0.5], [ex, HIGH, ez], 0.15, 3);
  }
  const ties = tie.mesh(mats.decor);
  m.root.add(ties);

  const end = V(hx + dir[0] * 8, HIGH, hz + dir[1] * 8);
  let held = [],
    k = 0,
    since = 0,
    step = 0,
    was = 0;
  return {
    knot,
    after() {
      held = ids.map((p) => blockAt(m, ...(p as [number, number, number]))).filter((i) => i >= 0);
    },
    tick(dt) {
      const ok = held.every((i) => m.on[i]);
      marks.forEach((o, e) => {
        o.visible = !!m.on[held[e]];
      });
      // a new match starts with everything as it was
      if (G.time < was - 1) {
        k = ok ? 0 : 1;
      }
      was = G.time;
      if (!ok && k == 0 && dt > 0) {
        G.audio?.play?.('clank', { p: end, vol: 1, pitch: 0.6 });
      }
      const before = k;
      k = ok ? Math.max(0, k - dt / 2.8) : Math.min(1, k + dt / 1.15);
      if (k == 1 && before < 1) {
        since = 0;
        G.audio?.play?.('land', { p: end, vol: 1, pitch: 0.6 });
      }
      since += dt;
      let a = 1.52 * (ok ? k * k * (3 - 2 * k) : k * k);
      // it knocks against the rock and settles
      if (!ok && k == 1) {
        a -= Math.abs(Math.sin(since * 6)) * 0.22 * Math.exp(-since * 2);
      }
      const q = k == 1 ? 18 : Math.round(a * 11);
      if (q != step) {
        step = q;
        lay(k == 1 ? 1.52 : q / 11);
      }
      turn.position.set(hx + dir[0] * Math.sin(a) * 0.9, HIGH, hz + dir[1] * Math.sin(a) * 0.9);
      hang.rotation.x = a + Math.sin(TIME.value * 1.4 + n * 2) * (k ? 0.012 : 0.004);
      ties.visible = ok && k < 0.04;
    },
  };
}

// ---------- the windmill ----------
function mill(P, m) {
  const X = -6,
    Z = -8,
    // a round tower (world/bend.ts). The steps of the roof stay square under its shape (mapcovers.ts)
    round = cone(X + 2.5, Z + 2.5, 3, HIGH, 2.75, HIGH + 7),
    s = new Plan('mill', { shape: where((_, y) => y < HIGH + 7.01, round) });
  for (let y = 0; y < 7; y++) {
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 5; k++) {
        if (i % 4 && k % 4) {
          continue;
        }
        if ((k == 4 && i > 0 && i < 4 && y < 4) || (k == 0 && i == 2 && y < 4)) {
          continue;
        }
        const win = y == 5 && (i == 2 || k == 2);
        let colour3;
        if (win) {
          colour3 = '#7de3ff';
        } else if (y == 0 || y == 6) {
          colour3 = '#c98a52';
        } else if ((i + k + y) % 5) {
          colour3 = CREAM;
        } else {
          colour3 = '#f2e2c4';
        }
        s.set(X + i, HIGH + y, Z + k, colour3, win ? { glass: 1 } : {});
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    s.fill(X + j, HIGH + 7 + j, Z + j, 5 - j * 2, 1, 5 - j * 2, (i, q, k) => ((i + k + j) % 2 ? '#e8433f' : '#c4432f'));
  }
  P.push(s);
  const sails = thing('wild_sails'),
    hub = new THREE.Group();
  hub.position.set(X + 2.5, HIGH + 5.5, Z + 6.45);
  hub.add(sails);
  m.root.add(hub);
  return { sails, hub };
}

// ---------- water that falls off the edge into the clouds ----------
function falls(m, list) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: TIME },
    vertexShader:
      'varying vec2 U;varying float vH;void main(){U=uv;vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uT;varying vec2 U;varying float vH;void main(){
      float s=sin(U.x*17.+sin(U.x*5.)*2.),v=fract(vH*.22+uT*1.1+s*.4);
      vec3 c=mix(vec3(.25,.72,.95),vec3(.95,1.,1.),step(.62,v)*.9+step(.46,abs(U.x-.5)));
      gl_FragColor=vec4(c,.86*smoothstep(0.,.45,U.y));\n#include <colorspace_fragment>\n}`,
  });
  (m.own ||= []).push(mat);
  for (const [x, y, z, ry, wide] of list) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(wide, y + 10, 1, 1), mat);
    o.position.set(x, (y - 10) / 2, z);
    o.rotation.y = ry;
    m.root.add(o);
  }
}
// the sea of cloud far below, and a few that stand about
function clouds(m) {
  const b = new Batch(),
    under = new THREE.MeshBasicMaterial({ color: '#dff1ff' });
  (m.own ||= []).push(under);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(390, 40).rotateX(-Math.PI / 2), under);
  floor.position.y = -13;
  m.root.add(floor);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      q = 6 + Math.sqrt(i / 90) * 120,
      r = 6 + hash(3, i) * 8;
    b.ball(i % 3 ? '#ffffff' : '#e9f4ff', r, Math.cos(a) * q, -12 - r * 0.15, Math.sin(a) * q, 0, 0.45, 10);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + 0.3,
      y = 2 + hash(8, i) * 30;
    for (const [u, v, r] of [
      [0, 0, 11],
      [10, -2, 8],
      [-10, -3, 7],
    ]) {
      b.ball(
        '#ffffff',
        r,
        Math.cos(a) * 160 - Math.sin(a) * u,
        y + v,
        Math.sin(a) * 160 + Math.cos(a) * u,
        0,
        0.65,
        10,
      );
    }
  }
  const o = b.mesh(mats.decor);
  o.receiveShadow = false;
  m.root.add(o);
}

export function match() {
  const m = newMap('sky', 44, 44, WAIT),
    P = [],
    b = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: 1, without: ['lava', 'ice'] });
  m.hazard = (x, y) => (y < 0.5 ? 'void' : '');
  const isle = (name, list) => {
    // grass with a round rim, the earth under it bevelled in to the rock
    const rims = list.map(([cx, cz, R, h]) => {
      const top = disc(cx, cz, R + 0.15),
        under = disc(cx, cz, R - 0.7);
      return where(
        (_, y) => y > h - 2.5 && y < h + 0.5,
        (x, y, z) => (y < h - 1.5 ? under(x, y, z) : top(x, y, z)),
      );
    });
    const s = new Plan(name, { shape: union(...rims) });
    for (const l of list) {
      island(s, m, b, ...(l as [number, number, number, number]));
    }
    P.push(s);
    return s;
  };

  isle('middle', [[0, 0, 11, HIGH]]);
  for (const [n, x, z] of [
    ['north', 0, -30],
    ['south', 0, 30],
    ['east', 30, 0],
    ['west', -30, 0],
  ] as [string, number, number][]) {
    isle(n, [[x, z, 8, HIGH]]);
  }
  isle('ne', [[28, -28, 6, 6]]);
  isle('sw', [[-28, 28, 6, 6]]);
  isle('nw', [[-28, -28, 6, 9]]);
  isle('se', [[28, 28, 6, 9]]);
  // stepping stones round the outside, and two perches high over the middle
  isle('steps', [
    [15, -30, 2.5, HIGH],
    [-15, -30, 2.5, HIGH],
    [15, 30, 2.5, HIGH],
    [-15, 30, 2.5, HIGH],
    [30, -15, 2.5, HIGH],
    [-30, -15, 2.5, HIGH],
    [30, 15, 2.5, HIGH],
    [-30, 15, 2.5, HIGH],
  ]);
  isle('perches', [
    [15, 15, 3, 12],
    [-15, 15, 3, 12],
  ]);

  const wind = mill(P, m);
  const barn = new Plan('barn');
  barn.fill(2, HIGH, -8, 5, 3, 5, (i, j, k) => {
    if (i % 4 && k % 4) {
      return null;
    }
    if ((k == 4 && i > 0 && i < 4) || (i == 4 && k == 2 && j == 1)) {
      return null;
    }
    if ((i % 2 && k % 4 == 0) || (k % 2 && i % 4 == 0)) {
      return '#c4432f';
    }
    return '#e8574a';
  });
  barn.fill(2, HIGH + 3, -8, 5, 1, 5, (i, j, k) => ((i + k) % 2 ? '#e8c55c' : '#d9ad45'));
  P.push(barn);
  // fences, hay and walls to hide behind
  const cover = new Plan('cover'),
    hay = (i, j, k) => ((i + j + k) % 2 ? '#e8c55c' : '#d9ad45');
  cover.fill(2, HIGH, 3, 3, 1, 1, ROPE);
  cover.fill(-5, HIGH, 3, 3, 1, 1, ROPE);
  cover.set(-4, HIGH + 1, 3, CREAM);
  cover.set(3, HIGH + 1, 3, CREAM);
  for (const [x, z] of [
    [-2, -34],
    [1, 32],
    [32, -2],
    [-33, 1],
  ]) {
    cover.fill(x, HIGH, z, 2, 2, 2, hay);
  }
  for (const [x, y, z] of [
    [25, 6, -29],
    [-27, 6, 25],
    [-28, 9, -26],
    [23, 9, 26],
  ]) {
    cover.fill(x, y, z, 1, 2, 3, (i, j, _k) => (j ? '#b4a8c4' : '#988cab'));
  }
  P.push(cover);
  const trees = new Plan('trees'),
    G1 = ['#35c46a', '#2fa85a'],
    G2 = ['#ff8ac0', '#ff6fa8'];
  tree(trees, -5, HIGH, -34, G1);
  tree(trees, 4, HIGH, 34, G2);
  tree(trees, 34, HIGH, -5, G2);
  tree(trees, -35, HIGH, 3, G1);
  tree(trees, 31, 6, -30, G1);
  tree(trees, -31, 6, 30, G2);
  tree(trees, -31, 9, -31, G2);
  tree(trees, 30, 9, 31, G1);
  P.push(trees);
  m.plans = P;

  // the bridges know which cells the rocks have taken
  const bridges = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].map(([ax, az], n) => bridge(m, P, b, n, ax, az));
  for (const q of bridges) {
    P.push(q.knot);
  }

  for (const [x, y, z, up] of [
    [7, HIGH, 6, 21],
    [-7, HIGH, 6, 21],
    [4.5, HIGH, -27, 18],
    [-4.5, HIGH, 27, 18],
    [27, HIGH, 4.5, 18],
    [-27, HIGH, -4.5, 18],
    [29.5, 6, -25.5, 20],
    [-29.5, 6, 25.5, 20],
    [-25.5, 9, -29.5, 15],
    [25.5, 9, 29.5, 15],
  ]) {
    pad(b, m, x, y, z, up);
  }

  // a pond on each side island that runs over the edge
  for (const [x, z] of [
    [37, 0],
    [-37, 0],
    [0, -37],
    [0, 37],
  ]) {
    b.box('#4fd0ff', 2, 0.04, 2, x, HIGH + 0.02, z, 0);
  }
  falls(m, [
    [38.06, HIGH, 0, Math.PI / 2, 2],
    [-38.06, HIGH, 0, -Math.PI / 2, 2],
    [0, HIGH, -38.06, Math.PI, 2],
    [0, HIGH, 38.06, 0, 2],
    [34.1, 9, 28, Math.PI / 2, 1.6],
    [-34.1, 9, -28, -Math.PI / 2, 1.6],
  ]);
  clouds(m);
  m.root.add(b.mesh(mats.decor, true));

  // birds that go round
  const birds = [0, 1, 2, 3, 4, 5].map((i) => {
    const o = thing('wild_puffin', '', false),
      wings = thing('wild_puffin_wing', '', false);
    o.add(wings);
    m.root.add(o);
    return { o, wings, i };
  });

  m.near = (p) =>
    m.knots.some((q) => q.distanceTo(p.p) < 6) ? { text: 'Rope knot: shoot, bridge drops', key: '' } : null;
  m.after = () => {
    for (const q of bridges) {
      q.after();
    }
    m.signs.push({
      hold: [blockAt(m, -3.5, HIGH + 5.5, -3.5), blockAt(m, -3.5, HIGH + 6.5, -3.5)].filter((i) => i >= 0),
      on: true,
      want: true,
      obj: wind.hub,
      still: 1,
    });
  };
  m.tick = (t) => {
    const dt = G.dt || 0;
    for (const q of bridges) {
      q.tick(dt);
    }
    wind.sails.rotation.z = -t * 0.7;
    for (const { o, wings, i } of birds) {
      const a = t * (0.09 + (i % 3) * 0.02) + i * 1.7,
        r = 24 + i * 5;
      o.position.set(Math.cos(a) * r, 24 + (i % 3) * 3 + Math.sin(t + i) * 0.6, Math.sin(a) * r);
      o.rotation.y = -a;
      wings.scale.y = 1 + Math.sin(t * 9 + i) * 2.4;
    }
  };

  m.labels.push({ t: 'UP HIGH', c: CYAN, x: 4.5, y: HIGH + 3.5, z: -2.96, w: 3.8 });
  m.spawns = [
    [0, 7, 8],
    [0, 7, -7],
    [-3, 7, -33],
    [4, 7, -33],
    [-3, 7, 34],
    [4.5, 7, 31],
    [33, 7, -3.5],
    [33, 7, 4],
    [-33, 7, -4],
    [-33, 7, 5],
    [30, 6, -27],
    [-30, 6, 27],
    [-26, 9, -30],
    [26, 9, 30],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [0, 7, 5],
    [-7, 7, 2],
    [7, 7, 2],
    [0, 7, -27],
    [0, 7, 27],
    [26.5, 7, 0],
    [-26.5, 7, 0],
    [27, 6, -27],
    [-28.4, 6, 27.5],
    [-27, 9, -28],
    [27, 9, 28],
  ].map((p) => V(...p));
  m.spots = {
    banana: V(0, HIGH, 0),
    power: [
      [15, 7, -30],
      [-15, 7, 30],
      [30, 7, 15],
      [-30, 7, -15],
      [15, 12, 15],
      [-15, 12, 15],
      [0.5, 7, -35],
      [0.5, 7, 35.5],
      [35, 7, 0.5],
      [-35, 7, 0.5],
      [-8, 7, -2],
      [28, 6, -31],
    ].map((p) => V(...p)),
  };
  m.props = [
    { k: 'barrel', x: 1, z: -3.5, y: HIGH },
    { k: 'barrel', x: 29, z: -5.5, y: HIGH },
    { k: 'barrel', x: -29, z: 5.5, y: HIGH },
    { k: 'ball', x: -3, z: 7, y: HIGH },
    { k: 'tire', x: 3, z: -29, y: HIGH },
    { k: 'tire', x: -3, z: 28, y: HIGH },
    { k: 'ball', x: -8.5, z: -1.5, y: HIGH },
    { k: 'cone', x: 7.5, z: -1.8, y: HIGH },
    { k: 'cone', x: -7.5, z: 2.8, y: HIGH },
    { k: 'gas', x: 5, z: -32, y: HIGH },
    { k: 'gas', x: -5, z: 32, y: HIGH },
  ];
  covers.mill(
    covering(m),
    P.find((p) => p.name == 'mill'),
    -3.5,
    HIGH,
    -5.5,
  );
  return m;
}

export const duel = () =>
  arena({
    kind: 'sky1v1',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    land: [25, 30],
    skin: {
      wall: ['#ff8a5c', '#5fa8ff'],
      shield: ['#ff8a1e', '#7c5cf0'],
      pane: ['#f5547f', '#2f6df6'],
      tower: [CREAM, '#b4a8c4'],
      low: ['#e8c55c', '#6fc95a'],
      glass: ['#ffe27a', '#8ff0ff'],
    },
    mid: [PINK, '#e8c55c', '#d9ad45'],
    tiles: ['#7fd668', '#6fc95a', '#62b94f', INK, '#d9a866'],
    ground(m, g) {
      // one long rock with its point in the clouds
      g.box('#b0744a', 36, 2, 46, 0, -1.03, 0, 0.09);
      clouds(m);
    },
    out(m, b, twice) {
      for (const s of [-1, 1]) {
        b.thing('wild_rock2', 0, -2, s * 11, s * 1.3, 16);
      }
      twice((s) => {
        for (const [x, z, h, r] of [
          [-26, 10, 5, 4],
          [24, 20, 9, 3],
        ]) {
          b.cyl('#6fc95a', r, r, 1, s * x, h, s * z, 0.08, 11);
          b.thing('wild_rock2', s * x, h - 0.45, s * z, x, r * 0.9);
          b.cyl('#8d5a3a', 0.25, 0.35, 2.4, s * x, h + 1.7, s * z, 0.05, 8);
          b.ball('#35c46a', 1.6, s * x, h + 3.6, s * z, 0.07, 0.9, 12);
        }
      });
    },
  });
