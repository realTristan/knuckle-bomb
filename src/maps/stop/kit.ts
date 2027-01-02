// Colours, neon letters and small things every part of Last Stop is made of
import { ConeGeometry, Euler, Quaternion, Vector3 } from 'three';
import { building } from '../../world/build.ts';

export const DIRT = '#8a7260',
  PATCH = ['#93785f', '#7f6a5c', '#8c8a55', '#75805a'],
  ROAD = '#564a64',
  PAINT = '#f4e4c0',
  LINE = '#ffc23d';
export const STEEL = '#8d93a8',
  IRON = '#514868',
  RUST = ['#b5653f', '#9a5236'],
  PLANK = ['#b57d52', '#96603f', '#a8704a'],
  WOOD = '#7a5645',
  DEAD = '#5c4660';
export const RED = '#e0525f',
  MINT = '#79c4ae',
  MUSTARD = '#efb743',
  GLASS = '#ffd98a',
  WEED = ['#8fa24f', '#6f9458', '#b0a257'];
export const PINK = '#ff4f9a',
  LIME = '#a6ff5c',
  SKYBLUE = '#5ff2ff',
  BANANA = '#ffe23d',
  LAMP = '#ffd27a';
export const plank = (x, y, z) => PLANK[(x + y * 2 + z + 300) % 3];

// ---------- neon letters, strokes on a grid 2 wide and 4 high
export const FONT: Record<string, string[]> = {
  C: ['23 14 03 01 10 21'],
  V: ['04 10 24'],
  W: ['04 00 12 20 24'],
  1: ['03 14 10'],
  2: ['03 14 23 22 00 20'],
  0: ['00 04 24 20 00'],
  3: ['04 24 12 22 20 00'],
  4: ['04 02 22', '24 20'],
  5: ['24 04 02 22 20 00'],
  7: ['04 24 10'],
  8: ['00 04 24 20 00', '02 22'],
  6: ['24 04 00 20 22 02'],
  9: ['22 02 04 24 20 00'],
  A: ['00 03 14 23 20', '02 22'],
  D: ['00 04 14 23 21 10 00'],
  E: ['20 00 04 24', '02 12'],
  G: ['23 14 03 01 10 20 22 12'],
  I: ['10 14', '00 20', '04 24'],
  L: ['04 00 20'],
  M: ['00 04 12 24 20'],
  N: ['00 04 20 24'],
  O: ['01 03 14 23 21 10 01'],
  P: ['00 04 24 22 02'],
  R: ['00 04 14 23 12 02', '12 20'],
  S: ['24 04 02 22 20 00'],
  T: ['04 24', '14 10'],
};
// a tube along points in the plane of a sign
export const tube = (b, c, P, r = 0.08, z = 0) => {
  for (let i = 1; i < P.length; i++) {
    b.beam(c, r, [P[i - 1][0], P[i - 1][1], z], [P[i][0], P[i][1], z], 0, 6);
  }
};
// a word around x, y. The letter at `odd` goes into its own batch, to flicker
export function word(b, odd, text, x, y, u, c, dud = -1) {
  const wide = (text.length * 3 - 1) * u;
  [...text].forEach((ch, i) => {
    for (const s of FONT[ch] || []) {
      tube(
        i == dud ? odd : b,
        c,
        s.split(' ').map((q) => [x - wide / 2 + (i * 3 + +q[0]) * u, y + (+q[1] - 2) * u]),
        u * 0.24,
        0.16,
      );
    }
  });
}
export const frame = (b, c, w, h, y = 0, r = 0.07) =>
  tube(
    b,
    c,
    [
      [-w, y - h],
      [w, y - h],
      [w, y + h],
      [-w, y + h],
      [-w, y - h],
    ],
    r,
    0.16,
  );

// ---------- flat ground: the earth as far as the fog, and the two roads
export const flat = (g, c, w, d, x, z, y, turn = 0) => g.box(c, w, 0.04, d, x, y - 0.02, z, 0, turn);
export const disc = (g, c, r, x, z, y, seg = 10) => g.cyl(c, r, r, 0.02, x, y - 0.01, z, 0, seg);

