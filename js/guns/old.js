// The sounds of the first 18 weapons, in the same form as the packs: sound, sounds, limits. See README.md.
// One idea each, and no two share a pitch range, a rhythm and a length.
export default {
  // a big angry motor, and a dull hammer on top of it
  minigun: {
    sound({ noise, tone, crack, thump, whirr, rr }) {
      const f = rr(.94, 1.06);
      whirr({ f: 92, v: .3, parts: [['sawtooth', 1, 1], ['sawtooth', 2.03, .5], ['square', 6.1, .1]], lp: 1500, hold: .15, down: .9 });
      crack(.6, 2300); thump(62 * f, 1.8, .08); noise('bandpass', 560 * f, 230, .07, .9, { q: 1.1 });
      if (Math.random() < .25) tone('triangle', rr(2600, 3400), 2400, .06, .05, { dl: rr(.15, .3), pan: .5, own: 1 });
    },
    sounds: {
      reload({ ticks, tone, thump }) { ticks(8, .055, 1300, .4, { up: 1.04 }); thump(80, .5, .1, { dl: .48 }); tone('sawtooth', 60, 130, .4, .14, { dl: .1, lp: 700 }); },
      hit({ noise }) { noise('bandpass', 900, 400, .03, .4, { q: 2 }); },
    },
    limits: { lim: [.045, 5], loud: .45, extra: 9 },
  },
  // a hollow tube spits, then the rocket roars away
  rpg: {
    sound({ noise, tone, crack, thump, tail, dip }) {
      crack(.7, 1300); thump(58, 1.4, .2);
      noise('bandpass', 360, 2600, .5, .9, { q: 1.1, a: .22, stay: .2 }); noise('lowpass', 1500, 240, .7, .5, { dl: .3, a: .1, rv: .3 });
      tone('sawtooth', 62, 235, .7, .4, { dl: .04, a: .12, stay: .4, lp: 1100, vib: [33, 26], own: 1 });
      tail(.3); dip(.45, .5);
    },
    sounds: {
      reload({ noise, thump, ticks }) { noise('bandpass', 500, 1700, .24, .6, { q: 3, a: .1 }); thump(95, .8, .12, { dl: .26 }); ticks(2, .09, 1100, .5, { dl: .38 }); },
      hit({ tone }) { tone('sine', 120, 50, .1, .6); },
      // bits of the tube rain down
      boom({ tone, rr }) { for (let i = 4; i--;) { const f = rr(700, 1900); tone('triangle', f, f * .9, .12, .2, { dl: rr(.2, .7), pan: rr(-.5, .5) }); } },
    },
    limits: { loud: .75, reach: 18, extra: 2.8 },
  },
  // two barrels, one a blink after the other, then it snaps open
  shotgun: {
    sound({ noise, tone, crack, thump, tail, ticks, dip }) {
      crack(1, 2600); noise('lowpass', 3000, 400, .07, 1);
      crack(1, 2000, { dl: .065 }); noise('lowpass', 5200, 130, .34, 1.4, { dl: .065, rv: .4 }); noise('bandpass', 850, 180, .16, 1.2, { dl: .065, q: .7 });
      thump(50, 1, .06); thump(42, 1.6, .26, { dl: .065 });
      tail(.45); dip(.3, .4); ticks(2, .12, 1500, .6, { dl: .36, own: 1 });
    },
    sounds: {
      reload({ noise, tone, thump }) { noise('bandpass', 700, 420, .07, .8, { q: 2 }); for (const t of [.2, .34]) { tone('sine', 240, 420, .06, .5, { dl: t }); noise('bandpass', 1200, 800, .03, .4, { dl: t, q: 3 }); } thump(105, .9, .09, { dl: .52 }); noise('bandpass', 2100, 1200, .05, .8, { dl: .52, q: 1.5 }); },
      hit({ noise }) { noise('lowpass', 900, 200, .07, .7); },
    },
    limits: { loud: 1.15, reach: 18, extra: 1.6 },
  },
  // a whip as tall as a house, and a valley that answers
  sniper: {
    sound({ noise, tone, crack, thump, tail, ticks, dip }) {
      crack(1.6, 5600); tone('sawtooth', 6400, 260, .1, .6, { sw: .07, stay: .3 });
      noise('bandpass', 3200, 900, .22, .8, { q: .6 }); thump(88, .8, .1);
      // the valley answers, twice
      noise('bandpass', 1500, 700, .3, .4, { dl: .2, a: .02, rv: .8, pan: -.5 }); noise('bandpass', 1000, 480, .45, .26, { dl: .42, a: .03, rv: 1.2, pan: .5 });
      tail(.7); dip(.2, .6); ticks(2, .17, 2900, .35, { dl: .62, own: 1 });
    },
    sounds: {
      reload({ ticks, noise, thump }) { ticks(1, 0, 3000, .6); noise('bandpass', 1500, 2900, .12, .45, { dl: .1, q: 4 }); noise('bandpass', 2900, 1500, .1, .5, { dl: .4, q: 4 }); thump(150, .5, .06, { dl: .5 }); ticks(1, 0, 2500, .7, { dl: .5 }); },
      hit({ tone }) { tone('sine', 3200, 1500, .09, .25); },
    },
    limits: { loud: .9, reach: 30, extra: 2.1 },
  },
  // boi oi oi oing
  glove: {
    sound({ noise, tone, thump }) {
      noise('lowpass', 1100, 400, .05, 1.1); thump(90, 2.3, .1);
      tone('triangle', 215, 150, .55, .6, { stay: .35, vib: [15, 85] }); tone('sine', 440, 300, .5, .5, { stay: .3, vib: [15, 190] });
      tone('sawtooth', 660, 450, .35, .12, { stay: .3, lp: 2600, vib: [15, 260], own: 1 });
    },
    sounds: { hit({ noise, thump }) { thump(70, 1, .16); noise('lowpass', 1500, 300, .07, .9); } },
    limits: { loud: .4, extra: 5 },
  },
  // whup whup whup, and a hollow banana flute
  boomerang: {
    sound({ noise, tone, thump }) {
      for (let i = 0; i < 4; i++) noise('bandpass', 1150 + i * 130, 700, .05, 1.4 - i * .2, { dl: i * .075, a: .02, q: 1.8, stay: .2 });
      tone('triangle', 590, 830, .28, .3, { stay: .4, vib: [13, 60] }); thump(130, .93, .06);
    },
    sounds: { spin({ noise }) { noise('bandpass', 1100, 650, .06, 1, { a: .03, q: 1.8 }); }, hit({ bell }) { bell(410, [1, 2.4], .09, .5); } },
    limits: { lim: [.1, 4], loud: .55, extra: 2.8 },
  },
  // a spoon pulled out of a full jar. Blorp
  jam: {
    sound({ noise, tone, thump }) {
      tone('sine', 128, 62, .36, 1, { stay: .3, vib: [23, 46], hard: 1 });
      noise('lowpass', 480, 1500, .12, .5, { q: 15 }); noise('lowpass', 1500, 220, .26, .6, { q: 13, dl: .09, stay: .2 });
      tone('sine', 150, 560, .06, .8, { dl: .3, own: 1 }); thump(60, .99, .1);
    },
    sounds: {
      reload({ tone, noise }) { for (let i = 0; i < 4; i++) tone('sine', 170 + i * 50, 320 + i * 80, .07, .5, { dl: i * .11 }); noise('lowpass', 900, 300, .1, .6, { q: 12, dl: .45 }); },
      hit({ noise }) { noise('lowpass', 1600, 300, .1, .6, { q: 12 }); },
      boom({ noise, tone }) { noise('lowpass', 2200, 240, .4, .9, { q: 14 }); for (let i = 0; i < 4; i++) tone('sine', 300 - i * 40, 90, .07, .5, { dl: .2 + i * .1 }); },
    },
    limits: { loud: .6, extra: 3 },
  },
  // a knock on the hive and everybody is angry
  bees: {
    sound({ tone, bell, thump, rr }) {
      const f = rr(.94, 1.06);
      bell(470, [1, 1.62], .05, .7); thump(118, .61, .05);
      tone('sawtooth', 340 * f, 450 * f, .34, .3, { lp: 4200, a: .04, stay: .5, vib: [31, 50] }); tone('sawtooth', 520 * f, 460 * f, .3, .26, { lp: 5200, a: .04, stay: .5, vib: [43, 70] });
      tone('sawtooth', 765 * f, 900 * f, .24, .16, { lp: 6500, a: .05, stay: .4, vib: [37, 110], own: 1 });
    },
    sounds: {
      hum({ tone }) { tone('sawtooth', 210, 270, .22, .34, { lp: 2600, a: .04, vib: [31, 34] }); },
      reload({ tone, bell }) { for (const t of [0, .17, .34]) { bell(300, [1, 1.62], .05, .5, { dl: t }); tone('sawtooth', 215, 290, .12, .22, { dl: t + .02, lp: 2200, vib: [33, 40] }); } },
      hit({ tone }) { tone('sawtooth', 620, 900, .07, .22, { lp: 3500, vib: [60, 120] }); },
    },
    limits: { lim: [.07, 4], loud: .7, extra: 1.8 },
  },
  // one long roar out of a bottle, with sizzling drops in it
  flame: {
    sound({ noise, whirr, rr }) {
      whirr({ f: 1, v: .8, parts: [['noise', 230, 1.5, .7], ['noise', 5200, .5, .7], ['sawtooth', 52, .2]], lp: 9000, hold: .17, down: .45, up: .05 });
      noise('bandpass', rr(300, 480), 220, .08, .6, { a: .02, q: .8 });
      if (Math.random() < .6) noise('bandpass', rr(3600, 5600), 3000, .012, 1, { q: 4, dl: rr(0, .05) });
    },
    sounds: {
      reload({ tone, noise }) { for (let i = 0; i < 5; i++) tone('sine', 250 + i * 45, 170 + i * 45, .06, .5, { dl: i * .085 }); noise('highpass', 3000, 5000, .2, .22, { dl: .45, a: .1 }); },
      hit({ noise }) { noise('highpass', 4200, 2600, .07, .2); },
    },
    limits: { lim: [.06, 3], loud: .5, extra: 10 },
  },
  // ice cubes in a tall glass
  freeze: {
    sound({ noise, bell, thump, rr }) {
      bell(2150 * rr(.94, 1.06), [1, 1.37, 1.93], .24, .5, { rv: .5 });
      noise('highpass', 6000, 3600, .1, .5); noise('bandpass', 1500, 1000, .03, .9, { q: 3, dl: .02 }); thump(112, 1.2, .06);
    },
    sounds: {
      reload({ bell, rr }) { for (let i = 0; i < 5; i++) bell(rr(1700, 2900), [1, 1.37], .1, .35, { dl: i * .08 + rr(0, .03) }); },
      hit({ bell }) { bell(2700, [1, 1.37], .12, .22); },
    },
    limits: { loud: .5, extra: 1.8 },
  },
  // ka chunk, ding
  toaster: {
    sound({ noise, tone, bell, thump }) {
      noise('bandpass', 1300, 900, .03, 1, { q: 2 }); bell(262, [1, 1.47, 2.32], .1, .9); thump(70, 1.3, .1);
      tone('sine', 180, 540, .09, .4, { dl: .03 }); bell(1568, [1, 2.76], .5, .36, { dl: .07, rv: .6 });
    },
    sounds: {
      reload({ ticks, bell, thump }) { ticks(6, .05, 850, .5, { up: 1.1 }); bell(262, [1, 1.47], .09, .7, { dl: .34 }); thump(80, .7, .08, { dl: .34 }); },
      hit({ noise }) { noise('bandpass', 1900, 900, .05, .6, { q: 1.3 }); },
    },
    limits: { loud: .7, extra: 1.8 },
  },
  // three bubbles on their way up, round and clean
  bubble: {
    sound({ tone, noise, thump, rr }) {
      const f = rr(.9, 1.12);
      tone('sine', 300 * f, 1250 * f, .1, .9, { stay: .3 }); tone('sine', 480 * f, 1800 * f, .08, .6, { dl: .085, stay: .3 }); tone('sine', 680 * f, 2500 * f, .07, .5, { dl: .16, stay: .3, own: 1 });
      thump(98, 1.1, .06); noise('bandpass', 3000, 3600, .02, .4, { q: 6 });
    },
    sounds: {
      reload({ tone }) { for (let i = 0; i < 7; i++) tone('sine', 300 + 90 * (i % 3), 480 + 150 * (i % 3), .05, .4, { dl: i * .065 }); },
      hit({ tone }) { tone('sine', 700, 1700, .05, .4); },
    },
    limits: { loud: .4, extra: 2.4 },
  },
  // a cork out of a drain, and the rope runs after it
  plunger: {
    sound({ noise, tone, thump, ticks }) {
      tone('sine', 110, 720, .07, 1.1, { stay: .3, hard: 1 }); noise('lowpass', 1700, 500, .03, 1); thump(78, 1, .12, { dl: .07 });
      ticks(6, .036, 1700, .9, { dl: .11, up: 1.1 });
      tone('sawtooth', 620, 1350, .22, .22, { dl: .1, stay: .4, lp: 2800, own: 1 });
    },
    sounds: { hit({ tone, thump }) { thump(95, .8, .08); tone('sine', 480, 130, .08, .5); } },
    limits: { extra: 2 },
  },
  // the drop: a deep drum, a clap and a fat chord
  boombox: {
    sound({ noise, tone, thump, tail, dip, semi }) {
      thump(43, 1.1, .2, { stay: .3 }); thump(52, .9, .22, { dl: .21 }); noise('bandpass', 1900, 1300, .05, 1, { dl: .1, q: 1 }); noise('bandpass', 1900, 1100, .14, 1, { dl: .12, q: 1 });
      for (const n of [0, 3, 7, 10]) tone('sawtooth', 262 * semi(n), 262 * semi(n), .28, .34, { stay: .5, lp: 3600, own: n > 7 });
      tail(.3); dip(.5, .25);
    },
    sounds: { hit({ thump }) { thump(52, 1, .18); } },
    limits: { loud: 1.2, extra: 2.6 },
  },
  // pyooo: the falling drum of every dance floor, and glitter
  disco: {
    sound({ noise, tone, thump, notes }) {
      tone('sine', 1500, 140, .34, .7, { stay: .3 }); tone('square', 1500, 140, .28, .12, { stay: .3, lp: 3600 }); thump(84, 1.9, .1);
      notes('triangle', 1047, [0, 4, 7, 11, 14], .05, .14, .2, { dl: .1, rv: .4 }); noise('highpass', 7000, 6000, .05, .3, { dl: .12 });
    },
    sounds: {
      reload({ noise }) { noise('bandpass', 600, 2400, .12, .7, { q: 4, a: .03 }); noise('bandpass', 2400, 500, .16, .7, { q: 4, dl: .16, a: .03 }); noise('bandpass', 500, 2800, .1, .7, { q: 4, dl: .38, a: .03 }); },
      hit({ tone }) { tone('triangle', 1568, 1568, .1, .25); },
      boom({ noise, tone, notes }) { notes('sawtooth', 523, [0, 4, 7, 12], .05, .22, .16, { lp: 3000, rv: .5 }); notes('triangle', 2093, [12, 7, 4, 0, -5], .07, .14, .12, { dl: .2, rv: .6 }); tone('sine', 900, 90, .3, .6); noise('highpass', 6500, 5000, .5, .22); },
    },
    limits: { loud: .3, extra: 5 },
  },
  // the rope goes, and all the keys on the way down
  piano: {
    sound({ noise, crack, thump, notes }) {
      crack(1.1, 3000); noise('bandpass', 1100, 600, .06, .8, { q: 2 }); thump(96, .9, .12);
      notes('triangle', 1047, [7, 4, 0, -5, -8, -12, -17, -20], .055, .24, .34, { dl: .04, rv: .4 });
    },
    sounds: {
      boom({ tone, noise, thump, dip, rr }) {
        for (const f of [65, 98, 139, 185, 262, 370, 494, 740]) { const k = f * rr(.985, 1.015); tone('triangle', k, k, rr(1.1, 2), .3, { rv: .7 }); }
        for (let i = 0; i < 6; i++) { const f = rr(300, 1600); tone('triangle', f, f, .35, .16, { dl: rr(.1, .9), rv: .5 }); }
        noise('bandpass', 800, 200, .35, 1, { q: .6 }); thump(36, 1.3, .5); dip(.3, .7);
      },
    },
    limits: { lim: [.25, 2], loud: .9, reach: 26 },
  },
  // all the air runs backwards
  blackhole: {
    sound({ noise, tone, thump, dip }) {
      noise('bandpass', 260, 3400, .1, .9, { a: .3, q: 1.6 }); tone('sine', 90, 760, .06, .5, { a: .3, sw: .34 });
      tone('sine', 760, 46, .7, .8, { dl: .34, stay: .2, vib: [9, 40] }); thump(40, 3, .5, { dl: .34 }); dip(.35, 1);
    },
    sounds: {
      // it opens and eats for as long as it stays
      open({ noise, tone, dip }) {
        tone('sine', 300, 34, 1.1, .9, { vib: [7, 14] }); tone('sawtooth', 46, 66, 2.6, .34, { lp: 420, a: .2, vib: [6, 9] });
        noise('bandpass', 240, 2400, 2.5, .5, { a: 1.6, q: 2, rv: .5 }); tone('sine', 170, 620, 2.5, .18, { a: 1.5, vib: [11, 30], rv: .6 }); dip(.35, 1);
      },
      boom({ tone, bell }) { bell(190, [1, 2.7, 5.2], 1, .5, { rv: .8 }); tone('sine', 1900, 70, .5, .4, { rv: .6 }); },
    },
    limits: { loud: .4 },
  },
  // the biggest mortar there is, and an alarm that knows what comes next
  nuke: {
    sound({ noise, tone, crack, thump, tail, notes, dip }) {
      crack(1.1, 1500); thump(36, 2, .6); noise('lowpass', 1100, 100, .7, 1); tail(.6);
      tone('sine', 1900, 240, 1.1, .3, { a: .08, rv: .3 }); notes('square', 620, [0, -5, 0, -5], .17, .13, .16, { lp: 1900, dl: .1 }); dip(.4, .8);
    },
    sounds: { boom({ tone }) { tone('sawtooth', 300, 36, 1.8, .4, { lp: 900, vib: [5, 20], rv: .6 }); } },
    limits: { loud: 1.3 },
  },
};
