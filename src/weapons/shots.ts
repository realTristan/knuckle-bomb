// Everything that flies or stands in the world after a trigger pull: rockets, thrown things, puddles, black holes.
// This file is the front door and puts the behaviours (TYPES) together, including those the weapon packs bring.
//   shots/flight.ts  add, step, drop      shots/hit.ts    what they meet      shots/air.ts    shooting them down
//   shots/looks.ts   meshes and skins     shots/bits.ts   small shared parts  shots/toys.ts   stand in shapes
//   shots/blasts.ts, thrown.ts, big.ts    how each of the first weapons' things behaves
// Careful: import from here, not from shots/, or the packs' behaviours may not be registered yet. A new type needs an
// entry in TYPES (through its pack's shots), and maybe CAP, PUSH, SILENT (flight, air). Late joiners get it
// by themselves (../late.ts).
import { BLASTS } from './shots/blasts.ts';
import { THROWN } from './shots/thrown.ts';
import { BIG } from './shots/big.ts';
import { MORE } from '../guns/index.ts';
import { LOOK, basic, shared, EDGE } from './shots/looks.ts';
import { CAP, live, owners, add, drop, muzzle, near } from './shots/flight.ts';
import { PUSH, rayShots, shootDown, pushShots, sendBack } from './shots/air.ts';
import { kit } from '../guns/kit.ts';
import { reel, sweep, bounce, face, boom, strike, owner, hitCar } from './shots/hit.ts';
import { rope } from './shots/bits.ts';
import { TOYS } from './shots/toys.ts';
export { live, owners, pool, add, drop, clearShots, dropOwner, tip, muzzle, near, stepShots } from './shots/flight.ts';
export { EDGE, basic, shared } from './shots/looks.ts';
export { sweep, hitCar, bounce, face, boom, owner, reel, strike } from './shots/hit.ts';
export { syncHole, rope } from './shots/bits.ts';
export { rayShots, shootDown, popShot, pushShots, sendBack, onBlast } from './shots/air.ts';

export const TYPES: Record<string, any> = { ...BLASTS, ...THROWN, ...BIG };

// ---- the packs bring their own. look:[mesh, toy stand in, size], cap: most at once, push: the boom box can send it back
for (const w in MORE) {
  for (const k in MORE[w].shots || {}) {
    const T = (TYPES[k] = MORE[w].shots[k]);
    T.w = w;
    LOOK[k] = T.look || ['banana', 'slice', 1];
    CAP[k] = T.cap || 12;
    if (T.push) {
      PUSH.add(k);
    }
  }
}

// [mesh, size] of what flies out of weapon w, for the locker. null when it is a bullet or something without a mesh of its own
export const flier = (w) => {
  for (const k in TYPES) {
    const T = TYPES[k],
      L = LOOK[k];
    if ((T.w || k) === w && !T.make && L) {
      return [L[0], L[2]];
    }
  }
  return null;
};

Object.assign(kit, {
  live,
  owners,
  add,
  drop,
  reel,
  sweep,
  bounce,
  face,
  boom,
  strike,
  owner,
  rope,
  muzzle,
  near,
  hitCar,
  rayShots,
  shootDown,
  pushShots,
  sendBack,
  basic,
  shared,
  toys: TOYS,
  EDGE,
});
