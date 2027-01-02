// Goo, rocks, cases and cars in the air. They fly in the same arc on every screen ('zspit', zbag, zboss add to D.shots);
// only the host says who is hurt where they land. look.ts draws them.
// Careful: D.shots is not in the snapshot, so a late joiner does not see what is in the air.
import { V, arr } from '../core.ts';
import { KINDS } from './kinds.ts';
import * as brain from './brain.ts';
import * as moves from './moves.ts';
import { A, D, G, fromHost, on, rules } from './state.ts';

// ---------- goo and rocks ----------
// what a spitter or the chief throws flies in an arc on every screen. The host says who it hurts where it lands
export function onSpit(d, from) {
  if (!on() || !fromHost(from) || D.shots.length > 40) {
    return;
  }
  const a = V(...d.p);
  D.shots.push({
    k: d.rock ? 'rock' : 'goo',
    from: a,
    to: V(...d.aim),
    p: a.clone(),
    at: G.time,
    t: Math.max(0.1, d.t),
  });
}
/** Every frame: moves what is in the air; the host does the harm where it lands. */
export function fly() {
  for (let i = D.shots.length; i--;) {
    const q = D.shots[i],
      k = (G.time - q.at) / q.t;
    if (k < 1) {
      q.p.lerpVectors(q.from, q.to, k).y += q.t * q.t * 14 * k * (1 - k);
      continue;
    }
    D.shots.splice(i, 1);
    if (q.k == 'case') {
      moves.land(q);
      continue;
    }
    if (q.k == 'car') {
      if (rules()) {
        brain.splash(A.copy(q.to).setY(q.to.y + 1), 3.6, 34, 22);
        // the car blows up and takes blocks with it. The harm is the splash above
        G.weapons?.explode?.(A, 3.2, 0, null, 'mechwreck');
      }
      G.fx?.shake?.(0.4);
      continue;
    }
    const rock = q.k == 'rock';
    // a boulder breaks what it lands on
    if (rock && rules()) {
      G.send('boom', { p: arr(q.to), r: 2.2, w: 'zsmash', by: null, s: (Math.random() * 1e9) | 0 });
    }
    if (rules()) {
      brain.splash(A.copy(q.to).setY(q.to.y + 1), rock ? 2.8 : 2, rock ? 28 : KINDS.spitter.dmg, rock ? 16 : 5);
    }
  }
}
