// The Rank screen (`rank`): the ladder, what counts for points, streaks and past seasons. Read src/career.ts first.
// The Prestige and Stats parts of the same screen come from prestigeui.ts and stats.ts. It reads the save, writes nothing.
//
// Careful: the ladder has turning gun models (turning.ts). stopGuns() must run before the page is filled with something
// else, or they go on turning on canvases nobody sees.
import { G } from '../core.ts';
import { pic } from '../locker.ts';
import { turning, stopGuns } from '../turning.ts';
import * as ranks from '../ranks.ts';
import { themeOf } from '../season.ts';
import * as stats from '../stats.ts';
import { calm } from '../comfort.ts';
import * as ps from '../prestigeui.ts';
import { el, html, num } from '../locker/dom.ts';
import { badge } from './badge.ts';
import { data, mine } from './who.ts';
const { RANKS, SKINS } = ranks;

/** the screen and its switch (made in career.ts init), and which of the three parts is open */
export const V = { page: null as HTMLElement, sw: null as HTMLElement, part: 'rank' };
const LEVELS = [
  ['easy', 'Easy bots'],
  ['medium', 'Medium bots'],
  ['hard', 'Hard bots'],
  ['', 'Real players'],
];
const svg = html;
// ---------- what counts ----------
let versus = null,
  open = false;
// the table of points waits behind its button
function counts() {
  const all = el('div', 'cwrap'),
    ask = el('button', 'btn white', 'What counts'),
    box = el('div', 'counts'),
    head = el('div', 'chead'),
    pick = el('div', 'seg'),
    cards = el('div', 'ccards');
  const signed = (n) => (n > 0 ? '+' : '') + n;
  const draw = () => {
    const w = ranks.worth(mine().i, versus, !versus);
    for (const b of pick.children as HTMLCollectionOf<HTMLElement>) {
      b.setAttribute('aria-pressed', String(b.dataset.v == versus));
    }
    cards.replaceChildren(
      ...[
        ['Normal match', ...['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'].map((n, i) => [n, w.places[i]])],
        ['1v1', ['Win', w.win], ['Lose', w.loss]],
        ['Horror', ['Win half your rounds', w.horror]],
        ['Wins in a row', ['Each one', 'up to +' + w.row]],
      ].map(([name, ...rows]) => {
        // what changes nothing is not shown
        rows = rows.filter((r) => r[1] !== 0);
        const c = el('div', 'ccard'),
          l = el('ul');
        l.append(
          ...rows.map(([t, n]) => {
            const li = el('li');
            li.append(
              el('span', '', String(t)),
              el('b', typeof n === 'number' && n < 0 ? 'less' : '', typeof n === 'number' ? signed(n) : String(n)),
            );
            return li;
          }),
        );
        c.append(el('h4', '', String(name)), l);
        return c;
      }),
    );
  };
  versus ??= data().set.bots;
  pick.append(
    ...LEVELS.map(([v, name]) => {
      const b = el('button', '', name);
      b.type = 'button';
      b.dataset.v = v;
      b.dataset.snd = 'press';
      b.onclick = () => {
        versus = v;
        draw();
      };
      return b;
    }),
  );
  head.append(pick);
  const leave = el('p', '', 'Leaving after a minute counts as last');
  leave.dataset.tip = 'A new season takes you one rank down';
  box.append(head, cards, leave);
  ask.type = 'button';
  ask.dataset.snd = 'press';
  const show = () => {
    box.hidden = !open;
    ask.setAttribute('aria-expanded', String(open));
  };
  ask.onclick = () => {
    open = !open;
    show();
    if (open) {
      box.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' });
    }
  };
  show();
  all.append(ask, box);
  draw();
  return all;
}

// ---------- the Rank page ----------

