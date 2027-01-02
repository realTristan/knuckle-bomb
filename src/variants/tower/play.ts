// Who stands on it, the cheering, what it pays, and the host's clock (`twarn`, `tblow`, `tend`).
import { PAL } from '../../core.ts';
import {
  G,
  vehicle,
  inZone,
  T,
  A,
  X,
  HOT,
  topScore,
  BEHIND,
  LAST,
  FINALE,
  GOAL,
  winners,
  LONGEST,
  FLOORS,
  WARN,
  pay,
  setPay,
} from './state.ts';
import { next } from './sites.ts';

// ---------- who stands there ----------
export function watch() {
  let n = 0,
    one = null;
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && !vehicle(p) && inZone(p.p, p.r * p.scale)) {
      n++;
      one = p;
    }
  }
  const state = Math.min(n, 2),
    holder = n == 1 ? one.id : null;
  if (state == T.state && holder == T.holder) {
    return;
  }
  if (holder) {
    T.since = G.time;
    T.hot = false;
  }
  // a scrap over the same place does not crown the same one again and again
  if (holder && holder != T.last) {
    T.last = holder;
    A.copy(one.p).y += 3.6;
    G.fx?.ring?.(A, 2.4, 0.4, holder == G.me ? PAL.green : PAL.pink, 1);
    G.fx?.pop?.('King', A, 34, PAL.yel, true);
    X.sound('crown', one);
  } else if (state == 2 && T.state != 2 && G.time > T.cried) {
    T.cried = G.time + 4;
    X.sound('countdown', T.p);
  }
  T.state = state;
  T.holder = holder;
}
// holding on gets loud: a beat every second, and a shout after a few
export function cheer(h) {
  const held = Math.floor(G.time - T.since);
  if (held == T.beat) {
    return;
  }
  T.beat = held;
  if (held < 1) {
    return;
  }
  A.copy(h.p).y += 0.3;
  G.fx?.ring?.(A, 2 + Math.min(held, 8) * 0.3, 0.35, PAL.yel, 1);
  X.sound('coin', h);
  if (held < HOT || T.hot) {
    return;
  }
  T.hot = true;
  X.say(h.id == G.me ? 'On fire' : h.name + ' is on fire', h.id == G.me ? 'Double pay' : 'Knock them off');
  G.audio?.play?.('siren', { own: 1 });
}
function rate(h) {
  const n = 1 + Number(G.time - T.since >= HOT) + Number(topScore() - h.score >= BEHIND);
  return G.endsAt - G.time < LAST ? n * 2 : n;
}

// ---------- the host's clock ----------
export function run(dt) {
  if (G.time > G.endsAt - FINALE || topScore() >= GOAL) {
    return X.send('tend', { l: winners(), v: [(Math.random() * 1e6) | 0] });
  }
  if (T.gone) {
    if (G.time >= T.when) {
      next();
    }
    return;
  }
  const fell = T.p.y > 3 && T.top < 2;
  if (fell || G.time - T.born > LONGEST || G.world.hazard?.(T.p.x, T.top, T.p.z)) {
    return next();
  }
  if (T.boom) {
    if (G.time >= T.boom) {
      X.send('tblow', { n: T.n, k: T.kind, v: [(Math.random() * 1e6) | 0] });
    }
  } else if (G.time >= T.when) {
    const all = T.floors >= FLOORS || (T.p.y > 5 && T.top < 5);
    X.send('twarn', { n: T.n, k: all ? 'all' : 'floor', v: [+(G.time + WARN).toFixed(2)] });
  }
  const h = T.state == 1 && G.players.get(T.holder);
  if (!h) {
    setPay(0);
    return;
  }
  if (setPay(pay + dt) >= 1) {
    setPay(pay - 1);
    X.add(h.id, rate(h), h.p, 'tower');
  }
}
