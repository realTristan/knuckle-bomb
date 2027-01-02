// Where and when players come back. The owner picks the spot (farthest from others, not in lava or a building) and
// says 'spawn'. Duel, Horror and Zombies place their players themselves.

import * as duel from '../duel.ts';
import { V, arr } from '../core.ts';
import { fullHp } from '../status/traits.ts';
import { G, inDuel, inHorror, inZombie, P, isPos, fromOwner, num, SAFE } from './common.ts';

// ---------- respawn ----------
function spawnPoint(p) {
  const W = G.world,
    lava = G.chaos?.active?.k == 'lava' || G.chaos?.warn?.k == 'lava';
  const free = (x, y, z) => !W?.solid || !(W.solid(x, y + 0.4, z) || W.solid(x, y + 1.5, z) || W.solid(x, y + 2.7, z));
  let best = null,
    top = -1e9;
  const test = (x, y, z, cost) => {
    if (!isFinite(y) || !free(x, y, z)) {
      return;
    }
    if ((lava && y < 1.5) || y < (W.map?.flood?.() || 0) || W.hazard?.(x, y, z) || W.hazard?.(x, y, z, G.time)) {
      cost += 1000;
    }
    let near = 60;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      near = Math.min(near, Math.hypot(q.p.x - x, q.p.y - y, q.p.z - z));
    }
    const s = near - cost + Math.random() * 3;
    if (s > top) {
      top = s;
      best = V(x, y, z);
    }
  };
  for (const s of W?.spawns || []) {
    test(s.x, W.ground ? W.ground(s.x, s.z, s.y + 1) : s.y, s.z, 0);
  }
  // every spawn buried, or under lava: stand on top of something
  if (top < -500 || !best) {
    const B = W?.bounds || { x: 30, z: 30 };
    for (let i = 0; i < 40; i++) {
      const x = (Math.random() * 2 - 1) * (B.x - 2),
        z = (Math.random() * 2 - 1) * (B.z - 2);
      test(x, W?.ground ? W.ground(x, z, 200) : 0, z, 10);
    }
  }
  return best || V(0, W?.ground ? W.ground(0, 0, 200) : 0, 0);
}

// towards the middle of the map, unless something stands in the way
function facing(s) {
  const mid = Math.atan2(s.x, s.z);
  if (G.mode == 'practice' || !G.world.ray) {
    return mid;
  }
  const o = V(s.x, s.y + 1.5, s.z),
    d = V(0, 0, 0);
  let best = mid,
    top = -1;
  for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) {
    let open = 99;
    for (const b of [-0.25, 0, 0.25]) {
      open = Math.min(open, G.world.ray(o, d.set(-Math.sin(mid + a + b), 0, -Math.cos(mid + a + b)), 22)?.t ?? 22);
    }
    const v = open - Math.abs(a) * 3;
    if (v > top) {
      top = v;
      best = mid + a;
    }
  }
  return Math.atan2(Math.sin(best), Math.cos(best));
}

// Bring one of my players back, whatever the mode.
export function respawn(p) {
  if (!p || !G.mine(p) || G.mode == 'menu') {
    return;
  }
  if (inDuel()) {
    return duel.settle(p);
  }
  if (inHorror()) {
    return G.horror.settle(p);
  }
  if (inZombie()) {
    return G.zombies.settle(p);
  }
  const h = G.variant && !p.dummy ? G.variants.home(p) : undefined;
  if (h === false) {
    p.respawnAt = G.time + 0.25;
    return;
  }
  const s = h?.p || (p.dummy && p.home ? p.home : spawnPoint(p));
  G.send('spawn', { id: p.id, p: arr(s), yaw: +(h?.yaw || facing(s)).toFixed(3) });
}

// Everybody: full health, clean state, short protection.
export function onSpawn(d, from) {
  const p = P(d.id);
  if (!p || !isPos(d.p) || !fromOwner(p, from)) {
    return;
  }
  p.p.fromArray(d.p);
  p.v.set(0, 0, 0);
  p.yaw = num(d.yaw);
  p.advBig = false; // Adventure picks again after this
  p.maxHp = fullHp(p);
  Object.assign(p, {
    hp: p.maxHp,
    alive: true,
    st: {},
    stEnd: {},
    fuel: 1,
    stun: 0,
    pitch: 0,
    harm: {},
    lastHit: null,
    hurtT: -99,
    safe: G.time + SAFE,
  });
}

// At the start of a match.
export function spawnMine() {
  for (const p of G.players.values()) {
    if (G.mine(p)) {
      p.alive = false;
    }
  }
  for (const p of G.players.values()) {
    if (G.mine(p)) {
      respawn(p);
    }
  }
}
