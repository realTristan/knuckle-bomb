// The small leaderboard at the top left and the full list on Tab, during a match.

import * as career from '../career.ts';
import { $, B, C, H, T, el, ico, nick, tint } from './dom.ts';
import { G, me } from './ctx.ts';
import { E } from './build.ts';
import { UI } from './state.ts';

let lbShow = 0;
// what has not changed for a while is dimmed, and lit again when it does
export const still = (e, sig, keep?) => {
  const now = performance.now();
  if (e._sig !== sig || keep) {
    e._sig = sig;
    e._since = now;
  }
  C(e, 'rest', now - e._since > 3000);
};
const live = () =>
  G.rules?.ranks?.() || [...G.players.values()].filter((p) => !p.dummy).sort((a, b) => b.score - a.score);
export function board() {
  const l = live().filter((p) => !p.dummy),
    at = l.indexOf(me);
  for (let i = 0; i < 5; i++) {
    const r = E.rows[i],
      n = i == 4 && at > 4 ? at : i,
      p = l[n];
    H(r.li, !p || l.length < 2);
    if (!p) {
      continue;
    }
    T(r.r, String(n + 1));
    T(r.n, p == me ? 'You' : p.name);
    T(r.s, String(Math.floor(p.score)));
    H(r.c, !p.crown);
    C(r.li, 'me', p == me);
    C(r.li, 'gold', p.golden);
    nick(r.n, p, p == me ? '#fff' : tint(p));
    const side = G.variants?.sides ? G.variants.team(p) : -1,
      edge = side >= 0 ? G.variants.TEAMC[side] : '';
    if (r._edge !== edge) {
      r._edge = edge;
      r.li.style.boxShadow = edge && `inset 5px 0 0 ${edge}`;
    }
    C(r.li, 'fg-grudge', G.rules?.marked?.(p.id));
  }
  H(E.lb, l.length < 2 || G.mode == 'practice' || G.mode == 'horror' || (!G.variants.normal && G.variants.id != 'team'));
  // it shows itself when the lead or my place changes, then gets out of the way. Tab has all of it
  const places = l[0]?.id + ' ' + at,
    now = performance.now();
  if (places !== UI.lbSig) {
    UI.lbSig = places;
    lbShow = now + 5000;
  }
  C(E.lb, 'quiet', me.alive && now > lbShow);
  const top = l[0] == me ? null : l[0];
  T(E.my, String(Math.floor(me.score)));
  T(E.hi, top ? String(Math.floor(top.score)) : '');
  H(E.lead, !top || G.mode != 'match');
  B(E.myb, me.score / G.goal);
  B(E.hib, top ? top.score / G.goal : 0);
  // Tab: everyone
  if (E.tab._h) {
    return;
  }
  T($('h2', E.tab), tabTitle());
  // nobody gathers bananas in Horror or Zombies
  C(E.tab, 'nobananas', G.mode == 'horror' || G.mode == 'zombie');
  const zs = G.mode == 'zombie' && G.zombies?.s?.splats,
    splats = (p) => (zs ? zs[p.id] | 0 : p.splats);
  const sig = l.map((p) => [p.id, p.score | 0, splats(p), p.deaths, p.crown, G.rules?.marked?.(p.id)]).join();
  if (sig == UI.tabSig) {
    return;
  }
  UI.tabSig = sig;
  $('ol', E.tab).replaceChildren(
    ...l.slice(0, 12).map((p, i) => {
      const li = el('li', p == me ? 'me' : ''),
        n = el('span', 'nm');
      const t = el('span', '', p == me ? 'You' : p.name);
      nick(t, p, p == me ? '' : tint(p));
      n.append(el('b', 'rk', i + 1), t);
      t.classList.toggle('fg-grudge', !!G.rules?.marked?.(p.id));
      t.insertAdjacentHTML('beforebegin', career.badge(career.rankIx(p), 0, career.prIx(p)));
      if (p.crown) {
        n.insertAdjacentHTML('beforeend', ico('crown'));
      }
      li.append(n, el('b', '', splats(p)), el('b', '', p.deaths), el('b', 'sc', Math.floor(p.score)));
      return li;
    }),
  );
}

// the heading of the Tab list
function tabTitle() {
  const plain = { zombie: 'Zombies', horror: 'Horror', practice: 'Practice' }[G.mode];
  if (plain) {
    return plain;
  }
  return G.variant ? G.variants.name : 'First to ' + G.goal;
}
