// Positions. A frame is [my clock in ms, states or null, [[event, data], ...]], and states holds one flat list for each
// player this page runs (order in pack() = ST in schema/control.ts = the unpacking in states()). Change all three.
// Others are drawn LATE seconds in the past between two known positions (smooth).
// Careful: what is not packed here does not exist for others. A new status goes into STATUS (schema/check.ts), at most
// as many bits as int(0, 4095) of the flags allows.

import { clamp, G, V } from '../core.ts';
import { STATUS, WKEYS, MOVES, STATE } from './schema.ts';
import { S, now, horror, turnAt, zombie } from './session.ts';
import { bad, soft } from './receive.ts';

const FAST = 0.1,
  FAR = 0.19,
  SLOW = 0.5,
  LATE = 0.15; // seconds between frames: in a fight, with nobody near, and when still. Others are drawn LATE behind

// movement

const FLAG = { alive: 1, ground: 2, jet: 4, firing: 8, left: 16 };

const r2 = (x) => Math.round(x * 100) / 100,
  c2 = (x, m) => clamp(r2(x) || 0, -m, m),
  p3 = (p) => [c2(p.x, 100), clamp(r2(p.y) || 0, -30, 160), c2(p.z, 100)];

// One player as the flat list of a frame.
function pack(p) {
  let f =
    (p.alive ? 1 : 0) |
    (p.ground ? 2 : 0) |
    (p.jet ? 4 : 0) |
    (p.firing ? 8 : 0) |
    (p.grabHand === 'L' || p.grabHand === -1 || p.grabHand === 'left' || p.grabHand === 0 ? 16 : 0);
  STATUS.forEach((k, i) => {
    if (p.st[k] > G.time) {
      f |= 32 << i;
    }
  });
  const a = [
    p.id === G.me ? 0 : p.id,
    ...p3(p.p),
    c2(p.v.x, 90),
    c2(p.v.y, 90),
    c2(p.v.z, 90),
    r2(p.yaw % (Math.PI * 2)) || 0,
    c2(p.pitch, 2),
    clamp(Math.round(p.hp) || 0, -1000, 1000),
    Math.max(0, WKEYS.indexOf(p.w)),
    Math.max(0, MOVES.indexOf(p.move)),
    f,
  ];
  if (p.grab && Number.isFinite(p.grab.x + p.grab.y + p.grab.z)) {
    a.push(...p3(p.grab));
  }
  return a;
}

// One message to the relay.
export const frame = (st, ev) => JSON.stringify([Math.round(performance.now()), st, ev]);

// One frame holds everything: my players and all that happened since the last one. Messages to the relay are what costs,
// so none go out when nobody else is there, and few when I stand still or wait to respawn.
// somebody may look closely at me or at one of my bots
function close() {
  for (const p of G.players.values()) {
    if (!p.bot && p.owner !== G.me) {
      for (const q of G.players.values()) {
        if (q.owner === G.me && !q.dummy && q.p.distanceToSquared(p.p) < 1000) {
          return true;
        }
      }
    }
  }
  return false;
}

// Send what is due. force: at once, also when nothing moved.
export function pump(force?) {
  if (!S?.tr || S.trying || S.early) {
    return;
  }
  const t = now();
  if (!S.tr.ids.size) {
    S.out.length = 0;
    return;
  }
  const gap = force || S.out.length || close() ? FAST : FAR;
  if (!force && t - S.sentAt < gap) {
    return;
  }
  const mine = [];
  if (S.on) {
    for (const p of G.players.values()) {
      if (p.owner === G.me && !p.dummy) {
        mine.push(pack(p));
      }
    }
  }
  const s = JSON.stringify(mine),
    still = s === S.last || (mine.length === 1 && !G.self()?.alive && !horror()); // ghosts fly
  if (!force && still && !S.out.length && t - S.sentAt < SLOW) {
    return;
  }
  // keep a steady beat instead of sliding by a frame each time
  S.sentAt = force || t - S.sentAt > gap * 2 ? t : S.sentAt + gap;
  S.last = s;
  const ev = S.out.splice(0, G.isHost ? 400 : 80);
  S.tr.send(frame(mine.length ? mine : null, ev));
}

