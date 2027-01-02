// Paints the sounds of the guns in play before they are needed, one small step per frame, and rests longer on a slow
// computer. audio.update calls warm(). st.dry makes a recipe only say which buffers it needs.

import { G, skinOf } from '../core.ts';
import { endOf } from '../skins/ends.ts';
import { S } from './recipes.ts';
import { SHOTS, dressed, ofGun } from './guns.ts';
import { st } from './state.ts';

const COMMON = [
    'hit',
    'boom',
    'pop',
    'slam',
    'land',
    'step',
    'jet',
    'slide',
    'swap',
    'loaded',
    'reload',
    'empty',
    'bigboom',
    'impact_block',
    'impact_break',
    'impact_ground',
    'impact_stone',
    'impact_metal',
    'impact_wood',
  ],
  todo = COMMON.map((n) => [() => S[n](), 20] as [() => void, number]),
  seen = new Set();
let pulse = 0,
  rest = 0; // a slow computer rests longer in between
function soon(name, skin, all?) {
  const key = name + '|' + skin + (all ? '*' : '');
  if (!SHOTS[name] || seen.has(key)) {
    return;
  }
  seen.add(key);
  todo.push([dressed(S[name], name, skin), 20]);
  if (endOf(skin)) {
    soon('end_' + endOf(skin), 0);
  } // how this skin sends somebody off
  if (all) {
    for (const n in S) {
      if (n.startsWith(name + '_')) {
        todo.push([S[n], 20]);
      }
    }
    for (const n of ['hit', 'head', 'ko']) {
      todo.push([dressed(ofGun(n, name), n, skin), 20]);
    }
  }
}
/** Each frame: paints one queued sound ahead of time, resting longer on a slow computer. */
export function warm() {
  if (++pulse % 30 == 0) {
    for (const p of G.players.values()) {
      if (p.w) {
        soon(p.w, p.look ? skinOf(p.look, p.w) : 0, p.id === G.me);
      }
    }
  }
  const t = performance.now();
  if (t < rest || !todo.length) {
    return;
  }
  st.dry = true;
  st.fresh = 0;
  st.cur = { key: 'dry', own: true, pitch: 1, near: 0 };
  try {
    todo[0][0]();
  } finally {
    st.dry = false;
    st.cur = null;
    if (!st.fresh || --todo[0][1] < 0) {
      todo.shift();
    }
    rest = performance.now() * 11 - t * 10;
  }
}
