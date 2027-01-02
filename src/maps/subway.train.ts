// The trains of Deep Line. Where a train is follows from G.time alone, so every page has it in the same place with no
// message. tick() only looks and sounds. at() says what it runs over: players through the map's hazard, zombies in
// js/zombies/areas.js.
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { G, V, clamp } from '../core.ts';
import { Batch, mats, thing, INK } from '../world/build.ts';

const SPEED = 40,
  CARS = 3,
  CAR = 12,
  LEN = CARS * CAR,
  WARN = 4.5,
  HORN = 3.2;
// z: the middle of the track, x0, x1: the middles of the two tunnel mouths, here those of Zombies (maps/subway.js cuts them
// to the map). Line 0 goes through the great hall, line 1 through the north
export const LINES = [
  { z: 26, x0: -91, x1: 91, first: 24, every: 47 },
  { z: -70, x0: -91, x1: 91, first: 13, every: 38 },
];
// the passing of line L that is next or under way: its count, seconds since it came in (below 0: the warning), its way
let k = 0,
  s = 0,
  dir = 1,
  lo = 0,
  hi = 0;
function pass(L, t) {
  k = Math.floor((t - L.first + WARN) / L.every);
  s = t - L.first - k * L.every;
  dir = k & 1 ? -1 : 1;
  const u = s * SPEED;
  lo = dir > 0 ? L.x0 + u - LEN : L.x1 - u;
  hi = lo + LEN;
  return k >= 0 && s >= 0 && s < (L.x1 - L.x0 + LEN) / SPEED;
}
// 0, or a number that is different for every passing, its sign the way the train runs
function hit(lines, x, y, z, t) {
  if (y > 3.8) {
    return 0;
  }
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    if (Math.abs(z - L.z) < 1.9 && x > L.x0 - 0.5 && x < L.x1 + 0.5 && pass(L, t) && x > lo - 0.4 && x < hi + 0.4) {
      return dir * (k * 2 + i + 1);
    }
  }
  return 0;
}

// puts the tunnel mouths and trains of the map up. through: [x, z] of the arches in the walls, they get lamps too.
// Gives { tick(), at(x, y, z, t), due(z): a train of that line is coming or there }
export function trains(m, glow, LINES, through = []) {
  const beam = new MeshBasicMaterial({
    color: '#ffe9a0',
    transparent: true,
    opacity: 0.22,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  const warn = new MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.34, depthWrite: false });
  m.own.push(beam, warn);
  const arch = new Batch(),
    due = new Set(),
    lines = LINES.map((L, i) => {
      const cars = Array.from({ length: CARS }, () => thing('zcore_car'));
      for (const c of cars) {
        c.position.z = L.z;
        c.visible = false;
        m.root.add(c);
      }
      for (const [x, q] of [
        [L.x0, 1],
        [L.x1, -1],
      ]) {
        arch.thing('zcore_portal', x, 0, L.z, (q * Math.PI) / 2);
        arch.box(INK, 0.4, 4.2, 4, x - q * 0.8, 2.1, L.z, 0);
      }
      // red lamps over both mouths and red edges along the track, they blink before a train
      const lamps = new Batch(),
        edges = new Batch();
      // each in its cage, which is always there
      const red = (x, y, z, q, size) => {
        arch.thing('zcore_warnlamp', x, y, z, (q * Math.PI) / 2, size);
        lamps.ball('#ff3b4e', 0.34 * size, x, y, z, 0, 1, 9);
      };
      for (const [x, q] of [
        [L.x0, 1],
        [L.x1, -1],
      ] as [any, number][]) {
        for (const v of [-1.6, 1.6]) {
          red(x + q * 1.4, 5, L.z + v, q, 0.9);
        }
      }
      for (const [x, z] of through) {
        if (z == L.z) {
          for (const q of [-1, 1]) {
            for (const v of [-3.2, 3.2]) {
              red(x + q * 0.75, 4.9, z + v, q, 0.7);
            }
          }
        }
      }
      for (const v of [-2.05, 2.05]) {
        edges.box('#ff3b4e', L.x1 - L.x0 - 2, 0.05, 0.3, (L.x0 + L.x1) / 2, 0.09, L.z + v, 0);
      }
      const lamp = lamps.mesh(glow),
        edge = edges.mesh(warn);
      // the light of the headlamps in the mouth it will come out of
      const shine = new Mesh(new ConeGeometry(2.3, 12, 14, 1, true).rotateZ(Math.PI / 2).translate(6, 0, 0), beam);
      shine.position.set(0, 2, L.z);
      lamp.visible = edge.visible = shine.visible = false;
      m.root.add(lamp, edge, shine);
      return { L, cars, lamp, edge, shine, horn: -1, rush: -1, mouth: V(0, 3, L.z), mid: V((L.x0 + L.x1) / 2, 2, L.z) };
    });
  m.still.push(arch.mesh(mats.decor, true));
  let shook = 0;
  const tick = () => {
    // what the fog hides is not drawn
    const c0 = G.cam.position,
      far = ((G.scene.fog as THREE.Fog)?.far || 72) + CAR / 2;
    const t = G.time,
      heard = G.mode != 'menu' && G.phase == 'play';
    for (const q of lines) {
      const L = q.L,
        run = pass(L, t),
        soon = k >= 0 && s < 0;
      for (let n = 0; n < CARS; n++) {
        const c = q.cars[n],
          a = Math.max(lo + n * CAR, L.x0),
          e = Math.min(lo + (n + 1) * CAR, L.x1);
        c.visible = run && e - a > 0.5 && Math.hypot((a + e) / 2 - c0.x, L.z - c0.z) < far;
        // squeezed while it is half in a tunnel
        if (c.visible) {
          c.position.x = (a + e) / 2;
          c.scale.x = ((e - a) / CAR) * 0.99;
        }
      }
      q.lamp.visible = q.edge.visible = (soon || run) && ((t * 5) | 0) % 2 == 0;
      q.shine.visible = soon;
      if (soon || run) {
        due.add(L.z);
      } else {
        due.delete(L.z);
      }
      if (soon) {
        const w = 1 + s / WARN;
        q.shine.position.x = dir > 0 ? L.x0 : L.x1;
        q.shine.rotation.y = dir > 0 ? 0 : Math.PI;
        q.shine.scale.set(0.3 + w, 0.4 + w * 0.6, 0.4 + w * 0.6);
      }
      if (!heard) {
        continue;
      }
      const me = G.self(),
        near = me ? me.p.x : 0;
      // the line is long: the horn comes from the side of its mouth, the wheels as the train gets close
      if (soon && s > -HORN && q.horn != k) {
        q.horn = k;
        q.mouth.x = clamp(dir > 0 ? L.x0 : L.x1, near - 45, near + 45);
        G.audio?.play?.('train_horn', { p: q.mouth });
      }
      if (run && q.rush != k && lo < near + 40 && hi > near - 40) {
        q.rush = k;
        q.mid.x = clamp(near, L.x0, L.x1);
        G.audio?.play?.('train_rush', { p: q.mid });
      }
      if (run && me && Math.abs(me.p.z - L.z) < 9 && me.p.x > lo - 8 && me.p.x < hi + 8 && Math.abs(t - shook) > 0.15) {
        shook = t;
        G.fx?.shake?.(0.14);
      }
    }
  };
  return { tick, at: (x, y, z, t) => hit(LINES, x, y, z, t), due: (z) => due.has(z) };
}
