// The golden banana: +1 a second for who holds it. The host says who has it ('golden'), every page moves it along.
// R.golden.state is off, ground or held. Not in a duel; not from a chopper.

import { V, clamp, PAL, arr } from '../core.ts';
import { G, R, P, BOUND, num, fromHost, inDuel, flies, isPos, lavaOn, touches } from './common.ts';
import { addScore } from './score.ts';

// Seconds into a match when it appears.
export const GOLD_AT = 20,
  GOLD_HOME = 15,
  CRATE_EVERY = 20,
  MAX_CRATES = 4,
  CRATE_STAYS = 50;

// ---------- golden banana ----------
function goldCentre() {
  const s = G.world?.spots,
    c = s?.gold || s?.banana || s?.centre || V();
  return V(c.x, G.world?.ground ? G.world.ground(c.x, c.z, (c.y || 0) + 0.1) : 0, c.z);
}

// The carrier fell or left: it lies where they were.
export function dropGold(at) {
  const g = R.golden;
  if (g.state != 'held') {
    return;
  }
  const h = P(g.id);
  if (h) {
    h.golden = false;
  }
  g.last = g.id;
  g.id = null;
  g.state = 'ground';
  g.t = 0;
  const bx = (G.world?.bounds?.x || BOUND) - 1,
    bz = (G.world?.bounds?.z || BOUND) - 1;
  g.p.set(clamp(num(at[0]), -bx, bx), clamp(num(at[1]), 0, 60), clamp(num(at[2]), -bz, bz));
  g.y = g.p.y;
}

// Everybody: who has it now, or where it lies.
export function onGolden(d, from) {
  if (!fromHost(from) || inDuel()) {
    return;
  }
  const g = R.golden,
    h = d.id != null ? P(d.id) : null;
  if (!h && g.state == 'held' && g.id === G.me && P(G.me) && flies(P(G.me))) {
    G.ui?.toast?.('No flying with the banana', PAL.yel);
  }
  for (const p of G.players.values()) {
    p.golden = false;
  }
  if (isPos(d.p)) {
    g.p.fromArray(d.p);
    g.y = g.p.y;
  }
  g.t = 0;
  if (!h) {
    const first = g.state == 'off';
    g.state = 'ground';
    g.id = null;
    if (first) {
      G.ui?.banner?.('Golden Banana', '+1 a second');
    }
    return;
  }
  Object.assign(g, { state: 'held', id: h.id, acc: 0 });
  h.golden = true;
  if (h.id == G.me) {
    G.ui?.banner?.('Golden Banana is yours');
  } else {
    G.ui?.toast?.(h.name + ' has the Golden Banana', PAL.yel);
  }
  G.audio?.play?.('crown', h.id == G.me ? { own: 1 } : { p: h.p });
}

// Each frame: pay the carrier, let it fall, hand it out (host).
export function tickGold(dt) {
  const g = R.golden;
  if (g.state == 'off') {
    if (G.isHost && G.time >= GOLD_AT) {
      G.send('golden', { id: null, p: arr(goldCentre()) });
    }
    return;
  }
  if (g.state == 'held') {
    const h = P(g.id);
    if (!h || !h.alive) {
      return dropGold(arr(g.p));
    }
    g.p.copy(h.p);
    // nobody flies off with it where no one can follow
    if (G.isHost && flies(h)) {
      return G.send('golden', { id: null, p: arr(g.p) });
    }
    g.acc += dt;
    while (g.acc >= 1) {
      g.acc -= 1;
      if (G.isHost) {
        addScore(h.id, 1, 'golden');
      }
    }
    return;
  }
  g.t += dt;
  // rest on whatever is below, or on top if a building grew back around it
  const W = G.world;
  if (W?.ground) {
    let y = W.float(g.p.x, g.p.z, g.p.y + 0.6);
    if (W.solid?.(g.p.x, y + 0.5, g.p.z)) {
      y = W.ground(g.p.x, g.p.z, 200);
    }
    g.p.y = y > g.p.y ? y : Math.max(y, g.p.y - 14 * Math.sqrt(G.air) * dt);
  }
  if (!G.isHost) {
    return;
  }
  const c = goldCentre(),
    home = Math.hypot(g.p.x - c.x, g.p.z - c.z) < 1;
  if (
    !home &&
    (g.t > GOLD_HOME ||
      ((lavaOn() || G.world.hazard?.(g.p.x, g.p.y, g.p.z)) && g.p.y < 1.2) ||
      g.p.y < (G.world.map?.flood?.() || 0))
  ) {
    return G.send('golden', { id: null, p: arr(c) });
  }
  let best = null,
    near = 1e9;
  for (const q of G.players.values()) {
    if (q.dummy || !touches(q, g.p, 1.3) || flies(q)) {
      continue;
    }
    const l = q.p.distanceToSquared(g.p);
    if (l < near) {
      near = l;
      best = q;
    }
  }
  if (best) {
    G.send('golden', { id: best.id, p: arr(g.p) });
  }
}
