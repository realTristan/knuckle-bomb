// Places that bite: water with a shark, lava, open space, trains. Run by the owner of the player; others only see the
// 'hurt' that comes out. BITE is the table: harm, throw up, throw sideways.

import { PAL, V } from '../core.ts';
import { G, lavaOn, knockV } from './common.ts';
import { hit } from './damage.ts';

// ---------- places that bite: deep water, lava, open space ----------
// hp it costs, and how hard it throws you back up. Worked out by whoever owns the player, everybody sees the 'hurt' it sends
const BITE = {
  shark: [14, 17],
  magma: [15, 14],
  void: [18, 17],
  croc: [14, 17],
  spike: [16, 13],
  boulder: [28, 15],
  icicle: [24, 5, 1.5],
  train: [55, 16],
  rails: [14, 18],
}; // harm, up, and how far to the side

// Each frame for each of my players.
export function tickHazard(p, dt) {
  p.biteT = (p.biteT || 0) - dt;
  const k = p.biteT <= 0 && !G.vehicles?.of?.(p.id) && G.world?.hazard?.(p.p.x, p.p.y, p.p.z, G.time);
  if (!k || (lavaOn() && p.p.y < 0.5)) {
    return;
  }
  // a map that names a hazard not in the table threw here every frame
  if (!BITE[k]) {
    return;
  }
  p.biteT = 0.7;
  const [dmg, up, far = 9] = BITE[k];
  if (G.time >= p.safe) {
    hit(p, dmg, { w: k });
  }
  if (!p.alive) {
    return;
  }
  // towards the nearest place to stand, not one that the lava has
  const over = G.world.map?.flood?.() || 0;
  let to = null,
    near = 1e9;
  for (const s of G.world.spawns) {
    const d = Math.hypot(s.x - p.p.x, s.z - p.p.z);
    if (d < near && s.y >= over) {
      near = d;
      to = s;
    }
  }
  // fallen again so soon: the throw did not get there
  if (k == 'void') {
    const again = G.time - (p.voidT ?? -99) < 3;
    p.voidT = again ? -99 : G.time;
    if (again && to) {
      return rescue(p, to);
    }
  }
  knockV
    .set(to ? to.x - p.p.x : 0, 0, to ? to.z - p.p.z : 0)
    .setLength(Math.min(near, far))
    .setY(up * Math.sqrt(G.air));
  p.v.set(0, 0, 0);
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(knockV.clone());
  } else {
    p.v.copy(knockV);
    p.ground = false;
  }
  p.fuel = 1;
  // nothing under me: say that the jets are full again
  if (k == 'void' && p.id === G.me && !p.voidTold) {
    p.voidTold = true;
    G.ui?.toast?.('Hold jump to fly', PAL.yel);
  }
}

// off into the sky a throw may never get back: a puff, and you pop up on the nearest island
function rescue(p, to) {
  const puff = () => G.fx?.puff?.({ p: V(p.p.x, p.p.y + 1, p.p.z), s: 1.4, grow: 0.2, c: '#fff6e8', c2: '#c9b199' });
  puff();
  p.p.copy(to);
  p.v.set(0, 0, 0);
  knockV.set(0, 13 * Math.sqrt(G.air), 0);
  if (p.id == G.me && G.player?.teleport) {
    G.player.teleport(p.p.clone(), p.yaw);
    G.player.knock(knockV.clone());
  } else {
    p.v.copy(knockV);
    p.ground = false;
  }
  puff();
  G.audio?.play?.('boing', p.id == G.me ? { own: true } : { p: p.p });
  p.fuel = 1;
}
