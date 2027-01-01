import OLD from './old.js';
// What buggy, tank, helicopter and boat sound like. Same building blocks as the weapons, see README.md.
// ride_*: the engine, asked for about nine times a second with the speed as pitch. Mine is one motor that never stops, others give a beat each.
// A wave at .25 of the pitch is too low for a note: one hears each stroke of the engine
const engine = (o, more) => t => { t.whirr({ hold: .2, down: .5, up: .05, ...o }); more?.(t); };
export default {
  // the same minigun that one carries, hung under the nose
  gun_chopper: { cd: .062, sound: OLD.minigun.sound, limits: { lim: [.045, 5], loud: .9, reach: 24, prio: 1.6 } },
  // tanka tanka: bolted onto the roof with two screws, and two tins to catch the cases
  gun_buggy: {
    cd: .1,
    sound({ take, streak }) {
      const n = streak(.25) % 2;
      take('gun_buggy' + n, .2, p => { p.crack(1, 4200); p.struck('tin', n ? 620 : 410, 1.3, { d: .4, hard: 2 }); p.tone('sine', 300, 110, .04, .9); p.struck('tin', n ? 2500 : 2100, 1.2, { dl: .05, d: .4, hard: 2 }); }, n ? .5 : 1, { takes: 4, wild: .04 });
    },
    limits: { lim: [.045, 5], loud: .51, reach: 20, prio: 1.4 },
  },
  // pom pom pom: a fat barrel with water in it, and each shot goes plip
  gun_boat: {
    cd: .13,
    sound({ take, tail }) {
      take('gun_boat', .24, p => { p.struck('skin', 105, 1.1, { d: .35, hard: 2 }); p.noise('lowpass', 1300, 260, .05, .9, { a: .001 }); p.tone('sine', 250, 1000, .05, 1, { dl: .03, stay: .5 }); p.noise('bandpass', 2600, 5600, .08, .5, { dl: .05, a: .01 }); }, 1, { takes: 4, wild: .05 });
      tail(.1);
    },
    limits: { lim: [.06, 5], loud: .51, reach: 22, prio: 1.4 },
  },
  // the whole hull rings. Then the breech opens and the case falls on the floor
  gun_tank: {
    cd: 1.25,
    sound({ take, tail, dip }) {
      take('gun_tank', 1.3, p => {
        p.crack(1.5, 1500); p.blast(5200, .2, 1.1, { dirt: 6 }); p.drop(33, 1, .42, { dirt: 7 }); p.struck('tin', 88, 1, { d: 2.5, hard: 2 }); p.blast(1900, .22, .45, { dl: .24 }); p.room('hall', .12);
        p.part('hinge', .7, { dl: .62, size: 2.2 }); p.struck('tin', 260, .6, { dl: .75, d: 1.6 }); p.drops('brass', 740, 4, .3, { dl: .9, gap: .13, d: .3 });
      }, 1);
      tail(.7); dip(.25, .8);
    },
    limits: { lim: [.3, 3], loud: 2, reach: 34, prio: 3 },
  },
  // clunk, off the hook, and piiiuuuu all the way down
  gun_rocket: {
    cd: .9,
    sound({ take }) {
      take('gun_rocket', .95, p => {
        p.part('clack', 1, { size: 2.6 }); p.struck('steel', 290, .7, { d: .15 }); p.struck('log', 105, 1, { dl: .05 });
        p.tone('sine', 1750, 430, .8, .55, { dl: .06, a: .05, stay: .7, vib: [7, 14] }); p.tone('triangle', 1763, 437, .8, .2, { dl: .06, a: .05, stay: .7 }); p.noise('bandpass', 3500, 900, .8, .6, { dl: .06, a: .05, stay: .6, q: 3 });
      }, 1);
    },
    limits: { lim: [.2, 3], loud: .26, reach: 26, prio: 2 },
  },
  // whop whop whop, on a beat of its own, and a turbine on top
  ride_chopper: {
    sound({ take, whirr, beat }) {
      const dl = beat(.1);
      take('ride_chopper', .14, p => { p.air(420, .11, 1, { at: .25, q: .8 }); p.drop(54, 1.1, .085, { dirt: 5, from: 1.5 }); p.struck('skin', 120, .8, { d: .2 }); }, 1, { dl });
      whirr({ f: 640, v: .045, parts: [['triangle', 1, 1], ['sawtooth', 1.49, .3], ['noise', 4, .9, 2]], lp: 4200, hold: .22, down: 1.2, up: .3 });
    },
    limits: { lim: [.06, 4], loud: .5, reach: 22, prio: .8 },
  },
  // four fat cylinders without a silencer
  ride_buggy: {
    sound: engine({ f: 82, v: .5, parts: [['sawtooth', 1, 1], ['square', .25, 1.2], ['sawtooth', .5, .9], ['sawtooth', 3.02, .5], ['noise', 9, .3, 1]], lp: 1100 }),
    limits: { lim: [.06, 4], loud: .5, reach: 14, prio: .7 },
  },
  // it does not drive, it pushes the ground away. Every link of the track lands on its own
  ride_tank: {
    sound: engine({ f: 41, v: .8, parts: [['sawtooth', 1, 1], ['square', .25, 1.4], ['sawtooth', .5, 1], ['square', 1.51, .5], ['noise', 5, .5, .7]], lp: 260, up: .12 },
      ({ take, rr }) => take('ride_tank', .16, p => { p.struck('tin', p.rr(520, 680), 1, { d: .8, hard: 1.5 }); p.struck('stone', 260, 1); p.noise('bandpass', 1300, 800, .07, .8, { dl: .02, a: .02, grain: 2500 }); }, rr(.45, .7), { takes: 5, wild: .08 })),
    limits: { lim: [.06, 4], loud: .6, reach: 18, prio: .8 },
  },
  // an outboard that gargles, and a hull that slaps the waves
  ride_boat: {
    sound: engine({ f: 205, v: .42, parts: [['square', .125, .9], ['square', .5, .5], ['sawtooth', 1, .8], ['sawtooth', 1.98, .8], ['sawtooth', 4.01, .4], ['noise', 9, 1.2, .7]], lp: 3600 },
      ({ take, rr }) => take('ride_boat', .2, p => { p.noise('lowpass', 1500, 420, .15, 1, { a: .03, q: 3 }); p.struck('flesh', 120, .6); p.tone('sine', p.rr(260, 420), p.rr(600, 900), .05, .3, { dl: .05, stay: .3 }); }, rr(.15, .4), { takes: 5, wild: .1 })),
    limits: { lim: [.06, 4], loud: .5, reach: 16, prio: .7 },
  },
  // a heavy motor under the floor, and hydraulics that sigh
  ride_mech: {
    sound: engine({ f: 62, v: .45, parts: [['sawtooth', 1, 1], ['square', .5, .7], ['sawtooth', 2.02, .5], ['sine', 7.9, .2], ['noise', 6, .8, .7]], lp: 1500 },
      ({ take, rr }) => take('ride_mech', .24, p => { p.tone('sawtooth', p.rr(240, 330), p.rr(420, 560), .16, .25, { a: .06, lp: 1600 }); p.noise('highpass', 3000, 4600, .12, .35, { dl: .08, a: .04 }); }, rr(.2, .45), { takes: 5, wild: .08 })),
    limits: { lim: [.06, 4], loud: .5, reach: 18, prio: .7 },
  },
};
