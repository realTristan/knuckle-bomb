// The reward road on screen: the Rewards page, the picture when something opened, and the bananas you take home.
import { skinOf } from './core.ts';
import { POWERS } from './powers.ts';
import { HINTS } from './hints.ts';
import { pic, setPic, BANANA, LOCK, TICK } from './locker.ts';
import * as R from './road.ts';
import { busy } from './career.ts';
import { paint } from './names.ts';
import * as seasonui from './seasonui.ts';
import { sure } from './pop.ts';
import { calm } from './comfort.ts';
import { EXTRA, DRAWN, picKey } from './extras/list.ts';
import { art as extraArt } from './extras/pics.ts';
import { icon as drawn } from './icons.ts';

let G;
// the parts of the two pages, made in init() and build()
const E: {
  road?: HTMLElement;
  unlocked?: HTMLElement;
  purse?: HTMLElement;
  hero?: HTMLElement;
  rail?: HTMLElement;
  got?: HTMLElement;
} = {};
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
const svg = (t, html, c) => {
  const e = el(t, c);
  e.innerHTML = html;
  return e;
};
const num = (n) => Math.round(n).toLocaleString('en-US');

// ---------- drawn icons ----------
const KIND = {
  gun: ['Gun', '#ff8a1e', 'gun'],
  skin: ['Skin', '#ff6aa5', 'skin'],
  avatar: ['Outfit', '#7cf08a', 'avatar'],
  tag: ['Name', '#b58cff', 'tag'],
  power: ['Power up', '#4be1ff', 'bolt'],
  streak: ['Streak', '#ffcb1f', 'flame'],
  dance: ['Dance', '#ff6aa5', 'dance'],
  trail: ['Trail', '#4be1ff', 'trail'],
  entry: ['Entrance', '#ffcb1f', 'entry'],
  pet: ['Pet', '#ff8a1e', 'pet'],
};
export const icon = (k) => drawn(KIND[k][2], 'ico', KIND[k][1]);
const DONE =
  '<svg class="done" viewBox="0 0 24 24" role="img" aria-label="Yours"><circle cx="12" cy="12" r="11" fill="#7cf08a" stroke="#1c1230" stroke-width="2"/><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#1c1230" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const rays = (x, y, w, h) =>
  `<svg class="rays" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g>${Array.from(
    { length: 10 },
    (_, i) => {
      const p = (a) => `${x + Math.cos(a) * 1800} ${y + Math.sin(a) * 1800}`,
        a = i * 0.6283 + (i % 3) * 0.07;
      return `<path d="M${x} ${y} ${p(a)} ${p(a + 0.2 + (i % 4) * 0.035)}z"/>`;
    },
  ).join('')}</g></svg>`;

// ---------- pictures ----------
const keyOf = (x) => {
  if (EXTRA.includes(x.kind)) {
    return picKey(x.kind, +x.key);
  }
  if (x.kind == 'skin') {
    return `gun:${G.save.data.load[0]}:${x.key}`;
  }
  if (x.kind == 'avatar') {
    return `fit:${x.key}:${G.save.data.char}`;
  }
  return x.kind == 'power' ? 'pow:' + x.key : `gun:${x.key}:0`;
};
function art(x, w = 232, big?) {
  if (x.kind == 'tag') {
    const e = el('span', 'pic sample'),
      t = el('span', '', G.save.data.name);
    paint(t, { tag: +x.key });
    e.append(t);
    return e;
  }
  if (DRAWN.includes(x.kind)) {
    return extraArt(x.kind, +x.key);
  }
  // a power up without a mesh is its drawn sign
  if (x.kind == 'power' && !G.assets.geo[POWERS[x.key]?.mesh]) {
    return svg('span', drawn('bolt', '', POWERS[x.key]?.c), 'pic sign');
  }
  return pic((big ? 'big:' : '') + keyOf(x), w, 1);
}
const tagOf = (x) => {
  const t = svg('span', icon(x.kind), 'kind');
  t.style.color = KIND[x.kind][1];
  t.append(KIND[x.kind][0]);
  return t;
};
const bar = (k) => {
  const b = el('span', 'bar'),
    f = el('i');
  f.style.transform = `translateX(${(k - 1) * 100}%)`;
  b.append(f);
  return b;
};
const short = (x, have = R.wallet()) => `${num(Math.min(have, R.need(x)))} / ${num(R.need(x))}`;
const ready = (x, have = R.wallet()) => have >= R.need(x);

