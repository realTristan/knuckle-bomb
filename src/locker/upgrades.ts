// The upgrade page of the weapon on show (the button "Upgrade" on the Weapons tab). Read src/locker.ts first.
// The rules, prices and what is bought are src/upgrades.ts, here is only the page. It redraws itself whole.
//
// Careful: S.upping says it is open. Only the Weapons tab may have it open, refresh() closes it elsewhere. Esc goes one
// step back out of it, that listener is in src/locker.ts.
import { WEAPONS, V } from '../core.ts';
import * as ups from '../upgrades.ts';
import { wallet } from '../road.ts';
import { sure } from '../pop.ts';
import { calm } from '../comfort.ts';
import { badge } from '../career.ts';
import { SHAPE } from '../icons.ts';
import { ST, play, puff } from './things.ts';
import { refresh } from './refresh.ts';
import { el } from './dom.ts';
import { S, TICK, BANANA } from './state.ts';

const UPI = {
  clip: '<path d="M7 21V9l2-5 2 5v12zM14 21V9l2-5 2 5v12z"/>',
  hands: '<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>',
  quick: '<path d="M4 6l6 6-6 6M13 6l6 6-6 6"/>',
  feet: '<path d="M7 4v9l11 3.500a3 3 0 0 1 2 3V21H5V4zM1 8h2M1 13h2"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  knock: '<path d="M3 12h13M11 6l6 6-6 6M21 4v16"/>',
  splash:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  hit: `<path d="${SHAPE.star}"/>`,
  tough: `<path d="${SHAPE.shield}"/>`,
  fuel: '<path d="M7 7h10v14H7zM9 7V3h6v4M7 13h10"/>',
  mend: `<path d="${SHAPE.heart}"/>`,
  draw: '<path d="M4 20l9-9M11 5l8 8M13 3l8 8M3 9h5M3 14h3"/>',
  over: `<path d="${SHAPE.bolt}"/>`,
  rush: '<path d="M6 13l6-6 6 6M6 19l6-6 6 6M12 2v3"/>',
};
/** from this price on a buy is asked about first */
const ASK_FROM = 150;
const many = (n: number) => n.toLocaleString('en-US'),
  brief = (n: number) => (n < 1000 ? String(n) : n / 1000 + 'k');
// the card looked at: which gun, step and one of the two
let sel: { w: string; i: number; k: number } = null;

/** Open or close the page. */
export function showUps(on: boolean) {
  if (on && S.upping) {
    return;
  }
  S.upping = on;
  sel = null;
  refresh();
  const to = on ? S.els.ups.querySelector<HTMLElement>('.lku-card[aria-pressed=true]') : S.els.up;
  to.focus({ preventScroll: true });
}
const focusCard = (i: number, k: number) =>
  S.els.ups.querySelector<HTMLElement>(`[data-c="${i}-${k}"]`).focus({ preventScroll: true });
