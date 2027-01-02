// The numbers an honest page stays within: events a second, and for each weapon shots a second, most harm of one shot,
// how much can be saved up and its reach. Guns of the packs (src/guns) follow from their MORE entry.
// Careful: a new or stronger weapon that is not covered here (or a new weapon upgrade) gets honest players refused:
// their shots show, their hits do nothing for others, and they collect strikes. Harm without a gun is in CAR and BODY.

import { WEAPONS } from '../../core.ts';
import { MORE } from '../../guns/index.ts';

// events a second and burst, for each player the sender controls
export const RATE: Record<string, [number, number]> = {
  hi: [3, 12],
  huse: [20, 30],
  den: [3, 8],
  denuse: [5, 10],
  drone: [14, 20],
  shot: [32, 40],
  hit: [60, 80],
  hurt: [60, 80],
  die: [0.42, 2],
  spawn: [0.5, 3],
  boom: [14, 30],
  status: [12, 24],
  take: [3, 6],
  pow: [0.5, 12],
  brings: [0.5, 10],
  emote: [1.5, 4],
  act: [5, 12],
  veh: [45, 60],
  vteam: [2, 10],
  rank: [0.2, 3],
  zstock: [8, 20],
  zneed: [4, 8],
  vpoint: [10, 30],
  vx: [60, 140],
  vq: [25, 50],
  score: [25, 60],
  rebuild: [30, 200],
  chaos: [0.06, 3],
  chaosgo: [0.03, 2],
  chaosend: [0.06, 3],
  crate: [0.1, 5],
  golden: [1, 6],
  brk: [20, 40],
  nana: [20, 60],
  slap: [6, 10],
  slam: [2, 4],
  zhit: [120, 240],
  zbreak: [0.3, 3],
  zwave: [0.3, 3],
  zover: [0.05, 2],
  zdown: [2, 16],
  zup: [2, 16],
  zdie: [30, 60],
  zbite: [24, 48],
  zs: [12, 24],
  zspit: [8, 24],
  zpop: [8, 16],
  zstomp: [2, 6],
  zbag: [10, 30],
  zpull: [8, 20],
  zzap: [8, 20],
  zlob: [14, 40],
  zfx: [30, 80],
  zbuy: [3, 8],
  zbought: [6, 16],
  zuse: [2, 5],
  zride: [6, 10],
  zesc: [10, 30],
  zsec: [8, 20],
  zboss: [8, 20],
  pop: [12, 20],
  over: [0.05, 2],
  rematch: [0.2, 2],
  duelround: [0.3, 3],
  duelend: [0.3, 3],
  dagain: [0.5, 4],
  hround: [0.3, 3],
  hend: [0.3, 3],
  hhit: [2, 8],
  hitem: [3, 12],
  hdo: [40, 60],
  hshot: [14, 20],
  hswing: [6, 8],
  look: [0.5, 4],
  say: [0.7, 3],
  vote: [2, 6],
  ballot: [0.2, 3],
  cup: [1, 6],
  ready: [2, 6],
  shopgun: [2, 10],
  hput: [10, 14],
  hbrk: [20, 40],
  hpop: [3, 6],
  place: [1, 14],
  smash: [6, 12],
  gun: [4, 8],
  phit: [30, 45],
  prop: [40, 300],
  wagon: [3, 12],
};
// each weapon: shots a second, the most one shot can do to one player, how much of that can be saved up, and its reach in metres
export const GUN = {
  minigun: [10, 24, 240],
  flame: [10, 40, 300, 32],
  shotgun: [4.3, 185, 370, 45],
  sniper: [1.25, 200, 400],
  rpg: [1.8, 180, 540],
  glove: [2.1, 90, 180, 22],
  boomerang: [3, 200, 400],
  jam: [1.8, 150, 450],
  bees: [3.1, 90, 450],
  freeze: [8.7, 60, 300],
  toaster: [2.7, 90, 360],
  bubble: [3.8, 60, 300],
  plunger: [2.2, 90, 270],
  boombox: [3.6, 90, 180, 25],
  disco: [1.9, 100, 300],
  piano: [0.2, 420, 840],
  blackhole: [0.2, 250, 500],
  nuke: [0.2, 400, 800],
};
// harm without a gun: damage a second and at once, and reach. The cars only count for somebody who was just driving one
export const CAR: Record<string, number[]> = {
    buggy: [130, 240],
    tank: [130, 300],
    chopper: [160, 240],
    boat: [140, 240],
  },
  BODY = { slam: [45, 80, 14] },
  WHACK = [20, 40, 8];
