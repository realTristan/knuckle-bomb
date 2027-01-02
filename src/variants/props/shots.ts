// Each page checks the shots of the hunters it owns against the things, and makes a wrong one cost (`poops`).
import { G, V } from '../../core.ts';
import { live } from '../../weapons/shots.ts';
import { rayPlayer } from '../../weapons/util.ts';
import { S, hider, X, world, hunting, HARM } from './state.ts';
import { along, things } from './things.ts';
import { pay } from './disguise.ts';

const HIT = { t: 0, head: false };
// a hider in the way takes the shot instead of the thing behind
const shields = (o, d, t) =>
  S.hide.some((id) => {
    const p = G.players.get(id);
    if (!p?.alive || !hider(p)) {
      return false;
    }
    return rayPlayer(o, d, p, 0.15, HIT) && HIT.t < t + 0.6;
  });
const guilty = (p) => X && S && world && hunting() && G.phase == 'play' && p && G.mine(p) && p.alive && !hider(p);
// A direct shot into a plain thing costs
export function onShot(d) {
  const p = G.players.get(d.id);
  if (!guilty(p) || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons?.defs?.[d.w];
  if (!D || (!D.melee && D.speed != Infinity)) {
    return;
  }
  const o = V().fromArray(d.o),
    dir = V().fromArray(d.d).normalize(),
    reach = D.melee ? 4.5 : Math.min(D.range || 40, 70);
  const found = along(o, dir, reach, D.melee ? 0.4 : 0);
  if (!found) {
    return;
  }
  const wall = G.world.ray(o, dir, found.t);
  if (wall && wall.t < found.t - 0.8 && !wall.post?.prop) {
    return;
  }
  if (!shields(o, dir, found.t)) {
    pay(p, found.q, HARM);
  }
}
// slow shots: follow mine while they fly, and charge once for each that reaches a thing
export const charged = new WeakMap(),
  touched = new Map();
// The same for slow shots in flight
export function probes(dt) {
  if (!(dt > 0)) {
    return;
  }
  for (const s of live) {
    if (s.done || !s.mine || charged.get(s) === s.seed || !s.v || s.v.lengthSq() < 25) {
      continue;
    }
    const p = G.players.get(s.by);
    if (!guilty(p)) {
      continue;
    }
    const step = s.v.length() * dt,
      dir = V().copy(s.v).normalize(),
      o = V().copy(s.p).addScaledVector(dir, -step);
    const found = along(o, dir, step * 2, 0.15);
    if (!found || shields(o, dir, found.t)) {
      continue;
    }
    charged.set(s, s.seed);
    touched.set(p.id, G.time);
    pay(p, found.q, HARM);
  }
}
// And for explosions
export function onBoom(d) {
  const p = G.players.get(d.by);
  if (!guilty(p) || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') {
    return;
  }
  // the same shot already cost them on its way in
  if (G.time - (touched.get(p.id) ?? -9) < 0.4) {
    return;
  }
  const at = V().fromArray(d.p),
    r = Math.min(d.r, 10);
  if (X.people().some((q) => hider(q) && q.alive && at.distanceTo(q.p) < r + 0.5)) {
    return;
  }
  for (const q of things()) {
    if (Math.hypot(q.x - at.x, q.y + 0.6 - at.y, q.z - at.z) < r * 0.7) {
      return pay(p, q, HARM * 2);
    }
  }
}
