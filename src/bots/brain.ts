// One bot's memory. Its character is set once; fresh() resets everything else at every spawn.
// Careful: a new field of the brain belongs in fresh(), or it leaks into the next life.
import { pick, rr, V, G } from '../core.ts';
import { makeBody, clean } from './body.ts';
import { brains, S } from './state.ts';
import { CAST, THINK } from './table.ts';

// ---------- thinking ----------
export function brain(p) {
  let b = brains.get(p.id);
  if (b) {
    return b;
  }
  const who = CAST.find((c) => c[0] == p.name) || pick(CAST);
  b = {
    brave: who[1],
    zip: who[2],
    greed: who[3],
    drives: who[4],
    taunts: who[5],
    bias: rr(-0.08, 0.08),
    body: makeBody(),
    ride: null,
    path: [],
    seen: new Map(),
    goalP: V(),
    anchor: V(),
    wall: V(),
    fav: {},
    at: -1,
    last: -1,
  };
  for (const k of p.load) {
    b.fav[k] = rr(0, 0.5);
  }
  fresh(b);
  brains.set(p.id, b);
  return b;
}

/** Reset all that must not survive a death or a new match. */
export function fresh(b) {
  clean(b.body);
  b.seen.clear();
  b.path.length = 0;
  Object.assign(b, {
    think: ((S.order++ % 7) * THINK) / 7,
    target: null,
    goal: '',
    goalT: 0,
    want: false,
    at: -1,
    last: -1,
    react: 0,
    track: 0,
    lostT: 0,
    ex: 0,
    ey: 0,
    tx: 0,
    ty: 0,
    errT: 0,
    high: false,
    idle: 0,
    burst: 0,
    rest: 0,
    side: Math.random() < 0.5 ? 1 : -1,
    sideT: 0,
    hopT: G.time + rr(0.5, 2),
    slideT: 0,
    anchorT: G.time,
    tries: 0,
    freeT: 0,
    fx: 0,
    fz: 0,
    swapT: 0,
    goldOff: 0,
    hurtBy: null,
    hurtT: -9,
    taunt: 0,
    powerT: 0,
    scan: 0,
    rideT: 0,
    rideOff: 0,
    backT: 0,
    jets: false,
    lowWall: false,
    duel: false,
    cheer: 0,
    hid: 0,
    hidAt: 0,
    open: 0,
    nerve: rr(1.5, 3.5),
    coverOff: 0,
    unseen: 9,
    from: G.time,
    zoomT: 0,
  });
}
