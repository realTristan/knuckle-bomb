// Score, which is bananas. Only the host calls addScore; the 'score' event carries the new total so nobody drifts.
// pay() moves what is mine straight into the save, with limits so that a made up host cannot fill it.
// Careful: a new reason to pay must be known to net/watch.ts.

import * as road from '../road.ts';
import { arr, clamp, PAL } from '../core.ts';
import type { Vector3 } from 'three';
import { P, G, inMatch, inHorror, inZombie, num, isPos, fromHost, R, normal } from './common.ts';
import { MOST } from './end.ts';
import { addMeter } from './items.ts';

// Small things that pay in a match, besides 5 for a splat, 2 for the head, 10 for the crown and the Golden Banana.
// Breaking things stops paying after a while
export const PAY = { double: 2, streak: 3, assist: 2, crate: 1 },
  HELPED = 25,
  SMASH = 40,
  SMASHES = 5;

// host only. Sends the new total too, so nobody can drift
export function addScore(id, n, why = '', p = null) {
  const q = P(id);
  if (!G.isHost || (!inMatch() && !inHorror() && !inZombie()) || G.phase != 'play' || !q || q.dummy || !num(n)) {
    return;
  }
  const given = isPos(p) ? p : arr(q.p);
  const at = (p as Vector3)?.isVector3 ? arr(p as Vector3) : given;
  G.send('score', { id: q.id, n, why, p: at, total: q.score + n });
}

// Everybody: take the new total from the host, and keep my share.
export function onScore(d, from) {
  const p = P(d.id);
  if (!p || !fromHost(from) || (!inMatch() && !inHorror() && !inZombie())) {
    return;
  }
  // the pay for taking part goes to the save only, or it would change who is ahead
  if (d.why != 'played') {
    p.score = Math.max(0, num(d.total, p.score + num(d.n)));
  }
  if (p.id == G.me && G.phase == 'play') {
    pay(num(d.n), d.why);
  }
  crownCheck();
}

let purse = 90,
  purseT = 0;

let escT = -1e9;

// straight into the save, so leaving early keeps them too
export function pay(n, why) {
  // waves have no end, so neither does what they pay
  n = clamp(Math.floor(n), 0, inZombie() ? 1e6 : MOST * Math.max(1, G.goal / 150) - R.take.got);
  // an escape pays all at once, but not over and over. The rest of somebody else's game pays no faster than anybody could earn it
  if (why == 'zescape' && inZombie() && performance.now() - escT > 60000) {
    n = Math.min(n, 300);
    escT = performance.now();
  } else if (!G.isHost) {
    const t = performance.now() / 1000;
    purse = Math.min(90, purse + (t - purseT) * 3);
    purseT = t;
    n = Math.min(n, Math.floor(purse));
    purse -= n;
  }
  if (!n) {
    return;
  }
  R.take.got += n;
  road.earn(n);
  G.local('paid', { n, why });
}

// a zombie this player splatted: it counts, and fills the banana meter
export function splat(p) {
  p.splats++;
  if (p.id == G.me) {
    R.mySplats++;
  }
  addMeter(p, 5);
}

// blocks somebody broke with one blast
export function smashed(id, n) {
  const p = P(id);
  if (!p || !G.isHost || !inMatch()) {
    return;
  }
  const was = p.smash | 0;
  p.smash = Math.min(SMASH * SMASHES, was + n);
  const k = Math.floor(p.smash / SMASH) - Math.floor(was / SMASH);
  if (k > 0) {
    addScore(id, Math.min(k, 2), 'smash');
  }
}

const byRank = (a, b) => b.score - a.score || b.splats - a.splats || a.deaths - b.deaths || (a.id < b.id ? -1 : 1);

// Players by score, best first, without dummies.
export function ranks() {
  const l = [];
  for (const p of G.players.values()) {
    if (!p.dummy) {
      l.push(p);
    }
  }
  return l.sort(byRank);
}

// The crown wearer, or whoever is ahead.
export function leader() {
  const l = ranks();
  return l.find((p) => p.crown) || l[0] || null;
}

// Who wears the crown now.
export function crownCheck() {
  let top = 0,
    now = null;
  for (const p of G.players.values()) {
    if (p.score > top) {
      top = p.score;
    }
    if (p.crown) {
      now = p;
    }
  }
  // a tie never moves the crown
  let next = null;
  if (top && normal()) {
    next = now && now.score == top ? now : ranks()[0];
  }
  if (next === now) {
    return;
  }
  for (const p of G.players.values()) {
    p.crown = p === next;
  }
  if (next && next.id == G.me) {
    G.ui?.toast?.('You have the crown', PAL.yel);
    G.audio?.play?.('crown', { own: 1 });
  }
}

// the one in last place gets a little help
export function needsHelp(p) {
  if (!inMatch() || G.players.size < 3) {
    return false;
  }
  let top = 0;
  for (const q of G.players.values()) {
    if (q !== p && q.score < p.score) {
      return false;
    }
    top = Math.max(top, q.score);
  }
  return top - p.score >= 12;
}
