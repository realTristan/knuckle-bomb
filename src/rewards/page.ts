// The Rewards screen (`road`): the row of everything that opens and the big picture of the one looked at, with Unlock.
// Read src/rewards.ts first. The list and prices are road.ts, which is also where an unlock is saved.
//
// Careful: the cards are built once. Their pictures depend on your first gun and your monke, draw() renews them.
import { G } from '../core.ts';
import { POWERS } from '../powers.ts';
import { HINTS } from '../hints.ts';
import { setPic, BANANA, LOCK, TICK } from '../locker.ts';
import * as R from '../road.ts';
import * as seasonui from '../seasonui.ts';
import { sure } from '../pop.ts';
import { calm } from '../comfort.ts';
import { el, html, num } from '../locker/dom.ts';
import { E, KIND, icon, DONE, rays, keyOf, art, tagOf, bar, short, ready, fits, isOn, use } from './art.ts';

const svg = (t: string, markup: string, c: string) => html(markup, c, t as 'span');
// ---------- the road ----------
let cards = [],
  at = null,
  target = null,
  from = 'home',
  seen = null,
  glide = 0,
  drag = null;
/** Go to the road, looking at reward id if given. */
export function open(id?) {
  target = id || null;
  G.setScreen('road');
}
export const back = () => G.setScreen(from);
/** Where Back leads: the screen the road was opened from. */
export const cameFrom = (s: string) => {
  from = s;
};
/** the row glides on after a pull of the mouse */
export function glideStep(raw: number) {
  if (Math.abs(glide) > 20 && !drag) {
    E.rail.scrollLeft += glide * raw;
    glide *= Math.exp(-raw * 4);
  }
}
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
    const cost = el('b', 'cost');
    cost.innerHTML = BANANA + num(x.cost);
    li.append(b, cost);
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
/** Draw the Rewards screen, on the thing asked for or the next one. */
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
    const so = el('b');
    so.innerHTML = BANANA + short(x);
    row.append(bar(R.progress(x)), so);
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
