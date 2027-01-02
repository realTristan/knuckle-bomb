// The season on screen: the row of its rewards over the reward road, and its flag and falling things on the home page.
//
// Called by: ui.ts (home) and rewards/page.ts (row). Own screen only, writes only the chosen tag, title or outfit.
import { pic, BANANA, TICK, LOCK } from './locker.ts';
import { paint } from './names.ts';
import * as road from './road.ts';
import * as season from './season.ts';
import { calm } from './comfort.ts';

const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
const svg = (t, html, c?) => {
  const e = el(t, c);
  e.innerHTML = html;
  return e;
};
// one drawn shape for each theme: snowflake, flower, drop, sun, bat, leaf
const MARK = [
  'M10.500 2h3v5l3-2 1.500 2.500-3 2 5 1v3l-5 1 3 2-1.500 2.500-3-2v5h-3v-5l-3 2L6 16.500l3-2-5-1v-3l5-1-3-2L7.500 5l3 2z',
  'M12 2c3 0 4 3 3 5 3-1 6 1 6 4s-3 4-5 3c2 3 1 7-2 7-1 0-2-1-2-3 0 2-1 3-2 3-3 0-4-4-2-7-2 1-5 0-5-3s3-5 6-4c-1-2 0-5 3-5z',
  'M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z',
  'M12 1l3 5 6-1-2 6 4 4-6 2-1 6-4-4-4 4-1-6-6-2 4-4-2-6 6 1z',
  'M12 8l2-3v4c3 0 7-2 10 2-3-1-4 1-4 4-2-2-3-1-4 1-1-2-3-2-4 1-1-3-3-3-4-1-1-2-2-3-4-1 0-3-1-5-4-4 3-4 7-2 10-2V5z',
  'M21 3C9 3 3 9 4 17l-2 4 2 1 3-4c9 2 15-5 14-15z',
];
const mark = (i, c) =>
  `<svg viewBox="-1 -1 26 26" fill="${c}" stroke="#1c1230" stroke-width="1.800" stroke-linejoin="round" aria-hidden="true"><path d="${MARK[i % MARK.length]}"/></svg>`;
const RIBBON =
  '<svg viewBox="0 0 120 34" preserveAspectRatio="none" stroke="#1c1230" stroke-width="2.200" stroke-linejoin="round" aria-hidden="true"><path d="M2 9h14v22H2l6-11zM118 9h-14v22h14l-6-11z" fill="var(--gl-d)"/><path d="M10 3h100v24H10z" fill="var(--gl-c)"/></svg>';
const num = (n) => n.toLocaleString('en-US');

// ---------- the home page ----------
let flag = null,
  flagIx = -1;
/** The flag and falling things on the home page. */
export function home(G) {
  const page = document.querySelector<HTMLElement>('#menu .home'),
    ix = season.seasonIx(),
    t = season.themeOf(ix),
    i = ix % season.THEMES.length;
  if (!flag) {
    flag = el('button', 'gl-flag');
    flag.type = 'button';
    flag.dataset.snd = 'open';
    flag.onclick = () => G.rewards.open();
    page.querySelector('.corner .next').before(flag);
    page.prepend(el('div', 'gl-fall'));
  }
  flag.setAttribute('aria-label', `Season: ${t.name}, ${season.daysLeft()} days left`);
  flag.replaceChildren(
    svg('span', mark(i, t.c), 'gl-mark'),
    el('b', '', t.name),
    el('small', '', `${season.daysLeft()} ${season.daysLeft() == 1 ? 'day' : 'days'}`),
  );
  page.style.setProperty('--gl-c', t.c);
  page.style.setProperty('--gl-d', t.dark);
  if (ix == flagIx) {
    return;
  }
  flagIx = ix;
  page.querySelector('.gl-fall').replaceChildren(
    ...Array.from({ length: 9 }, (_, k) => {
      const s = svg('i', mark(i, k % 3 ? t.c : '#fff6e6'));
      s.style.cssText = `left:${(k * 11.3 + 4) % 96}%;width:${14 + ((k * 7) % 14)}px;animation-duration:${11 + ((k * 5) % 9)}s;animation-delay:${-k * 2.7}s`;
      return s;
    }),
  );
}

