// Ice, bubble, dance, shrink, burn, lift. The owner of the target decides (status), says 'status', and every page keeps
// p.st[kind] = time it ends. Big ones (kings, giants) cannot be stunned. tickScale sets every size, so nothing can
// leave a wrong one behind.

import * as duel from '../duel.ts';
import { clamp, big } from '../core.ts';
import { G, num, P, playing, inHorror, inZombie, fromOwner } from './common.ts';
import { hit } from './damage.ts';

// how much bigger or smaller than usual a player is drawn and hit
const GIANT = 4.2,
  KING_SIZE = 2.2,
  TINY = 0.5,
  ADV_BIG = 1.35;

// longest time each status may last
export const STATUS = { ice: 4, bubble: 5, dance: 5, shrink: 10, burn: 6, lift: 3.5 };

const STUNS = { ice: 1, bubble: 1, dance: 1 };

// ---------- statuses ----------
function setStatus(t, k, time, by) {
  if (!Object.hasOwn(STATUS, k) || !t.alive) {
    return;
  }
  // no endless freezing: a short break after every stun
  if (STUNS[k] && (t.st[k] > G.time || G.time - (t.stEnd?.[k] ?? -99) < 3)) {
    return;
  }
  G.send('status', { id: t.id, k, t: clamp(num(time, 2), 0, STATUS[k]), by: by?.id ?? null });
}

// k = ice | bubble | dance | shrink | burn, time in seconds. Called by the owner of the target
export function status(target, k, time, by) {
  const t = typeof target === 'string' ? P(target) : target;
  if (!t || t.extra || !t.alive || !playing() || !duel.live() || inHorror()) {
    return;
  }
  const src = by && typeof by === 'object' ? by : P(by);
  if (t.zombie) {
    return G.zombies.status(t, k, clamp(num(time, 2), 0, STATUS[k] || 0), src);
  }
  if (!G.mine(t) || (inZombie() && src && src !== t)) {
    return;
  }
  if (src && src !== t && !G.variants.foe(t, src)) {
    return;
  }
  if ((G.time < t.safe && src !== t) || G.vehicles?.of?.(t.id)) {
    return;
  }
  if (big(t) && (STUNS[k] || k == 'lift')) {
    return;
  }
  if (src && src !== t) {
    t.lastHit = src.id;
    t.lastHitT = G.time;
  }
  setStatus(t, k, time, src);
}

// Everybody: the status starts or ends.
export function onStatus(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !fromOwner(p, from) || !Object.hasOwn(STATUS, d.k)) {
    return;
  }
  const t = clamp(num(d.t), 0, STATUS[d.k]);
  if (!t) {
    delete p.st[d.k];
    (p.stEnd ||= {})[d.k] = G.time;
    return;
  }
  p.st[d.k] = G.time + t;
  if (d.k == 'burn') {
    p.burnBy = d.by;
    p.burnT = 0.5;
  }
}

// Each frame, every player: run out statuses, burn my own.
export function tickStatus(p, dt) {
  // rain puts a fire out sooner
  if (p.st.burn && G.weather?.now == 'rain') {
    p.st.burn -= dt;
  }
  for (const k in p.st) {
    if (G.time < p.st[k]) {
      continue;
    }
    delete p.st[k];
    (p.stEnd ||= {})[k] = G.time;
  }
  if (p.st.burn && p.alive && G.mine(p) && (p.burnT -= dt) <= 0) {
    p.burnT = 0.5;
    // the tick that ends it counts for the gun that lit the fire
    hit(p, 4, { by: P(p.burnBy), w: (p.hp <= 4 && p.burnW) || 'flame' });
  }
}

// giants, tiny monkes and the shrink status all meet here, so nothing can leave a wrong size behind
export function tickScale(p, dt) {
  // a hider is the size of its thing (variants/props/things.ts)
  if (p.disguised) {
    return;
  }
  const small = p.st.shrink || G.chaos?.active?.k == 'tiny';
  // giant power up, boss king, shrunk, big in Adventure: the first that holds wins
  const sizes: [boolean, number][] = [
    [p.giantT > G.time, GIANT],
    [!!p.king, KING_SIZE],
    [!!small, TINY],
    [!!p.advBig, ADV_BIG],
  ];
  const want = sizes.find(([on]) => on)?.[1] ?? 1;
  if (p.scale == want) {
    return;
  }
  p.scale += (want - p.scale) * Math.min(1, dt * 7);
  if (Math.abs(p.scale - want) < 0.01) {
    p.scale = want;
  }
}
