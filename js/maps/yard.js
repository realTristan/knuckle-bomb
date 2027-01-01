// The training yard.
import { V } from '../core.js';
import { Plan, Batch, building, planter, crateStack, container, palm, pad, land, stripe, newMap, spot, hash, mats, YEL, CREAM, PINK, CYAN } from '../world/build.js';

export function practice() {
  const m = newMap('yard', 30, 42, 4);
  const tower = building('tower', -25, -6, 10, 10, 15, '#ffb52e', '#3b2b66', { open: [['s', 3, 4], ['e', 3, 4], ['e', 4, 2, 1], ['w', 4, 2, 1], ['e', 4, 2, 2]] });
  const wall = new Plan('wall', { hard: 1 });
  const C = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  wall.fill(-26, 0, -33, 12, 14, 3, (i, j) => hash(i, j * 7) < .16 ? CREAM : C[Math.floor(j / 2.4) % 6]);
  wall.fill(-26, 0, -36, 4, 6, 3, '#8d7f99'); wall.fill(-22, 0, -36, 4, 10, 3, '#a497b0');
  const track = new Plan('track', { hard: 1 });
  track.ramp(18, 10, 6, 5, 'n', 3, i => stripe(i)); track.fill(18, 0, 6, 5, 2, 4, (i, j, k) => (i + k) % 2 ? CREAM : CYAN);
  track.ramp(18, -13, 4, 5, 's', 2, i => stripe(i));
  track.ramp(18, -32, 6, 5, 'n', 2, i => stripe(i)); track.fill(18, 0, -35, 5, 3, 3, CYAN);
  // a jump line from block to block, higher every time, from the tower to the climbing wall
  const jump = new Plan('jump', { hard: 1 });
  [[-18, -11, 3], [-23, -15, 5], [-18, -19, 7], [-23, -23, 9], [-18, -27, 11]].forEach(([x, z, h], i) => {
    jump.fill(x + 1, 0, z + 1, 1, h - 1, 1, '#8d7f99'); jump.fill(x, h - 1, z, 3, 1, 3, (a, _, c) => (a + c) % 2 ? CREAM : C[i]);
  });
  const props = new Plan('props');
  crateStack(props, -8, 25); crateStack(props, 8, 24); crateStack(props, -28, 17); crateStack(props, 26, -6); planter(props, 11, -5, 1, 4); planter(props, 11, 15, 1, 4); planter(props, -11, 8, 1, 4); container(props, -29, -18, '#2f6df6', '#4a82f8'); container(props, 8, -40, '#ff8a1e', '#ffa047');
  for (let i = 0; i < 4; i++) { props.set(-7 + i, 0, 2, stripe(i)); props.set(4 + i, 0, -11, stripe(i)); props.set(-3 + i, 0, -28, stripe(i)); }
  m.plans = [tower, wall, track, jump, props];

  const b = new Batch(), g = new Batch();
  land(g, 36, 48);
  const flat = (c, w, d, x, z, y) => g.box(c, w, .04, d, x, y - .02, z, 0);
  flat(CREAM, 60, 84, 0, 0, .03); flat('#7fd8f0', 16, 82, 0, 0, .045); flat('#4d4463', 10, 78, 20.5, 0, .045);
  flat('#ffd968', 14, 14, -20, -1, .045); flat('#ffb3d0', 14, 24, -20, -25, .045);
  for (let i = -9; i < 10; i++) flat(CREAM, .3, 1.8, 24.8, i * 4, .06);
  for (let i = 1; i < 7; i++) { flat(CREAM, 16, .35, 0, 33 - i * 10, .06); m.labels.push({ t: i + '0', x: -4.6, y: .075, z: 33 - i * 10 + 1.5, w: 7, flat: 1 }); }
  flat(YEL, 16, .6, 0, 30.5, .06);
  // low fence all round
  for (let i = -30; i < 30; i += 2) for (const z of [-42.6, 42.6]) b.box((i / 2) & 1 ? PINK : CREAM, 2, 1, .5, i + 1, .5, z, .05);
  for (let i = -42; i < 42; i += 2) for (const x of [-30.6, 30.6]) b.box((i / 2) & 1 ? PINK : CREAM, .5, 1, 2, x, .5, i + 1, .05);
  for (const [x, z, h, l] of [[-28.5, 39, 6, 1], [28.5, 39.5, 7, 3], [-28.5, -9, 6.4, 2], [28.6, -39, 6, 4], [-8, -40, 7, 5], [28.2, 8, 6, 0], [-28.5, 25, 5.6, 2], [-10.5, -19, 6, 3]]) palm(b, m, x, z, h, l);
  for (const [x, z] of [[-12, 14], [-9, -29], [13, 7]]) pad(b, m, x, 0, z);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  m.labels.push({ t: 'BREAK', c: '#ffe27a', x: -20, y: 4.5, z: 4.04, w: 5 }, { t: 'CLIMB', c: '#ffe27a', x: -20, y: 12.4, z: -29.96, w: 6 });
  m.spawns = [spot(0, 0, 35, 0), spot(-4, 0, 37, 0), spot(4, 0, 37, 0), spot(-15, 0, 23, 0)];
  m.crates = [V(-11, 0, 31), V(11, 0, 31), V(-20, 15, -1), V(-20, 14, -31.5), V(20.5, 2, 8), V(0, 0, -37)];
  m.spots = {
    buggy: spot(18, 0, 30, 0), buggy2: spot(18, 0, 36, 0), tank: spot(23.5, 0, 30.5, 0), chopper: spot(-20, 0, 33, 0), banana: V(0, 0, 25),
    dummies: [V(-3, 0, 20), V(3, 0, 8), V(-4, 0, -16), V(4.5, 0, -31), V(-20, 5, -1)],
    rails: [{ a: V(-6.5, 0, -4), b: V(6.5, 0, -4) }, { a: V(-6.5, 0, -23), b: V(6.5, 0, -23) }],
    power: [V(-21.5, 9, -21.5), V(-16.5, 3, -9.5), V(-20, 14, -31.5), V(20.5, 2, 8), V(20.5, 3, -33.5), V(-4, 0, 30), V(12, 0, 0), V(-14, 0, 9)]
  };
  return m;
}