// ---------- wearing and using ----------
// power ups and streak items come to you in the match, there is nothing to put on
const fits = (x) => x.kind != 'power' && x.kind != 'streak';
function isOn(x) {
  const d = G.save.data;
  if (EXTRA.includes(x.kind)) {
    return d[x.kind] == x.key;
  }
  if (x.kind == 'gun') {
    return d.load.includes(x.key);
  }
  if (x.kind == 'skin') {
    return d.load.every((k) => skinOf(d, k) == x.key);
  }
  if (x.kind == 'avatar') {
    return d.fit == x.key;
  }
  return x.kind == 'tag' && d.tag == x.key;
}
export function use(x) {
  const d = G.save.data;
  if (!fits(x) || !R.owns(x.kind, x.key)) {
    return;
  }
  // a new gun goes in your hands, a new skin on all three you carry
  if (x.kind == 'gun') {
    d.load = [x.key, ...d.load.filter((k) => k != x.key)].slice(0, 3);
  }
  if (x.kind == 'skin') {
    d.skin = +x.key;
    for (const k of d.load) {
      d.skins[k] = d.skin;
    }
  }
  if (x.kind == 'avatar') {
    d.fit = +x.key;
  }
  if (x.kind == 'tag') {
    d.tag = +x.key;
  }
  if (EXTRA.includes(x.kind)) {
    d[x.kind] = +x.key;
  }
  G.save.write();
  G.locker?.wear?.(x.kind == 'gun');
}

// ---------- the road ----------
let cards = [],
  at = null,
  target = null,
  from = 'home',
  seen = null,
  glide = 0,
  drag = null;
