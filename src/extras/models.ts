// Everything here that is made of meshes: pets, what you arrive in, what a jetpack leaves behind.
// Used by pets.ts, entries.ts, trails.ts and the card pictures. Parts are cached and shared: never dispose them.
import * as THREE from 'three';
import { toon } from '../toon.ts';
import { paint } from '../rules.ts';
import { G } from '../core.ts';
import { thing } from '../world/build.ts';
import { GRAND_PETS, GRAND_ENTRIES, grandStill } from './grand.ts';
import { wonStill } from './won.ts';

/** A squashed ball. */
export const ball = (r, x = 1, y = 1, z = 1, d = 18) =>
  new THREE.SphereGeometry(r, d, Math.round(d * 0.7)).scale(x, y, z);
const INK = '#1c1230';
const torus = (r, t, n = 18, arc?) => new THREE.TorusGeometry(r, t, 7, n, arc);
const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
// a box with its edges taken off
export function slab(w, h, d, r = 0.08) {
  const s = new THREE.Shape(),
    x = w / 2 - r,
    y = h / 2 - r;
  s.moveTo(-x, -h / 2 + r / 2);
  s.lineTo(x, -h / 2 + r / 2);
  s.lineTo(w / 2 - r / 2, -y);
  s.lineTo(w / 2 - r / 2, y);
  s.lineTo(x, h / 2 - r / 2);
  s.lineTo(-x, h / 2 - r / 2);
  s.lineTo(-w / 2 + r / 2, y);
  s.lineTo(-w / 2 + r / 2, -y);
  return new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, d - r),
    bevelEnabled: true,
    bevelSize: r / 2,
    bevelThickness: r / 2,
    bevelSegments: 1,
  }).translate(0, 0, -(d - r) / 2);
}
/** A flat star. */
export function star(R, r, d, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / n) * Math.PI + Math.PI / 2,
      k = i & 1 ? r : R;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k);
  }
  return new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: d * 0.4,
    bevelThickness: d * 0.4,
    bevelSegments: 1,
  }).translate(0, 0, -d / 2);
}
let mat;
/** The shared toon material. */
export const skin = () => (mat ||= toon());
// one mesh with its outline from [geometry, colour, x, y, z] parts. gloss makes it shine
const made = new Map();
/** A mesh of pieces, built once. */
export function part(id, parts, gloss?) {
  let g = made.get(id);
  if (!g) {
    // a sixth value of 1: no ink round it. Small things lying on bigger ones (pupils, a mouth) turn into black smears with it
    const list = parts();
    if (list.some((q) => q[5])) {
      const lined = list.filter((q) => !q[5]).map(([g, ...q]) => [g.clone(), ...q]);
      g = { geo: paint(list).geo, ink: paint(lined).ink };
    } else {
      g = paint(list);
    }
    if (gloss) {
      for (const o of [g.geo]) {
        const a = o.attributes.aM;
        for (let i = 0; i < a.count; i++) {
          a.setX(i, gloss);
        }
      }
    }
    made.set(id, g);
  }
  const m = new THREE.Mesh(g.geo, skin());
  m.add(new THREE.Mesh(g.ink, G.assets.INK));
  return m;
}
const group = (...l) => {
  const g = new THREE.Group();
  g.add(...l);
  return g;
};

// ---------- pets, about .8 tall, feet at 0, looking along +z ----------
// sculpted (tools/things/bits.js, extra.js): all of the packs a pet may need
export const PET_PACKS = ['bits', 'extra'];
const sculpt = (name, size = 1) => {
  const o = thing(name);
  o.scale.setScalar(size);
  return group(o);
};
const PETS = [
  null,
  () => sculpt('extra_duck', 0.72),
  () => sculpt('bits_pet_bot'),
  () => sculpt('bits_pet_blob'),
  // the bat of the inn, its wings on the shoulders
  () => {
    const bat = group(named(thing('extra_bat_body'), 'body', 0, 0.33));
    for (const [i, name] of [
      [1, 'extra_bat_wing'],
      [-1, 'extra_bat_wing_l'],
    ] as [number, string][]) {
      bat.add(named(thing(name), 'wing' + i, 0, 0.33));
    }
    return bat;
  },
  () => sculpt('bits_pet_crab'),
  () => sculpt('bits_pet_dog'),
];
/** Pet i. */
export const pet = (i) => (GRAND_PETS[i] || PETS[i])();

