// The big line at the top of the results: who won and how.

import * as stats from '../stats.ts';
import { $, el } from '../ui/dom.ts';
import { icon } from '../icons.ts';
import { G, root } from './ctx.ts';
import { RS } from './state.ts';
import { nth } from './tables.ts';

// ---------- the headline ----------
// how another kind of a match ended
function wonBy() {
  const k = G.rules.results?.kind,
    t = k?.team;
  if (!k) {
    return '';
  }
  if (G.variants.sides) {
    const s = k.score || [0, 0];
    if (t < 0) {
      return `A draw ${s[0]}-${s[1]}`;
    }
    // level on points: the bananas decided it
    return (
      (t == G.variants.team(G.me) ? 'Your team won' : G.variants.TEAMN[t] + ' won') +
      (s[0] == s[1] ? ' on bananas' : ` ${s[t]}-${s[1 - t]}`)
    );
  }
  if (G.variants.id == 'boss') {
    return k.win.length ? 'Mech destroyed!' : 'The mech won';
  }
  const l = k.win.map((i) => G.players.get(i)).filter(Boolean);
  return teamLine(k, l);
}
// words, with the one number that can be a record in the middle
export function headline(esc) {
  const h = $('.wintitle', root),
    zombie = G.mode == 'zombie';
  let a = '',
    n = '',
    b = '';
  if (zombie) {
    const waves = RS.held ?? Math.max(0, (G.zombies?.s?.wave | 0) - 1);
    if (esc) {
      [a, n] = [esc.me ? 'Escaped! ' : 'Left behind! ', 'Wave ' + esc.wave];
    } else if (waves) {
      [n, b] = [String(waves), waves == 1 ? ' wave held' : ' waves held'];
    } else {
      a = 'Overrun!';
    }
  } else {
    const win = RS.rows[0],
      at = RS.rows.findIndex((p) => p.id == G.me);
    a = wonBy() || placeLine(win, at);
  }
  h.replaceChildren(a);
  if (zombie && G.zombies?.hardcore) {
    const skull = el('span', 'rs-hard');
    skull.innerHTML = icon('flame', 'ico');
    skull.setAttribute('role', 'img');
    skull.setAttribute('aria-label', 'Hardcore');
    h.prepend(skull);
  }
  if (!n) {
    return;
  }
  const q = el('span', 'rs-num', n);
  if (!esc && stats.isRecord()) {
    q.append(el('span', 'newrec', 'Record'));
  }
  h.append(q, b);
}

// a kind of match with its own winners (teams, hiders)
function teamLine(k, l) {
  if (k.win.includes(G.me)) {
    return l.length > 1 ? 'Shared win' : 'You won';
  }
  if (l.length == 1) {
    return l[0].name + ' won';
  }
  return l.length ? 'Match over' : 'You lost';
}

// one winner: you, a place, or the name of who did
function placeLine(win, at) {
  if (!win) {
    return 'Match over';
  }
  if (G.mode == 'horror') {
    return G.rules.results?.won ? 'You won' : 'Game over';
  }
  if (win.id == G.me) {
    return 'You won';
  }
  if (G.mode == 'duel' && at >= 0) {
    return 'You lost';
  }
  return at > 0 ? nth(at + 1) + ' place' : win.name + ' won';
}
