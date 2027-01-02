// What has hold of me, on my own screen: one word with a ring that runs out, a coloured edge, how to get out,
// and the two charges of the fling under the crosshair. Looks only, the rules are in rules.ts. The HUD calls frame()
// and reset(). A new status needs a line in KINDS (and in ENDS if it breaks with a bang).

import { G } from './core.ts';
import { button } from './hints.ts';

// first one that is on names the box
const KINDS = [
  ['ice', 'Frozen'],
  ['bubble', 'Bubbled'],
  ['stun', 'Dazed'],
  ['dance', 'Dancing'],
  ['lift', 'Floating'],
  ['burn', 'On fire'],
  ['shrink', 'Tiny'],
];
const ENDS = { ice: 'Shatter', bubble: 'Pop' };
const most: Record<string, any> = {}; // how long each one was when it began, for the ring
let E = null,
  was = '',
  over = 0,
  told = '',
  refused = -9,
  noFling = 0,
  popped = '';

function build() {
  const hud = document.getElementById('hud');
  const el = (t, c, p) => {
    const e = document.createElement(t);
    e.className = c;
    p.append(e);
    return e;
  };
  const edge = document.createElement('div');
  edge.id = 'stedge';
  hud.prepend(edge);
  const box = el('div', 'stw', hud);
  box.id = 'stw';
  const ring = el('i', '', box),
    word = el('b', '', box),
    mash = el('span', '', box),
    key = el('span', '', mash);
  const pips = [0, 1, 2, 3, 4, 5].map(() => el('u', '', mash));
  const fling = el('div', '', hud);
  fling.id = 'stf';
  const dots = [el('u', '', fling), el('u', '', fling)];
  box.hidden = fling.hidden = edge.hidden = true;
  E = { edge, box, ring, word, mash, key, pips, fling, dots };
  // popped or shattered by somebody: that has its sound already (src/weapons/combat.ts)
  G.on('status', (d) => {
    if (d.id === G.me && !d.t) {
      popped = d.k;
    }
  });
}
// a class that starts its animation again
const again = (e, c) => {
  e.classList.remove(c);
  void e.offsetWidth;
  e.classList.add(c);
};
const left = (me, k) => secondsLeft(me, k);

export function frame(me, cap) {
  if (!E) {
    build();
  }
  const alive = !!me?.alive,
    ride = alive && !!G.vehicles?.of?.(me.id),
    now = performance.now();
  let key = '',
    time = 0;
  for (const [k] of KINDS) {
    const t = alive ? left(me, k) : 0;
    if (!(t > 0)) {
      delete most[k];
      continue;
    }
    most[k] = Math.max(most[k] || 0, t);
    if (!key) {
      key = k;
      time = t;
    }
  }
  // it ends with a bang, also when only the time ran out
  if (was && was != key && alive && ENDS[was] && !(left(me, was) > 0)) {
    if (popped != was) {
      G.audio?.play?.(was == 'ice' ? 'ice' : 'pop', { own: true, pitch: was == 'ice' ? 1.4 : 1 });
    }
    told = ENDS[was];
    over = now + 600;
    again(E.edge, 'burst');
  }
  popped = '';
  was = key;
  const bye = !key && now < over && alive;
  E.box.hidden = !key && !bye;
  E.edge.hidden = E.box.hidden;
  const look = key || (told == 'Pop' ? 'bubble' : 'ice');
  if (E.edge.dataset.k != look) {
    E.edge.dataset.k = look;
  }
  // a fire under the ice still shows
  E.edge.classList.toggle('hot', alive && left(me, 'burn') > 0);
  if (!E.box.hidden) {
    const word = key ? KINDS.find((x) => x[0] == key)[1] : told;
    if (E.word.textContent != word) {
      E.word.textContent = word;
      E.box.dataset.k = look;
    }
    E.ring.hidden = !key;
    if (key) {
      E.ring.style.setProperty('--k', (time / most[key]).toFixed(2));
    }
    E.mash.hidden = key != 'bubble';
    if (key == 'bubble') {
      const html = button('jump', cap);
      if (E.key._h !== html) {
        E.key.innerHTML = E.key._h = html;
      }
      E.pips.forEach((p, i) => p.classList.toggle('on', i < (G.player?.pops || 0)));
    }
    // the trigger did nothing: the word says why
    if (G.weapons?.refused > refused) {
      again(E.box, 'no');
    }
  }
  refused = G.weapons?.refused ?? -9;
  const n = G.player?.charges ?? 2,
    shake = (G.player?.noFling || 0) > noFling;
  noFling = G.player?.noFling || 0;
  E.fling.hidden = !alive || ride || n >= 2 || !!G.horror?.on;
  if (!E.fling.hidden) {
    E.dots.forEach((d, i) => d.classList.toggle('on', i < n));
    if (shake) {
      again(E.fling, 'no');
    }
  }
}
export function reset() {
  was = told = '';
  over = 0;
  refused = -9;
  noFling = 0;
  if (E) {
    E.edge.hidden = E.box.hidden = E.fling.hidden = true;
  }
}

// how long a status still runs. A short stun is not worth a chip
function secondsLeft(me, k) {
  if (k != 'stun') {
    return (me.st[k] || 0) - G.time;
  }
  return me.stun > 0.35 ? me.stun : 0;
}
