// Going down, being lifted, bleeding out, coming back and where players appear. The host says who is down ('zdown') and
// who is up ('zup'); how long is left and how far a lift is, every page counts by itself (fallen, called from update).
// Owns D.down, D.lift, D.used and p.backAt.
// Careful: a player who leaves must be dropped from D.down (fallen does it). Hardcore allows one lift a wave (spent).
import { arr, V, clamp } from '../core.ts';
import * as hard from './hardcore.ts';
import * as escape from './escape.ts';
import {
  A,
  BACK,
  BLEED,
  D,
  EYE,
  G,
  LIFT,
  LOW,
  P,
  REACH,
  SPENT,
  UP_HP,
  fromHost,
  list,
  on,
  people,
  rules,
  standing,
} from './state.ts';
import { hold } from './horde.ts';
import { apply, spent } from './damage.ts';

// everybody starts in a ring round the middle, looking out
export function settle(p) {
  // got away: out of the run
  if (escape.gone(p.id)) {
    return;
  }
  // back in the middle of a wave: next to somebody who still stands, wherever the fight is
  const friend = D?.phase == 'wave' && people().find((q) => q !== p && standing(q));
  const h = friend ? friend.p : hold(),
    i = Math.max(0, [...G.players.keys()].sort().indexOf(p.id)),
    a = (i * Math.PI) / 4 + (i > 7 ? 0.4 : 0);
  let x = h.x + Math.cos(a) * 2.4,
    z = h.z + Math.sin(a) * 2.4;
  if (G.world.free?.(A.set(x, h.y + 0.05, z)) === false) {
    x = h.x;
    z = h.z;
  }
  G.send('spawn', {
    id: p.id,
    p: arr(V(x, G.world.ground(x, z, h.y + 1), z)),
    yaw: +Math.atan2(-Math.cos(a), -Math.sin(a)).toFixed(3),
  });
}
// whoever comes back throws those around off their feet, or they would be down again at once
function shock(p) {
  if (D.phase != 'wave') {
    return;
  }
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.2, p.p.z), 7, 0.45, '#fff3a0', 1);
  G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 30);
  if (p.id === G.me) {
    G.fx?.shake?.(0.5);
  }
  if (!rules()) {
    return;
  }
  for (const z of list) {
    if (!z.alive || z.p.distanceTo(p.p) > 6) {
      continue;
    }
    apply(z, {
      id: p.id,
      dmg: 60,
      w: null,
      head: false,
      d: arr(V().subVectors(z.p, p.p).setY(0.6).normalize()),
      k: 26,
    });
  }
}
/** Somebody appears again: off the down list, and those around are thrown back. */
export function onSpawn(d) {
  const p = on() && P(d.id);
  if (!p) {
    return;
  }
  delete D.down[p.id];
  delete D.lift[p.id];
  p.eye = EYE;
  p.backAt = 0;
  shock(p);
}
// fell out of the world
export function putBack(p) {
  const h = hold();
  if (p.id === G.me) {
    G.player.teleport(V(h.x, h.y, h.z), p.yaw);
  } else {
    p.p.copy(h);
    p.v.set(0, 0, 0);
  }
  p.stun = 1;
}
// ---------- going down and getting up ----------
/** Host: health gone means down, not dead. */
export function onHurt(d) {
  const p = on() && d.hp <= 0 && P(d.id);
  if (p && !p.dummy && rules() && standing(p)) {
    G.send('zdown', { id: p.id });
  }
}
/** Every page: lay them down. */
export function onDown(d, from) {
  const p = P(d.id);
  if (!on() || !fromHost(from) || !p || p.dummy || !standing(p)) {
    return;
  }
  D.down[p.id] = G.time;
  D.lift[p.id] = 0;
  p.hp = 0;
  p.eye = LOW;
  p.st = {};
  p.firing = false;
  if (G.mine(p) && G.vehicles?.of?.(p.id)) {
    G.vehicles.exit(p);
  }
}
/** Gets a player up with hp health. */
export function rise(p, hp) {
  delete D.down[p.id];
  delete D.lift[p.id];
  p.eye = EYE;
  p.hp = hp;
}
/** Every page: the host says they are up. */
export function onUp(d, from) {
  const p = P(d.id);
  if (!on() || !fromHost(from) || !p || standing(p)) {
    return;
  }
  // also somebody who had just bled out on this screen: what the host says counts
  rise(p, UP_HP);
  D.used[p.id] = true;
  p.alive = true;
  p.safe = G.time + 1.5;
  shock(p);
}
// everybody works out alone how long is left and how far a lift is. Only the host says that somebody is up
export function fallen(dt) {
  for (const id in D.down) {
    const p = P(id);
    if (!p) {
      delete D.down[id];
      delete D.lift[id];
      continue;
    }
    p.eye = LOW;
    p.firing = false;
    let by = null;
    // no second lift and no coming back before the break
    const gone = spent(p);
    if (!gone) {
      for (const q of G.players.values()) {
        if (q !== p && !q.dummy && standing(q) && !G.vehicles?.of?.(q.id) && q.p.distanceTo(p.p) < REACH && Math.abs(q.p.y - p.p.y) < 2) {
          by = q.id;
          break;
        }
      }
    }
    D.lift[id] = clamp((D.lift[id] || 0) + (by ? dt : -dt) / LIFT, 0, 1);
    // nobody bleeds out while somebody is at them
    if (by) {
      D.down[id] += dt;
    }
    if (D.lift[id] >= 1) {
      if (rules()) {
        G.send('zup', { id, by });
      }
    } else if (!by && G.time - D.down[id] > (gone ? SPENT : BLEED)) {
      rise(p, 0);
      p.alive = false;
      p.backAt = hard.on() ? 0 : G.time + BACK;
    }
  }
}
// bled out is not out for the whole wave: back after a while
export function comeBack() {
  if (D.phase != 'wave') {
    return;
  }
  for (const p of G.players.values()) {
    if (!p.backAt || p.alive || G.time < p.backAt || !G.mine(p)) {
      continue;
    }
    p.backAt = 0;
    G.rules.respawn(p);
  }
}