// what stands before a step: a tick, the rank it needs or its price
function tag(i: number, at: number) {
  const t = el('span', 'lku-tag');
  if (i < at) {
    t.innerHTML = TICK;
  } else if (!ups.RANKED(i)) {
    t.innerHTML = badge(ups.RANK[i]);
    t.title = ups.rankName(i);
  } else {
    t.innerHTML = BANANA;
    t.append(brief(ups.COST[i]));
  }
  return t;
}
function choice(w: string, i: number, k: number, [kind, name, text]: string[], mine: boolean) {
  const c = el('button', 'lku-card' + (mine ? ' mine' : ''));
  c.innerHTML = `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UPI[kind]}</svg></i>`;
  c.append(el('b', '', name), el('small', '', text));
  c.dataset.c = i + '-' + k;
  c.dataset.snd = 'equip';
  // only the picked card says what it does, the others on hover
  c.dataset.tip = text;
  c.setAttribute('aria-label', `${name}, ${text}`);
  c.setAttribute('aria-pressed', String(sel.i == i && sel.k == k));
  c.onclick = () => {
    sel = { w, i, k };
    drawUps();
    focusCard(i, k);
  };
  return c;
}
function stepRow(w: string, pair: string[][], i: number, at: number) {
  let state = ' no';
  if (i <= at) {
    state = i < at ? ' got' : ' now';
  }
  const row = el('div', 'lku-step' + state);
  row.append(tag(i, at), ...pair.map((o, k) => choice(w, i, k, o, i < at && ups.pickOf(w, i) == k)));
  return row;
}
// what the button does with the card looked at: nothing ('mine' | 'early' | 'rank' | 'poor') or buy ('')
function why(i: number, at: number, mine: boolean, cost: number) {
  if (mine) {
    return 'mine';
  }
  if (i > at) {
    return 'early';
  }
  if (i == at && !ups.RANKED(i)) {
    return 'rank';
  }
  return wallet() < cost ? 'poor' : '';
}
function buttonText(b: HTMLElement, state: string, i: number, at: number, cost: number) {
  if (state == 'mine') {
    b.innerHTML = TICK;
    b.append(at >= ups.STEPS ? 'Fully upgraded' : 'Yours');
  } else if (state == 'early') {
    b.append(ups.RANKED(i) ? 'Buy the one before' : 'Reach ' + ups.rankName(i));
  } else if (state == 'rank') {
    b.append('Reach ' + ups.rankName(i));
  } else {
    b.append(i < at ? 'Switch' : 'Upgrade');
    b.insertAdjacentHTML('beforeend', BANANA);
    b.append(many(cost));
  }
}
async function buy(b: HTMLElement, w: string, i: number, k: number, at: number, cost: number) {
  if (
    cost >= ASK_FROM &&
    !(await sure(b, { title: `Buy for ${many(cost)}?`, text: `That leaves you ${many(wallet() - cost)}.`, yes: 'Buy' }))
  ) {
    return;
  }
  if (!(i < at ? ups.swap(w, i) : ups.buy(w, k))) {
    return;
  }
  play('levelup', { own: 1 });
  ST.N.ayv += 9;
  puff(V().copy(ST.N.p), 8, 0.5);
  if (i == at) {
    sel = null;
  }
  refresh();
  const ups_ = S.els.ups;
  if (!calm) {
    ups_.querySelector(`[data-c="${i}-${k}"]`)?.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 260);
  }
  const next =
    ups_.querySelector<HTMLElement>('.buy:not(:disabled)') ||
    ups_.querySelector<HTMLElement>('.lku-card[aria-pressed=true]');
  next?.focus({ preventScroll: true });
}
export function drawUps() {
  const w = S.gunKey,
    at = ups.level(w),
    head = el('div', 'uph'),
    back = el('button', 'btn white', 'Weapons'),
    rows = el('div', 'rows'),
    b = el('button', 'btn yel big buy');
  if (sel?.w != w) {
    sel = { w, i: Math.min(at, ups.STEPS - 1), k: at >= ups.STEPS ? ups.pickOf(w, ups.STEPS - 1) : 0 };
  }
  back.dataset.snd = 'back';
  back.onclick = () => showUps(false);
  head.append(el('h3', '', WEAPONS[w].n), back);
  rows.append(...ups.list(w).map((pair, i) => stepRow(w, pair as string[][], i, at)));
  const { i, k } = sel,
    mine = i < at && ups.pickOf(w, i) == k,
    cost = i < at ? ups.swapCost(i) : ups.COST[i];
  const state = why(i, at, mine, cost);
  b.disabled = !!state;
  b.dataset.snd = 'none';
  buttonText(b, state, i, at, cost);
  b.onclick = () => buy(b, w, i, k, at, cost);
  const left = state == 'poor' ? cost - wallet() : 0;
  (head.firstChild as HTMLElement).dataset.tip = 'Off in Horror and quick 1v1';
  const more = left ? [el('p', 'more', `${many(left)} more ${left == 1 ? 'banana' : 'bananas'}`)] : [];
  // the same gun drawn again keeps its place, so that nothing jumps under the finger
  const old = S.els.ups.querySelector<HTMLElement>('.rows'),
    was = old?.dataset.w == w ? old.scrollTop : null;
  rows.dataset.w = w;
  S.els.ups.replaceChildren(head, rows, ...more, b);
  // the one looked at is in view
  const now = rows.children[i] as HTMLElement,
    top = now.offsetTop - rows.offsetTop,
    under = top + now.offsetHeight - rows.clientHeight;
  rows.scrollTop =
    was == null ? top - (rows.clientHeight - now.offsetHeight) / 2 : Math.min(Math.max(was, under), top);
}
