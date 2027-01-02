// Ranks on screen: the badge, the Rank page, the panel on the results, and what a match tells js/ranks.js.
import { pic } from './locker.ts';
import * as road from './road.ts';
import { turning, stopGuns, drawGuns } from './turning.ts';
import * as ranks from './ranks.ts';
import * as trophies from './trophies.ts';
import { themeOf } from './season.ts';
import * as stats from './stats.ts';
import { calm } from './comfort.ts';
import { PRESTIGE, ROMAN, MOST } from './prestige.ts';
import { strokes } from './numeral.ts';
import * as ps from './prestigeui.ts';
const { RANKS, SKINS, rankOf } = ranks;
import type { Tally } from './types/shop.ts';

const LATE = 40,
  LEAVE = 60,
  WAIT = 0.5,
  COUNT = 1.2;
let G, page, sw;
const data = () => G.save.data;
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
const num = (n) => Math.round(n).toLocaleString('en-US');

// ---------- the badge: a knuckle fist that gets richer with every rank ----------
const INK = '#1c1230';
const CROWN = 'M15 17V6l5 4 4-7 4 7 5-4v11z',
  WINGS = 'M11 17 1 12l3 9-3 4 4 3-1 6 9-3zM37 17l10-5-3 9 3 4-4 3 1 6-9-3z';
const STAR = Array.from({ length: 20 }, (_, i) => {
  const r = i % 2 ? 18 : 24,
    a = (i * Math.PI) / 10;
  return `${(24 + Math.sin(a) * r).toFixed(1)} ${(24 - Math.cos(a) * r).toFixed(1)}`;
}).join(' ');
// ---------- the frame of a prestige: richer in three stages, everything at X ----------
const points = (n, out, inner, turn = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : out,
      a = (i / n + turn) * Math.PI;
    return `${(24 + Math.sin(a) * r).toFixed(1)} ${(26 - Math.cos(a) * r).toFixed(1)}`;
  }).join(' ');
const BURST = points(18, 25, 19),
  SPIKES = points(8, 25.5, 15, 0.125);
const FEATHERS =
  'M10 15-.5 9 2 17-1 20 2.500 24-.5 29 4 31.500 3 38 13 34zM38 15l10.500-6L46 17l3 3-3.500 4 3 5-4.500 2.500 1 6.500-10-4z';
const gem = (x, y, c, r = 3) =>
  `<path d="M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="${c}" stroke-width="1.100"/>`;
function frame(pr) {
  const [a, b, d] = PRESTIGE[pr].c,
    gold = '#ffcb1f',
    stage = pr == MOST ? 4 : Math.ceil(pr / 3);
  let s = '';
  if (stage == 4) {
    s += `<polygon points="${BURST}" fill="${gold}"/><path d="${FEATHERS}" fill="#fff6d6"/>`;
  }
  if (stage == 3) {
    s += `<polygon points="${SPIKES}" fill="${a}"/>`;
  }
  if (stage == 2 || stage == 3) {
    s += `<path d="${WINGS}" fill="${stage == 3 ? b : a}" transform="translate(24 26) scale(1.04) translate(-24 -22)"/>`;
  }
  s += `<path d="M13 7H35L44 17V35L24 48.500 4 35V17z" fill="${pr == MOST || pr == 8 ? b : a}"/>`;
  s += `<path d="M15 10.500H33L40.500 19V33L24 44.500 7.500 33V19z" fill="${d}"/><path d="M16 12.500H32L38.500 20V32L24 42 9.500 32V20z" fill="none" stroke="${pr == MOST ? gold : b}" stroke-width="1.300"/>`;
  // one, two or three gems in each stage
  const n = pr == MOST ? 3 : ((pr - 1) % 3) + 1,
    light = stage > 1 ? '#fff' : a,
    jewel = pr == MOST ? gold : light;
  if (n > 1) {
    s += gem(5, 26, jewel) + gem(43, 26, jewel);
  }
  if (n != 2) {
    s += gem(24, 45.5, jewel, 3.5);
  }
  return s;
}
// the numeral on a small plate at the top
function plate(pr) {
  const [a] = PRESTIGE[pr].c,
    { d, w } = strokes(pr),
    half = w / 2 + 5;
  return (
    `<path d="M${24 - half} -.200H${24 + half}L${27 + half} 6.800 ${24 + half} 13.800H${24 - half}L${21 - half} 6.800z" fill="${INK}" stroke="${pr == MOST ? '#ffcb1f' : a}" stroke-width="1.500"/>` +
    `<path d="${d}" transform="translate(${24 - w / 2} 3.100) scale(1 .74)" fill="none" stroke="#fff" stroke-width="2.100" stroke-linecap="round"/>`
  );
}
export const rankLabel = (i, step = 0, pr = 0) =>
  (pr ? `Prestige ${ROMAN[pr]}, ` : '') + RANKS[i].name + (step ? ' ' + ['I', 'II', 'III'][step - 1] : '');
