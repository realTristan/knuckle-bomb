// Host only: dealing sides, the clock of a round, who won. Plus the tally and the whistles.
import { G, V } from '../../core.ts';
import {
  S,
  X,
  SEATS,
  ROUNDS,
  HIDE,
  HUNT,
  hider,
  RUSH,
  spin,
  PAUSE,
  AIM,
  EYE,
  world,
  RUSH_WHISTLE,
  WHISTLE,
} from './state.ts';
import { along } from './things.ts';

// rounds won, mine and the best of the others: what decides the match
export function standing() {
  let best = 0;
  for (const [id, n] of S.wins) {
    if (id != G.me && G.players.has(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = S.wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}

// ---------- rounds, the host ----------
function sides(round) {
  const ids = X.people()
      .map((p) => p.id)
      .sort(),
    f = X.rng(X.seed ^ 0x51de);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = (f() * (i + 1)) | 0;
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  // each round takes up where the last one stopped, so an odd one out is not the same every time
  const n = ids.length,
    half = Math.max(1, Math.floor(n / 2)),
    from = (round - 1) * half;
  return ids.slice(0, Math.min(half, SEATS)).map((_, i) => ids[(from + i) % n]);
}
function phase(k, secs, n = 0) {
  X.send('pphase', { i: S.round, k, n: Math.round((G.time + secs) * 10), v: [n] });
}
// The host's clock of a round
export function run() {
  if (!S.round || (S.phase == 'end' && G.time >= S.until && S.round < ROUNDS)) {
    if (G.time > 0.6 && X.people().length > 1) {
      X.send('pround', { i: S.round + 1, n: Math.round((G.time + HIDE) * 10), l: sides(S.round + 1) });
    }
    return;
  }
  if (S.phase == 'hide') {
    if (G.time >= S.until) {
      phase('hunt', HUNT);
    }
    return;
  }
  if (S.phase != 'hunt') {
    return;
  }
  const all = X.people(),
    hidden = all.filter(hider),
    hunters = all.filter((p) => !S.hide.includes(p.id));
  if (hidden.length == 1 && !S.last && (S.hide.length > 1 || S.until - G.time < RUSH + 5)) {
    X.send('plast', { a: hidden[0].id });
  }
  let won = null;
  if (!hidden.length) {
    won = 0;
  } else if (G.time >= S.until) {
    won = 1;
  }
  if (won === null) {
    return;
  }
  if (won) {
    for (const p of hidden) {
      X.add(p.id, 25, spin([p.p.x, p.p.y, p.p.z]));
    }
  } else {
    for (const p of hunters) {
      X.add(p.id, 15);
    }
  }
  phase('end', PAUSE, won);
}
// Asked by the match
export function over(late) {
  if (!S) {
    return late ? { win: [] } : null;
  }
  if (!late && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.until)) {
    return null;
  }
  let top = -1,
    win = [];
  for (const p of X.people()) {
    // most rounds, then most bananas
    const n = (S.wins.get(p.id) || 0) * 1e4 + (p.score || 0);
    if (n > top) {
      top = n;
      win = [p.id];
    } else if (n == top) {
      win.push(p.id);
    }
  }
  return { win };
}

// ---------- everybody ----------
// what a hider looks at: a thing close by of another kind
export function wanted(p) {
  const form = S.forms.get(p.id);
  if (!form) {
    return null;
  }
  AIM.set(0, 0, -1).applyQuaternion(G.cam.quaternion);
  const found = along(
    EYE.copy(G.cam.position),
    AIM,
    16,
    0.25,
    (q) => q.k != form.k && world.sets.has(q.k) && Math.hypot(q.x - p.p.x, q.z - p.p.z) < 9,
  );
  return found?.q || null;
}
// Hold still or move again
export const lockNow = (p) => {
  const f = S.forms.get(p.id);
  if (f) {
    X.ask('pfix', { a: p.id, i: f.lock == null ? 1 : 0, n: Math.round((((p.yaw % 6.2832) + 6.2832) % 6.2832) * 100) });
  }
};
// locked: the thing stays where it is, and only the view moves
export const still = (p) => !!p && hider(p) && p.alive && S?.forms.get(p.id)?.lock != null;
// Turn into the thing I look at
export function become(p) {
  const q = wanted(p);
  if (q && S.forms.get(p.id).left > 0) {
    X.ask('pbe', { a: p.id, k: q.k });
  }
}
// every hider gives a little sound away now and then, more often towards the end
export function whistles() {
  const start = S.until - HUNT,
    gap = S.until - G.time < RUSH ? RUSH_WHISTLE : WHISTLE;
  S.hide.forEach((id, i) => {
    const p = G.players.get(id);
    if (!p?.alive || S.out.has(id)) {
      return;
    }
    const at = S.beat.get(id) ?? start + 5 + i * 1.7;
    if (G.time < at) {
      S.beat.set(id, Math.min(at, G.time + gap));
      return;
    }
    S.beat.set(id, G.time + gap);
    S.heard.set(id, { t: G.time, p: p.p.clone() });
    X.sound('whistle', p.p);
    G.fx?.ring?.(V(p.p.x, p.p.y + 1.4, p.p.z), 1.6, 0.4, '#fff', 0);
  });
}
// Words when the hunt is nearly over
export function rush() {
  const left = Math.ceil(S.until - G.time);
  if (left > RUSH) {
    return;
  }
  if (!S.rushed) {
    S.rushed = true;
    X.say('Hurry', '');
    X.sound('siren');
  }
  if (left <= 5 && left > 0 && left !== S.tick) {
    S.tick = left;
    X.sound('countdown');
  }
}
