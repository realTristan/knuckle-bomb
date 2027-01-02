// What the monster hears: running, jetting, flinging, shots, a missed job, a thing knocked over, a string touched. Every page
// works it out from what it sees anyway, so nothing is sent for it. Whoever walks or sneaks is quiet
//
// The computer monster (bots.ts), the howl and the HUD marks read list. Nothing is sent: each screen hears for itself.
// Careful: clear() between rounds, or the monster hunts noises of the last one.
import { V } from '../core.ts';

export const list = []; // { p, loud: 1 a step, 2 far, id, t, n }
const LOUD = 8.5,
  EVERY = 0.6,
  MOST = 24;
const last = new Map(),
  spare = [];
let G,
  no = 0;

// Something was heard at p. loud: 1 a step, 2 far.
export function add(p, loud, id) {
  if (!p) {
    return;
  }
  const q = list.length >= MOST ? list.shift() : spare.pop() || { p: V() };
  q.p.set(p.x, p.y, p.z);
  q.loud = loud;
  q.id = id;
  q.t = G.time;
  q.n = ++no;
  list.push(q);
}
// Is this player making noise by moving.
export const loudest = (p) => p.jet || !!p.grab || Math.hypot(p.v.x, p.v.z) > LOUD;
// how long ago I was heard last
export const since = (id) => G.time - (last.get(id) ?? -99);
// Every frame: steps of runners, old noises go.
export function update(D) {
  while (list.length && G.time - list[0].t > 6) {
    spare.push(list.shift());
  }
  if (D.phase != 'hunt') {
    return;
  }
  for (const p of G.horror.runners()) {
    if (!p.alive || D.in[p.id] != null || !loudest(p) || since(p.id) < EVERY) {
      continue;
    }
    last.set(p.id, G.time);
    add(p.p, 1, p.id);
  }
}
// Between rounds and matches.
export function clear() {
  spare.push(...list);
  list.length = 0;
  last.clear();
}
// Once: listens to shots and knocked over things.
export function init(g) {
  G = g;
  const runner = (id) => G.horror?.on && G.horror.role(id) == 'runner';
  G.on('shot', (d) => {
    if (runner(d.id) && since(d.id) >= EVERY) {
      last.set(d.id, G.time);
      add(G.players.get(d.id).p, 2, d.id);
    }
  });
  G.on('prop', (d) => {
    if (!d.e || !runner(d.by)) {
      return;
    }
    const q = d.p ? { x: d.p[0], y: d.p[1], z: d.p[2] } : G.props?.list?.[d.i];
    if (q) {
      last.set(d.by, G.time);
      add(q, 2, d.by);
    }
  });
}