export function badge(i, step = 0, pr = 0) {
  pr = Math.max(0, Math.min(MOST, pr | 0));
  const { c, dark } = RANKS[i],
    gold = i == 7 ? '#ffcb1f' : c;
  let s = '';
  if (i >= 6) {
    s += `<polygon points="${STAR}" fill="${gold}"/>`;
  }
  if (i >= 4) {
    s += `<path d="${WINGS}" fill="${c}"/>`;
  }
  s += i
    ? `<path d="M24 5 41 12v17L24 45 7 29V12z" fill="${dark}"/>`
    : `<circle cx="24" cy="25" r="19" fill="${dark}"/>`;
  // four knuckles, the hand and the thumb across it
  s += [0, 1, 2, 3]
    .map(
      (k) =>
        `<rect x="${13 + k * 5.5}" y="${k == 1 || k == 2 ? 16 : 18}" width="5.5" height="12" rx="2.7" fill="${c}"/>`,
    )
    .join('');
  s += `<rect x="13" y="23" width="22" height="13" rx="5" fill="${c}"/><rect x="11" y="27.500" width="17" height="5.500" rx="2.700" fill="${c}"/>`;
  if (i >= 2) {
    s += `<rect x="17" y="35" width="14" height="5" rx="1.500" fill="${i >= 3 ? gold : '#fff'}"/>`;
  }
  if (i >= 3) {
    s += `<path d="${CROWN}" fill="#ffcb1f"${i == 7 ? ' transform="translate(-7.2 -3) scale(1.3)"' : ''}/>`;
  }
  if (i >= 5) {
    s += '<path d="M31 27.500 35 31.500 31 35.500 27 31.500z" fill="#fff"/>';
  }
  if (pr) {
    s = frame(pr) + `<g transform="translate(24 27.500) scale(.66) translate(-24 -25)">${s}</g>`;
  }
  if (step) {
    const w = step * 5 + 3,
      x = 24 - w / 2;
    s += `<rect x="${x - 1}" y="36" width="${w + 2}" height="12" rx="3" fill="${INK}"/><path d="${Array.from({ length: step }, (_, k) => `M${x + 4 + k * 5} 39v6`).join('')}M${x + 2} 39h${w - 4}M${x + 2} 45h${w - 4}" fill="none" stroke="#fff" stroke-width="1.800"/>`;
  }
  if (pr) {
    s += plate(pr);
  }
  return `<svg class="bdg" viewBox="-1 -1 50 50" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round" role="img" aria-label="${rankLabel(i, step, pr)}">${s}</svg>`;
}
const svg = (html, c?) => {
  const e = el('span', c);
  e.innerHTML = html;
  return e;
};

