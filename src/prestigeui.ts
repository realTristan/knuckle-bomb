// Prestige on screen: its part of the Rank page, and the show when you do it. src/ranks.ts has the rules
//
// Called by: career/page.ts (page), career.ts (init, update). Owns the `prestige` screen and its show.
// Own screen only, except G.net.ranked() which tells the others my new prestige.
// Careful: a prestige is saved before the show starts, leaving the show loses nothing. gives() finds the pieces by name
// and number in the lists, a piece that is missing shows as empty.
import { FITS } from './core.ts';
import { ALL } from './skins/index.ts';
import { PRESTIGE, MOST, ROMAN } from './prestige.ts';
import * as ranks from './ranks.ts';
import * as road from './road.ts';
import { STYLES, TITLES, paint } from './names.ts';
import { LISTS } from './extras/list.ts';
import { art } from './extras/pics.ts';
import { pic, LOCK, BANANA, TICK } from './locker.ts';
import { turning } from './turning.ts';
import { numeral } from './numeral.ts';
import { sure } from './pop.ts';
import { use } from './rewards.ts';
import { calm } from './comfort.ts';
import type { SkinEntry } from './types/shop.ts';

const PAY = 2000,
  KINDS = { trail: 'Trail', pet: 'Pet', entry: 'Entrance' };
let G,
  own,
  E,
  show = null;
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
const svg = (html, c, t = 'span') => {
  const e = el(t, c);
  e.innerHTML = html;
  return e;
};
const num = (n) => Math.round(n).toLocaleString('en-US');
const theme = (e, n) => {
  PRESTIGE[n].c.forEach((c, i) => e.style.setProperty('--pr' + i, c));
  return e;
};

// everything prestige n gives, found by name and number. -1 while a piece is not there yet
function gives(n) {
  const p = PRESTIGE[n],
    [kind, exName] = p.extra;
  return {
    n,
    p,
    kind,
    exName,
    skin: (ALL as SkinEntry[]).findIndex((s) => s.pres == n),
    fit: FITS.findIndex((f) => f[2].pres == n),
    ex: LISTS[kind].findIndex((e) => e[2] == n),
    title: TITLES.findIndex((t) => t[1] == 'pr' && t[2] == n),
    tag: STYLES.findIndex((s) => s[6] == n),
  };
}
function gun(g, n) {
  if (g.skin < 0) {
    return el('span', 'pic');
  }
  return calm ? pic(`gun:${data().load[0]}:${g.skin}`, 220, 1) : turning(data().load[0], g.skin, n);
}
const outfit = (g) => (g.fit < 0 ? el('span', 'pic') : pic(`fit:${g.fit}:${data().char}`, 232, 1));
const extra = (g) => (g.ex < 0 ? el('span', 'pic') : art(g.kind, g.ex, pic, 232));
// the title under your name, both as this prestige paints them
function titled(g) {
  const e = el('span', 'pr-name'),
    who = el('b', '', data().name || 'You');
  paint(who, { tag: g.tag });
  e.append(who, el('i', 'ttl', g.p.title));
  return e;
}
const coins = (n) => svg(BANANA + `<b>+${num(PAY * n)}</b>`, 'pr-coins');
function thing(kind, picture, name, c = '') {
  const e = el('li', 'pr-thing ' + c),
    box = el('span', 'pr-box');
  box.append(picture);
  e.append(box, el('small', '', kind), el('b', '', name));
  return e;
}
const things = (g) => [
  thing('Weapon skin', gun(g, g.n), g.p.skin, 'wide'),
  thing('Outfit', outfit(g), g.p.fit),
  thing(KINDS[g.kind], extra(g), g.exName),
  thing('Title and name style', titled(g), STYLES[g.tag][0]),
  thing('Bananas', coins(g.n), 'Once'),
];