export function open(id?) {
  target = id || null;
  G.setScreen('road');
}
export const back = () => G.setScreen(from);
function build() {
  const bar = E.road.querySelector('#bar');
  E.road.innerHTML = `<header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Rewards</h2><div class="purse">${BANANA}<b></b></div></header>
    <div class="gl-season"></div><div class="hero"></div><div class="rail"><div class="track"><i class="line"></i><i class="line got"></i><ol></ol></div></div>`;
  if (bar) {
    E.road.prepend(bar);
  }
  E.purse = E.road.querySelector('.purse b');
  E.hero = E.road.querySelector('.hero');
  E.rail = E.road.querySelector('.rail');
  E.got = E.road.querySelector('.got');
  // pictures are made as they come near
  seen = new IntersectionObserver(
    (l) => {
      for (const e of l) {
        if (e.isIntersecting) {
          seen.unobserve(e.target);
          draw(cards.find((c) => c.b == e.target));
        }
      }
    },
    { root: E.rail, rootMargin: '0px 340px' },
  );
  cards = R.items().map((x) => {
    const li = el('li'),
      b = el('button', 'rw'),
      name = svg('span', icon(x.kind), 'rn'),
      mark = el('span', 'mk'),
      box = el('span', 'art');
    name.append(el('span', '', x.name));
    b.append(mark, box, name);
    b.dataset.id = x.id;
    b.dataset.snd = 'press';
    b.onclick = () => select(x);
    b.onfocus = () => {
      if (b.matches(':focus-visible')) {
        select(x);
      }
    };
    li.append(b, el('b', 'cost', num(x.cost)));
    return { x, li, b, mark, box };
  });
  E.rail.querySelector('ol').append(...cards.map((c) => c.li));
  E.rail.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      glide = 0;
      E.rail.scrollLeft += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
    },
    { passive: false },
  );
  // a finger scrolls by itself, the mouse pulls
  E.rail.addEventListener('pointerdown', (e) => {
    glide = 0;
    if (e.pointerType == 'mouse' && !e.button) {
      drag = { x: e.clientX, s: E.rail.scrollLeft, moved: false, l: e.clientX, t: performance.now() };
    }
  });
  addEventListener('pointermove', (e) => {
    if (!drag) {
      return;
    }
    const d = e.clientX - drag.x,
      t = performance.now();
    if (!drag.moved && Math.abs(d) < 7) {
      return;
    }
    drag.moved = true;
    E.rail.classList.add('pull');
    glide = ((drag.l - e.clientX) / Math.max(8, t - drag.t)) * 1000;
    drag.l = e.clientX;
    drag.t = t;
    E.rail.scrollLeft = drag.s - d;
  });
  const drop = () => {
    if (drag && performance.now() - drag.t > 90) {
      glide = 0;
    }
    // the click that follows a pull is not a choice
    if (drag?.moved) {
      E.rail.classList.remove('pull');
      pulled = performance.now();
    }
    drag = null;
  };
  for (const t of ['pointerup', 'pointercancel', 'blur']) {
    addEventListener(t, drop);
  }
  E.rail.addEventListener(
    'click',
    (e) => {
      if (performance.now() - pulled < 60) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  E.rail.addEventListener('dragstart', (e) => e.preventDefault());
  E.rail.addEventListener('keydown', (e) => {
    const i = cards.findIndex((c) => c.b == document.activeElement),
      to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cards.length - 1 }[e.key];
    if (i < 0 || !cards[to]) {
      return;
    }
    e.preventDefault();
    cards[to].b.focus({ preventScroll: true });
    centre(cards[to], 1);
  });
  G.on('resize', () => {
    if (G.screen == 'road') {
      fill();
    }
  });
}
let pulled = -9e9;
function draw(c) {
  const key = c.x.kind == 'power' ? 'pow' : keyOf(c.x);
  if (c.key == key) {
    return;
  }
  // the gun in your first slot or your monke changed
  if (c.key && c.box.firstChild?.getContext) {
    setPic(c.box.firstChild, key, 1);
  } else {
    c.box.replaceChildren(art(c.x, 174));
  }
  c.key = key;
}
function centre(c, smooth?) {
  glide = 0;
  E.rail.scrollTo({
    left: c.li.offsetLeft + c.li.offsetWidth / 2 - E.rail.clientWidth / 2,
    behavior: smooth && !calm ? 'smooth' : 'instant',
  });
}
// the yellow part of the line ends between the last thing you have and the next one
function fill() {
  const n = R.next(),
    i = cards.findIndex((c) => c.x == n),
    mid = (c) => c.li.offsetLeft + c.li.offsetWidth / 2;
  if (!n) {
    E.got.style.width = '100%';
    return;
  }
  const a = i ? mid(cards[i - 1]) : 0,
    k = R.progress(n);
  E.got.style.width = a + (mid(cards[i]) - a) * Math.max(0, Math.min(1, k)) + 'px';
}
export function road() {
  if (!cards.length) {
    build();
  }
  const n = R.next();
  E.purse.textContent = num(R.wallet());
  seasonui.row(E.road.querySelector('.gl-season'), G);
  for (const c of cards) {
    const yours = R.owns(c.x.kind, c.x.key);
    const ahead = c.x == n ? 'soon' : 'locked',
      mark = c.x == n ? '' : LOCK;
    c.li.className = yours ? 'yours' : ahead;
    c.mark.innerHTML = yours ? DONE : mark;
    c.b.setAttribute('aria-label', `${KIND[c.x.kind][0]} ${c.x.name}, ${yours ? 'yours' : num(c.x.cost) + ' bananas'}`);
    if (c.key) {
      draw(c);
    } else {
      seen.observe(c.b);
    }
  }
  const c = cards.find((c) => c.x.id == target) || cards.find((c) => c.x == n) || cards.at(-1);
  target = at = null;
  select(c.x);
  fill();
  centre(c);
}
function select(x) {
  if (at == x) {
    return;
  }
  at = x;
  for (const c of cards) {
    c.b.setAttribute('aria-current', c.x == x);
  }
  const yours = R.owns(x.kind, x.key),
    info = el('div', 'info'),
    p = art(x, 696, 1);
  info.append(tagOf(x), el('h3', '', x.name));
  const where = {
    gun: HINTS[x.key]?.[1],
    power: `${POWERS[x.key]?.d}. Lies around in matches`,
    streak: 'Fill your meter, get one',
  }[x.kind];
  if (where) {
    info.append(el('p', 'where', where));
  }
  if (yours) {
    const row = el('div', 'row');
    if (fits(x)) {
      const b = el('button', 'btn yel'),
        say = () => {
          const on = isOn(x);
          b.disabled = on;
          b.innerHTML = on ? TICK : '';
          b.append(on ? 'In use' : 'Use it');
        };
      b.dataset.snd = 'equip';
      b.onclick = () => {
        use(x);
        say();
        if (!calm) {
          pop(p);
        }
      };
      say();
      row.append(b);
    } else {
      row.append(svg('span', TICK + 'Unlocked', 'have'));
    }
    row.append(svg('span', BANANA + num(x.cost), 'price'));
    info.append(row);
  } else if (x == R.next() && ready(x)) {
    const b = el('button', 'btn yel big buy');
    b.append('Unlock', svg('span', BANANA, 'bn'), num(x.cost));
    b.dataset.snd = 'start';
    b.onclick = async () => {
      // the same question as in the locker before a big spend
      if (
        x.cost >= 150 &&
        !(await sure(b, {
          title: `Unlock for ${num(x.cost)}?`,
          text: `That leaves you ${num(R.wallet() - x.cost)}.`,
          yes: 'Unlock',
        }))
      ) {
        return;
      }
      if (x == R.next() && R.unlock()) {
        G.setScreen('unlocked');
      }
    };
    info.append(b);
  } else {
    const row = el('div', 'far'),
      left = R.need(x) - R.wallet();
    row.append(bar(R.progress(x)), el('b', '', short(x)));
    info.append(row, ...(left > 0 ? [] : [el('p', '', `Unlock ${R.next().name} first`)]));
  }
  const pictures = el('div', 'show');
  pictures.append(p);
  E.hero.innerHTML = rays(330, 165, 1192, 330);
  E.hero.append(pictures, info);
  E.hero.classList.toggle('shut', !yours && x != R.next());
  if (!calm) {
    pop(p);
  }
}
const pop = (e) =>
  e.animate(
    [
      { transform: 'scale(.72) rotate(-5deg)' },
      { transform: 'scale(1.07) rotate(1deg)', offset: 0.6 },
      { transform: 'none' },
    ],
    { duration: 340, easing: 'ease-out' },
  );