// Take over the positions a sender gives for its players.
export function states(from, raw, at, isHost) {
  const L = STATE(raw);
  if (!L || (L.length > 1 && !isHost && now() - (S.moved || -99) > 4)) {
    return bad(from, 2);
  }
  const t = now();
  at = clamp(at, t - 0.6, t);
  for (const [i, p, v, yaw, pitch, hp, w, move, f, grab] of L) {
    const o = G.players.get(i === 0 ? from.id : i);
    if (!o) {
      continue;
    }
    if (o.owner !== from.id) {
      soft(from);
      continue;
    }
    const n = o.net || (o.net = { track: { ok: null, at: 0 }, buf: [], deadAt: 0 }),
      b = n.buf;
    if (t - turnAt < 5) {
      n.track.ok = null;
    }
    if (!from.guard.move(n.track, p, t)) {
      continue;
    }
    if (b.length && at <= b[b.length - 1].t) {
      at = b[b.length - 1].t + 0.001;
    }
    b.push({ t: at, p, v, yaw, pitch });
    if (b.length > 12) {
      b.shift();
    }
    const alive = !!(f & FLAG.alive);
    // in Horror everybody works out alone who is alive and what they hold, see src/horror.ts
    // In Zombies the events say who is down or out, only somebody new is taken at their word
    if (!horror()) {
      if (alive && !o.alive && (o.fresh || (!zombie() && t - (o.diedAt || 0) > 1.5))) {
        o.fresh = false;
        o.alive = true;
        b.splice(0, b.length - 1);
        o.p.set(...(p as [number, number, number]));
      }
      if (!zombie() && !alive && o.alive) {
        if (!n.deadAt) {
          n.deadAt = t;
        } else if (t - n.deadAt > 1) {
          o.alive = false;
        }
      } else {
        n.deadAt = 0;
      }
      if (o.alive) {
        o.hp = clamp(hp, -1000, 500);
      }
      o.w = WKEYS[w];
    }
    o.move = MOVES[move] as any;
    o.ground = !!(f & FLAG.ground);
    o.jet = !!(f & FLAG.jet);
    o.firing = !!(f & FLAG.firing) && o.alive;
    o.grabHand = f & FLAG.left ? 'L' : 'R';
    if (grab && Math.hypot(grab[0] - p[0], grab[1] - p[1], grab[2] - p[2]) < 8) {
      o.grab ||= V();
      o.grab.set(...(grab as [number, number, number]));
    } else {
      o.grab = null;
    }
    STATUS.forEach((k, j) => {
      if (f & (32 << j)) {
        o.st[k] = Math.max(o.st[k] || 0, G.time + 0.8);
      } else if (o.st[k] > G.time + 0.2) {
        o.st[k] = G.time + 0.2;
      }
    });
  }
}

// draw others slightly in the past, between two known positions
export function smooth() {
  const t = now() - LATE;
  for (const o of G.players.values()) {
    const b = o.net?.buf;
    if (!b?.length || o.owner === G.me) {
      continue;
    }
    let k = b.length - 1;
    while (k > 0 && b[k].t > t) {
      k--;
    }
    const a = b[k],
      c = b[k + 1];
    if (c) {
      const far = Math.hypot(c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]) > 14,
        x = far ? 1 : clamp((t - a.t) / (c.t - a.t || 1), 0, 1);
      o.p.set(a.p[0] + (c.p[0] - a.p[0]) * x, a.p[1] + (c.p[1] - a.p[1]) * x, a.p[2] + (c.p[2] - a.p[2]) * x);
      o.yaw = a.yaw + Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw)) * x;
      o.pitch = a.pitch + (c.pitch - a.pitch) * x;
      o.v.set(...(c.v as [number, number, number]));
    } else {
      // nothing newer yet: carry on a little
      const x = clamp(t - a.t, 0, 0.25);
      o.p.set(a.p[0] + a.v[0] * x, Math.max(a.p[1] + a.v[1] * x, Math.min(a.p[1], 0)), a.p[2] + a.v[2] * x);
      o.yaw = a.yaw;
      o.pitch = a.pitch;
      o.v.set(...(a.v as [number, number, number]));
    }
  }
}
