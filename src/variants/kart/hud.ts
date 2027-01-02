// Every screen: place, lap, item, countdown, the way to the next gate and one hint at a time.
import { icon } from '../../icons.ts';
import { once } from '../../hints.ts';
import { clamp } from '../../core.ts';
import * as hold from '../../ui/hold.ts';
import { hud, setHud, S, G, WAIT, DOES, GO, ORD, LAPS, X, NAMES, CP, wrap } from './state.ts';
import { order } from './race.ts';

// ---------- on the screen ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  boost: svg('<path d="M3 4h6l8 8-8 8H3l8-8Zm9 0h4l8 8-8 8h-4l8-8Z"/>'),
  rocket: svg(
    '<path d="M22 2c-6 0-11 3-13.500 8H5l-3 5 5 .5L8.500 17l.5 5 5-3v-3.500C19 13 22 8 22 2Zm-6 4.500a2 2 0 1 1-.01 0ZM2 18l4-1.500 1.500 1.500L6 22Z"/>',
  ),
  blast: svg(
    '<path d="M12 1l2.6 6 5.900-3-2 6.300L23 12l-4.500 1.700 2 6.300-5.900-3L12 23l-2.600-6-5.900 3 2-6.300L1 12l4.500-1.700-2-6.300 5.900 3Z"/>',
  ),
  peel: svg(
    '<path d="M12 3c1.500 0 2 1.500 1.700 3 2.800 2.700 3.300 6 2.800 8.500L22 19c-3 2-6 1-8-2l-1 5h-2l-1-5c-2 3-5 4-8 2l5.500-4.500C7 12 7.500 8.700 10.300 6 10 4.500 10.500 3 12 3Z"/>',
  ),
};
const ARROW = icon('up', '');
// Builds the race box
export function makeHud(root) {
  const e = document.createElement('div');
  e.className = 'vk';
  e.innerHTML = `<div class="vk-top box"><b class="vk-place"></b><span class="vk-lap"></span><i class="vk-arrow" role="img" aria-label="Way to the next gate">${ARROW}</i><i class="vk-item" role="img" aria-label="No item"></i></div><b class="vk-count" hidden></b><span class="vk-hint box" hidden></span>`;
  root.append(e);
  const q = (s) => e.querySelector(s);
  setHud({
    place: q('.vk-place'),
    lap: q('.vk-lap'),
    arrow: q('.vk-arrow'),
    item: q('.vk-item'),
    count: q('.vk-count'),
    hint: q('.vk-hint'),
  });
}
const write = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
// a lesson is shown the first race or the first time.
// Careful: S.first is the leader's progress (frame.ts). Sharing that name made NaN speeds and a black screen.
const first = (k) => ((S.lessons ||= {})[k] ??= once(k));
// how long is left once somebody is home stands in the race box. What is pressed (the gas, the first item, the drift)
// stands under the crosshair like every other prompt (ui/hold.ts)
const press = (act, word) => hold.show(G.input?.keyOf?.(act) || act, word, null, 'kart', '', act);
function hint() {
  let text = '';
  const item = S.hold.get(G.me);
  if (S.fin.length && !S.fin.includes(G.me)) {
    text = 'Hurry ' + Math.max(0, Math.ceil(WAIT - G.time + S.finAt));
  }
  if (!text && item && G.time < S.tell && first('kart_' + item)) {
    press('fire', DOES[item]);
  } else if (!text && G.time < GO && first('kart_gas')) {
    press('fwd', 'Gas at 1');
  } else if (!text && G.time >= GO && G.time < GO + 6 && first('kart_drift')) {
    press('jump', 'Drift');
  } else {
    hold.clear('kart');
  }
  if (hud.hint.hidden == !!text) {
    hud.hint.hidden = !text;
  }
  write(hud.hint, text);
}
// Updates place, lap, item, count and hints
export function draw() {
  if (!hud || !S) {
    return;
  }
  const q = S.prog.get(G.me) ?? 0,
    at = order().indexOf(G.me);
  write(hud.place, ORD[at] || '');
  const lap = clamp(Math.floor(q / S.N) + 1, 1, LAPS);
  write(hud.lap, 'Lap ' + lap + '/' + LAPS);
  if (lap > (S.myLap || 1) && !S.fin.includes(G.me)) {
    S.myLap = lap;
    G.audio?.play?.(lap == LAPS ? 'lastlap' : 'lap', { own: true });
  }
  // the music follows the race: every lap hotter, more with somebody on my tail, all of it on the last
  const near =
    G.self() && [...G.players.values()].some((p) => p.id !== G.me && !p.dummy && p.p.distanceTo(G.self().p) < 12);
  if (G.audio && G.time > GO) {
    G.audio.intensity = Math.max(G.audio.intensity, lap == LAPS ? 1 : 0.2 + lap * 0.12 + (near ? 0.2 : 0));
  }
  // said when it is my own last one, whatever the leader is on
  if (lap == LAPS && !S.lastLap && !S.fin.includes(G.me)) {
    S.lastLap = true;
    X.say('Last lap');
  }
  const item = S.hold.get(G.me) || '';
  if (hud.item._k !== item) {
    hud.item._k = item;
    // its name under it all the while it is held: a bare picture is not understood
    hud.item.innerHTML = item ? ICON[item] + '<s>' + NAMES[item] + '</s>' : '';
    hud.item.className = 'vk-item' + (item ? ' has' : '');
    hud.item.setAttribute('aria-label', NAMES[item] || 'No item');
  }
  const me = G.self(),
    s = S.seg[((Math.floor(Math.max(q, -1) / CP) + 1) * CP) % S.N];
  if (me) {
    const a = Math.round(wrap(Math.atan2(me.p.x - s.p.x, me.p.z - s.p.z) - me.yaw) * 20) / 20;
    if (hud.arrow._a !== a) {
      hud.arrow._a = a;
      hud.arrow.style.transform = `rotate(${-a}rad)`;
    }
  }
  hint();
  const n = G.time < GO && G.time > GO - 3 ? Math.ceil(GO - G.time) : 0;
  if (hud.count.hidden == !!n) {
    hud.count.hidden = !n;
  }
  if (n && hud.count._t !== n) {
    write(hud.count, n);
    G.audio?.play?.('countdown', { own: 1 });
    hud.count.style.animation = 'none';
    void hud.count.offsetWidth;
    hud.count.style.animation = '';
  }
}
