// Getting in and out: who is near, why not, where one lands on leaving (never through a wall: clear()). seat() and unseat() change v.driver on every screen;
// they are only reached through messages (or death and leaving the match).
import { G, arr, V, clamp } from '../core.ts';
import { WADE, FLOAT } from '../world/water.ts';
import { S, list, of, say, ahead, a1, edgeX, edgeZ, a2, P, sound, play, cam } from './state.ts';
import { REACH, title, WHAT, PI, TAU } from './kinds.ts';

// ---------- getting in and out ----------
export const near = (p, v, d) => Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) < d && Math.abs(p.p.y - v.p.y) < 4;

// a machine its caller may be pulled into
export const called = (v, id) => v.owner === id && v.K.once && !v.driver && !v.dead && S.now - v.bornT < 6;

/** Close enough to be pulled into a called down mech. */
export const inReach = (p, v) => Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) < 12 && Math.abs(p.p.y - v.p.y) < 10;

// why this one cannot get into anything right now, '' when it can
/** Why this player cannot get into anything right now; '' when they can. */
export function why(p) {
  if (p.king || p.giantT > G.time) {
    return 'Too big';
  }
  if (G.zombies?.isDown(p)) {
    return 'You are down';
  }
  for (const [k, n] of [
    ['ice', 'Frozen'],
    ['bubble', 'Bubbled'],
    ['dance', 'Dancing'],
    ['lift', 'Floating'],
  ]) {
    if (p.st[k] > G.time) {
      return n;
    }
  }
  return G.variant?.noRide?.(p) || '';
}

// no wall between two places, looked at head high. Props (posts) do not count, they are walked around
function clear(a, b) {
  look.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const d = look.length();
  if (d < 0.5) {
    return true;
  }
  const hit = S.W.ray?.(from.set(a.x, a.y + 1.8, a.z), look.divideScalar(d), d - 0.3);
  return !hit || !!hit.post || hit.kind != 'block';
}
const look = V(),
  from = V();

// the free one within reach
export function freeNear(p) {
  let best = null,
    d = REACH;
  for (const v of list) {
    const q = near(p, v, d) && !v.driver && !v.dead && clear(p.p, v.p) ? Math.hypot(p.p.x - v.p.x, p.p.z - v.p.z) : 99;
    if (q < d) {
      d = q;
      best = v;
    }
  }
  return best;
}

/** The line shown near a vehicle. */
export function label(p) {
  const v = freeNear(p),
    no = why(p) || (p.stun > 0 ? 'stunned' : '');
  // what it does is said until I rode one
  const known = G.save.data.hints?.includes('ride_' + v?.kind);
  if (v) {
    return no
      ? { text: title(v.kind) + ': ' + no.toLowerCase(), key: '' }
      : { text: known ? title(v.kind) : WHAT[v.kind], ...(G.input?.touch && { key: '' }) };
  }
  const d = list.find(
    (v) => v.dead && !v.K.once && Math.hypot(p.p.x - v.home.x, p.p.z - v.home.z) < 7 && Math.abs(p.p.y - v.home.y) < 5,
  );
  return d ? { text: title(d.kind) + ' back in ' + Math.max(1, Math.ceil(d.backAt - S.now)), key: '' } : null;
}

/** Ask the host for the free vehicle in reach (or the mech I called down). */
export function ask(p, call?) {
  if (!p?.alive || of(p.id) || why(p)) {
    return false;
  }
  let best = freeNear(p);
  if (call) {
    best = list.find((v) => called(v, p.id) && inReach(p, v)) || null;
  }
  if (!best) {
    return false;
  }
  say('ask', best, { id: p.id });
  return true;
}

/** Get out, unless the variant locks riders in. */
export function leave(p) {
  const v = p && of(p.id);
  if (!v || G.variant?.locked) {
    return false;
  }
  const out = freeSpot(v, p);
  say('exit', v, { id: p.id, p: arr(out) });
  return true;
}

