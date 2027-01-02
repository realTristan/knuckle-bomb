// Putting the two at their ends. Every page does it for both players, so nothing travels.

import { V } from '../core.ts';
import { G, D, pair, fresh, setD } from './state.ts';
import { gunsOf } from './loadout.ts';

// ---------- places ----------
function spotOf(i) {
  const s = G.world?.spots?.duel || G.world?.spawns || [],
    a = s[i % Math.max(1, s.length)] || V(0, 0, i ? -12 : 12);
  const y = G.world?.ground ? G.world.ground(a.x, a.z, a.y + 1) : a.y;
  return { p: [a.x, isFinite(y) ? y : a.y, a.z], yaw: a.yaw ?? Math.atan2(a.x, a.z) };
}

// Both sides do this for both players, so nothing has to travel
export function place(p, i) {
  stand(p, spotOf(i), gunsOf(p, D.seed, D.rule, D.load), D.rule == 'onehit');
}

// ready for a round at a spot, with its guns. Also 2v2 and 3v3 (variants/squads.ts)
export function stand(p, s: { p: number[]; yaw: number }, load: string[], onehit: boolean) {
  if (p.net) {
    p.net.buf.length = 0;
    if (p.net.track) {
      p.net.track.ok = null;
    }
  }
  p.power = null;
  p.meter = 0;
  if (load.length) {
    p.load = [...load];
    p.w = load[0];
  }
  G.local('spawn', { id: p.id, p: s.p, yaw: s.yaw });
  if (load.length) {
    p.w = load[0];
  }
  p.safe = 0;
  if (onehit) {
    p.hp = p.maxHp = 1;
  }
}

// my own players, before a round or when one got lost
export function settle(p) {
  const ids = pair();
  if (G.cup?.on && !ids.includes(p.id)) {
    p.alive = false;
    return;
  }
  place(p, Math.max(0, ids.indexOf(p.id)) + D.n);
}

// the next fight of a tournament starts from nothing. turn goes on, so the arena is built new again
export function restart() {
  if (!D) {
    return;
  }
  const turn = D.turn;
  setD((G.rules.duel = fresh()));
  D.turn = turn;
}
