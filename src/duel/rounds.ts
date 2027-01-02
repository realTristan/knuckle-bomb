// A round: begin (arena rebuilt, sides swapped, guns), the host's judge, the end of a round and of the duel.
// Runs on every page from 'duelround' / 'duelend'; only judge() and next() are the host's.

import { RULE_IDS } from '../options.ts';
import { clamp, rng } from '../core.ts';
import { pair, D, num, G, COUNT, ROUND, P, on, fromHost, WHY, END, BEST, tools, SLOW } from './state.ts';
import { loadFor, ruleNow } from './loadout.ts';
import { place } from './places.ts';
import { tally } from './series.ts';

const TRADE = 0.25; // both splatted within this time is a draw

export const REPLAYS = 2; // draws in a row before a coin decides

// ---------- rounds ----------
export function begin(d, late?) {
  const ids = pair(),
    keep = d.n === D.n ? D.keep : null,
    rule = RULE_IDS.includes(d.rule) ? d.rule : 'all';
  Object.assign(D, {
    n: d.n,
    round: d.n,
    seed: d.seed | 0,
    at: clamp(num(d.at), G.time, G.time + COUNT + 1),
    phase: 'ready',
    load: loadFor(d.seed, rule),
    rule,
    ids,
    dmg: {},
    down: {},
    win: null,
    why: '',
    endT: 0,
    goneT: 0,
    waitT: 0,
    net: G.online,
    turn: D.turn + 1,
    len: keep ? keep.t : ROUND,
    keep: null,
    cut: null,
    sore: {},
    held: false,
    away: null,
  });
  for (const id of ids) {
    const p = P(id);
    D.wins[id] ||= 0;
    D.total[id] ||= 0;
    D.dmg[id] = keep?.dmg[id] || 0;
    D.who[id] = { name: p.name, look: { ...p.look }, bot: p.bot };
  }
  count();
  D.t = D.at - G.time;
  G.endsAt = D.at + D.len;
  G.slow = 1;
  // The arena as good as new. turn is another number each time, replays too, and the same for everybody.
  // Somebody who comes late was just told which blocks are gone, and keeps that
  const W = G.world,
    gone = late && W?.state?.();
  W?.rebuild?.(D.turn);
  if (gone) {
    W.setState(gone);
  }
  G.weapons?.clear?.();
  ids.forEach((id, i) => {
    const p = P(id);
    place(p, i + D.n);
    if (keep?.hp[id]) {
      p.hp = keep.hp[id];
    }
  });
}

// the lists everywhere sort by score
export function count() {
  for (const id in D.wins) {
    const p = P(id);
    if (p) {
      p.score = D.wins[id];
    }
  }
}

const newer = (d) =>
  d.n > D.n ||
  (d.n === D.n &&
    ((D.phase == 'end' && D.win == null) || (D.own && !G.isHost && D.phase == 'ready')) &&
    d.seed !== D.seed);

// Both pages: a round the host started.
export function onRound(d, from) {
  if (!on() || !D || !fromHost(from) || G.phase != 'play' || !Number.isInteger(d.n) || !newer(d)) {
    return;
  }
  begin(d);
  D.own = from === G.me;
}

// Both pages: how it ended.
export function onEnd(d, from) {
  if (!on() || !D || !fromHost(from) || G.phase != 'play' || d.n !== D.n || D.phase == 'end' || D.phase == 'wait') {
    return;
  }
  const win = D.ids.includes(d.win) ? d.win : null;
  Object.assign(D, { phase: 'end', win, why: WHY.includes(d.why) ? d.why : 'splat', endT: END, t: 0 });
  D.left = win != null && d.why == 'left';
  if (win == null) {
    D.ties++;
  } else {
    D.ties = 0;
    if (!D.left) {
      D.wins[win] = Math.min(BEST, (D.wins[win] || 0) + 1);
    }
    if (!D.left && D.ids.includes(G.me)) {
      tools.round(win === G.me);
    }
  }
  count();
  for (const id of D.ids) {
    const p = P(id);
    if (p) {
      p.st = {};
    }
  }
  G.slowmo(0.35, SLOW);
  const p = P(win);
  if (p?.alive) {
    G.fx?.confetti?.(p.p.clone().setY(p.p.y + 2), 40);
  }
  if (D.why == 'coin') {
    G.audio?.play?.('coin', { own: 1 });
  }
  if (win == G.me && !over()) {
    G.audio?.play?.('crown', { own: 1 });
  }
}

// Has somebody won the whole duel?
export const over = () => D.left || Object.values(D.wins).some((n) => n >= BEST);

// Results of the whole duel.
export function finish() {
  if (G.cup?.on) {
    return G.cup.won(D.win);
  }
  const ids = Object.keys(D.who),
    win = D.win,
    me = D.who[G.me] ? G.me : null;
  const ranks = ids
    .map((id) => {
      const p = P(id),
        w = D.who[id],
        n = D.wins[id] || 0;
      return {
        id,
        name: w.name,
        look: w.look,
        bot: w.bot,
        score: n,
        rounds: n,
        dmg: Math.round(D.total[id] || 0),
        splats: p?.splats ?? 0,
        deaths: p?.deaths ?? 0,
      };
    })
    .sort((a, b) => Number(b.id == win) - Number(a.id == win) || b.score - a.score)
    .slice(0, 2);
  tally();
  // a room can see more than two people in a row, the last opponent is the one that counts
  tools.finish(ranks, win === me, !!me);
}

// ---------- the host decides ----------
// while the line is down the other side hears it from the snapshot, a late event would only confuse them
export const say = (win, why) => G[G.net?.waiting ? 'local' : 'send']('duelend', { n: D.n, win, why });

// Host: splat, both down, or time out.
export function judge() {
  const [a, b] = D.ids,
    da = a in D.down,
    db = b in D.down;
  if (da || db) {
    if (G.time - Math.min(D.down[a] ?? 1e9, D.down[b] ?? 1e9) < TRADE) {
      return;
    }
    return da && db ? draw() : say(da ? b : a, 'splat');
  }
  if (D.t > 0) {
    return;
  }
  const off = Math.round(D.dmg[a] || 0) - Math.round(D.dmg[b] || 0);
  if (off) {
    say(off > 0 ? a : b, 'time');
  } else {
    draw();
  }
}

const draw = () => (D.ties < REPLAYS ? say(null, 'draw') : say(D.ids[(rng(D.seed + D.n)() * 2) | 0], 'coin'));

// Host: start the next round.
export function next() {
  G.send('duelround', {
    n: D.phase == 'end' && D.win == null ? D.n : D.n + 1,
    seed: (Math.random() * 2e9) | 0,
    at: +(G.time + COUNT).toFixed(3),
    rule: ruleNow(),
  });
}