// explosions: how wide, how many a second and at once, and the gun they come from
export const BOOM: Record<string, any[]> = {
  rpg: [3.6, 1.8, 5],
  jam: [3.3, 1.8, 6],
  disco: [6.1, 1.9, 5],
  piano: [7.1, 0.2, 3],
  blackhole: [7.6, 0.2, 3],
  suck: [5.3, 2.2, 7, 'blackhole'],
  nuke: [9.6, 0.2, 3],
  tank: [5.1, 2, 4],
  chopper: [4.3, 2, 4],
};
// the packs say what one shot can do, the rest follows from how fast they fire
for (const k in MORE) {
  const { rate: r, most, total = 0, reach, batch, boom } = MORE[k],
    all = Math.max(most, total);
  GUN[k] = [batch ? 10 : r * 1.08, all, all * Math.max(2, Math.ceil(r)), reach];
  if (boom) {
    BOOM[k] = [boom + 0.1, r * 1.08, Math.max(3, r * 3)];
  }
}
// used once or slow to load, and a streak item does its harm in many blasts: shots and harm a second, blasts
Object.assign(GUN, {
  bigboy: [0.2, 350, 700],
  airstrike: [0.2, 330, 660],
  meteor: [0.2, 400, 800],
  nukelauncher: [0.3, 226, 452],
});
Object.assign(BOOM, {
  bigboy: [8.1, 1.8, 4],
  airstrike: [4.1, 8, 10],
  meteor: [7.1, 4, 8],
  nukelauncher: [7.1, 0.3, 3],
});
// pack j: each lasts a while and does its harm many times over
Object.assign(GUN, {
  orbital: [0.2, 520, 1040],
  giant: [0.2, 600, 1200],
  ghosttrain: [0.2, 340, 680],
  tornado: [0.2, 420, 840],
  mechdrop: [0.2, 160, 320],
});
Object.assign(BOOM, {
  orbital: [7.1, 14, 34],
  giant: [9.1, 6, 14],
  ghosttrain: [8.6, 9, 24],
  tornado: [8.1, 4, 12],
  mechdrop: [5.1, 0.5, 3],
});
CAR.mech = [420, 760];
BOOM.mech = [8.6, 16, 40];
// room for weapon upgrades: harder hits, quicker swings and every tenth shot a blast, or a bigger one
for (const k in GUN) {
  if (WEAPONS[k]?.power) {
    continue;
  }
  const g = GUN[k],
    b = BOOM[k];
  g[0] *= 1.18;
  g[1] *= 1.4;
  g[2] *= 1.4;
  if (b) {
    b[0] *= 1.36;
  } else {
    BOOM[k] = [2.7, Math.max(0.5, g[0] * 0.2), 3];
  }
}
// for the tests: shots a second and harm a shot that an honest player can have
export const fair = (k) => GUN[k];
// guns that bundle their shots: how many a second, how many at once, and how much harm may be reported before its shot
export const BATCH = { minigun: [17, 14, 100], flame: [0, 0, 56] };
for (const k in MORE) {
  if (MORE[k].batch) {
    BATCH[k] = [MORE[k].rate * 1.08, 14, Math.ceil(MORE[k].rate * 0.11 + 1) * MORE[k].most * 1.4];
  }
}
for (const k in BATCH) {
  BATCH[k][0] *= 1.18;
} // the faster trigger of a weapon upgrade
// Horror: how often somebody can flash, drop a peel, lunge, say boo and break a wall
export const USE: Record<string, [number, number]> = {
  lamp: [4, 5],
  bat: [1, 2],
  peel: [1.5, 2],
  lunge: [0.25, 2],
  boo: [0.12, 2],
  smash: [4, 6],
  pick: [3, 4],
  hide: [2, 3],
  open: [0.8, 2],
  work: [2.5, 3],
  miss: [1.6, 2],
  claw: [1.5, 2],
  step: [0.12, 2],
  scream: [0.1, 2],
  string: [0.4, 2],
  puppet: [0.12, 2],
};