// ---------- who has which rank ----------
export const mine = () => {
  const r = rankOf(data().rank?.pts),
    pr = data().rank?.pr | 0;
  return { ...r, pr, label: (pr ? `Prestige ${ROMAN[pr]}, ` : '') + r.label };
};
const level = () => G.net?.level || data().set.bots;
export const rankIx = (p) => {
  if (p.id == G.me) {
    return mine().i;
  }
  return p.bot ? ranks.botRank(p.name, level()) : p.rank | 0;
};
export const prIx = (p) => {
  if (p.id == G.me) {
    return data().rank.pr | 0;
  }
  return p.bot ? ranks.botPr(p.name, level()) : p.pr | 0;
};
export function chip(b) {
  const r = mine();
  b.innerHTML = badge(r.i, r.step, r.pr);
  b.append(el('span', '', r.name));
  b.setAttribute('aria-label', 'Rank: ' + r.label);
}

// ---------- what counts ----------
const LEVELS = [
  ['easy', 'Easy bots'],
  ['medium', 'Medium bots'],
  ['hard', 'Hard bots'],
  ['', 'Real players'],
];
let versus = null,
  told = false;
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
    for (const b of pick.children) {
      b.setAttribute('aria-pressed', b.dataset.v == versus);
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
              el('span', '', t),
              el('b', typeof n === 'number' && n < 0 ? 'less' : '', typeof n === 'number' ? signed(n) : n),
            );
            return li;
          }),
        );
        c.append(el('h4', '', name), l);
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
    box.hidden = !told;
    ask.setAttribute('aria-expanded', told);
  };
  ask.onclick = () => {
    told = !told;
    show();
    if (told) {
      box.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' });
    }
  };
  show();
  all.append(ask, box);
  draw();
  return all;
}

