// Goo, rocks, cases and cars in the air. They fly in the same arc on every screen ('zspit', zbag, zboss add to D.shots);
// only the host says who is hurt where they land. look.ts draws them. airborne() and landing() carry them, the cases and
// the patches on the ground to a late joiner.
// Careful: whatever new kind of thing flies or lies about must go through here, or it is gone for a late joiner.
import { V, arr, clamp } from '../core.ts';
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
// ---------- for a late joiner ----------
const r = (p) => arr(p).map((x) => Math.round(x * 100) / 100);
const flying = (q) => [q.k, r(q.from), r(q.to), +(G.time - q.at).toFixed(2), q.t, q.by ?? null];
/** What is in the air and what lies on the ground. */
export const airborne = () => ({
  shots: D.shots.slice(0, 40).map(flying),
  lobs: (D.lobs || []).slice(0, 40).map(flying),
  patches: (D.patches || []).slice(0, 40).map((q) => [q.k, r(q.p), +(G.time - q.at).toFixed(2)]),
});
const spot = (p) => Array.isArray(p) && p.length == 3 && p.every(Number.isFinite);
const flown = (l) =>
  (Array.isArray(l) ? l.slice(0, 40) : [])
    .filter((q) => Array.isArray(q) && typeof q[0] === 'string' && spot(q[1]) && spot(q[2]) && q[4] > 0)
    .map(([k, from, to, age, t, by]) => ({
      k,
      from: V(...(from as [number, number, number])),
      to: V(...(to as [number, number, number])),
      p: V(...(from as [number, number, number])),
      at: G.time - clamp(+age || 0, 0, 30),
      t: Math.min(30, +t),
      by: typeof by === 'string' ? by : null,
    }));
/** Takes over what the host had; checks every field. */
export function landing(a) {
  if (!a || typeof a !== 'object') {
    return;
  }
  D.shots.length = 0;
  D.shots.push(...flown(a.shots));
  D.lobs = flown(a.lobs);
  D.patches = (Array.isArray(a.patches) ? a.patches.slice(0, 40) : [])
    .filter((q) => Array.isArray(q) && (q[0] == 'fire' || q[0] == 'slime') && spot(q[1]))
    .map(([k, p, age]) => ({ k, p: V(...(p as [number, number, number])), at: G.time - clamp(+age || 0, 0, 30), next: G.time }));
}
