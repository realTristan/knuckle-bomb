// Horror: a round from beginning to end. The host picks the monster (next) and says hround, every screen builds the same
// round (begin). The host says hend, every screen shows it and the host pays.
// begin() is also how a late joiner catches up (snapshot.ts), with late = true.
//
// Careful: everything that lasts one round must be reset here: D through round(), the world through W.rebuild, and the
// look, fear, hud, noise and jobs modules through their own round() or clear().
import {
  people,
  D,
  LEAST,
  MOST,
  G,
  REVEAL,
  num,
  HUNT,
  round,
  HP,
  KINDS,
  role,
  dress,
  sound,
  on,
  fromHost,
  P,
  WINS,
  END,
  rules,
  runners,
  pay,
  gunOf,
} from './state.ts';
import { clamp, rng, arr, V } from '../core.ts';
import * as noise from './noise.ts';
import { places, things, settle } from './places.ts';
import * as jobs from './jobs.ts';
import * as look from './look.ts';
import * as fear from './fear.ts';
import * as hud from './hud.ts';

// ---------- rounds ----------
// Every person gets a turn before the rounds run out, at a time nobody knows. Then bots, and never the same one twice in a row
function nextMonster(rounds) {
  const all = people(),
    l = all.filter((p) => p.id !== D.monster),
    due = l.filter((p) => !D.been[p.id]),
    humans = due.filter((p) => !p.bot);
  const bots = due.filter((p) => p.bot),
    rest = l.length ? l : all,
    noneLeft = bots.length ? bots : rest,
    from = Math.random() * rounds < humans.length ? humans : noneLeft;
  return from[(Math.random() * from.length) | 0];
}
// Host: pick the monster and announce the next round.
export function next() {
  const of = D.n ? D.of : clamp(people().filter((p) => !p.bot).length, LEAST, MOST),
    m = nextMonster(Math.max(1, of - D.n));
  if (!m) {
    return;
  }
  G.send('hround', {
    wx: G.weather.next(),
    n: D.n + 1,
    of: Math.min(of, 12),
    seed: (Math.random() * 2e9) | 0,
    m: m.id,
    at: +(G.time + REVEAL).toFixed(3),
    ids: people()
      .map((p) => p.id)
      .slice(0, 12),
  });
}
// Builds a round on this screen.
export function begin(d, late?) {
  Object.assign(D, {
    n: d.n,
    of: d.of,
    phase: 'reveal',
    monster: d.m,
    seed: d.seed | 0,
    at: clamp(num(d.at), G.time - HUNT, G.time + REVEAL + 1),
    ids: [...d.ids],
    win: null,
    endT: 0,
    ...round(),
  });
  D.been[d.m] = true;
  G.endsAt = D.at + HUNT;
  G.slow = 1;
  const W = G.world,
    gone = late && W.state?.();
  W.rebuild?.(D.n);
  G.weapons?.clear?.();
  D.hp = D.hpMax = HP[0] + HP[1] * (d.ids.length - 1);
  // which monster it is, unless the one it is picks another while it is announced
  D.kind = KINDS[(rng(D.seed + 3)() * KINDS.length) | 0];
  noise.clear();
  places();
  // against the whole walls, so that a late page finds the same places
  jobs.place(D);
  if (gone) {
    W.setState(gone);
  }
  things();
  for (const p of people()) {
    p.st = {};
    D.bag[p.id] = { bat: role(p.id) == 'runner' ? 1 : 0, peel: 0 };
    dress(p);
    if (role(p.id) == 'ghost') {
      p.alive = false;
    } else if (!late || G.mine(p)) {
      settle(p);
    }
  }
  look.round();
  fear.round();
  hud.round();
  sound('reveal', { own: true });
}
// hround arrived.
export function onRound(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n <= D.n || !P(d.m)) {
    return;
  }
  if (d.wx) {
    G.weather.set(d.wx);
  }
  begin(d);
}
// hend arrived: show the winner, the host pays.
export function onEnd(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || d.n !== D.n || D.phase == 'end' || D.phase == 'wait') {
    return;
  }
  Object.assign(D, { phase: 'end', win: WINS.includes(d.win) ? d.win : 'left', endT: d.win == 'left' ? 2 : END });
  const out = D.win == 'runners' || D.win == 'slain';
  // a round that the monster walked out of is played again
  if (D.win == 'left') {
    D.of = Math.min(D.of + 1, 12);
  }
  if (D.win == 'slain') {
    fell();
  }
  // the clock of the last round is the clock of the match
  if (D.n >= D.of) {
    G.endsAt = Math.min(G.endsAt, G.time);
  }
  G.slowmo(0.4, 1);
  hud.ended();
  sound(D.win == 'monster' ? 'growl' : 'free', { own: true, vol: 1 });
  if (out) {
    for (const p of people()) {
      if (role(p.id) == 'runner' || p.id in D.out) {
        G.fx?.confetti?.(p.p.clone().setY(p.p.y + 2), 24);
      }
    }
  }
  if (!rules()) {
    return;
  }
  if (out) {
    for (const p of runners()) {
      pay(p.id, 'win');
    }
  }
  if (D.win == 'slain' && D.last) {
    pay(D.last, 'last');
  }
  if (D.win == 'monster') {
    pay(D.monster, 'all');
  }
  D.puppet = null;
}
// shot down: it falls like anybody else, and stays down until the next round
function fell() {
  const m = P(D.monster),
    k = P(D.last);
  D.hp = 0;
  if (!m?.alive) {
    return;
  }
  m.harm = {}; // no pay for helping, the whole team gets the win
  G.local('die', {
    id: m.id,
    by: k?.id ?? null,
    w: gunOf(D.last)?.w ?? null,
    head: false,
    p: arr(m.p),
    dir: k ? arr(V().subVectors(m.p, k.p).setY(0).normalize()) : null,
    f: 14,
  });
}
