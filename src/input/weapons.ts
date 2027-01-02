// Choosing a weapon by number or by cycling. Used by keys, wheel, pad and touch. In a vehicle cycling is the horn.
import { G } from '../core.ts';
import { tap } from './state.ts';

/** Take weapon number i of my load. */
export function pickWeapon(i) {
  const me = G.self(),
    k = me?.load[i];
  // one weapon or an empty hand: whoever holds it that way says why
  if (me && (me.load.length < 2 || !me.w)) {
    G.local('noswap');
  }
  if (k) {
    G.weapons?.select?.(k);
  }
}

/** Next or previous weapon; honks in a vehicle. */
export function cycle(n) {
  const p = G.self();
  // nothing to swap in a ride: these buttons are its horn
  if (G.vehicles?.of?.(G.me)) {
    tap.reload = true;
    return;
  }
  if (!p?.load.length) {
    return;
  }
  const at = Math.max(0, p.load.indexOf(p.w));
  pickWeapon((at + n + p.load.length) % p.load.length);
}
