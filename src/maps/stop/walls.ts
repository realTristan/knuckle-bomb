// The walls between the areas of Last Stop, and what is in their gates while they are closed
import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import { Batch, mats, CREAM } from '../../world/build.ts';
import { LIME, PLANK, RUST, word } from './kit.ts';

const LONG = { 'Amusement park': 'park', 'Power plant': 'power' };
const gateOf = (A) => LONG[A.name] || A.name.toLowerCase();

export function walls(m, glow, AREAS, BARS) {
  const veil = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  m.own.push(veil);
  for (const w of BARS) {
    const A = AREAS[w.b],
      c = A.skin,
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
    const mid = (w.from + w.to) / 2,
      wall = new Batch(),
      shut = new Batch(),
      on = new Batch();

    const turn = w.axis == 'x' ? Math.cos(ry) : -Math.sin(ry),
      at = (u) => (u - mid) * turn,
      set = (o) => {
        o.position.set(w.axis == 'x' ? mid : w.at + 0.5, 0, w.axis == 'x' ? w.at + 0.5 : mid);
        o.rotation.y = ry;
        return o;
      };
    let u = w.from,
      n = 0;
    for (const s of [...w.doors, w.to]) {
      for (; u < s; n++) {
        const l = Math.min(4, s - u),
          x = at(u + l / 2);
        wall.box(c[n % c.length], l - 0.06, 3, 0.8, x, 1.5, 0, 0.05);
        // what sits on top of the wall: A.top(batch, x, length, n)
        if (A.top) {
          A.top(wall, x, l, n);
        } else {
          wall.box(CREAM, l, 0.16, 0.96, x, 3.02, 0, 0.03);
        }
        u += l;
      }
      if (s == w.to) {
        break;
      }
      // every area has a gate of its own kind, which says what is behind it
      const x = at(s + 2.5);
      wall.thing('blocks_gate_' + gateOf(A), x, 0, 0);
      u = s + 5;
      // closed: sheets, crossed beams, and the wave that opens it in lights
      for (let i = 0; i < 4; i++) {
        shut.box(i % 2 ? RUST[1] : '#8d7f88', 1.2, 3.9 + (i % 2) * 0.3, 0.2, x - 1.86 + i * 1.24, 2, 0, 0.05, [
          0,
          0,
          (i - 1.5) * 0.02,
        ]);
      }
      for (const q of [-1, 1]) {
        for (const f of [-0.3, 0.3]) {
          shut.beam(PLANK[q + 1], 0.15, [x - q * 2.4, 0.5, f], [x + q * 2.4, 3.9, f], 0.04, 5);
        }
      }
      word(on, on, 'WAVE ' + Math.max(A.wave, AREAS[w.a].wave), x, 1.9, 0.2, LIME);
      if (!w.a) {
        const z = w.axis == 'x' ? w.at + 0.5 + side * 0.3 : s + 2.5,
          X = w.axis == 'x' ? s + 2.5 : w.at + 0.5 + side * 0.3;
        m.labels.push({ t: A.name.toUpperCase(), c: A.sign || CREAM, x: X, y: 5, z, w: 5, ry });
      }
    }
    // a green haze over a closed wall, where nobody gets over it
    const q = (w.to - w.from) / 2,
      air = new BufferGeometry(),
      low = [0.1, 0.2, 0.07],
      none = [0, 0, 0];
    air.setAttribute('position', new Float32BufferAttribute([-q, 3, 0, q, 3, 0, q, 11, 0, -q, 11, 0], 3));
    air.setAttribute('color', new Float32BufferAttribute([...low, ...low, ...none, ...none], 3));
    air.setIndex([0, 1, 2, 0, 2, 3]);
    w.shut = set(new Group());
    w.shut.visible = false;
    for (const o of [shut.mesh(mats.decor), on.mesh(glow), new Mesh(air, veil)]) {
      w.shut.add(o);
    }
    m.root.add(w.shut, set(wall.mesh(mats.decor, true)));
  }
}