// ---------- something opened ----------
const AT_MOST = 3;
let queue = [],
  after = 'home',
  wait = 0;
export function show() {
  if (R.fresh.length) {
    queue.push(...R.fresh.splice(0));
  }
  // after a great match the dearest ones get their moment, the others are on the road
  queue = queue.slice(-AT_MOST);
  const x = queue[0];
  if (!x) {
    return setTimeout(() => G.screen == 'unlocked' && G.setScreen(after));
  }
  const s = E.unlocked,
    mid = el('div', 'mid'),
    row = el('div', 'row'),
    go = el('button', 'btn white big', 'Keep going');
  if (fits(x)) {
    const b = el('button', 'btn yel big', 'Use it now');
    b.dataset.snd = 'equip';
    b.onclick = () => {
      use(x);
      on();
    };
    row.append(b);
  }
  go.dataset.snd = 'press';
  go.onclick = on;
  row.append(go);
  mid.append(el('span', 'badge', 'Unlocked'), art(x, 696, 1), el('h1', '', x.name), row);
  const n = R.next();
  if (n) {
    const strip = el('div', 'strip'),
      t = el('div', 'st'),
      line = el('div', 'sl2'),
      take = after == 'results' && G.rules?.results?.take?.total;
    line.append(el('span', '', 'Next: ' + n.name), el('span', '', words(n)));
    t.append(line, bar(R.progress(n)));
    strip.append(art(n), t);
    if (take) {
      strip.append(svg('b', BANANA + '+' + num(take), 'plus'));
    }
    mid.append(strip);
  }
  s.innerHTML = rays(640, 300, 1280, 760);
  s.append(mid);
  G.audio?.play?.('levelup', { own: 1 });
  (row.querySelector('.yel') || go).focus({ preventScroll: true });
}
// the next picture, or back to where you were
export function on() {
  queue.shift();
  G.setScreen(queue.length ? 'unlocked' : after);
}
export function leaving(s, cur) {
  if (s == 'road' && ['home', 'pause', 'results', 'locker'].includes(cur)) {
    from = cur;
  }
  if (s == 'unlocked' && cur != 'unlocked') {
    after = cur == 'results' || cur == 'road' ? cur : 'home';
  }
  // a match began in the middle of it: the rest waits for the next quiet moment
  if (cur == 'unlocked' && s != cur) {
    R.fresh.unshift(...queue.splice(0));
  }
  wait = 0;
}