// ---------- the part of the Rank page ----------
// what can be done now: prestige, how far it still is, or nothing more
function act() {
  const d = data(),
    box = el('div', 'pr-act'),
    pr = d.rank.pr;
  if (pr >= MOST) {
    box.classList.add('maxed');
    box.append(el('b', '', 'Maxed out'), el('p', '', 'All ten. There is nothing above this.'));
  } else if (ranks.canPrestige(d)) {
    const b = el('button', 'btn yel big pr-big', 'Prestige');
    b.type = 'button';
    b.dataset.snd = 'press';
    b.onclick = () => ask(b);
    box.classList.add('ready');
    box.append(b, el('p', '', `Resets: your rank, back to Wood III.`), el('p', '', 'Stays: everything you unlocked.'));
  } else {
    const bar = el('span', 'bar'),
      f = el('i'),
      k = Math.min(1, d.rank.pts / ranks.KONG_AT);
    f.style.transform = `translateX(${(k - 1) * 100}%)`;
    bar.append(f);
    box.append(
      el('b', '', 'Reach Kong to prestige'),
      bar,
      el('p', '', `${num(ranks.KONG_AT - d.rank.pts)} points to go`),
    );
  }
  return box;
}
function hero(n) {
  const pr = data().rank.pr,
    g = gives(n),
    s = theme(el('section', 'pr-hero'), n),
    head = el('div', 'pr-head'),
    words = el('div'),
    list = el('ul', 'pr-things');
  words.append(
    el('small', '', pr >= n ? 'Yours' : 'Next'),
    el('h3', '', 'Prestige ' + ROMAN[n]),
    el('b', '', g.p.name),
  );
  head.append(svg(numeral(n, g.p.c[0]), 'pr-big-num'), words, svg(own.badge(ranks.KONG, 0, n), 'pr-face'));
  list.append(...things(g));
  s.append(head, list, act());
  return s;
}
function card(n) {
  const pr = data().rank.pr,
    g = gives(n),
    ahead = n == pr + 1 ? 'next' : 'locked',
    state = n <= pr ? 'owned' : ahead;
  const li = theme(el('li', 'pr-card ' + state), n),
    head = el('div', 'pr-top'),
    pair = el('div', 'pr-pair');
  head.append(svg(numeral(n, g.p.c[0]), 'pr-big-num'), el('b', '', g.p.name));
  for (const [p, name] of [
    [outfit(g), g.p.fit],
    [extra(g), g.exName],
  ]) {
    const c = el('span', 'pr-box');
    c.append(p);
    c.dataset.tip = name;
    pair.append(c);
  }
  const skin = el('span', 'pr-box pr-gun');
  skin.append(gun(g, n));
  skin.dataset.tip = g.p.skin;
  const words = { owned: TICK + 'Yours', next: 'Next', locked: LOCK + 'Locked' };
  const tag = svg(words[state], 'pr-state');
  li.append(head, skin, pair, titled(g), tag);
  li.setAttribute(
    'aria-label',
    `Prestige ${ROMAN[n]}, ${g.p.name}: ${g.p.skin}, ${g.p.fit}, ${g.exName}, ${g.p.title}. ${tag.textContent}`,
  );
  return li;
}
/** The Prestige part of the Rank screen. */
export function page() {
  const pr = data().rank.pr,
    all = el('ol', 'pr-grid');
  all.append(...PRESTIGE.slice(1).map((_, i) => card(i + 1)));
  return [hero(Math.min(MOST, pr + 1)), el('h3', 'pr-all', 'All ten'), all];
}

// ---------- doing it ----------
async function ask(at) {
  const next = data().rank.pr + 1;
  if (
    !(await sure(at, {
      title: `Prestige ${ROMAN[next]}?`,
      text: 'Your rank starts over at Wood III. Everything you unlocked stays. There is no way back.',
      yes: 'Prestige',
    }))
  ) {
    return;
  }
  const n = ranks.prestige(data());
  if (!n) {
    return;
  }
  data().bananas = road.count(data().bananas + PAY * n);
  road.buy();
  G.net?.ranked?.();
  start(n);
}
// all of it on
function wear(n) {
  const d = data(),
    g = gives(n);
  for (const [kind, key] of [
    ['skin', g.skin],
    ['avatar', g.fit],
    ['tag', g.tag],
    [g.kind, g.ex],
  ]) {
    if (key >= 0) {
      use({ kind, key: String(key) });
    }
  }
  if (g.title >= 0) {
    d.title = g.title;
  }
  G.save.write();
  G.locker?.wear?.();
  G.net?.ranked?.();
}

// ---------- the show: about five seconds ----------
const CRACKS =
  'M24 25 18 17 20 11M24 25 33 20 36 22 43 17M24 25 30 34 28 40 32 46M24 25 14 30 12 36M24 25 10 20M24 25 23 40';
