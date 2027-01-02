// What you take home: the banana count on the results and the "next reward" line there and on the home screen.
// Read src/rewards.ts first. G.rules.results.take has what the match paid (rules.ts).
//
// Careful: t.told keeps the counting from playing twice when the results are drawn again.
import { G } from '../core.ts';
import * as R from '../road.ts';
import { BANANA } from '../locker.ts';
import { calm } from '../comfort.ts';
import { el, html, num } from '../locker/dom.ts';
import { art, bar, words, ready } from './art.ts';
import { open } from './page.ts';

const svg = (t: string, markup: string, c: string) => html(markup, c, t as 'span');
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
/** the counting up on the results, null when there is nothing to count */
let tally = null;
/** seconds the take counts up */
const COUNT = 1.5;
export const counting = () => !!tally;
export const COUNT_TIME = COUNT;
/** Fill the banana box (mine) and the next reward (news) of the results. */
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
  news.replaceChildren(...(nextUp('Next', tally.x, t.from - tally.spent) || []));
  t.told = true;
  count(0);
}
export function rush() {
  if (tally) {
    tally.k = 1;
    count(0);
  }
}
export function count(raw) {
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