// ---------- what you take home ----------
const words = (x, have = R.wallet()) => (ready(x, have) ? 'Ready' : short(x, have));
// [picture, words] of the next thing on the road, for the home page and the results
export function nextUp(label, x = R.next(), have = R.wallet()) {
  if (!x) {
    return null;
  }
  const t = el('span', 'nt'),
    c = svg('span', BANANA, 'nc');
  c.append(words(x, have));
  t.append(...(label ? [el('small', '', label)] : []), el('b', '', x.name), bar(R.progress(x, have)), c);
  return [art(x), t];
}
let tally = null;
const COUNT = 1.5;
export function takeHome(mine, news) {
  const t = G.rules?.results?.take;
  tally = null;
  mine.replaceChildren();
  news.replaceChildren();
  if (!t?.total) {
    return;
  }
  const sum = svg('div', BANANA, 'sum'),
    b = el('b'),
    list = t.parts.length ? [['Collected', t.got], ...t.parts] : [];
  sum.append(b);
  mine.append(
    sum,
    ...list.map(([n, v]) => {
      const d = el('div');
      d.append(el('b', '', '+' + num(v)), el('span', '', n));
      return d;
    }),
  );
  tally = {
    t,
    b,
    news,
    k: t.told || calm ? 1 : 0,
    shown: -1,
    heard: 0,
    x: R.next(),
    spent: G.save.data.bananas - R.wallet(),
  };
  news.replaceChildren(...(nextUp('', tally.x, t.from - tally.spent) || []));
  t.told = true;
  count(0);
}
export function rush() {
  if (tally) {
    tally.k = 1;
    count(0);
  }
}
function count(raw) {
  const q = tally;
  q.k = Math.min(1, q.k + raw / COUNT);
  const n = Math.round(q.t.total * (1 - (1 - q.k) ** 2)),
    have = Math.max(0, q.t.from + n - q.spent);
  if (n == q.shown) {
    return;
  }
  if (q.shown >= 0 && performance.now() - q.heard > 70) {
    q.heard = performance.now();
    G.audio?.play?.('tap', { own: 1, pitch: 1 + q.k });
  }
  q.shown = n;
  q.b.textContent = '+' + num(n);
  const x = q.x;
  if (!x) {
    return;
  }
  q.news.querySelector('.bar i').style.transform = `translateX(${(R.progress(x, have) - 1) * 100}%)`;
  q.news.querySelector('.nc').lastChild.textContent = words(x, have);
  if (!ready(x, have) || q.news.querySelector('.btn')) {
    return;
  }
  const b = el('button', 'btn white', 'Unlock');
  b.dataset.snd = 'open';
  b.onclick = () => open();
  q.news.append(b);
}

// ---------- module ----------
export function init(g, menu) {
  G = g;
  for (const s of ['road', 'unlocked']) {
    const e = (E[s] = el('section', 'screen ' + s));
    e.dataset.s = s;
    e.hidden = true;
    menu.append(e);
  }
  G.rewards = { open, use, road: R };
  // the small "+2" next to your bananas. The Golden Banana pays every second and only makes the number jump
  const box = document.querySelector('.goal .mine'),
    chip = el('span', 'gain');
  box.append(chip);
  // Horror and Zombies have no race to show, just what you earned
  const took = el('div', 'box took'),
    count = el('b', '', '0'),
    gain = el('span', 'gain');
  took.innerHTML = box.querySelector('.ico').outerHTML;
  took.append(count, gain);
  document.querySelector('.h-tr').prepend(took);
  G.on('started', () => {
    count.textContent = '0';
    took.classList.remove('on');
  });
  let away = 0;
  let sum = 0,
    t = 0;
  G.on('paid', ({ n, why }) => {
    // only a plain match has its bananas in the goal box
    const match = G.mode == 'match' && G.variants?.normal !== false,
      chip = match ? box.lastChild : gain;
    if (!match) {
      count.textContent = G.rules.take.got;
      // it shows when it changes
      took.classList.add('on');
      clearTimeout(away);
      away = setTimeout(() => took.classList.remove('on'), 2500);
    }
    if (calm) {
      return;
    }
    (match ? box : took)
      .querySelector('.ico')
      .animate([{ transform: 'scale(1.35) rotate(-14deg)' }, { transform: 'none' }], 240);
    if (why == 'golden') {
      return;
    }
    const now = performance.now();
    sum = now - t < 900 ? sum + n : n;
    t = now;
    chip.textContent = '+' + sum;
    chip.getAnimations().forEach((a) => a.cancel());
    chip.animate(
      [
        { opacity: 1, transform: 'translateY(6px) scale(.7)' },
        { opacity: 1, transform: 'translateY(0) scale(1.15)', offset: 0.18 },
        { opacity: 1, transform: 'none', offset: 0.7 },
        { opacity: 0, transform: 'translateY(-8px)' },
      ],
      1000,
    );
  });
}
export function update(raw) {
  // the results first bring their cards in
  if (G.screen == 'results' && G.rsHold) {
    return;
  }
  if (G.screen == 'results' && tally) {
    count(raw);
  }
  if (G.screen == 'road' && Math.abs(glide) > 20 && !drag) {
    E.rail.scrollLeft += glide * raw;
    glide *= Math.exp(-raw * 4);
  }
  if ((G.screen != 'results' && G.screen != 'home') || !R.fresh.length || !G.ready || busy()) {
    return;
  }
  // let the numbers land first
  const counting = tally ? COUNT + 0.8 : 0.8;
  if ((wait += raw) > (G.screen == 'home' ? 0.6 : counting)) {
    G.setScreen('unlocked');
  }
}
