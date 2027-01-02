// The trains of Deep Line. Where a train is follows from G.time alone, so every page has it in the same place with no
// message. tick() only looks and sounds. at() says what it runs over: players through the map's hazard, zombies in
// js/zombies/areas.js.
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { G, V, clamp } from '../core.ts';
import { Batch, mats, INK } from '../world/build.ts';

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

const RED = '#e0525f',
  CREAM = '#fff6e6',
  STEEL = '#b9bfd4',
  IRON = '#453c62';
function car(glow) {
  const b = new Batch(),
    lit = new Batch();
  b.box(STEEL, 11.4, 2.5, 2.8, 0, 1.85, 0, 0.09);
  b.box(CREAM, 11, 0.4, 2.5, 0, 3.28, 0, 0.08);
  b.box(IRON, 7, 0.16, 1.6, 0, 3.54, 0, 0.05);
  b.box(RED, 11.46, 0.5, 2.86, 0, 1.15, 0, 0);
  b.box(IRON, 11, 0.35, 2.5, 0, 0.55, 0, 0.05);
  for (const x of [-4, 4]) {
    b.box(IRON, 2.8, 0.3, 2.2, x, 0.36, 0, 0.04);
    for (const u of [-0.8, 0.8]) {
      for (const v of [-1.2, 1.2]) {
        b.cyl(INK, 0.34, 0.34, 0.22, x + u, 0.36, v, 0.03, 10, [Math.PI / 2, 0, 0]);
      }
    }
  }
  for (const v of [-1, 1]) {
    for (const x of [-4.4, -1.5, 1.5, 4.4]) {
      b.box(IRON, 1.7, 1.15, 0.06, x, 2.25, v * 1.41, 0.03);
      lit.box('#ffe9a0', 1.46, 0.92, 0.05, x, 2.25, v * 1.45, 0);
    }
    for (const x of [-2.95, 2.95]) {
      b.box(RED, 0.92, 2.05, 0.07, x, 1.75, v * 1.42, 0.03);
      lit.box('#ffe9a0', 0.5, 0.6, 0.04, x, 2.3, v * 1.47, 0);
    }
  }
  for (const x of [-5.75, 5.75]) {
    b.box(IRON, 0.14, 1.9, 1.6, x, 1.7, 0, 0.04);
    lit.box('#9fe8ff', 0.06, 0.7, 2, x * 1.012, 2.6, 0, 0);
  }
  const g = new Group();
  g.add(b.mesh(mats.decor), lit.mesh(glow));
  g.visible = false;
  return g;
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
  const first = car(glow),
    arch = new Batch(),
    due = new Set(),
    lines = LINES.map((L, i) => {
      const cars = Array.from({ length: CARS }, (_, n) => (i || n ? first.clone() : first));
      for (const c of cars) {
        c.position.z = L.z;
        m.root.add(c);
      }
      for (const [x, q] of [
        [L.x0, 1],
        [L.x1, -1],
      ] as [any, number][]) {
        for (const v of [-2.5, 2.5]) {
          arch.box(IRON, 2, 4.4, 1, x, 2.2, L.z + v, 0.08);
          for (let y = 0; y < 4; y++) {
            arch.box(y % 2 ? '#ffc23d' : INK, 0.1, 1, 0.9, x + q * 1.04, 0.6 + y, L.z + v, 0);
          }
        }
        arch.box('#6a5f8a', 2.2, 1.1, 6.6, x, 4.95, L.z, 0.1);
        arch.box(INK, 0.4, 4.2, 4, x - q * 0.8, 2.1, L.z, 0);
      }
      // red lamps over both mouths and red edges along the track, they blink before a train
      const lamps = new Batch(),
        edges = new Batch();
      for (const [x, q] of [
        [L.x0, 1],
        [L.x1, -1],
      ] as [any, number][]) {
        for (const v of [-1.6, 1.6]) {
          lamps.ball('#ff3b4e', 0.34, x + q * 1.2, 5, L.z + v, 0, 1, 9);
        }
      }
      for (const [x, z] of through) {
        if (z == L.z) {
          for (const q of [-0.6, 0.6]) {
            for (const v of [-3.2, 3.2]) {
              lamps.ball('#ff3b4e', 0.26, x + q, 4.9, z + v, 0, 1, 9);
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
  m.root.add(arch.mesh(mats.decor, true));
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
