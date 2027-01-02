// Start and stop of a race, grid places, where a racer comes back, progress along the track and the order.
import { arr } from '../../core.ts';
import * as hold from '../../ui/hold.ts';
import { X, setXState, G, setGState, CAR, S, setSState, GO, CELL, WIDE, setHud, CP, LAPS, P } from './state.ts';
import { shape, measure, surface } from './track.ts';
import { build } from './build.ts';

// ---------- start and stop ----------
export function start(x) {
  setXState(x);
  setGState(x.G);
  G.vehicles.clear(CAR);
  const t = shape();
  setSState({
    ...t,
    mask: new Array(t.N).fill(3),
    level: 0,
    falls: [],
    car: new Map(),
    prog: new Map(),
    fin: [],
    finAt: 0,
    hold: new Map(),
    lost: new Map(),
    boost: new Map(),
    rockets: [],
    peels: [],
    shot: 0,
    tick: 0,
    went: G.time > GO,
    bots: new Map(),
    done: new Map(),
    paid: false,
    kart: new Map(),
    spun: new Map(),
    first: 0,
    lessons: null,
    human: 0,
    lastFin: 0,
    pop: 0,
    flame: 0,
    tell: 0,
  });
  build();
  // no tower sticks up through the road
  G.world.keepFree?.((x, y, z) =>
    S.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL))?.some((i) => {
      const h = measure(i, x, z);
      return h.past < 1 && Math.abs(h.s) < WIDE + 1.5 && y > h.y - 1.5 && y < h.y + 6;
    }),
  );
  G.surface = surface();
  X.say('Kart chaos', 'Four laps');
}
// Ends the race and gives the buggies and G.surface back
export function stop() {
  if (!G) {
    return;
  }
  delete G.surface;
  G.vehicles.clear(1e9);
  X?.layer.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose();
    }
  });
  setSState(null);
  hold.clear('kart');
  setHud(null);
}

// ---------- places on the track ----------
export const gridSlot = (k) => ({ i: S.N - 3 - (k >> 1) * 2, side: k % 2 ? 2.2 : -2.2 });
// where racer id comes back: the last gate passed, on a piece that is still whole
export function back(id) {
  const k = S.car.get(id) ?? 0,
    prog = S.prog.get(id) ?? 0;
  let i, side;
  if (prog < 0) {
    ({ i, side } = gridSlot(k));
  } else {
    i = (Math.floor(prog / CP) * CP) % S.N;
    side = ((k % 3) - 1) * 2.4;
    for (let n = 0; n < S.N && S.mask[i] != 3; n++) {
      i = (i + S.N - 1) % S.N;
    }
  }
  const s = S.seg[i];
  return { i, p: s.mid.clone().addScaledVector(s.side, side), yaw: s.yaw };
}
// Host: puts a racer and their buggy back on the track
export function place(id) {
  const k = S.car.get(id),
    q = back(id),
    p = arr(q.p);
  G.send('veh', { i: CAR + k, k: 'buggy', p, yaw: +q.yaw.toFixed(3) });
  G.send('veh', { i: CAR + k, k: 'own', id });
  const prog = S.prog.get(id) ?? 0;
  if (prog >= 0) {
    S.prog.set(id, Math.floor(prog / CP) * CP);
  }
}
// follows a buggy along the track. Only the pieces near the last one count, so there is no short cut
export function follow(id, v) {
  const at = S.prog.get(id) ?? 0,
    i = ((at % S.N) + S.N) % S.N;
  let best = 0,
    near = 9;
  for (let k = -4; k <= 9; k++) {
    const s = S.seg[(i + k + S.N) % S.N],
      l = v.p.distanceTo(s.mid);
    if (l < near) {
      near = l;
      best = k;
    }
  }
  if (best) {
    S.prog.set(id, Math.min(at + best, LAPS * S.N));
  }
}
// The racers, first place first
export const order = () =>
  [...S.car.keys()].filter(P).sort((a, b) => {
    const x = S.fin.indexOf(a),
      y = S.fin.indexOf(b);
    return x >= 0 || y >= 0
      ? (x < 0 ? 99 : x) - (y < 0 ? 99 : y)
      : (S.prog.get(b) ?? 0) - (S.prog.get(a) ?? 0) || (a < b ? -1 : 1);
  });