// beside the door, else behind, else on the roof
function freeSpot(v, p) {
  const s = p.scale || 1,
    d = v.r + 0.9 * s;
  if (v.kind == 'boat') {
    return shore(v, p) || overboard(v, s) || V(v.p.x, v.p.y + v.K.h + 0.2, v.p.z);
  }
  for (const a of [PI / 2, -PI / 2, PI, 0]) {
    ahead(v.yaw + a, a1);
    const x = clamp(v.p.x + a1.x * d, -edgeX(), edgeX()),
      z = clamp(v.p.z + a1.z * d, -edgeZ(), edgeZ());
    let y = S.W.ground(x, z, v.p.y + 1.4);
    if (v.p.y - y > 2) {
      y = v.p.y;
    }
    a2.set(x, y + 0.05, z);
    const room = S.W.free ? S.W.free(a2, 0.62 * s, 2.9 * s) : ![0.3, 1.4, 2.6].some((h) => S.W.solid(x, y + h * s, z));
    if (room && clear(v.p, a2)) {
      return a2.clone();
    }
  }
  return V(v.p.x, v.p.y + v.K.h + 0.2, v.p.z);
}

// out of a boat: the nearest dry place, if there is one
export function shore(v, p?) {
  const s = p?.scale || 1;
  for (let d = 1.8; d < 6.5; d += 0.6) {
    for (let i = 0; i < 16; i++) {
      const x = v.p.x + Math.cos((i * TAU) / 16) * d,
        z = v.p.z + Math.sin((i * TAU) / 16) * d;
      if (Math.abs(x) > edgeX() || Math.abs(z) > edgeZ()) {
        continue;
      }
      const y = S.W.ground(x, z, v.p.y + 2.4);
      if (
        S.W.hazard?.(x, y, z) ||
        (S.W.map?.deep && y < S.W.map.deep - WADE * s) ||
        !S.W.free?.(a2.set(x, y + 0.05, z), 0.62 * s, 2.9 * s) ||
        !clear(v.p, a2)
      ) {
        continue;
      }
      return a2.clone();
    }
  }
  return null;
}

// into the water next to it
function overboard(v, s) {
  const d = v.r + 0.9 * s,
    y = (S.W.map?.deep || 0) - FLOAT * s;
  if (y > -1) {
    for (const a of [PI / 2, -PI / 2, PI, 0]) {
      ahead(v.yaw + a, a1);
      a2.set(clamp(v.p.x + a1.x * d, -edgeX(), edgeX()), Math.max(0, y), clamp(v.p.z + a1.z * d, -edgeZ(), edgeZ()));
      if (S.W.map?.deep && S.W.free?.(a2, 0.62 * s, 2.9 * s)) {
        return a2.clone();
      }
    }
  }
  return null;
}

/** Make id the driver (from the own message). */
export function seat(v, id) {
  const old = of(id);
  if (old) {
    old.driver = null;
  }
  v.driver = id;
  v.restT = v.stuck = 0;
  v.stuckP.copy(v.p);
  v.fuel = 1;
  const p = P(id);
  if (!p) {
    return;
  }
  p.jet = p.firing = false;
  if (v.kind == 'mech') {
    v.roarT = S.now + 1.1;
    v.combo = 0;
    sound('mechdrop_roar', v, id, id == G.me ? 0.9 : 1.4);
    if (G.cam.position.distanceTo(v.p) < 25) {
      G.fx?.shake?.(0.4);
    }
  }
  play('clank', v.p, 0.6, 0.7);
  if (id != G.me) {
    return;
  }
  p.yaw = v.yaw;
  p.pitch = v.kind == 'chopper' ? -0.12 : -0.16;
  cam.on = false;
  if (v.kind != 'chopper') {
    play('honk', v.p, 0.8, { tank: 0.5, boat: 0.7, mech: 0.35 }[v.kind]);
  }
  G.input?.rumble?.(0.3, 80);
}

/** Nobody drives it any more. */
export function unseat(id) {
  const v = of(id);
  if (!v) {
    return;
  }
  v.driver = null;
  v.emptyT = S.now;
  v.sendT = v.restT = 0;
  if (id == G.me) {
    cam.on = false;
  }
}

/** Put a player who left or lost their vehicle into the air above it. */
export function popOut(p, at, v, yaw) {
  if (p.id == G.me && G.player?.teleport) {
    G.player.teleport(at, p.yaw ?? yaw);
    G.player.knock?.(v);
  } else {
    p.p.copy(at);
    p.v.copy(v);
    p.ground = false;
  }
}
