// What I see and hear when I hurt somebody: the hit mark, the numbers (small quick hits add up into one) and the short
// freeze of the picture. Only for hits of my own, on my screen. Called from the 'hurt' and 'zhurt' events.
import { G } from '../core.ts';
import { centre, sound } from './util.ts';
import { e1 } from './state.ts';

// numbers, tick and bonk when I hurt somebody. Small quick hits add up into one number
let sum = 0;

let sumT = -9;

let sumId = null;

export function feedback(d) {
  if (d.by !== G.me || d.id === G.me || !(d.dmg > 0)) {
    return;
  }
  const p = G.target(d.id);
  if (!p) {
    return;
  }
  centre(p, e1);
  e1.y += d.head ? 1.5 : 0.7;
  G.fx?.hitmark?.(!!d.head);
  sound('hit', e1, { own: true, w: d.w });
  if (d.head) {
    sound('head', e1, { own: true });
  }
  const same = sumId === d.id && G.time - sumT < 0.13 && G.time >= sumT;
  if (d.dmg >= 12 || d.head || !same) {
    const n = Math.round(d.dmg + (sumId === d.id ? sum : 0));
    sum = 0;
    sumId = d.id;
    sumT = G.time;
    if (n > 0) {
      let picked3;
      if (d.head) {
        picked3 = 34;
      } else if (n > 45) {
        picked3 = 30;
      } else {
        picked3 = 22;
      }
      G.fx?.pop?.('' + n, e1, picked3, d.head ? '#ffcb1f' : '#fff');
    }
  } else {
    sum += d.dmg;
  }
  if (G.time - stopT > 0.1 || G.time < stopT) {
    stopT = G.time;
    G.hitstop(d.dmg > 40 ? 0.05 : 0.012);
  }
}

let stopT = -9;
