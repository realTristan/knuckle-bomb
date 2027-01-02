// Weapon mastery: every gun counts its own splats, in every mode, and hands out five badges. The last one gives the gold
// finish for that gun alone (src/skins/i.gold.ts). Here: counting, the badges and what the locker and the results show.
// Careful: a splat counts only where played.ts says so (practice once farmed medals and bananas), and is saved soon,
// not at once: writing the whole save on every zombie hitched.
import { G, GUNS, WEAPONS } from './core.ts';
import { AT, splatsOf, levelOf } from './skins/i.gold.ts';
import { earn } from './road.ts';
import { counting } from './played.ts';

const PAY = [20, 40, 80, 150, 300],
  ZOMBIE = 0.25,
  INK = '#1c1230';
export const GOLD_AT = AT[AT.length - 1];
export const NAMES = ['No medal', 'Bronze', 'Silver', 'Gold', 'Diamond', 'Legend'];
const COL = [
  ['#6a5a96', '#463871'],
  ['#f29a55', '#8a4320'],
  ['#e4ebfa', '#6f7ca8'],
  ['#ffcb1f', '#a86c00'],
  ['#8fe6ff', '#2459e0'],
  ['#ff6aa5', '#9c0f4c'],
];

export const clean = (m) =>
  Object.fromEntries(GUNS.map((k): [string, number] => [k, Math.min(1e6, Math.floor((+m?.[k] || 0) * 4) / 4)]).filter((x) => x[1] > 0));
export const merge = (d, other) => {
  const b = clean(other);
  d.mastery ||= {};
  for (const k in b) {
    d.mastery[k] = Math.max(d.mastery[k] || 0, b[k]);
  }
};

// a medal with a splat on it. It gets richer with every level
const STAR = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 ? 19.5 : 23.5,
    a = (i * Math.PI) / 12;
  return `${(24 + Math.sin(a) * r).toFixed(1)} ${(24 - Math.cos(a) * r).toFixed(1)}`;
}).join(' ');
export function badge(i) {
  const [c, dark] = COL[i];
  let s = '';
  if (i >= 2) {
    s += `<path d="M12 28 6 45l8-2 5 5 5-14zM36 28l6 17-8-2-5 5-5-14z" fill="${i >= 4 ? c : '#ee2f78'}"/>`;
  }
  s += i >= 3 ? `<polygon points="${STAR}" fill="${c}"/>` : `<circle cx="24" cy="24" r="21" fill="${c}"/>`;
  s += `<circle cx="24" cy="24" r="15.500" fill="${dark}"/>`;
  s += `<path d="M24 13c3 0 2 5 4 6s6-2 7 1-3 4-3 6 4 4 2 7-5 0-7 1-1 5-4 4-1-4-3-5-6 2-7-1 3-4 3-6-4-4-2-7 5 0 7-1 0-5 3-5z" fill="${i ? '#fff6e6' : c}" stroke-width="1.400"/>`;
  if (i == 5) {
    s += '<path d="M15 14V2l5 4 4-6 4 6 5-4v12z" fill="#ffcb1f"/>';
  }
  return `<svg class="ms-bdg" viewBox="-1 -2 50 51" stroke="${INK}" stroke-width="2" stroke-linejoin="round" role="img" aria-label="${NAMES[i]}">${s}</svg>`;
}
// how far it is to the next badge
export function progress(d, k) {
  const n = splatsOf(d, k),
    l = levelOf(d, k),
    from = l ? AT[l - 1] : 0,
    to = AT[l] ?? AT[AT.length - 1];
  return { n, l, to, k: l == AT.length ? 1 : (n - from) / (to - from) };
}

// ---------- counting ----------
let reached = [];
function splat(w, n) {
  const d = G.save.data;
  if (!counting() || G.phase != 'play' || !GUNS.includes(w)) {
    return;
  }
  const was = levelOf(d, w);
  (d.mastery ||= {})[w] = (d.mastery[w] || 0) + n;
  const now = levelOf(d, w);
  if (now > was) {
    reached.push({ w, l: now, pay: PAY[now - 1] });
    earn(PAY[now - 1]);
    G.ui?.toast?.(`${WEAPONS[w].n}: ${NAMES[now]} medal, +${PAY[now - 1]}`);
    G.audio?.play?.('levelup', { own: 1 });
    G.save.write();
  } else {
    G.save.soon();
  }
}
G.on('die', ({ id, by, w }) => {
  if (by === G.me && id !== G.me && !G.players.get(id)?.dummy) {
    splat(w, 1);
  }
});
G.on('zdie', ({ by, w }) => {
  if (by === G.me) {
    splat(w, ZOMBIE);
  }
});
G.on('started', () => {
  reached = [];
});

// ---------- the results ----------
// a line or two in the panel about you, over its buttons
export function results(panel, banana) {
  panel.querySelector('.ms-news')?.remove();
  if (!reached.length) {
    return;
  }
  const box = document.createElement('ul');
  box.className = 'ms-news';
  // one line for each gun, and never more than two
  const best = new Map();
  for (const r of reached) {
    best.set(r.w, { ...r, pay: r.pay + (best.get(r.w)?.pay || 0) });
  }
  box.append(
    ...[...best.values()].slice(-2).map((r) => {
      const li = document.createElement('li'),
        name = document.createElement('span'),
        pay = document.createElement('b');
      li.innerHTML = badge(r.l);
      name.textContent = r.l == AT.length ? `${WEAPONS[r.w].n}: Gold finish` : `${WEAPONS[r.w].n}: ${NAMES[r.l]}`;
      pay.innerHTML = banana;
      pay.append('+' + r.pay);
      li.append(name, pay);
      return li;
    }),
  );
  panel.append(box);
}
