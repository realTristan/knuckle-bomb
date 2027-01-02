// Bots: where to hide and what to become; hunters that look, listen and guess.
import { V, G } from '../../core.ts';
import { S, HIDE, C, X, hider, hunting, ready, BLAST_R, world, HARM, BOO_R } from './state.ts';
import { things } from './things.ts';
import { pay } from './disguise.ts';

// ---------- bots ----------
export const minds = new Map();
// What one bot remembers
export function mind(b) {
  let o = minds.get(b.id);
  if (!o) {
    minds.set(b.id, (o = { go: V(), last: V(), at: null, fire: false, run: true, round: -1, swapped: false }));
  }
  if (o.round != S.round) {
    Object.assign(o, {
      round: S.round,
      try: G.time + HIDE + 6 + Math.random() * 6,
      spot: null,
      next: 0,
      saw: null,
      sawT: -9,
      still: 0,
      sus: new Map(),
      check: null,
      taunt: G.time + HIDE + Math.random() * 15,
      boo: G.time + HIDE + 5 + Math.random() * 12,
    });
  }
  return o;
}
// from the eyes of a to a point, up = how high above it to look
export function sight(a, at, up = 0.8) {
  C.set(at.x - a.p.x, at.y + up - a.p.y - 2.3 * a.scale, at.z - a.p.z);
  const d = C.length() || 1;
  return !G.world.ray(V(a.p.x, a.p.y + 2.3 * a.scale, a.p.z), C.divideScalar(d), d - 0.8);
}
const clear = (a, b) => sight(a, b.p, b.scale);
function hideBot(b, o) {
  let near = null,
    far = 9;
  for (const p of X.people()) {
    if (!hider(p) && p.alive) {
      const d = p.p.distanceTo(b.p);
      if (d < far) {
        far = d;
        near = p;
      }
    }
  }
  if (hunting() && G.time > o.taunt) {
    const last = S.last === b.id;
    // the last one keeps its blast for company, the others show off when nobody is close
    if (ready(b.id) && (last ? far < BLAST_R - 2 : far > 10)) {
      X.ask('ptaunt', { a: b.id });
      o.taunt = G.time + (last ? 1 : 10 + Math.random() * 18);
    } else {
      o.taunt = G.time + 1;
    }
  }
  // found out: off to another place
  const chased = hunting() && near && G.time > o.still && (G.time - (b.hurtT ?? -9) < 3 || far < 4);
  if (!o.spot || chased) {
    let best = null,
      top = -1e9;
    for (let i = 0; i < 8; i++) {
      const q = world.list[(Math.random() * world.list.length) | 0];
      const s =
        Math.random() * 8 -
        Math.hypot(q.x - b.p.x, q.z - b.p.z) * 0.2 +
        (near ? Math.hypot(q.x - near.p.x, q.z - near.p.z) * 0.5 : 0);
      if (s > top) {
        top = s;
        best = q;
      }
    }
    o.spot = best;
    o.still = G.time + 6;
    o.swapped = false;
    o.next = G.time + (hunting() ? 7 : HIDE);
  }
  const q = o.spot,
    dx = q.x + 1.5,
    dz = q.z + 0.4,
    there = Math.hypot(b.p.x - dx, b.p.z - dz) < 2.2 || (G.time > o.next && !chased);
  if (there) {
    o.go.copy(b.p);
    o.run = false;
    const f = S.forms.get(b.id);
    // look like the neighbour and hold still
    if (X.host && f) {
      if (!o.swapped && f.left > 0 && f.k != q.k && Math.hypot(q.x - b.p.x, q.z - b.p.z) < 6) {
        o.swapped = true;
        X.ask('pbe', { a: b.id, k: q.k });
      }
      if (f.lock == null) {
        X.ask('pfix', { a: b.id, i: 1, n: Math.round(q.yaw * 100) % 628 });
      }
    }
  } else {
    o.go.set(dx, G.world.ground(dx, dz, q.y + 1.5), dz);
    o.run = true;
  }
  o.at = null;
  o.fire = false;
  if (!o.run) {
    resting(b);
  }
  return o;
}
// or src/bots.ts takes standing still for being stuck
const resting = (b) => {
  const m = G.bots.brain?.(b.id);
  if (m) {
    m.idle = G.time + 0.5;
  }
};
// A hunter knows nothing it could not see. A thing that moves in front of it gets more and more suspicious, one that
// stands still never does. Whistles only tell roughly where. The rest is guessing: it walks up to a thing and hits it,
// and a wrong guess costs it health like anybody's.
export const LOOK = 0.4,
  SIGHT = 26,
  WIDE = 0.35,
  LOSE = 2.5,
  GUESS = { easy: 0.35, medium: 0.55, hard: 0.8 },
  REST = { easy: 10, medium: 7, hard: 5 },
  KEEN = { easy: 0.5, medium: 1, hard: 1.5 };
// How much a bot faces a point
export const ahead = (b, p) =>
  (-Math.sin(b.yaw) * (p.x - b.p.x) - Math.cos(b.yaw) * (p.z - b.p.z)) / (Math.hypot(p.x - b.p.x, p.z - b.p.z) || 1);
