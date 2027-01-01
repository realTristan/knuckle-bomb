// What buggy, tank, helicopter and boat sound like. Same building blocks as the weapons, see js/audio.js.
// ride_*: the engine, asked for about nine times a second with the speed as pitch. Mine is one motor that never stops, others give a beat each
const engine = (o, more) => t => { t.whirr({ hold: .2, down: .5, up: .05, ...o }); more?.(t); };
export default {
  // a hungry cannon under the nose: heavy thuds so close together that they roar, with the barrels whining above
  gun_chopper: {
    cd: .085,
    sound({ noise, tone, crack, thump, whirr, tail, bell, rr }) {
      const f = rr(.95, 1.05);
      whirr({ f: 168, v: .26, parts: [['sawtooth', 1, 1], ['square', 3.01, .3], ['sawtooth', 5.2, .12]], lp: 2400, hold: .14, down: .8 });
      crack(.9, 1700); thump(44 * f, 2.3, .1); noise('lowpass', 1900 * f, 260, .085, 1.5); noise('bandpass', 820 * f, 300, .06, .8, { q: 1.4 });
      if (Math.random() < .3) bell(rr(1500, 1900), [1, 2.6], .09, .1, { dl: .07, own: 1 });
      tail(.14);
    },
    limits: { lim: [.045, 5], loud: .62, reach: 24, prio: 1.6 },
  },
  // a rattling old gun bolted onto the roof, everything on it is loose
  gun_buggy: {
    cd: .1,
    sound({ noise, tone, crack, thump, bell, rr }) {
      const f = rr(.95, 1.05);
      crack(1, 3600); thump(96 * f, 1.6, .06); noise('bandpass', 1500 * f, 700, .05, 1, { q: 1.6 });
      bell(415 * f, [1, 2.71, 4.3], .07, .34); tone('square', 205 * f, 120, .04, .3, { lp: 1500 });
    },
    limits: { lim: [.045, 5], loud: .95, reach: 20, prio: 1.4 },
  },
  // pom pom pom: a fat barrel with water in it
  gun_boat: {
    cd: .13,
    sound({ noise, tone, crack, thump, tail, rr }) {
      const f = rr(.95, 1.05);
      crack(.55, 1200); thump(66 * f, 2, .13); tone('sine', 520 * f, 130, .1, .8, { a: .001, hard: 1 }); noise('lowpass', 1100, 200, .1, .9);
      noise('bandpass', 2600, 5200, .09, .28, { q: 2, dl: .05 }); tail(.1);
    },
    limits: { lim: [.06, 5], loud: .95, reach: 22, prio: 1.4 },
  },
  // the ground jumps, then the breech slams open and the case rolls away
  gun_tank: {
    cd: 1.25,
    sound({ noise, tone, crack, thump, bell, tail, dip }) {
      crack(1.3, 1500); thump(33, 2.6, .5); tone('triangle', 130, 30, .4, 1.1, { hard: 1 });
      noise('lowpass', 3400, 70, .9, 1.5, { rv: .8 }); noise('bandpass', 420, 120, .5, .9, { q: .7 });
      bell(310, [1, 1.52, 2.7, 4.1], .35, .34, { dl: .42, own: 1 }); thump(90, .7, .09, { dl: .42, own: 1 }); bell(1250, [1, 2.4], .2, .12, { dl: .74, own: 1 });
      tail(.7); dip(.25, .8);
    },
    limits: { lim: [.3, 3], loud: 1.3, reach: 34, prio: 3 },
  },
  // clunk, off the rail, and it screams down
  gun_rocket: {
    cd: .9,
    sound({ noise, tone, crack, thump, bell, tail }) {
      bell(260, [1, 1.9, 3.3], .09, .4); thump(70, 1.5, .14, { dl: .03 }); crack(.7, 1000, { dl: .03 });
      noise('bandpass', 700, 3200, .55, 1.3, { q: .9, a: .04, dl: .03, stay: .2, rv: .4 }); tone('sawtooth', 900, 210, .6, .26, { dl: .05, a: .03, lp: 2200, vib: [41, 45] });
      tail(.35);
    },
    limits: { lim: [.2, 3], loud: .62, reach: 26, prio: 2 },
  },
  // whop whop whop, on a beat of its own, and a turbine on top
  ride_chopper: {
    sound({ noise, thump, tone, whirr, beat }) {
      const dl = beat(.1);
      thump(52, 1, .07, { dl }); noise('bandpass', 420, 130, .085, 1.3, { q: .8, dl, a: .012 }); noise('highpass', 2600, 1600, .03, .1, { dl: dl + .02 });
      whirr({ f: 640, v: .1, parts: [['triangle', 1, 1], ['sawtooth', 1.49, .3], ['noise', 4, .9, 2]], lp: 4200, hold: .22, down: 1.2, up: .3 });
    },
    limits: { lim: [.06, 4], loud: .5, reach: 22, prio: .8 },
  },
  ride_buggy: {
    sound: engine({ f: 74, v: .5, parts: [['sawtooth', 1, 1], ['square', .5, .7], ['sawtooth', 2.02, .45], ['noise', 9, .6, 1]], lp: 1250 }),
    limits: { lim: [.06, 4], loud: .5, reach: 14, prio: .7 },
  },
  ride_tank: {
    sound: engine({ f: 38, v: .8, parts: [['sawtooth', 1, 1], ['square', 1.51, .6], ['sawtooth', .5, .8], ['noise', 11, .8, .8]], lp: 620 },
      ({ noise, rr }) => noise('bandpass', rr(1500, 2300), 900, .03, .3, { q: 4 })),       // tracks
    limits: { lim: [.06, 4], loud: .6, reach: 18, prio: .8 },
  },
  ride_boat: {
    sound: engine({ f: 96, v: .42, parts: [['square', .5, .8], ['sawtooth', 1, 1], ['sawtooth', 1.98, .5], ['noise', 7, 1.2, .7]], lp: 1900 },
      ({ noise, rr }) => noise('bandpass', rr(700, 1100), 500, .1, .22, { q: .7, a: .02 })),  // the water along the hull
    limits: { lim: [.06, 4], loud: .5, reach: 16, prio: .7 },
  },
};