const skinPic = (i) => pic(`gun:${data().load[0]}:${i}`, 116, 1);
/** Draw the Rank screen: ranks, prestige or stats, whichever the switch says. */
export function screen() {
  for (const b of V.sw.querySelectorAll<HTMLElement>('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.v == V.part));
  }
  V.sw.classList.toggle('pr-ready', ranks.canPrestige(data()));
  V.page.classList.toggle('pr-on', V.part == 'prestige');
  if (V.part == 'prestige') {
    stopGuns();
    V.page.querySelector('.scroll').replaceChildren(V.sw, ...ps.page());
    return;
  }
  if (V.part == 'stats') {
    stopGuns();
    V.page.querySelector('.scroll').replaceChildren(V.sw, ...stats.page());
    return;
  }
  const d = data(),
    r = mine(),
    best = d.rank.best,
    you = el('div', 'you'),
    info = el('div'),
    ladder = el('ol', 'ladder'),
    runs = el('div', 'myruns');
  let n = 0;
  stopGuns();
  const bar = el('span', 'bar'),
    f = el('i');
  f.style.transform = `translateX(${(r.into - 1) * 100}%)`;
  bar.append(f);
  const top = el('div', 'youtop');
  top.append(el('h3', '', r.label));
  info.append(top, bar, el('p', '', r.next ? `${r.next.need} more points for ${r.next.label}` : 'Highest rank there is'));
  you.dataset.tip = num(r.pts) + ' points';
  you.append(svg(badge(r.i, r.step, r.pr)), info);
  if (ranks.canPrestige(d)) {
    const go = el('button', 'btn yel pr-go', 'Prestige');
    go.type = 'button';
    go.dataset.snd = 'open';
    go.onclick = openPrestige;
    you.append(go);
  }
  ladder.append(
    ...RANKS.map((k, i) => {
      const li = el('li', (i == r.i ? 'at ' : '') + (i <= best ? 'got' : 'shut')),
        skin = i ? SKINS[i] : 0;
      li.append(svg(badge(i), 'face'), el('b', '', k.name));
      if (i && skin != null) {
        li.append(calm ? skinPic(skin) : turning(data().load[0], skin, n++));
      } else if (skin != null) {
        li.append(calm ? skinPic(0) : turning(data().load[0], 0, n++));
      }
      if (skin != null) {
        li.dataset.tip = ranks.skinName(i ? skin : 0);
      }
      return li;
    }),
  );
  const now = {
    win: ['Wins in a row', d.runs.win, d.runs.winBest],
    ko: ['Kills in one life', d.runs.ko, d.runs.koBest],
    day: ['Days in a row', ranks.daysNow(d), d.runs.daysBest],
  };
  runs.append(
    ...Object.values(now)
      .filter((v) => v[2] > 0)
      .map(([name, n, top]) => {
        const t = el('div', 'run'),
          row = el('div');
        for (const [v, w] of [
          [n, 'Now'],
          [top, 'Best'],
        ]) {
          const s = el('span');
          s.append(el('b', '', num(v)), el('small', '', w));
          row.append(s);
        }
        t.append(el('h3', '', name), row);
        return t;
      }),
  );
  // the best rank of every season gone by, newest first
  const past = el('div', 'gl-past');
  past.append(
    ...[...(d.rank.past || [])].reverse().map(([n, i]) => {
      const t = el('div'),
        name = el('small', '', themeOf(n).name);
      t.style.setProperty('--gl-c', themeOf(n).c);
      t.append(svg(badge(i), 'face'), name, el('small', '', String(Math.floor(n / 6))));
      t.title = `${themeOf(n).name} ${Math.floor(n / 6)}: ${RANKS[i].name}`;
      return t;
    }),
  );
  V.page
    .querySelector('.scroll')
    .replaceChildren(
      V.sw,
      you,
      ladder,
      ...(past.children.length ? [past] : []),
      ...(runs.children.length ? [runs] : []),
      counts(),
    );
}

/** From anywhere: the Rank page at Prestige. */
export function openPrestige() {
  V.part = 'prestige';
  if (G.screen == 'rank') {
    screen();
  } else {
    G.setScreen('rank');
  }
  V.page.querySelector('.scroll').scrollTop = 0;
}
