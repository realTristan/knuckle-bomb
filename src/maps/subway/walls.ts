// The tiled walls between the areas of Deep Line, with a lintel over every gate and a shutter in it while it is closed.
// Where a train goes through (w.cuts) the wall has an arch. While closed a grille hangs in it and rolls up for the train
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { Batch, mats } from '../../world/build.ts';
import { TEAL, MUSTARD, STEEL, IRON, GROUT, LINE, LIME, CREAM } from './kit.ts';

// seven strokes for the number of the wave on a shutter
const SEGS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};
const SEG = {
  a: [0, 0.7, 0.6, 0.18],
  g: [0, 0, 0.6, 0.18],
  d: [0, -0.7, 0.6, 0.18],
  f: [-0.3, 0.35, 0.18, 0.7],
  b: [0.3, 0.35, 0.18, 0.7],
  e: [-0.3, -0.35, 0.18, 0.7],
  c: [0.3, -0.35, 0.18, 0.7],
};
function digits(b, n, x, y) {
  const t = String(n);
  [...t].forEach((ch, i) => {
    for (const k of SEGS[ch] || '') {
      const [u, v, w, h] = SEG[k];
      b.box(LIME, w, h, 0.1, x + (i - (t.length - 1) / 2) * 1.05 + u, y + v, 0.18, 0);
    }
  });
}
const LOW = '#d9cfc0',
  HIGH = '#e8dfcf';

// gives back the grilles of the arches: { o, z } with z the line that lifts it
export function walls(m, glow, AREAS, BARS) {
  const red = new MeshBasicMaterial({
      color: '#ff5a6e',
      transparent: true,
      opacity: 0.16,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
    grilles = [];
  m.own.push(red);
  for (const w of BARS) {
    const A = AREAS[w.b],
      skin = A.skin || [LOW, HIGH],
      side = w.a ? 1 : -Math.sign(w.at);
    let ry;
    if (w.axis == 'x') {
      if (side > 0) {
        ry = 0;
      } else {
        ry = Math.PI;
      }
    } else {
      ry = (side * Math.PI) / 2;
    }
    const mid = (w.from + w.to) / 2;

    const wall = new Batch(),
      shut = new Batch(),
      on = new Batch(),
      arches = [];
    const turn = w.axis == 'x' ? Math.cos(ry) : -Math.sin(ry),
      along = (u) => (u - mid) * turn,
      set = (o) => {
        o.position.set(w.axis == 'x' ? mid : w.at + 0.5, 0, w.axis == 'x' ? w.at + 0.5 : mid);
        o.rotation.y = ry;
        return o;
      };
    const holes = [
      ...w.doors.map((s) => ({ s, e: s + 5, door: true })),
      ...(w.cuts || []).map(([s, e]) => ({ s, e })),
      { s: w.to },
    ].sort((a, b) => a.s - b.s);
    let u = w.from,
      n = 0;
    for (const { s, e, door } of holes) {
      for (; u < s; n++) {
        const l = Math.min(4, s - u),
          x = along(u + l / 2);
        wall.box(skin[n % skin.length], l - 0.05, 3.3, 0.82, x, 1.65, 0, 0.05);
        wall.box(GROUT, l - 0.05, 0.12, 0.86, x, 1.1, 0, 0);
        wall.box(GROUT, l - 0.05, 0.12, 0.86, x, 2.2, 0, 0);
        // what sits on top of the wall: A.top(batch, x, length, n)
        if (A.top) {
          A.top(wall, x, l, n);
        } else {
          wall.box(TEAL, l, 0.45, 0.9, x, 3.55, 0, 0.03);
          wall.box(IRON, l, 0.22, 1, x, 3.9, 0, 0.04);
        }
        u += l;
      }
      if (s == w.to) {
        break;
      }
      u = e;
      const x = along((s + e) / 2),
        half = (e - s) / 2;
      for (const q of [-1, 1]) {
        wall.box(IRON, 0.5, 5.4, 1.1, x + q * (half + 0.24), 2.7, 0, 0.06);
      }
      wall.box('#2a2040', e - s + 1, 1.2, 0.7, x, door ? 5.4 : 5, 0, 0.07);
      if (!door) {
        for (let i = 0; i < 6; i++) {
          wall.box(i % 2 ? LINE : '#1c1230', 1, 0.3, 0.74, x - 2.5 + i, 4.55, 0, 0);
        }
        const g = new Batch();
        for (let i = 0; i < 9; i++) {
          g.box(IRON, 0.16, 4.3, 0.16, -2.7 + i * 0.675, -2.15, 0, 0.02);
        }
        for (const y of [-0.4, -2.2, -4.1]) {
          g.box(STEEL, e - s - 0.1, 0.22, 0.22, 0, y, 0, 0.02);
        }
        const o = g.mesh(mats.decor);
        o.position.set(x, 4.35, 0);
        arches.push(o);
        grilles.push({ o, z: (s + e) / 2 });
        continue;
      }
      // a roller shutter, a lock and the wave that opens it
      for (let i = 0; i < 8; i++) {
        shut.box(i % 2 ? STEEL : '#7d8398', 4.98, 0.6, 0.2, x, 0.3 + i * 0.6, 0, 0.03);
      }
      shut.box(LINE, 4.98, 0.3, 0.24, x, 0.45, 0, 0);
      shut.box(MUSTARD, 1.1, 0.8, 0.14, x, 3.4, 0.18, 0.04);
      for (const q of [-0.35, 0.35]) {
        shut.box(STEEL, 0.16, 0.5, 0.12, x + q, 4, 0.18, 0.02);
      }
      shut.box(STEEL, 0.86, 0.16, 0.12, x, 4.28, 0.18, 0.02);
      digits(on, Math.max(A.wave, AREAS[w.a].wave), x, 1.9);
      if (!w.a) {
        const z = w.axis == 'x' ? w.at + 0.5 + side * 0.42 : s + 2.5,
          X = w.axis == 'x' ? s + 2.5 : w.at + 0.5 + side * 0.42;
        m.labels.push({ t: A.name.toUpperCase(), c: A.sign || CREAM, x: X, y: 5.4, z, w: 5, ry });
      }
    }
    // a red haze over a closed wall
    const haze = new Mesh(new PlaneGeometry(w.to - w.from, 3), red);
    haze.position.y = 7.2;
    w.shut = set(new Group());
    w.shut.visible = false;
    for (const o of [shut.mesh(mats.decor), on.mesh(glow), haze, ...arches]) {
      w.shut.add(o);
    }
    m.root.add(w.shut, set(wall.mesh(mats.decor, true)));
  }
  return grilles;
}