// pieces of the old badge, cut round its middle
const SHARDS = [
  '50% 50%,0 0,50% 0',
  '50% 50%,50% 0,100% 0',
  '50% 50%,100% 0,100% 50%',
  '50% 50%,100% 50%,100% 100%',
  '50% 50%,100% 100%,50% 100%',
  '50% 50%,50% 100%,0 100%',
  '50% 50%,0 100%,0 50%',
  '50% 50%,0 50%,0 0',
];
const FLY = [
  [-0.5, -1],
  [0.5, -1],
  [1, -0.4],
  [1, 0.5],
  [0.5, 1],
  [-0.5, 1],
  [-1, 0.5],
  [-1, -0.4],
];
const sound = (name) => G.audio?.play?.(name, { own: 1 });
function shake(k) {
  if (calm || data().set.shake === 0) {
    return;
  }
  const s = k * (data().set.shake ?? 1);
  show.stage.animate(
    Array.from({ length: 10 }, (_, i) => ({
      transform:
        i < 9
          ? `translate(${(Math.random() - 0.5) * 60 * s * (1 - i / 10)}px,${(Math.random() - 0.5) * 44 * s * (1 - i / 10)}px) rotate(${(Math.random() - 0.5) * 3 * s}deg)`
          : 'none',
    })),
    420,
  );
}
function confetti(n) {
  const c = PRESTIGE[n].c,
    cols = [c[0], c[1], '#ffcb1f', '#fff', '#ee2f78', '#4be1ff'];
  return Array.from({ length: 90 }, (_, i) => {
    const e = el('i'),
      s = e.style;
    s.left = Math.random() * 100 + '%';
    s.background = cols[i % cols.length];
    s.animationDelay = Math.random() * 0.7 + 's';
    s.animationDuration = 2.2 + Math.random() * 2 + 's';
    s.setProperty('--x', (Math.random() - 0.5) * 30 + 'vw');
    s.setProperty('--r', (Math.random() - 0.5) * 1400 + 'deg');
    return e;
  });
}
function start(n) {
  const g = gives(n),
    s = E;
  theme(s, n);
  const stage = el('div', 'ps-stage'),
    mid = el('div', 'ps-mid'),
    old = el('div', 'ps-old'),
    face = el('div', 'ps-new'),
    list = el('ul', 'pr-things'),
    rain = el('div', 'ps-rain');
  const was = own.badge(ranks.KONG, 0, n - 1);
  old.append(
    svg(was, 'ps-whole'),
    svg(
      `<svg viewBox="-1 -1 50 50" aria-hidden="true"><path d="${CRACKS}" pathLength="100" fill="none" stroke="#fff" stroke-width="1.100" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
      'ps-cracks',
    ),
  );
  old.append(
    ...SHARDS.map((cut, i) => {
      const p = svg(was, 'ps-shard');
      p.style.clipPath = `polygon(${cut})`;
      p.style.setProperty('--x', FLY[i][0]);
      p.style.setProperty('--y', FLY[i][1]);
      return p;
    }),
  );
  face.append(svg(numeral(n, g.p.c[0]), 'ps-num'), svg(own.badge(0, 0, n), 'ps-badge'));
  const title = el('div', 'ps-title');
  title.append(el('h1', '', 'Prestige ' + ROMAN[n]), el('b', '', g.p.name));
  mid.append(old, face);
  list.append(...things(g));
  const row = el('div', 'ps-btns'),
    btn = (c, t, snd, f) => {
      const b = el('button', 'btn ' + c, t);
      b.type = 'button';
      b.dataset.snd = snd;
      b.onclick = f;
      return b;
    };
  const on = btn('yel big', 'Wear it', 'equip', () => {
      wear(n);
      G.setScreen('rank');
    }),
    done = btn('white big', 'Done', 'back', () => G.setScreen('rank')),
    skip = btn('white ps-skip', 'Skip', 'press', () => finish());
  row.append(on, done);
  stage.append(mid, title, list, row);
  rain.append(...confetti(n));
  s.replaceChildren(svg('', 'ps-glow'), stage, rain, el('div', 'ps-flash'), skip);
  s.className = 'screen ps';
  show = { stage, t: 0, k: 0, done: false, on, skip, things: [...list.children] };
  // seconds, then what happens
  show.steps = [
    [
      0.01,
      () => {
        s.classList.add('shake');
        sound('crumble');
      },
    ],
    [
      0.65,
      () => {
        s.classList.add('crack');
        sound('crumble');
        shake(0.3);
      },
    ],
    [
      1.35,
      () => {
        s.classList.add('burst');
        sound('bigboom');
        shake(1);
      },
    ],
    [
      1.85,
      () => {
        s.classList.add('slam');
        sound('slam');
        shake(0.8);
      },
    ],
    [
      2.35,
      () => {
        s.classList.add('crown');
        sound('prestige');
        shake(0.35);
      },
    ],
    ...show.things.map((e, i) => [
      2.9 + i * 0.38,
      () => {
        e.classList.add('in');
        sound(i == 4 ? 'coin' : 'pop');
      },
    ]),
    [4.9, () => finish()],
  ];
  G.setScreen('prestige');
  if (calm) {
    finish();
  } else {
    skip.focus({ preventScroll: true });
  }
}
// to the end of it
function finish() {
  const q = show;
  if (!q || q.done) {
    return;
  }
  q.done = true;
  if (q.k < 5) {
    sound('prestige');
  }
  E.classList.add('burst', 'slam', 'crown', 'end');
  E.classList.toggle('skipped', q.k < q.steps.length - 1);
  for (const e of q.things) {
    e.classList.add('in');
  }
  q.skip.hidden = true;
  q.on.focus({ preventScroll: true });
}
/** Every frame, moves the show on. */
export function update(raw) {
  const q = show;
  if (!q || q.done || G.screen != 'prestige') {
    return;
  }
  // a slow first frame does not eat the show
  q.t += Math.min(raw, 0.25);
  while (!q.done && q.k < q.steps.length && q.t >= q.steps[q.k][0]) {
    q.steps[q.k++][1]();
  }
}
/** api: badge, open and redraw of career.ts. */
export function init(g, menu, api) {
  G = g;
  own = api;
  E = el('section', 'screen ps');
  E.dataset.s = 'prestige';
  E.hidden = true;
  menu.append(E);
  E.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button')) {
      finish();
    }
  });
  G.on('screen', () => {
    if (G.screen != 'prestige') {
      show = null;
    }
  });
}
