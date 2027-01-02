// What the three reward screens share: the parts they write into (E), pictures and words of a reward, and wearing it.
// Read src/rewards.ts first.
//
// Careful: a new kind of reward needs KIND (label, colour, icon), keyOf or art (its picture), fits/isOn/use (can it be
// worn) and in road.ts its list.
import { G, skinOf } from '../core.ts';
import { POWERS } from '../powers.ts';
import { pic } from '../locker.ts';
import * as R from '../road.ts';
import { paint } from '../names.ts';
import { EXTRA, DRAWN, picKey } from '../extras/list.ts';
import { art as extraArt } from '../extras/pics.ts';
import { icon as drawn } from '../icons.ts';
import { el, html, num } from '../locker/dom.ts';

const svg = (t: string, markup: string, c?: string) => html(markup, c, t as 'span');

/** the parts of the two pages, made in init() (rewards.ts) and build() (page.ts) */
export const E: {
  road?: HTMLElement;
  unlocked?: HTMLElement;
  purse?: HTMLElement;
  hero?: HTMLElement;
  rail?: HTMLElement;
  got?: HTMLElement;
} = {};
// ---------- drawn icons ----------
export const KIND = {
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
/** the small sign of a kind of reward */
export const icon = (k) => drawn(KIND[k][2], 'ico', KIND[k][1]);
export const DONE =
  '<svg class="done" viewBox="0 0 24 24" role="img" aria-label="Yours"><circle cx="12" cy="12" r="11" fill="#7cf08a" stroke="#1c1230" stroke-width="2"/><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#1c1230" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const rays = (x, y, w, h) =>
  `<svg class="rays" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g>${Array.from(
    { length: 10 },
    (_, i) => {
      const p = (a) => `${x + Math.cos(a) * 1800} ${y + Math.sin(a) * 1800}`,
        a = i * 0.6283 + (i % 3) * 0.07;
      return `<path d="M${x} ${y} ${p(a)} ${p(a + 0.2 + (i % 4) * 0.035)}z"/>`;
    },
  ).join('')}</g></svg>`;

// ---------- pictures ----------
export const keyOf = (x) => {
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
export function art(x, w = 232, big?) {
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
export const tagOf = (x) => {
  const t = svg('span', icon(x.kind), 'kind');
  t.style.color = KIND[x.kind][1];
  t.append(KIND[x.kind][0]);
  return t;
};
export const bar = (k) => {
  const b = el('span', 'bar'),
    f = el('i');
  f.style.transform = `translateX(${(k - 1) * 100}%)`;
  b.append(f);
  return b;
};
export const short = (x, have = R.wallet()) => `${num(Math.min(have, R.need(x)))} / ${num(R.need(x))}`;
export const ready = (x, have = R.wallet()) => have >= R.need(x);

// ---------- wearing and using ----------
// power ups and streak items come to you in the match, there is nothing to put on
export const fits = (x) => x.kind != 'power' && x.kind != 'streak';
export function isOn(x) {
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
/** Put a reward of yours on, saved and worn at once. Kinds you cannot wear are left alone. */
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

/** what stands on the card of the next reward: how far you are, or that it is yours to take */
export const words = (x, have = R.wallet()) => (ready(x, have) ? 'Ready' : short(x, have));