// ---------- the row over the reward road ----------
function art(r, G) {
  if (r.kind == 'avatar') {
    return pic(`fit:${r.key}:${G.save.data.char}`, 116, 1);
  }
  if (r.kind == 'title') {
    const e = svg('span', RIBBON, 'gl-art gl-title');
    e.append(el('b', '', r.name));
    return e;
  }
  const e = el('span', 'gl-art'),
    t = el('b', '', G.save.data.name || 'Monke');
  paint(t, { tag: r.key });
  e.append(t);
  return e;
}
const SLOT = { avatar: 'fit', tag: 'tag', title: 'title' },
  KIND = { avatar: 'Fur', tag: 'Name style', title: 'Title' };
/** The season rewards over the reward road, drawn again each time. */
export function row(box, G) {
  const ix = season.seasonIx(),
    t = season.themeOf(ix),
    d = G.save.data,
    got = season.gotNow(d),
    list = road.seasonRewards(ix),
    next = list.find((r) => !road.owns(r.kind, r.key));
  box.style.setProperty('--gl-c', t.c);
  box.style.setProperty('--gl-d', t.dark);
  const head = el('div', 'gl-shead'),
    ol = el('ol');
  head.append(
    svg('span', mark(ix % season.THEMES.length, t.c), 'gl-mark'),
    el('b', '', t.name),
    el('small', '', `${season.daysLeft()} ${season.daysLeft() == 1 ? 'day' : 'days'} left`),
    svg('span', next ? `${BANANA}${num(got)} / ${num(next.at)}` : TICK + 'All yours', 'gl-got'),
  );
  ol.append(
    ...list.map((r, i) => {
      const li = el('li'),
        b = el('button'),
        yours = road.owns(r.kind, r.key),
        slot = SLOT[r.kind],
        on = yours && d[slot] == r.key;
      li.style.setProperty('--gl-i', i);
      b.type = 'button';
      const ahead = r == next ? 'soon' : 'shut';
      b.className = (yours ? 'yours' : ahead) + (on ? ' on' : '');
      b.dataset.snd = yours ? 'equip' : 'error';
      b.title = `${KIND[r.kind]}: ${r.name}` + (yours ? '' : `, ${num(Math.max(0, r.at - got))} more season bananas`);
      const have = on ? 'in use' : 'yours';
      b.setAttribute('aria-label', `${KIND[r.kind]} ${r.name}, ${yours ? have : num(r.at) + ' season bananas'}`);
      const tick = on ? TICK : '',
        wear = on ? 'Wearing' : 'Wear';
      const foot = svg('span', yours ? tick : LOCK, 'gl-at');
      foot.append(yours ? wear : num(r.at));
      b.append(art(r, G), ...(r.kind == 'title' ? [] : [el('em', '', r.name)]), foot);
      if (r == next) {
        const f = el('i', 'gl-prog');
        f.style.width = Math.min(100, (got / r.at) * 100) + '%';
        b.append(f);
      }
      b.onclick = () => {
        // not there yet: a shake of the head
        if (!yours) {
          return void (
            calm ||
            b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 220)
          );
        }
        d[slot] = r.key;
        G.save.write();
        G.locker?.wear?.(false);
        const at = ol.parentElement.scrollLeft,
          x = ol.scrollLeft;
        row(box, G);
        box.querySelector('ol').scrollLeft = x;
        box.scrollLeft = at;
        box.querySelectorAll('button')[i]?.focus({ preventScroll: true });
      };
      li.append(b);
      return li;
    }),
  );
  box.replaceChildren(head, ol);
  if (next) {
    requestAnimationFrame(() => {
      const li = ol.children[list.indexOf(next)];
      if (li) {
        ol.scrollLeft = li.offsetLeft - ol.clientWidth / 2;
      }
    });
  }
}
