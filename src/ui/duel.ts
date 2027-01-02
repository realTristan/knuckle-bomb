// The 1v1 part of the HUD: both fighters on top, round clock, 3-2-1, and the banner after a round. Reads
// G.rules.duel, which the host runs and sends (rules.ts). With a tournament (cup.ts) the two shown are the fighters.

import * as career from '../career.ts';
import { pic } from '../locker.ts';
import { clamp } from '../core.ts';
import { calm } from '../comfort.ts';
import { G, me } from './ctx.ts';
import { E } from './build.ts';
import { B, C, H, T, clockTxt, kick, nick, tint } from './dom.ts';
import { UI } from './state.ts';
import { banner } from './messages.ts';

export const rival = () => {
  for (const p of G.players.values()) {
    if (p != me && !p.dummy) {
      return p;
    }
  }
};
export function duelFrame(raw) {
  // whoever watches a tournament sees the two who fight
  const D: any = G.rules?.duel || {},
    [left, he] = G.cup?.on ? G.cup.two() : [me, rival()],
    t = Math.max(0, D.t || 0);
  [left, he].forEach((p, i) => {
    const q = E.men[i],
      n = D.wins?.[p?.id] | 0,
      hp = p?.alive ? p.hp / p.maxHp : 0;
    T(q.n, fighterName(p));
    const r = p ? career.rankIx(p) : -1,
      pr = p ? career.prIx(p) : 0,
      sig = r + '.' + pr;
    if (q.r !== sig) {
      q.r = sig;
      q.rb.innerHTML = r < 0 ? '' : career.badge(r, 0, pr);
    }
    const c = p == me ? '#fff' : tint(p),
      look = p ? `fit:${p.look.fit | 0}:${p.look.char | 0}` : '';
    nick(q.n, p, c);
    if (q.look !== look) {
      q.look = look;
      q.face.replaceChildren(...(look ? [pic(look, 116, 1)] : []));
    }
    for (let k = 0; k < 5; k++) {
      C(q.pips[k], 'on', k < n);
    }
    B(q.bar, hp);
    C(q.hp, 'low', hp < 0.3);
  });
  T(E.dtime, roundClock(D, t));
  C(E.dclock, 'hot', D.phase == 'fight' && t < 10);
  // 3, 2, 1, Go
  if (D.phase == 'fight' && UI.wasPhase == 'ready') {
    UI.goT = 0.7;
    G.audio?.ui?.('start');
    kick(E.countN, 'in');
  }
  UI.wasPhase = D.phase || '';
  UI.goT = Math.max(0, UI.goT - raw);
  const n = D.phase == 'ready' && he ? clamp(Math.ceil(t), 1, 3) : 0;
  if (n && n != UI.wasN) {
    G.audio?.play?.('countdown', { own: 1 });
    if (!calm) {
      kick(E.countN, 'in');
    }
  }
  UI.wasN = n;
  // somebody's line broke: the fight stands still and the seat is kept for ten seconds
  const held = D.away != null;
  // on time the damage decides: said while it can still be changed
  const late = D.phase == 'fight' && t > 0 && t < 10 && !UI.goT;
  H(E.count, !n && !UI.goT && !held && !late);
  if (held) {
    T(
      E.countS,
      'Waiting for ' + (D.away == G.me ? 'you' : D.who?.[D.away]?.name || G.players.get(D.away)?.name || 'them'),
    );
    T(E.countN, String(Math.ceil(clamp(10 - (D.waitT || 0), 0, 10))));
  } else if (n) {
    T(E.countS, D.round > 1 ? 'Round ' + D.round : 'First to 5');
    T(E.countN, String(n));
  } else if (UI.goT) {
    T(E.countS, '');
    T(E.countN, 'Go');
  } else if (late) {
    T(E.countS, `Damage ${Math.round(D.dmg?.[left?.id] || 0)} to ${Math.round(D.dmg?.[he?.id] || 0)}`);
    T(E.countN, '');
  }
}
export function roundOver({ win, why }) {
  if (G.mode != 'duel') {
    return;
  }
  const d = G.rules?.duel?.dmg || {},
    p = G.players.get(win),
    [x, y] = G.cup?.on ? G.rules.duel.ids : [G.me, rival()?.id],
    a = Math.round(d[x] || 0),
    b = Math.round(d[y] || 0);
  if (why == 'left') {
    return banner(win == G.me ? 'You win' : 'They win', win == G.me ? 'They left' : '');
  }
  const more = whyLine(why, a, b);
  const D = G.rules?.duel,
    point =
      p && Object.values(D?.wins || {}).includes((D?.best || 5) - 1) && !Object.values(D.wins).includes(D.best || 5);
  banner(roundTitle(p, win), p ? [more, point && 'Match point'].filter(Boolean).join(', ') : 'Play it again');
}

// the name over a fighter's bar
function fighterName(p) {
  if (p == me) {
    return 'You';
  }
  return p ? p.name : 'Waiting';
}

// full time before a round, stands still after it
function roundClock(D, t) {
  if (D.phase == 'ready' || !D.phase) {
    return clockTxt(Math.ceil(D.len || 75));
  }
  return D.phase == 'end' ? E.dtime._t || '' : clockTxt(Math.ceil(t));
}

// how a round was decided when nobody fell
function whyLine(why, a, b) {
  if (why == 'time' && a != b) {
    return `Damage ${Math.max(a, b)} to ${Math.min(a, b)}`;
  }
  return why == 'coin' ? 'Coin toss' : '';
}

// the banner after a round
function roundTitle(p, win) {
  if (!p) {
    return 'Draw';
  }
  return win == G.me ? 'You win the round' : p.name + ' wins the round';
}