// ---------- what you arrive in. Each returns a group with the parts that move by name ----------
const named = (o, name, x = 0, y = 0, z = 0) => {
  o.name = name;
  o.position.set(x, y, z);
  return o;
};
// how big the weapon's piano is made to fill 2.6 x 2.2 x 1.6, where it stands, and where its plate goes
type Spot = [number, number, number];
// the piano of the entrance: its scale, where it stands and where the plate is
const PIANO: [number, Spot, Spot] = [1.15, [0.575, 0.9, -0.25], [0, 1.62, 0.19]];
// the big banana: how far its middle leans to the side at height y, how fat it is there, where a strip hinges
const bend = (y) => 0.17 * (y - 1.9) ** 2 - 0.25,
  FOOT = 0.42;
const FAT: [number, number][] = [
  [0, 0.17],
  [0.22, 0.36],
  [0.7, 0.74],
  [1.5, 0.93],
  [2.3, 0.9],
  [3, 0.66],
  [3.6, 0.36],
  [4, 0.15],
];
// one strip, yellow outside with darker edges like the real one, pale inside, brown at the foot
function peel(i) {
  const turn = (i * Math.PI) / 2,
    OUT = ['#d99a0c', '#ffcb1f', '#ffcb1f', '#ffe35a', '#ffe35a', '#ffcb1f', '#ffcb1f', '#d99a0c'],
    parts = [];
  // a: round the banana from -45 to 45 degrees of this strip, the corners a little proud
  const point = (a, [y, r], less) => {
    const k = (r - less) * (1 - 0.08 * Math.cos(4 * a)),
      x = Math.sin(a + turn) * k + bend(y),
      z = Math.cos(a + turn) * k;
    return [x * Math.cos(turn) - z * Math.sin(turn), y, x * Math.sin(turn) + z * Math.cos(turn) - FOOT];
  };
  const band = (a0, a1, from, to, less, colour) => {
    const P = [],
      ix = [],
      n = to - from + 1;
    for (const a of [a0, a1]) {
      for (let k = from; k <= to; k++) {
        P.push(...point(a, FAT[k], less));
      }
    }
    for (let k = 0; k < n - 1; k++) {
      if (less) {
        ix.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
      } else {
        ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    parts.push([g, colour]);
  };
  for (let s = 0; s < 8; s++) {
    const a0 = -Math.PI / 4 + (s * Math.PI) / 16,
      a1 = a0 + Math.PI / 16;
    band(a0, a1, 0, 1, 0, '#6b4320');
    band(a0, a1, 1, FAT.length - 1, 0, OUT[s]);
    band(a0, a1, 0, FAT.length - 1, 0.07, '#fff0b8');
  }
  const wall = (P, colour) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    parts.push([g, colour]);
  };
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...c, ...b, ...d],
    last = FAT.length - 1;
  for (const [a, flip] of [
    [-Math.PI / 4, false],
    [Math.PI / 4, true],
  ]) {
    const P = [];
    for (let k = 0; k < last; k++) {
      const o0 = point(a, FAT[k], 0),
        o1 = point(a, FAT[k + 1], 0),
        i0 = point(a, FAT[k], 0.07),
        i1 = point(a, FAT[k + 1], 0.07);
      P.push(...(flip ? quad(o0, i0, o1, i1) : quad(o0, o1, i0, i1)));
    }
    wall(P, '#e8c25a');
  }
  for (let s = 0; s < 8; s++) {
    const a0 = -Math.PI / 4 + (s * Math.PI) / 16,
      a1 = a0 + Math.PI / 16;
    wall(
      quad(point(a0, FAT[last], 0), point(a1, FAT[last], 0), point(a0, FAT[last], 0.07), point(a1, FAT[last], 0.07)),
      '#d99a0c',
    );
  }
  return parts;
}
const ENTRIES = [
  null,
  // the very piano of the strike, keys to the front, with a plate of gold
  () => {
    const piano = G.assets.mesh('piano'),
      plate = thing('match_nameplate');
    piano.rotation.y = -Math.PI / 2;
    piano.scale.setScalar(PIANO[0]);
    piano.position.set(...PIANO[1]);
    plate.position.set(...PIANO[2]);
    return group(named(group(piano, plate), 'all'));
  },
  () =>
    group(
      ...[0, 1, 2, 3].map((i) => {
        const hinge = new THREE.Group();
        hinge.add(named(group(thing('match_wall')), 'flap', 0, 0, 1));
        hinge.rotation.y = (i * Math.PI) / 2;
        return named(hinge, 'w' + i);
      }),
      named(thing('match_lid'), 'lid', 0, 3.05),
    ),
  () => {
    const c = thing('match_chute');
    c.position.y = -1.1;
    return group(named(group(c), 'chute', 0, 4.4));
  },
  () => group(thing('match_door'), named(thing('match_door_leaf'), 'leaf', -0.8, 0.05)),
  // the rocket of the maps, small
  () => {
    const r = thing('extra_rocket');
    r.scale.setScalar(0.17);
    r.position.y = 0.3;
    const f = part('fire', () => [
      [cone(0.36, 1.2, 12).rotateX(Math.PI), '#ff6a1e', 0, -0.6, 0],
      [cone(0.22, 0.75, 10).rotateX(Math.PI), '#ffcb1f', 0, -0.36, 0.02],
    ]);
    return group(named(group(r, named(f, 'fire', 0, 0.25)), 'all'));
  },
  // a banana as high as a door. Its skin comes down in four strips
  () =>
    group(
      ...[0, 1, 2, 3].map((i) => {
        const hinge = new THREE.Group(),
          flap = part('peel' + i, () => peel(i));
        hinge.rotation.y = (i * Math.PI) / 2;
        const at = new THREE.Group();
        at.position.z = FOOT;
        at.add(named(flap, 'flap'));
        hinge.add(at);
        return named(hinge, 'w' + i);
      }),
      named(
        part('stalk', () => [
          [cyl(0.11, 0.17, 0.34, 8), '#8f9a2a', 0, 0.1, 0],
          [cyl(0.13, 0.11, 0.22, 8).rotateZ(-0.25), '#6b4320', 0.03, 0.36, 0],
        ]),
        'lid',
        bend(4),
        4,
      ),
    ),
];
// 12, Paparazzi, for whoever splats a creator (trophies.ts): a little camera with monkey ears that flies on a rotor,
// looks about, and now and then takes a picture
PETS[12] = () => {
  const FUR = '#8a4f2a',
    SKIN = '#f2b984',
    DARKER = '#2f2a48';
  const body = part(
    'snap',
    () => [
      [slab(0.62, 0.42, 0.3, 0.1), DARKER, 0, 0, 0],
      [slab(0.6, 0.13, 0.28, 0.05), '#d9dcea', 0, 0.23, 0],
      [slab(0.2, 0.11, 0.18, 0.04), '#ffcb1f', -0.12, 0.33, 0],
      [slab(0.13, 0.065, 0.02, 0.02), '#ffffff', -0.12, 0.33, 0.115, 1],
      [cyl(0.045, 0.045, 0.06, 14), '#ee2f78', 0.17, 0.32, 0],
      // the lens, one big eye
      [cyl(0.17, 0.18, 0.14, 24).rotateX(Math.PI / 2), '#d9dcea', 0, -0.01, 0.2],
      [cyl(0.135, 0.135, 0.03, 24).rotateX(Math.PI / 2), INK, 0, -0.01, 0.28, 1],
      [ball(0.105, 1, 1, 0.35, 18), '#35c8ff', 0, -0.01, 0.29, 1],
      [ball(0.034, 1, 1, 0.5, 10), '#ffffff', 0.035, 0.028, 0.325, 1],
      [ball(0.016, 1, 1, 0.5, 8), '#ffffff', -0.04, -0.045, 0.327, 1],
      [ball(0.025, 1, 1, 0.6, 8), '#ff2338', 0.23, 0.11, 0.155, 1],
      ...[-1, 1].flatMap((i) => [
        [cyl(0.15, 0.15, 0.09, 22).rotateX(Math.PI / 2), FUR, i * 0.41, 0.06, 0],
        [cyl(0.088, 0.088, 0.02, 20).rotateX(Math.PI / 2), SKIN, i * 0.43, 0.06, 0.052, 1],
        [cyl(0.088, 0.088, 0.02, 20).rotateX(Math.PI / 2), SKIN, i * 0.43, 0.06, -0.052, 1],
      ]),
      [cyl(0.02, 0.02, 0.16, 8), '#8a94b8', 0.06, 0.36, -0.02],
      // its screen, on the back
      [slab(0.36, 0.24, 0.02, 0.04), '#d9dcea', 0, -0.01, -0.16],
      [slab(0.28, 0.17, 0.02, 0.03), '#7cf0b4', 0, -0.01, -0.175, 1],
      // a curly tail underneath
      [torus(0.09, 0.028, 16, Math.PI * 1.5).rotateY(Math.PI / 2), FUR, 0, -0.29, -0.1],
    ],
    0.5,
  );
  const rotor = part('snaprotor', () => [
    [slab(0.6, 0.075, 0.025, 0.03).rotateX(Math.PI / 2), '#ff8a1e', 0, 0, 0],
    [ball(0.045), '#ffcb1f', 0, 0.015, 0],
  ]);
  rotor.position.set(0.06, 0.45, -0.02);
  const head = group(body, rotor);
  head.position.y = 0.4;
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#fff6d8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  flash.position.set(-0.12, 0.33, 0.16);
  flash.visible = false;
  head.add(flash);
  const g = group(head);
  g.userData.own = true;
  g.userData.fx = flash;
  let shot = 3;
  g.userData.move = (t, s) => {
    const spin = s.go ? 34 : 24;
    rotor.rotation.y = s.asleep ? 0 : t * spin;
    head.position.y = 0.4 + (s.cheer > 0 ? Math.abs(Math.sin(s.cheer * 7)) * 0.25 : 0);
    let tip = s.go ? 0.22 : Math.sin(t * 0.7) * 0.12,
      turn = s.go || s.near ? 0 : Math.sin(t * 0.9) * 0.55 + Math.sin(t * 2.3) * 0.15,
      lean = Math.sin(t * 1.7) * 0.06;
    if (s.asleep) {
      [tip, turn, lean] = [0.45, 0, 0.2];
    }
    head.rotation.set(tip, turn, lean);
    shot -= s.dt;
    if (shot < 0) {
      shot = s.near ? 0.9 : 5 + Math.random() * 4;
    }
    const since = (s.near ? 0.9 : 5) - shot,
      calm = G.save?.data.set.calm,
      k = !calm && !s.asleep && since >= 0 && since < 0.3 ? 1 - since / 0.3 : 0;
    flash.visible = k > 0;
    flash.material.opacity = k * 0.6;
    flash.scale.setScalar(1 + (1 - k) * 1.6);
  };
  return g;
};
// 13, Bug, the beta testers' pet (beta.ts): a fat little beetle that hovers on buzzing wings, glitches now and then and
// leaves pixels behind
PETS[13] = () => {
  const SHELL = '#3b2a86',
    SHINE = '#6a55d0',
    LIME = '#b6ff3d',
    DARK = '#221a38';
  const body = part(
    'bug',
    () => [
      // belly, then the two shell halves with a seam between them
      [ball(0.27, 1, 0.74, 1.14, 22), DARK, 0, -0.05, -0.06],
      ...[-1, 1].map((i) => [
        new THREE.SphereGeometry(0.31, 20, 14, i > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI * 0.56)
          .scale(1, 0.88, 1.16)
          .rotateY(0),
        SHELL,
        i * 0.012,
        -0.015,
        -0.08,
      ]),
      [slab(0.05, 0.022, 0.5, 0.01), LIME, 0, 0.245, -0.09, 1],
      ...[
        [-0.15, 0.215, 0.04, 0.085],
        [0.17, 0.205, -0.1, 0.1],
        [-0.13, 0.2, -0.25, 0.07],
        [0.11, 0.225, 0.1, 0.055],
      ].map(([x, y, z, w]) => [
        slab(w, 0.035, w, 0.008)
          .rotateZ(-x * 2.2)
          .rotateX(z),
        SHINE,
        x,
        y,
        z,
        1,
      ]),
      // six stubby legs
      ...[-1, 1].flatMap((i) =>
        [0.12, -0.08, -0.27].map((z) => [
          new THREE.CapsuleGeometry(0.042, 0.1, 3, 10).rotateZ(i * 0.6),
          DARK,
          i * 0.23,
          -0.23,
          z,
        ]),
      ),
    ],
    0.6,
  );
  const face = part('bughead', () => [
    [ball(0.18, 1.08, 0.94, 0.92, 22), DARK, 0, 0, 0],
    ...[-1, 1].flatMap((i) => [
      [ball(0.082, 1, 1.1, 0.7, 16), '#ffffff', i * 0.082, 0.035, 0.135],
      [ball(0.043, 1, 1.1, 0.6, 12), INK, i * 0.075, 0.028, 0.192, 1],
      [ball(0.014, 1, 1, 0.6, 8), '#ffffff', i * 0.075 + 0.016, 0.052, 0.218, 1],
      // pincers
      [
        torus(0.05, 0.018, 12, Math.PI * 0.8)
          .rotateZ(i > 0 ? -2.4 : -3.2)
          .rotateX(Math.PI / 2),
        LIME,
        i * 0.045,
        -0.085,
        0.165,
      ],
    ]),
    // a crooked grin with one tooth
    [slab(0.075, 0.018, 0.02, 0.008).rotateZ(0.14), '#ff5fa8', 0, -0.062, 0.162, 1],
    [slab(0.022, 0.026, 0.02, 0.005), '#ffffff', 0.018, -0.076, 0.166, 1],
  ]);
  face.position.set(0, -0.01, 0.31);
  const feeler = (i) => {
    const o = part('bugfeeler' + i, () => [
      [cyl(0.014, 0.018, 0.17, 8).rotateZ(-i * 0.25), DARK, i * 0.022, 0.082, 0],
      [cyl(0.012, 0.014, 0.1, 8).rotateZ(-i * 1.15), DARK, i * 0.087, 0.188, 0],
      [slab(0.066, 0.066, 0.066, 0.014), i > 0 ? '#3df5ff' : '#ff3dc8', i * 0.142, 0.21, 0],
    ]);
    o.position.set(i * 0.07, 0.12, 0.34);
    return o;
  };
  const feelers = [-1, 1].map(feeler);
  const wing = (i) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 20)
        .scale(1.5, 0.62, 1)
        .translate(0.27, 0, 0)
        .rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#bff6ff',
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const hold = new THREE.Group();
    m.rotation.y = i > 0 ? 0 : Math.PI;
    hold.position.set(i * 0.2, 0.13, -0.08);
    hold.add(m);
    return hold;
  };
  const wings = [-1, 1].map(wing);
  const head = group(body, face, ...feelers, ...wings);
  head.position.y = 0.42;
  head.scale.setScalar(1.15);
  // two coloured copies of the shell, only seen while it glitches
  const ghosts = ['#3df5ff', '#ff3dc8'].map((c) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.31, 14, 10).scale(1, 0.85, 1.16),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    m.visible = false;
    head.add(m);
    return m;
  });
  // the pixels it leaves behind
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const bits = ['#3df5ff', '#ff3dc8', '#b6ff3d', '#ffffff', '#3df5ff', '#ff3dc8', '#b6ff3d'].map((c) => {
    const m = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: c }));
    return m;
  });
  const drift = (t) =>
    bits.forEach((m, i) => {
      const k = (t * 0.75 + i / bits.length) % 1,
        step = Math.floor(k * 6) / 6;
      m.position.set(
        (((i * 5) % 7) / 7 - 0.43) * 0.5,
        0.3 + (((i * 3) % 7) / 7) * 0.3 + step * 0.12,
        -0.45 - step * 0.7,
      );
      m.scale.setScalar(0.075 * (1 - step * 0.8));
    });
  drift(0.1);
  const g = group(head, ...bits);
  g.userData.own = true;
  g.userData.move = (t, s) => {
    const calm = G.save?.data.set.calm,
      buzz = s.asleep ? 0 : Math.sin(t * 55) * 0.35 + 0.25;
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (s.asleep ? -0.55 : buzz)));
    feelers.forEach((f, i) => (f.rotation.x = Math.sin(t * 5 + i * 2.1) * 0.16 + (s.asleep ? 0.6 : 0)));
    face.rotation.set(s.asleep ? 0.35 : Math.sin(t * 1.3) * 0.08, s.go || s.near ? 0 : Math.sin(t * 0.8) * 0.3, 0);
    // every few seconds it is not quite there
    const odd = !calm && !s.asleep && (t % 3.1 < 0.09 || (t % 7.7 > 7.4 && t % 7.7 < 7.52));
    const shake = Math.floor(t * 40) & 1 ? 0.09 : -0.07;
    head.position.x = odd ? shake : 0;
    head.position.y = 0.42 + (s.cheer > 0 ? Math.abs(Math.sin(s.cheer * 7)) * 0.3 : 0);
    head.scale.set(odd ? 1.4 : 1.15, odd ? 0.92 : 1.15, 1.15);
    head.rotation.set(s.go ? 0.18 : 0, 0, s.cheer > 0 ? Math.sin(s.cheer * 12) * 0.5 : Math.sin(t * 2.2) * 0.07);
    ghosts.forEach((m, i) => {
      m.visible = odd;
      m.position.set(i ? 0.1 : -0.1, i ? 0.05 : -0.04, -0.08);
    });
    bits.forEach((m) => (m.visible = !s.asleep));
    drift(t);
  };
  return g;
};
/** Entrance i. */
export const entry = (i) => (GRAND_ENTRIES[i] || ENTRIES[i])();
// what a picture of one is taken of
export function exModel(kind, i) {
  if (kind == 'pet') {
    const o = pet(i);
    o.userData.fx?.removeFromParent();
    return o;
  }
  const o = entry(i);
  if (GRAND_ENTRIES[i]) {
    return i > 9 ? wonStill(i, o) : grandStill(i, o);
  }
  if (i == 3) {
    o.getObjectByName('chute').position.y = 0;
  }
  if (i == 4) {
    o.getObjectByName('leaf').rotation.y = -0.9;
  }
  if (i == 6) {
    for (let n = 0; n < 2; n++) {
      o.getObjectByName('w' + n).getObjectByName('flap').rotation.x = 0.6;
    }
  }
  if (i == 2) {
    o.getObjectByName('lid').rotation.set(0.25, 0, 0.15);
  }
  return o;
}
