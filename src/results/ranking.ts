// The list of everybody on the results, with their numbers.

import * as stats from '../stats.ts';
import * as career from '../career.ts';
import { el, num, $ } from '../ui/dom.ts';
import { icon } from '../icons.ts';
import { BANANA } from '../locker.ts';
import { G, root, ui } from './ctx.ts';
import { RS } from './state.ts';

// ---------- the ranking ----------
// my own row opens into the rest of my numbers
function numbers(p) {
  const r = G.rules.results,
    l = [],
    live = G.players.get(p.id);
  if (G.mode == 'zombie') {
    const [best, hard] = stats.bests();
    l.push(['Deaths', live?.deaths ?? p.deaths], ['Best wave', best]);
    if (hard) {
      l.push(['Hardcore best', hard]);
    }
  } else {
    l.push(['Kills', p.splats ?? live?.splats ?? 0], ['Deaths', p.deaths ?? live?.deaths ?? 0]);
    if (career.lifeBest()) {
      l.push(['Best streak', career.lifeBest()]);
    }
    if (p.dmg != null && G.mode == 'duel') {
      l.push(['Damage', p.dmg]);
    }
  }
  const t = r?.take;
  if (t?.parts?.length) {
    l.push(['Collected', t.got], ...t.parts);
  }
  return l;
}
function own(li, p) {
  const b = el('button', 'rs-more'),
    box = el('li', 'rs-nums'),
    dl = el('dl');
  b.type = 'button';
  b.dataset.snd = 'press';
  b.dataset.tip = 'My numbers';
  b.innerHTML = icon('next', 'ico');
  b.setAttribute('aria-label', 'My numbers');
  b.setAttribute('aria-expanded', 'false');
  box.hidden = true;
  box.append(dl);
  const flip = () => {
    box.hidden = !box.hidden;
    b.setAttribute('aria-expanded', !box.hidden);
    if (box.hidden) {
      return;
    }
    dl.replaceChildren(...numbers(p).flatMap(([name, n]) => [el('dt', '', name), el('dd', '', num(n))]));
    box.scrollIntoView({ block: 'nearest' });
  };
  b.onclick = flip;
  li.onclick = (e) => {
    if (!e.target.closest('button')) {
      G.audio?.ui?.('press');
      flip();
    }
  };
  li.append(b);
  return box;
}
function rankRow(p, i) {
  const li = el('li', p.id == G.me ? 'me' : ''),
    n = el('span', 'nm', p.id == G.me ? 'You' : p.name),
    c = el('span', 'cr');
  ui.nick(n, p, p.id == G.me ? '' : ui.tint(p));
  if (!i) {
    c.innerHTML = icon('crown', 'ico');
  }
  const q = G.players.get(p.id),
    r = el('span', 'nr');
  if (q) {
    r.innerHTML = career.badge(career.rankIx(q), 0, career.prIx(q));
  }
  r.append(n);
  const sc = el('b', 'sc', num(p.score));
  li.append(el('b', 'rk', i + 1), r, c, sc);
  if (p.dmg != null) {
    li.append(el('b', 'dm', num(p.dmg)));
  }
  if (ui.reals().some((q) => q.id == p.id)) {
    li.append(ui.banButton(p));
  }
  return li;
}
export function ranking(duel, rounds) {
  const zombie = G.mode == 'zombie',
    at = RS.rows.findIndex((p) => p.id == G.me),
    reals = ui.reals();
  const show = RS.rows.map((p, i) => [p, i]).filter(([p, i]) => i < 5 || i == at || reals.some((q) => q.id == p.id));
  if (!reals.length && show.length > 5) {
    show.splice(4, 1);
  }
  const list = $('.ranks', root),
    lbn = $('.lbn', root);
  root.classList.toggle('two', !!(duel || rounds));
  root.classList.toggle('rs-nanas', !(zombie || duel || rounds));
  list.classList.toggle('soc', !!reals.length);
  if (duel || rounds) {
    lbn.replaceChildren(el('span', '', 'Rounds'), el('span', '', duel ? 'Damage' : 'Bananas'));
  } else if (zombie) {
    lbn.textContent = 'Kills';
  } else {
    lbn.innerHTML = BANANA;
    lbn.setAttribute('aria-label', 'Bananas');
  }
  list.replaceChildren(
    ...show.flatMap(([p, i]) => {
      const li = rankRow(p, i);
      return p.id == G.me ? [li, own(li, p)] : [li];
    }),
  );
}
