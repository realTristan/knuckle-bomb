import OLD from './old.js';
// What buggy, tank, helicopter and boat sound like. Same building blocks as the weapons, see README.md.
// ride_*: the engine, asked for about nine times a second with the speed as pitch. Mine is one motor that never stops, others give a beat each.
// A wave at .25 of the pitch is too low for a note: one hears each stroke of the engine
const engine = (o, more) => t => { t.whirr({ hold: .2, down: .5, up: .05, ...o }); more?.(t); };
const GUN = { cd: .062, sound: OLD.minigun.sound, limits: { lim: [.045, 5], loud: .9, reach: 24, prio: 1.6 } };
const ROCKET = { cd: .9, sound: OLD.rpg.sound, limits: { lim: [.2, 3], loud: .8, reach: 26, prio: 2 } };
export default {
  // every mounted gun is the minigun that one carries, every rocket the one of the rocket launcher
  gun_chopper: GUN, gun_buggy: GUN, gun_boat: GUN,
  gun_rocket: ROCKET,
  // the same tube, a good deal bigger (js/vehicles.js plays it lower)
  gun_tank: { ...ROCKET, cd: 1.25, limits: { lim: [.3, 3], loud: 1.2, reach: 34, prio: 3 } },
  // whop whop whop, on a beat of its own, and a turbine on top
  ride_chopper: {
    sound({ take, whirr, beat }) {
      const dl = beat(.1);
      take('ride_chopper', .14, p => { p.air(420, .11, 1, { at: .25, q: .8 }); p.drop(54, 1.1, .085, { dirt: 5, from: 1.5 }); p.struck('skin', 120, .8, { d: .2 }); }, 1, { dl });
      whirr({ f: 640, v: .045, parts: [['triangle', 1, 1], ['sawtooth', 1.49, .3], ['noise', 1.5, .6, 2]], lp: 2600, hold: .22, down: 1.2, up: .3 });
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
    sound: engine({ f: 205, v: .42, parts: [['square', .125, .9], ['square', .5, .5], ['sawtooth', 1, .8], ['sawtooth', 1.98, .8], ['sawtooth', 4.01, .4], ['noise', 5, .8, .7]], lp: 2400 },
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
