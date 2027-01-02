// The screen `unlocked`: the big picture when something opened, one after the other. Read src/rewards.ts first.
// What is new waits in road.fresh until a calm screen (home, results) shows it.
//
// Careful: a match that starts in the middle puts the unseen ones back into road.fresh (leaving).
import { G } from '../core.ts';
import * as R from '../road.ts';
import { el, html, num } from '../locker/dom.ts';
import { BANANA } from '../locker.ts';
import { E, rays, art, bar, fits, use, words } from './art.ts';
import { cameFrom } from './page.ts';

const svg = (t: string, markup: string, c: string) => html(markup, c, t as 'span');
// ---------- something opened ----------
/** after a great match only this many get their own picture */
const AT_MOST = 3;
let queue = [],
  after = 'home',
  wait = 0;
/** Draw the `unlocked` screen with the first thing that waits. */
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
  (row.querySelector<HTMLElement>('.yel') || go).focus({ preventScroll: true });
}
// the next picture, or back to where you were
export function on() {
  queue.shift();
  G.setScreen(queue.length ? 'unlocked' : after);
}
/** Told of every change of screen, to know where to return to. */
export function leaving(s, cur) {
  if (s == 'road' && ['home', 'pause', 'results', 'locker'].includes(cur)) {
    cameFrom(cur);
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
/** True once the numbers under a new unlock have had time to land. */
export function waited(raw: number, needed: number) {
  return (wait += raw) > needed;
}