const skill = (k) => k[G.net?.level || G.save.data.set.bots] || k.medium;
function watch(b, o) {
  for (const p of X.people()) {
    if (!hider(p) || !p.alive) {
      continue;
    }
    const d = p.p.distanceTo(b.p),
      pace = Math.hypot(p.v.x, p.v.z),
      was = o.sus.get(p.id) || 0;
    const moves = pace > 0.8 && d < SIGHT && (d < 3 || ahead(b, p.p) > WIDE) && clear(b, p);
    const now = moves
      ? was + LOOK * skill(KEEN) * Math.min(1, pace / 5) * (1.1 - d / SIGHT)
      : Math.max(0, was - LOOK * 0.2);
    o.sus.set(p.id, now);
    if (now >= 1) {
      o.sus.set(p.id, 0);
      o.saw = p;
      o.sawT = G.time;
      o.last.copy(p.p);
      return;
    }
  }
}
// something close by to try: a real thing or a hider, all the same to it
function pick(b) {
  const l = [];
  for (const q of things()) {
    const d = Math.hypot(q.x - b.p.x, q.z - b.p.z);
    if (d < 11 && Math.abs(q.y - b.p.y) < 4) {
      l.push(q);
    }
  }
  for (const p of X.people()) {
    if (hider(p) && p.alive && Math.hypot(p.p.x - b.p.x, p.p.z - b.p.z) < 11 && Math.abs(p.p.y - b.p.y) < 4) {
      l.push(p);
    }
  }
  const q = l[(Math.random() * l.length) | 0];
  if (!q) {
    return null;
  }
  // only where it stands now: if it walks off, the bot does not know where to
  return q.p ? { at: q.p.clone(), who: q, thing: null } : { at: V(q.x, q.y, q.z), who: null, thing: q };
}
// a whack at the place it picked. A hider who is still there is caught, a thing is paid for
function strike(b, o) {
  const { at, who, thing } = o.check;
  o.check = null;
  const mid = V(at.x, at.y + 0.8, at.z);
  G.fx?.ring?.(mid, 1.4, 0.2, '#fff', 0);
  X.sound('tap', mid);
  if (who) {
    if (!who.alive || !hider(who) || Math.hypot(who.p.x - at.x, who.p.z - at.z) > 1.5 || !clear(b, who)) {
      return;
    }
    o.saw = who;
    o.sawT = G.time;
    o.last.copy(who.p);
    G.fx?.pop?.('Bonk', mid, 30, '#ffcb1f', true);
    G.rules.hit(who, 20, { by: b.id, w: 'spike' });
  } else if (X.host) {
    pay(b, thing, HARM);
  }
}
// the newest noise it could hear from here, and where that came from
function heard(b) {
  let call = null,
    last = G.time - 6;
  for (const p of X.people()) {
    const n = S.heard.get(p.id);
    if (hider(p) && p.alive && n && n.t > last && n.p.distanceTo(b.p) < 35) {
      last = n.t;
      call = n.p;
    }
  }
  return call;
}
function huntBot(b, o) {
  o.at = null;
  o.fire = false;
  o.run = true;
  if (S.phase != 'hunt') {
    o.go.copy(b.p);
    o.run = false;
    resting(b);
    return o;
  }
  if (G.time > o.boo && ready(b.id)) {
    o.boo = G.time + 3 + Math.random() * 6;
    const call = heard(b);
    if ((call && call.distanceTo(b.p) < BOO_R) || Math.random() < 0.25) {
      X.ask('phoot', { a: b.id });
    }
  }
  if (G.time > o.still) {
    o.still = G.time + LOOK;
    if (!o.saw) {
      watch(b, o);
    }
  }
  const p = o.saw;
  if (p?.alive && hider(p) && G.time - o.sawT < LOSE) {
    o.at = p;
    o.fire = clear(b, p);
    o.check = null;
    // out of sight it only knows where that one was last
    if (o.fire) {
      o.sawT = G.time;
      o.last.copy(p.p);
    }
    o.go.copy(o.last);
    return o;
  }
  if (p) {
    o.saw = null;
    o.next = G.time + 3;
    o.go.copy(o.last);
  }
  if (o.check) {
    const { at } = o.check;
    o.go.copy(at);
    if (Math.hypot(at.x - b.p.x, at.z - b.p.z) < 3.2) {
      strike(b, o);
    } else if (G.time > o.next) {
      o.check = null;
    }
    return o;
  }
  // round the things, and towards where a noise came from, roughly
  if (G.time > o.next || Math.hypot(o.go.x - b.p.x, o.go.z - b.p.z) < 2.5) {
    o.next = G.time + 7;
    // one try at a thing, then a good while just looking: or it would whack everything round it in one go
    if (b.hp > 35 && G.time > o.try) {
      o.try = G.time + skill(REST) + Math.random() * 4;
      if (Math.random() < skill(GUESS) && (o.check = pick(b))) {
        return o;
      }
    }
    const call = heard(b),
      c = call || world.list[(Math.random() * world.list.length) | 0],
      turn = Math.random() * 6.28,
      off = call ? 5 + Math.random() * 7 : 2;
    o.go.set(c.x + Math.sin(turn) * off, c.y, c.z + Math.cos(turn) * off);
  }
  return o;
}
// Asked by the bot code, hider or hunter
export function bot(b) {
  if (!S || !world || S.phase == 'wait' || S.phase == 'end') {
    return null;
  }
  return hider(b) ? hideBot(b, mind(b)) : huntBot(b, mind(b));
}
