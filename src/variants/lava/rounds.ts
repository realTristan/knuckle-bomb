// Rounds: who is still in, who reached the flag, the host's clock and the end of the match.
import { G, arr } from '../../core.ts';
import { S, X, tower, PAUSE, CALM, FAR, ROUNDS, STEP, LONG } from './state.ts';
import { level } from './tower.ts';

// ---------- rounds, the host ----------
// rounds won, mine and the best of the others: what decides the race
export function tallyText() {
  let best = 0;
  for (const [id, n] of S.wins) {
    if (id != G.me && G.players.has(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = S.wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}
// still in it: alive, or about to come back with the spare
export const inIt = () => X.people().filter((p) => !S.out.has(p.id) && (p.alive || G.time < (S.back.get(p.id) || 0)));
// Whether somebody reached the top
export const atFlag = (p) => p.alive && p.p.y > tower.top - 0.4 && Math.hypot(p.p.x - tower.cx, p.p.z - tower.cz) < 2.2;
function next() {
  X.send('lround', { i: S.round + 1, n: Math.round(G.time * 10) });
}
function finish(left) {
  let win = left.find(atFlag) || (left.length == 1 ? left[0] : null);
  if (!win) {
    let top = -1e9;
    for (const p of X.people()) {
      const h = S.best.get(p.id) ?? -1;
      if (h > top) {
        top = h;
        win = p;
      }
    }
  }
  if (win) {
    X.add(win.id, 25, arr(win.p));
  }
  X.send('lend', { i: S.round, a: win?.id, n: Math.round((G.time + PAUSE) * 10) });
}
// the lava keeps close: faster when everybody is far ahead, on the last stretch, and with only bots left to watch
function hurry(dt, left) {
  if (G.time - S.t0 < CALM + 6 || !left.length) {
    return;
  }
  const low = Math.min(...left.map((p) => p.p.y)),
    bots = left.every((p) => p.bot) && X.people().some((p) => !p.bot);
  let k = 0;
  if (low - level() > FAR) {
    k = 1;
  }
  if (S.final) {
    k += 0.4;
  }
  if (bots) {
    k = 3;
  }
  if (!k) {
    return;
  }
  S.extra += k * dt;
  if ((S.sendT -= dt) > 0) {
    return;
  }
  S.sendT = 0.5;
  X.send('lhurry', { n: Math.round(S.extra * 10) });
}
// The host's clock of a round
export function run(dt) {
  if (!S.round) {
    return next();
  }
  if (S.phase == 'end') {
    if (G.time >= S.end && S.round < ROUNDS) {
      next();
    }
    return;
  }
  for (const p of X.people()) {
    if (p.alive && !S.out.has(p.id)) {
      S.best.set(p.id, Math.max(S.best.get(p.id) ?? 0, p.p.y));
    }
  }
  if (G.time - S.t0 < 2) {
    return;
  }
  const left = inIt();
  hurry(dt, left);
  if (!S.final && left.some((p) => p.p.y > tower.top - STEP * 4)) {
    X.send('lfinal', {});
  }
  if (
    left.some(atFlag) ||
    left.length <= (X.people().length > 1 ? 1 : 0) ||
    G.time - S.t0 > LONG ||
    level() > tower.top + 1
  ) {
    finish(left);
  }
}
// Asked by the match; null while rounds are left
export function over(last) {
  if (!S) {
    return last ? { win: [] } : null;
  }
  if (!last && !(S.round >= ROUNDS && S.phase == 'end' && G.time >= S.end)) {
    return null;
  }
  let top = -1,
    win = [];
  for (const p of X.people()) {
    const n = (S.wins.get(p.id) || 0) * 1000 + (S.best.get(p.id) || 0);
    if (n > top) {
      top = n;
      win = [p.id];
    } else if (n == top) {
      win.push(p.id);
    }
  }
  return { win };
}
