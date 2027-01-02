// Which of its weapons fits the distance, and using streak items.
import { WEAPONS, G, rr } from '../core.ts';
import { chaosKind, aim } from './state.ts';
import { level, TIP } from './table.ts';

/** Called when thinking: swap to the gun of the load that suits the distance d (not too often). */
export function weaponFor(p, b, d) {
  if (WEAPONS[p.w]?.power || chaosKind() == 'minigun' || G.time < b.swapT) {
    return;
  }
  let best = p.w,
    top = -9;
  const L = level();
  for (const k of p.load) {
    const D = G.weapons.defs?.[k];
    if (!D || D.power || d < TIP[k]?.min) {
      continue;
    }
    const far = Math.min(D.range, 80);
    let s = (d < far * 0.85 ? 2 : 0) - (Math.abs(far * 0.4 - d) / 22) * L.pick + (b.fav[k] || 0) + (k == p.w ? 0.4 : 0);
    if (D.clip && p.ammo[k] === 0) {
      s -= 1.5;
    }
    if (s > top) {
      top = s;
      best = k;
    }
  }
  if (best != p.w) {
    p.w = best;
    b.swapT = G.time + rr(2, 4) / L.pick;
  }
}

// streak items: out only while they can be used, or a bot would stand there unarmed
export const usable = (p, d) => !!p.power && !WEAPONS[p.w]?.power && d >= (TIP[p.power]?.min || 0);

/** Get the streak item into the hands, and note when. */
export function takeOut(p, b) {
  if (G.weapons.power?.(p)) {
    b.outT = G.time;
  }
}

/** Each think: use a held streak item at a good moment, or put it away again. */
export function streak(p, b) {
  // the mech is called down at the bot's own feet, with or without somebody near
  if (p.power == 'mechdrop') {
    if (p.w != p.power) {
      if (p.ground && !G.vehicles?.of?.(p.id)) {
        takeOut(p, b);
      }
    } else {
      G.weapons.fire?.(p, aim.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)));
    }
    return;
  }
  if (!WEAPONS[p.w]?.power || !p.power) {
    return;
  }
  const foe = G.target(b.target);
  if (!foe?.alive || p.p.distanceTo(foe.p) < (TIP[p.w]?.min || 0) || G.time > (b.outT || 0) + 4) {
    G.weapons.power?.(p);
    b.powerT = 0;
  }
}
