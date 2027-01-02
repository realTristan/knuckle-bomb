// Weapon crates. The host drops one on a free spot ('crate') and says who took it ('take'). A crate is keyed by the
// number of its spot. Also in Zombies. near() is the line on the HUD for a crate or the banana close by.

import * as road from '../road.ts';
import { pick, arr, WEAPONS, V } from '../core.ts';
import { specials } from '../guns/index.ts';
import type { Crate } from '../types/net.ts';
import { G, R, STREAKS, FUN, fromHost, isPos, playing, inDuel, P, touches, flies } from './common.ts';
import { ranks, needsHelp, addScore, PAY } from './score.ts';
import { CRATE_EVERY, MAX_CRATES, CRATE_STAYS } from './golden.ts';
import { give } from './items.ts';

// ---------- weapon crates ----------
// A crate is known by its spot, so there is never more than one in a place.
function callCrate() {
  const spots = G.world?.crates || [],
    open = [];
  const over = G.world?.map?.flood?.() || 0;
  spots.forEach((s, i) => {
    if (i < 64 && !R.crates.has(i) && s.y >= over) {
      open.push(i);
    }
  });
  if (!open.length) {
    return;
  }
  const low = ranks().pop();
  let i = pick(open);
  if (low && needsHelp(low)) {
    i = open.reduce((a, b) => (spots[a].distanceToSquared(low.p) < spots[b].distanceToSquared(low.p) ? a : b));
  }
  const k = Math.random() < 0.4 && G.net?.opts.strk !== false ? pick(STREAKS) : pick([...FUN, ...specials()]);
  G.send('crate', { i, p: arr(spots[i]), k });
}

// Everybody: a crate starts falling onto a spot.
export function onCrate(d, from) {
  if (!fromHost(from) || !isPos(d.p) || !Object.hasOwn(WEAPONS, d.k) || !playing() || inDuel()) {
    return;
  }
  R.nextCrate = G.time + CRATE_EVERY;
  G.assets?.want?.(d.k);
  if (R.crates.size > MAX_CRATES) {
    R.crates.delete(R.crates.keys().next().value);
  }
  R.crates.set(d.i, { i: d.i, x: d.p[0], z: d.p[2], k: d.k, t: 0, y: d.p[1] + 32, down: false });
  G.audio?.play?.('crate', { p: V(d.p[0], d.p[1] + 6, d.p[2]) });
}

// the host says who got it
export function onTake(d, from) {
  const c = R.crates.get(d.i),
    p = P(d.id);
  if (!c || !p || !fromHost(from)) {
    return;
  }
  R.crates.delete(d.i);
  const at = V(c.x, c.y + 1, c.z);
  G.fx?.confetti?.(at, 24);
  G.audio?.play?.('crate', { p: at });
  // one you switched off is swapped for one you want
  if (G.mine(p)) {
    let k = p.id == G.me && G.save.data.streaksOff?.includes(c.k) ? pick(road.streaks(G.mode == 'practice')) : c.k;
    // the one saved up stays: an ordinary weapon instead
    if (WEAPONS[k].power && p.power) {
      k = pick([...FUN, ...specials()]);
    }
    give(p, k);
  }
  addScore(p.id, PAY.crate, 'crate');
}

const crateP = V();

// Each frame: falling, ageing, and on the host who touches one.
export function tickCrates(dt) {
  if (G.isHost && G.time >= R.nextCrate) {
    R.nextCrate = G.time + CRATE_EVERY;
    if (R.crates.size < MAX_CRATES) {
      callCrate();
    }
  }
  for (const c of R.crates.values()) {
    c.t += dt;
    // nobody wanted it: make room for the next one. The others wait a little longer, in case the host just gave it away
    if (c.t > CRATE_STAYS + (G.isHost ? 0 : 2)) {
      R.crates.delete(c.i);
      G.fx?.puff?.({ p: V(c.x, c.y + 0.8, c.z), s: 1.1, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
      continue;
    }
    // the lava of a map takes what lies too low
    if (c.down && G.world?.map?.flood && G.world.hazard(c.x, c.y, c.z, G.time)) {
      R.crates.delete(c.i);
      G.fx?.puff?.({ p: V(c.x, c.y + 0.8, c.z), s: 1.1, grow: 0.1, c: '#ff9a2e', c2: '#8c3a2a' });
      continue;
    }
    const y = G.world?.ground ? G.world.ground(c.x, c.z, 200) : 0;
    c.y = Math.max(y, c.y - (c.down ? 16 : 8) * Math.sqrt(G.air) * dt);
    if (c.y <= y && !c.down) {
      c.down = true;
      G.fx?.puff?.({ p: V(c.x, y + 0.2, c.z), s: 1.1, grow: 0.1, c: '#fff6e8', c2: '#c9b199' });
      G.audio?.play?.('land', { p: V(c.x, y, c.z) });
    }
    if (!G.isHost) {
      continue;
    }
    crateP.set(c.x, c.y + 0.7, c.z);
    for (const q of G.players.values()) {
      if (q.dummy || G.zombies?.isDown(q) || !touches(q, crateP, 1.4)) {
        continue;
      }
      G.send('take', { i: c.i, id: q.id });
      break;
    }
  }
}

const crateLine = (c: Crate) => {
  if (!c.down) {
    return 'Crate dropping';
  }
  return WEAPONS[c.k].power ? 'Crate: streak item inside' : 'Crate: new gun inside';
};

// the crate or the Golden Banana close by, for the line on the HUD
export function near(p) {
  const close = (x, y, z, d) => Math.hypot(p.p.x - x, p.p.z - z) < d && Math.abs(p.p.y - y) < 7;
  const g = R.golden;
  if (g.state == 'ground' && close(g.p.x, g.p.y, g.p.z, 10)) {
    return { text: flies(p) ? 'Golden Banana: not from a chopper' : 'Golden Banana: +1 a second', key: '' };
  }
  for (const c of R.crates.values()) {
    if (close(c.x, c.down ? c.y : p.p.y, c.z, 8)) {
      return {
        text: crateLine(c),
        key: '',
      };
    }
  }
  return null;
}