// ---------- the Rank page ----------
let part = 'rank';
const skinPic = (i) => pic(`gun:${data().load[0]}:${i}`, 116, 1);
export function screen() {
  for (const b of sw.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', b.dataset.v == part);
  }
  sw.classList.toggle('pr-ready', ranks.canPrestige(data()));
  page.classList.toggle('pr-on', part == 'prestige');
  if (part == 'prestige') {
    stopGuns();
    page.querySelector('.scroll').replaceChildren(sw, ...ps.page());
    return;
  }
  if (part == 'stats') {
    stopGuns();
    page.querySelector('.scroll').replaceChildren(sw, ...stats.page());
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
  info.append(top, bar, el('p', '', r.next ? `${r.next.need} more for ${r.next.label}` : 'Highest rank there is'));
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
  page
    .querySelector('.scroll')
    .replaceChildren(
      sw,
      you,
      ladder,
      ...(past.children.length ? [past] : []),
      ...(runs.children.length ? [runs] : []),
      counts(),
    );
}

// from anywhere: the Rank page at Prestige
export function openPrestige() {
  part = 'prestige';
  if (G.screen == 'rank') {
    screen();
  } else {
    G.setScreen('rank');
  }
  page.querySelector('.scroll').scrollTop = 0;
}

// ---------- the panel on the results ----------
const STREAK_WORDS = { win: 'wins in a row', ko: 'knockouts in one life' };
// report: what the last match changed. show: where it is on its way up or down
let report = null,
  show = null;
export function panel(box) {
  // only what changed
  box.hidden = !report || (report.from == report.pts && report.up == null && !report.streaks.length);
  box.parentElement.classList.toggle('ranked', !box.hidden);
  show = null;
  if (box.hidden) {
    return;
  }
  const head = el('div', 'rkhead'),
    info = el('div'),
    face = el('span', 'face'),
    label = el('b'),
    bar = el('span', 'bar'),
    fill = el('i'),
    list = el('ul');
  bar.append(fill);
  info.append(label, bar);
  const d = report.pts - report.from;
  head.append(face, info, el('b', d < 0 ? 'rk-d less' : 'rk-d', (d < 0 ? '' : '+') + d));
  const line = (name, n?) => {
    const li = el('li');
    li.append(el('span', '', name));
    if (n != null) {
      li.append(el('b', n < 0 ? 'less' : '', (n < 0 ? '' : '+') + n));
    }
    return li;
  };
  list.append(
    ...report.lines.map(([name, n]) => line(name, n)),
    ...report.streaks.map((s) => {
      const li = line(`New best: ${s.n} ${STREAK_WORDS[s.k] || 'days in a row'}`);
      li.className = 'best';
      return li;
    }),
  );
  box.replaceChildren(head, list);
  // Kong reached and another prestige to be had: said once, when it happens
  if (report.up == ranks.KONG && ranks.canPrestige(data())) {
    const row = el('div', 'pr-tell'),
      go = el('button', 'btn yel', 'Prestige');
    go.type = 'button';
    go.dataset.snd = 'open';
    go.onclick = openPrestige;
    row.append(el('span', '', 'You can prestige now'), go);
    box.insertBefore(row, list);
  }
  show = { box, face, label, fill, t: report.seen || calm ? WAIT + COUNT : 0, shown: -1, heard: 0, up: report.seen };
  report.seen = true;
  count(0);
}
// straight to the new points
export function rush() {
  if (show) {
    show.t = Math.max(show.t, WAIT + COUNT);
    count(0);
  }
}
// the most kills in one life, in this match
export const lifeBest = () => m.ko | 0;
function count(raw) {
  const q = show,
    { from, pts } = report;
  q.t = Math.min(q.t + raw, WAIT + COUNT + 2);
  const k = Math.max(0, Math.min(1, (q.t - WAIT) / COUNT)),
    n = Math.round(from + (pts - from) * (1 - (1 - k) ** 2));
  if (n == q.shown) {
    return;
  }
  const r = rankOf(n);
  if (q.shown >= 0 && performance.now() - q.heard > 70) {
    q.heard = performance.now();
    G.audio?.play?.('tap', { own: 1, pitch: 1 + k });
  }
  q.shown = n;
  if (q.at !== r.label) {
    q.at = r.label;
    q.face.innerHTML = badge(r.i, r.step, data().rank.pr);
    q.label.textContent = r.label;
  }
  q.fill.style.transform = `translateX(${(r.into - 1) * 100}%)`;
  if (report.up != null && r.i >= report.up && !q.party) {
    celebrate(q);
  }
}
function celebrate(q) {
  q.party = true;
  q.box.classList.add('ranup');
  q.label.textContent = 'New rank: ' + RANKS[report.up].name;
  if (q.up || calm) {
    return;
  }
  G.audio?.play?.('levelup', { own: 1 });
  G.audio?.play?.('crown', { own: 1 });
  for (const x of [-6, 0, 6]) {
    G.fx?.confetti?.(G.V(x, 60, 1));
  }
}
// whatever opens waits until the new points have landed
export const busy = () => G.screen == 'results' && !!show && show.t < WAIT + COUNT + (report.up != null ? 1.2 : 0);
export function update(raw) {
  ps.update(raw);
  if (G.screen == 'rank' || G.screen == 'prestige') {
    drawGuns(raw);
  } else {
    stopGuns();
  }
  if (G.screen == 'results' && show && !G.rsHold) {
    count(raw);
  }
}

// ---------- what a match tells ----------
let m: Tally = { done: true };
function pay(result) {
  m.done = true;
  report = ranks.after(data(), { ...result, people: m.people, level: m.level, ko: m.ko, koWas: m.koWas });
  if (!report) {
    return;
  }
  G.save.write();
  // a new rank skin also gets the big picture
  const i = report.skin;
  if (i != null) {
    road.fresh.push({ id: 'skin:' + i, kind: 'skin', key: String(i), name: road.skinName(i) });
  }
}
const players = () => [...G.players.values()].filter((p) => !p.dummy);
function started() {
  report = show = null;
  fresh = [];
  // the easiest the bots were counts
  m = {
    done: G.mode == 'practice' || G.mode == 'den',
    level: data().set.bots,
    people: players().some((p) => !p.bot && p.id != G.me),
    ko: 0,
    koWas: data().runs.koBest,
    told: false,
    rounds: 0,
    wins: 0,
    round: 0,
    beast: false,
  };
  ranks.down(data());
}
const survived = () => m.wins > 0 && m.wins * 2 >= m.rounds;
const EASE = ['easy', 'medium', 'hard'];
function over() {
  const res = G.rules.results;
  if (m.done || !res || G.phase != 'results' || !res.ranks.some((r) => r.id == G.me)) {
    return;
  }
  const mode = G.mode,
    D = G.rules.duel;
  const t = G.rules.take.t,
    off = () => {
      m.done = true;
    };
  if (G.cup?.on) {
    ranks.today(data());
    G.save.write();
    return off();
  }
  // a mode without rank points
  if (G.variant || mode == 'zombie') {
    ranks.today(data());
    G.save.write();
    return off();
  }
  // somebody who came for the last seconds did not play it, and a rival who left before one round was done gave no fight
  if ((mode != 'duel' && t <= LATE) || (mode == 'horror' && !m.rounds)) {
    return off();
  }
  if (mode == 'duel' && D?.left && !Object.values<number>(D.wins).some((n) => n > 0)) {
    return off();
  }
  // others count as people when they play, not when they only stand there
  if (mode == 'match') {
    m.people &&= res.ranks.some((r) => r.id != G.me && !r.bot && r.score > 0);
  }
  if (EASE.indexOf(data().set.bots) < EASE.indexOf(m.level)) {
    m.level = data().set.bots;
  }
  if (mode == 'horror') {
    horrorWin();
  }
  pay({
    mode,
    place: res.place,
    of: res.ranks.length,
    won: mode == 'horror' ? survived() : res.won,
    draw: mode == 'duel' && res.winner == null,
    late: G.time - t > LEAVE,
    short: G.goal < 150,
  });
}
// leaving now is a last place or a lost 1v1. The first minute is free, and Horror has nothing to lose
export const costly = () =>
  !m.done &&
  !G.watch?.viewer &&
  !G.cup?.on &&
  ['match', 'duel'].includes(G.mode) &&
  !G.variant &&
  G.phase == 'play' &&
  !G.net?.waiting &&
  G.rules.take.t > LEAVE;
// I pressed Leave. A line that broke or a host that left never comes here
export function quit() {
  if (!costly()) {
    return;
  }
  const n = Math.max(2, players().length);
  pay({ mode: G.mode, place: n, of: n, left: true, short: G.goal < 150 });
}
// closing or loading the page again is leaving too: noted now, paid at the next start
function closing() {
  if (!costly()) {
    return;
  }
  const n = Math.max(2, players().length);
  data().owes = { mode: G.mode, place: n, of: n, left: true, short: G.goal < 150, level: m.level, people: m.people };
  G.save.write();
}
function settle() {
  const o = data().owes;
  if (!o) {
    return;
  }
  delete data().owes;
  // a 1v1 page that was loaded again goes back to its seat
  let seat = null;
  try {
    seat = sessionStorage.getItem('kb.seat');
  } catch {}
  if (!seat) {
    ranks.after(data(), { ...o, ko: 0, koWas: 0 });
  }
  G.save.write();
}
function splat({ id, by }) {
  if (G.phase != 'play' || (G.mode != 'match' && G.mode != 'duel')) {
    return;
  }
  if (id == G.me) {
    ranks.down(data());
    m.told = false;
    return;
  }
  if (by != G.me || G.players.get(id)?.dummy) {
    return;
  }
  const beat = ranks.knock(data()),
    n = data().runs.ko;
  m.ko = Math.max(m.ko, n);
  if (!beat) {
    return;
  }
  G.save.write();
  if (m.told || n < 2) {
    return;
  }
  m.told = true;
  G.ui?.banner?.('New best', n + ' kills in one life');
}
// Horror is won when at least half of my rounds went my way
function round({ n, win }) {
  const s = G.horror?.s;
  if (
    G.mode != 'horror' ||
    !s ||
    s.phase != 'end' ||
    s.n != n ||
    m.round == n ||
    win == 'left' ||
    !s.ids.includes(G.me)
  ) {
    return;
  }
  m.round = n;
  m.rounds++;
  if (s.monster == G.me && win == 'monster') {
    m.beast = true;
  }
  if (
    s.monster == G.me
      ? win == 'monster'
      : s.out?.[G.me] != null || (G.horror.role(G.me) == 'runner' && win != 'monster')
  ) {
    m.wins++;
  }
}

// ---------- what only Zombies and Horror give, see js/trophies.js ----------
// came for the very end of a run: that one did not escape it
const LAST_MOMENT = 60;
let fresh = [];
// what this game just opened, for the results
export const justWon = () => fresh;
function tally(keys, game) {
  const got = trophies.count(data(), keys, game);
  fresh.push(...got);
  if (keys.length) {
    G.save.write();
  }
}
// the host says who got away, and that cannot be taken back: counted there and then, whoever leaves after it keeps it
function escaped({ ids }) {
  if (G.mode != 'zombie' || m.done || G.watch?.viewer || !ids.includes(G.me) || G.rules.take.t <= LAST_MOMENT) {
    return;
  }
  tally(
    ['esc', ...(level() == 'hard' ? ['escHard'] : []), ...(G.zombies.hardcore ? ['escCore'] : [])],
    'z' + G.escape.seed,
  );
}
// at the end of a Horror game, for whoever was there for half of its rounds or more
function horrorWin() {
  const s = G.horror?.s;
  if (!s || m.rounds * 2 < s.n) {
    return;
  }
  const won = survived() ? ['hor', ...(level() == 'hard' ? ['horHard'] : [])] : [];
  tally([...won, ...(m.beast ? ['horBeast'] : [])], 'h' + s.seed);
}

export function init(g, menu) {
  G = g;
  G.horrorWon = survived;
  page = el('section', 'screen career');
  page.dataset.s = 'rank';
  page.hidden = true;
  page.innerHTML =
    '<header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Rank</h2></header><div class="scroll"></div>';
  menu.append(page);
  // the header of this page goes when the bar moves in, so the switch is part of what scrolls
  sw = el('div', 'seg st-switch');
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Rank, prestige or stats');
  sw.innerHTML =
    '<div><button type="button" data-v="rank" data-snd="press">Rank</button><button type="button" data-v="prestige" data-snd="press">Prestige</button><button type="button" data-v="stats" data-snd="press">Stats</button></div>';
  for (const b of sw.querySelectorAll('button')) {
    b.onclick = () => {
      part = b.dataset.v;
      screen();
      page.querySelector('.scroll').scrollTop = 0;
      b.focus({ preventScroll: true });
    };
  }
  stats.init();
  ps.init(g, menu, { badge, open: openPrestige, redraw: screen });
  settle();
  addEventListener('pagehide', closing);
  // it was only put aside and came back
  addEventListener('pageshow', (e) => {
    if (e.persisted && data().owes) {
      delete data().owes;
      G.save.write();
    }
  });
  G.on('started', started);
  G.on('over', over);
  G.on('die', splat);
  G.on('hend', round);
  G.on('zescaped', escaped);
  // a new round of a 1v1 is a new life
  G.on('spawn', ({ id }) => {
    if (id == G.me && G.mode == 'duel') {
      ranks.down(data());
      m.told = false;
    }
  });
  G.on('join', ({ id }) => {
    if (G.players.get(id)?.bot === false && id != G.me) {
      m.people = true;
    }
  });
}
