// What bots do: raid, guard, hold the middle, chase a thief, escort a carrier.
import { V } from '../../core.ts';
import { G, X, flat, base, waveT, ban, HELD, DOWN, placed, wants } from './state.ts';

// ---------- bots ----------
function foeNear(b, at, r) {
  let best,
    far = r; // nobody close: the bot looks for its own
  for (const q of G.players.values()) {
    if (!q.alive || q.dummy || !X.foe(b, q)) {
      continue;
    }
    const l = flat(q.p, at);
    if (l < far) {
      far = l;
      best = q;
    }
  }
  return best;
}
// a point on the way from base a to base b, a bit to the side so that they do not queue
function between(w, a, b, k, side) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1;
  const x = a.x + dx * k - (dz / l) * side,
    z = a.z + dz * k + (dx / l) * side;
  w.go.set(x, G.world.ground(x, z, Math.max(a.y, b.y) + 6), z);
}
// 0 raids early, 1 guards, 2 holds the middle, 3 raids later. A bot alone raids
const ROLE_GO = [5, Infinity, 22, 12];
function circle(w, at, i, r) {
  const a = Math.floor(G.time / 4 + i) * 2.4;
  w.go.set(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r);
}
// our banana is in their hands: run them down, or get there first
function chase(w, b, t, i, thief) {
  const far = flat(b.p, thief.p) > 14;
  if (far && i % 2) {
    between(w, thief.p, base[1 - t], 0.55, 0);
  } else {
    w.go.copy(thief.p);
  }
  w.at = thief;
  w.run = true;
}
function escort(w, b, i, friend) {
  const a = i * 2.4;
  w.go.set(friend.p.x + Math.sin(a) * 3.5, friend.p.y, friend.p.z + Math.cos(a) * 3.5);
  w.at = foeNear(b, friend.p, 20);
  w.run = flat(b.p, friend.p) > 8;
}
// nothing on fire: do the job of the role
function job(w, b, t, i, role, theirs) {
  if (role == 1) {
    circle(w, base[t], i, 6);
    w.at = foeNear(b, base[t], 20);
  } else if (G.time - waveT < ROLE_GO[role]) {
    between(w, base[t], base[1 - t], role == 2 ? 0.42 : 0.3, (i % 2 ? 1 : -1) * (4 + i * 2));
    w.at = foeNear(b, b.p, 18);
  } else {
    w.go.copy(theirs.p);
    w.at = foeNear(b, b.p, 12);
    w.run = flat(b.p, theirs.p) < 12;
  }
}
function decideBot(w, b, t, i, n) {
  const theirs = ban[1 - t],
    ours = ban[t],
    role = n > 1 ? i % 4 : 0;
  if (theirs.s == HELD && theirs.id === b.id) {
    w.go.copy(base[t]);
    w.at = null;
    w.fire = false;
    w.run = true;
    w.busy = true; // no detours while carrying
    return;
  }
  const thief = ours.s == HELD ? G.players.get(ours.id) : null,
    friend = theirs.s == HELD ? G.players.get(theirs.id) : null;
  if (thief && (role == 1 || role == 2 || flat(b.p, thief.p) < 22)) {
    chase(w, b, t, i, thief);
  } else if (ours.s == DOWN && (role == 1 || flat(b.p, ours.p) < 25)) {
    w.go.copy(ours.p);
    w.at = foeNear(b, b.p, 14);
    w.run = true;
  } else if (theirs.s == DOWN && flat(b.p, theirs.p) < 25) {
    w.go.copy(theirs.p);
    w.at = foeNear(b, b.p, 12);
    w.run = true;
  } else if (friend && (role != 1 || n < 3)) {
    escort(w, b, i, friend);
  } else {
    job(w, b, t, i, role, theirs);
  }
}
// Asked by the bot code for a go place and target
export function bot(b) {
  const t = X.team(b);
  if (t < 0 || !placed) {
    return null;
  }
  let w = wants.get(b.id);
  if (!w) {
    wants.set(b.id, (w = { go: V(), at: null, fire: undefined, run: false }));
  }
  let n = 0,
    i = 0;
  for (const p of G.players.values()) {
    if (p.bot && !p.dummy && X.team(p) === t) {
      if (p === b) {
        i = n;
      }
      n++;
    }
  }
  w.fire = undefined;
  w.run = w.busy = false;
  decideBot(w, b, t, i, n);
  return w;
}
