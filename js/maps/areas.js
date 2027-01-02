// Areas of a Zombies map: number 0 is open from the start, the others lie round it behind walls and open at a wave.
// makeAreas() opens and closes them, every map brings its own (m.areas after setup). Here are also those of Last Stop,
// what they look like: stop.js. Nobody calls openArea() or closeAll() from here. Outside of Zombies everything is open.
import { G, V } from '../core.js';
import { HALF, TALL, STATIC, cellAt, spot } from '../world/build.js';

const DOOR = 5;                 // how wide a gate
// the walls: between a and b, one cell thick. axis: the way it runs, at: where it stands, doors: where each gate starts
export const BARS = [
  { a: 0, b: 1, axis: 'z', at: -45, from: -44, to: 44, doors: [-26, 13] },
  { a: 0, b: 2, axis: 'x', at: -45, from: -44, to: 44, doors: [-18, 22] },
  { a: 0, b: 3, axis: 'x', at: 44, from: -44, to: 44, doors: [-18, 16] },
  { a: 0, b: 4, axis: 'z', at: 44, from: -44, to: 44, doors: [-20, 13] },
  { a: 1, b: 2, axis: 'z', at: -45, from: -60, to: -44, doors: [-55] },
  { a: 2, b: 4, axis: 'x', at: -45, from: 44, to: 60, doors: [50] },
  { a: 3, b: 1, axis: 'x', at: 44, from: -60, to: -44, doors: [-55] },
  { a: 4, b: 3, axis: 'z', at: 44, from: 44, to: 60, doors: [50] },
];
// Everything in metres. box: x0, z0, x1, z1. spawns: x, z and what zombies climb out of. crates and power: x, z and how high.
// players: where somebody may start in other modes. gates are filled in below
export const AREAS = [
  { id: 0, name: 'Last Stop', wave: 1, box: [-44, -44, 44, 44],
    spawns: [[-15, -40, 'gap'], [12, -38, 'grave'], [38, -23, 'hole'], [39, 1.5, 'gap'], [39.5, 15.5, 'bus'], [18, 37.5, 'hole'], [-15, 39.5, 'gap'], [-38.5, 37, 'grave'], [-39.5, 15.5, 'gap'], [-38, -29, 'grave'], [-4, -21.6, 'grave'], [21.5, -20.5, 'hole'], [0, 21.8, 'gap'], [-21.6, 21.6, 'hole']],
    crates: [[-9.5, 0], [9, -7], [0, 13], [-15, -8], [16, 1], [3, -17], [17, -8, 5], [-3, -8, 10], [-4, 6, 6], [-15, 15.5], [4, 21.5], [-30.5, -17, 5], [-37, -8], [1, -29], [24, -28.5, 5], [36, -2], [30, 30, 5], [7, 31, 5], [-27, 36], [18.6, -31]],
    power: [[-3, -6, 10], [-5, -8, 5], [3, 8, 6], [18, -11, 5], [12, 15.5, 4], [-9, -13], [1, -6], [16.7, -10.3], [15, 15.5], [-20.5, -15], [-6, 16], [-18.5, 5], [6.5, 12], [-30, -13], [-30, -9.5, 5], [-18, -21.5, 5], [0, -32], [28, -30], [29, -6, 8], [30, 8.5], [25.5, 17, 5], [31, 30], [6, 31.5], [-25, 30], [-32.5, -30.5]],
    players: [[-21.5, -16], [1, -16], [21, -2], [16, 8], [1, 21], [-22, 7], [-36, -18], [-24, -27], [-15, -31], [13, -22.6], [36, -38], [36, -17], [36, 9], [36, 27], [12, 39], [-3, 33], [-20, 36], [-40, 22]] },
  { id: 1, name: 'Motel', wave: 3, box: [-60, -60, -44, 44],
    spawns: [[-57, -48, 'hole'], [-50, -58, 'grave'], [-57.5, 15.5, 'gap'], [-56, 39, 'hole']], crates: [[-56, -33, 5], [-49, -6], [-49, 34]], power: [[-57, -36], [-47.5, -34], [-56, 7], [-57, 27]], players: [[-50, -47], [-49, 38]] },
  { id: 2, name: 'Junkyard', wave: 6, box: [-44, -60, 60, -44],
    spawns: [[-15, -57.5, 'gap'], [-40, -57, 'hole'], [33, -57.5, 'hole'], [57, -52, 'grave']], crates: [[2.5, -47.5], [18, -56, 5], [42, -48]], power: [[-26, -58], [18, -55], [7, -57.5], [50, -47.6]], players: [[-24, -47.4], [36, -49]] },
  { id: 3, name: 'Graveyard', wave: 9, box: [-60, 44, 44, 60],
    spawns: [[-48, 57, 'grave'], [-28, 50, 'grave'], [13, 56, 'grave'], [31, 50, 'grave'], [-15, 57.5, 'gap']], crates: [[-36, 48], [-5, 54, 5], [23, 57]], power: [[-57, 48], [-4, 54], [6, 47], [41, 57]], players: [[-42, 57], [37, 48]] },
  { id: 4, name: 'Power plant', wave: 12, box: [44, -44, 60, 60],
    spawns: [[57, -42, 'hole'], [57.5, 15.5, 'gap'], [57, 40, 'hole'], [50, 57, 'hole']], crates: [[48, -26], [55, 2, 5], [48, 36]], power: [[58.5, -28], [55, 0], [47, 8], [57, 24]], players: [[48, -41], [48, 44]] },
];
// AREAS and BARS as above, wall: how high the walls are that stay
export function makeAreas(AREAS, BARS, { wall: WALL = 3 } = {}) {
  // x, z: the middle of a gate, w: how wide, yaw: looking in from the other side, to: the area on the other side.
  // A gate between two areas opens when both are open
  for (const w of BARS) for (const s of w.doors) for (const [me, to] of w.a ? [[w.a, w.b], [w.b, w.a]] : [[w.b, 0]]) {
    const [x0, z0, x1, z1] = AREAS[me].box, x = w.axis == 'x' ? s + DOOR / 2 : w.at + .5, z = w.axis == 'x' ? w.at + .5 : s + DOOR / 2;
    (AREAS[me].gates ||= []).push({ x, z, w: DOOR, yaw: w.axis == 'x' ? ((z0 + z1) / 2 > z ? Math.PI : 0) : ((x0 + x1) / 2 > x ? -Math.PI / 2 : Math.PI / 2), to });
  }
  AREAS[0].gates = [];

  let m = null;
  const open = AREAS.map(() => true);
  const isOpen = i => !!open[i];
  // the number of the area at a place
  function areaAt(x, z) {
    for (let i = 1; i < AREAS.length; i++) { const b = AREAS[i].box; if (x >= b[0] && x < b[2] && z >= b[1] && z < b[3]) return i; }
    return 0;
  }
  // the cells of a wall. A closed one goes up to the sky, unseen. Blocks are left alone
  function fill(w, shut) {
    for (let u = w.from; u < w.to; u++) {
      const door = w.doors.some(s => u >= s && u < s + DOOR), x = w.axis == 'x' ? u : w.at, z = w.axis == 'x' ? w.at : u;
      for (let y = 0; y < TALL; y++) {
        const i = cellAt(x + HALF, y, z + HALF), v = m.grid[i];
        if (!v || v == STATIC) m.grid[i] = shut || !door && y < WALL ? STATIC : 0;
      }
    }
  }
  const closed = w => !open[w.a] || !open[w.b];
  // walls, pictures and lists follow from what is open. The lists stay the same arrays, others hold on to them
  function apply() {
    if (!m) return;
    for (const w of BARS) { fill(w, closed(w)); if (w.shut) w.shut.visible = closed(w); }
    const all = k => AREAS.flatMap(a => (open[a.id] ? a[k] : [])), put = (l, n) => l.splice(0, l.length, ...n);
    put(m.spawns, all('players').map(([x, z]) => spot(x, 0, z)));
    put(m.gates, all('spawns').map(([x, z, k]) => { const p = spot(x, 0, z); return { p, yaw: p.yaw, k }; }));
    put(m.crates, all('crates').map(([x, z, y = 0]) => V(x, y, z)));
    put(m.spots.power, all('power').map(([x, z, y = 0]) => V(x, y, z)));
    m.rev++;
    if (G.world?.map === m) G.world.shadows?.();
  }
  const api = {
    AREAS, BARS, isOpen, areaAt,
    // A new map, with everything open. rev goes up with every change, for bots/nav.js and zombies/look.js
    setup(map) {
      m = map;
      open.fill(true);
      Object.assign(m, { areas: api, rev: 0, gates: [], shut: (x, z) => !open[areaAt(x, z)],
        // is any area closed, and is this the cell of a wall that keeps one closed
        closed: () => !open.every(o => o),
        barred: (x, z) => BARS.some(w => closed(w) && Math.floor(w.axis == 'x' ? z : x) == w.at && (w.axis == 'x' ? x : z) >= w.from && (w.axis == 'x' ? x : z) < w.to),
        // run f with every gate open: the paths are found once for the whole map
        whole(f) { for (const w of BARS) fill(w, false); try { return f(); } finally { for (const w of BARS) fill(w, closed(w)); } } });
      m.spots.power = [];
      apply();
    },
    // opens one area for good: its gates are gone, and bots, zombies, crates and power ups may use it
    openArea(i) {
      if (!AREAS[i] || open[i]) return;
      open[i] = true;
      apply();
    },
    // for a new game: only the middle is open
    closeAll() {
      if (open.every((o, i) => o == !i)) return;
      open.fill(false);
      open[0] = true;
      apply();
    },
    openAll() {
      if (open.every(o => o)) return;
      open.fill(true);
      apply();
    },
  };
  return api;
}

// those of Last Stop
export const { setup, openArea, closeAll, openAll, isOpen, areaAt } = makeAreas(AREAS, BARS);
