// Old tunnels: brick walls, pipes and rubble, the eastern half under water
import { Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry } from 'three';
import { Plan } from '../../world/build.ts';
import { tiles, brick, plank, PLANK, TILE, SLEEPER, IRON, MUSTARD, INK, LIME } from './kit.ts';

// x, from z, how long
const WALLS = [
  [-34, 56, 12],
  [-34, 74, 12],
  [-22, 66, 12],
  [-8, 52, 14],
  [-8, 74, 12],
  [12, 62, 12],
  [28, 72, 14],
];
export default {
  at: 's',
  name: 'Old tunnels',
  wave: 6,
  sign: LIME,
  skin: ['#9a675a', '#8a5a52'],
  kinds: ['digger', 'ghost'],
  spawns: [
    [-38, 87, 'grave'],
    [-28, 50, 'hole'],
    [-40, 69, 'gap'],
    [-2, 88, 'gap'],
    [22, 88, 'hole'],
    [38, 70, 'hole'],
  ],
  crates: [
    [-28, 62],
    [-14, 86],
    [20, 56],
    [36, 84],
    [-33.5, 62, 4],
  ],
  power: [
    [-40, 50],
    [-16, 60],
    [-28, 82],
    [6, 86],
    [22, 66],
    [38, 52],
    [-16, 72],
    [12.5, 68, 4],
  ],
  players: [
    [-22, 52],
    [4, 56],
    [-16, 78],
    [20, 68],
  ],
  props: (
    [
      ['barrel', 2, 50],
      ['barrel', 20, 50],
      ['gas', -20, 84],
      ['gas', 34, 64],
      ['ball', 18, 80],
      ['tire', 38, 47],
      ['tire', 6, 76],
      ['cone', -40, 58],
    ] as [string, number, number][]
  ).map(([k, x, z]) => ({ k, x, z })),
  plans() {
    const s = new Plan('tunnels', { hard: 1 }),
      afloat = new Plan('flood');
    for (const [x, z, d] of WALLS) {
      s.fill(x, 0, z, 1, 4, d, brick);
    }
    // what floats about in the flooded part
    for (const [x, z] of [
      [4, 58],
      [18, 60],
      [30, 54],
      [18, 76],
      [36, 60],
    ]) {
      afloat.fill(x, 0, z, 2, 1, 2, (i, j, k) => PLANK[(i + k) % 3]);
      afloat.set(x, 1, z, plank(1));
    }
    return [s, afloat];
  },
  dress({ a, m, root, b, g, r, lamp }) {
    tiles(g, a.box, r);
    // pipes with wheels, cables
    for (const [x, z0, d] of WALLS) {
      const px = x + 1.25,
        z1 = z0 + d - 0.5;
      for (const [y, c] of [
        [1.3, '#b5653f'],
        [2.4, MUSTARD],
        [3.2, INK],
      ] as [number, string][]) {
        b.beam(c, y > 3 ? 0.08 : 0.22, [px, y, z0 + 0.5], [px, y, z1], 0.04, 8);
      }
      b.thing('horror_valve_wheel', px + 0.33, 1.3, z0 + d / 2, Math.PI / 2, 0.82);
    }
    // rubble, with a rock among it here and there
    for (let i = 0; i < 80; i++) {
      const x = -43 + r() * 38,
        z = 46 + r() * 44,
        w = r(),
        h = r(),
        _d = r(),
        turn = r() * 3;
      if (i % 7 != 3) {
        b.thing(
          i % 2 ? 'zcore_brick' : 'zcore_timber',
          x,
          0.06 + h * 0.05,
          z,
          turn * 2,
          0.6 + w * 0.8,
          i % 2 ? IRON : SLEEPER,
        );
      } else if (i % 3) {
        b.thing('shared_rock1', x, 0, z, turn * 2, 0.3 + w * 0.25, TILE);
      } else {
        b.thing('shared_rock2', x, 0, z, turn * 2, 0.25 + w * 0.2, TILE);
      }
    }
    for (const [x, z] of [
      [-26, 58],
      [-14, 70],
      [-28, 86],
      [4, 84],
      [36, 76],
    ]) {
      lamp(x, z, 0, x > -20, b);
    }

    // the flooded part: a sheet of water with rings on it
    const water = new MeshBasicMaterial({ color: '#2fb6a8', transparent: true, opacity: 0.5, depthWrite: false }),
      foam = new MeshBasicMaterial({ color: '#c9fff2', transparent: true, opacity: 0.45, depthWrite: false });
    m.own.push(water, foam);
    const sheet = new Mesh(new PlaneGeometry(48, 47).rotateX(-Math.PI / 2), water);
    sheet.position.set(20, 0.3, 68.5);
    const ring = new RingGeometry(0.8, 1, 18).rotateX(-Math.PI / 2);
    const rings = Array.from({ length: 24 }, () => {
      const o = new Mesh(ring, foam);
      o.position.set(-2 + r() * 43, 0.32, 47 + r() * 43);
      root.add(o);
      return o;
    });
    root.add(sheet);
    return (t) => {
      for (let i = 0; i < rings.length; i++) {
        const k = (t * 0.4 + i * 0.37) % 1;
        rings[i].scale.setScalar(0.1 + k * 1.3);
        rings[i].visible = k < 0.9;
      }
      sheet.position.y = 0.3 + Math.sin(t * 1.4) * 0.03;
    };
  },
};