export function weed(b, x, z, r, s = 1) {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256 + r(),
      h = (0.35 + r() * 0.4) * s;
    b.add(
      new ConeGeometry(0.07 * s, h, 4),
      WEED[i % 3],
      b.at(
        x + Math.cos(a) * 0.18 * s,
        h * 0.42,
        z + Math.sin(a) * 0.18 * s,
        Math.sin(a) * 0.45,
        0,
        -Math.cos(a) * 0.45,
      ),
    );
  }
}
export function shroom(b, x, z, s, c) {
  b.thing('extra_toadstool', x, 0, z, x * 7, s * 0.75, c);
}
// a tree that has given up
// _ink: two callers hand over a width for the outline, it has no effect
export function snag(b, x, z, h, r, _ink?) {
  const v = [r(), r(), r(), r(), r(), r()];
  b.thing('shared_snag' + (v[0] < 0.5 ? 1 : 2), x, -0.2, z, Math.atan2(-x, -z) + v[1] - 0.5, h / 7.4);
}
export const WRECKS = [SKYBLUE, '#d9783f', '#8f7fb8', MINT, MUSTARD, '#c9616f'];
// a car that stays here, 2 by 5. across: it stands along x
export function wreck(s, x, z, c, across?, y = 0) {
  const [w, d] = across ? [5, 2] : [2, 5];
  // covers.ts puts the shape of a car over it
  (s.o.cars ||= []).push({ x, y, z, across, c: WRECKS[c] || c });
  s.fill(x, y, z, w, 1, d, WRECKS[c] || c);
  s.fill(x + (across ? 1 : 0), y + 1, z + (across ? 0 : 1), across ? 2 : w, 1, across ? d : 2, '#3b4a66', { glass: 1 });
}
// a low house without a parapet: its roof is easy to get on and off
export function house(name, x, z, w, d, paint, glass, o) {
  const s = building(name, x, z, w, d, 5, paint, glass, o);
  for (const q of [...s.cells.values()]) {
    if (q.y == 5) {
      s.del(q.x, 5, q.z);
    }
  }
  return s;
}
// only the posts of a frame reach the ground, so that it is open all round
export function bare(s, x, z, w, d) {
  for (const q of [...s.cells.values()]) {
    if (!q.y && (q.x == x || q.x == x + w - 1 || q.z == z || q.z == z + d - 1) && !s.cells.has(q.x + ',1,' + q.z)) {
      s.del(q.x, 0, q.z);
    }
  }
}

// ---------- bones in parts. (x, y, z): the hips. lean: head forward. A limb hangs down, [forward, out to its side]
const UP = new Vector3(0, 1, 0),
  E = new Euler(),
  turned = (yaw, rx, rz = 0) =>
    new Quaternion().setFromAxisAngle(UP, yaw).multiply(new Quaternion().setFromEuler(E.set(rx, 0, rz)));
const angles = (q) => E.setFromQuaternion(q).toArray().slice(0, 3);
// gives back: where the hands are, a point by the chest [u, up, forward] and how the chest is turned
export function skeleton(
  b,
  x,
  y,
  z,
  yaw,
  {
    size = 1,
    lean = 0,
    legs = [
      [0, 0],
      [0, 0],
    ],
    arms = [
      [0, 0.1],
      [0, 0.1],
    ],
  } = {},
) {
  const chest = turned(yaw, lean),
    tilt = angles(chest);
  const at = (u, v, w, q = chest, from = [x, y, z]) =>
    new Vector3(u, v, w)
      .multiplyScalar(size)
      .applyQuaternion(q)
      .toArray()
      .map((t, i) => t + from[i]);
  b.thing('extra_skel_ribs', x, y, z, tilt, size).thing('extra_skel_skull', ...at(0, 0.52, 0), tilt, size);
  const hands = [-1, 1].map((s, i) => {
    const leg = turned(yaw, -legs[i][0], s * legs[i][1]),
      arm = turned(yaw, -arms[i][0], s * arms[i][1]),
      hip = at(s * 0.11, 0, 0),
      shoulder = at(s * 0.26, 0.5, 0);
    b.thing('extra_skel_leg', ...hip, angles(leg), size).thing('extra_skel_arm', ...shoulder, angles(arm), size);
    return at(0, -0.6, 0.05, arm, shoulder);
  });
  return { hands, at, tilt };
}
