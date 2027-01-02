// The sounds of the first 18 weapons, in the same form as the packs: sound, sounds, limits. See README.md.
// One idea each, painted as the thing it is. No two share a pitch range, a rhythm and a length.
export default {
  // a big angry motor, and a dull hammer on top of it
  minigun: {
    sound({ take, whirr, rr }) {
      whirr({ f: 92, v: .1, parts: [['sawtooth', 1, 1], ['sawtooth', 2.03, .5], ['square', 6.1, .1]], lp: 1300, hold: .15, down: .9 });
      take('minigun', .25, p => { p.crack(.5, 1900); p.drop(66, 1.2, .09, { dirt: 6, from: 3 }); p.struck('log', 125, .9, { d: .5 }); p.blast(1500, .09, .7); p.cut('lowpass', 2400); }, 1, { takes: 5, wild: .05 });
      if (Math.random() < .2) take('minigun shell', .4, p => p.struck('brass', 2700, 1, { d: .25 }), .07, { dl: rr(.15, .3), pan: .5, own: 1, wild: .15 });
    },
    sounds: {
      // the belt goes in link by link, the lid shuts, the motor wakes up
      reload({ take }) { take('minigun_reload', 1, p => { for (let i = 0; i < 8; i++) p.struck('steel', 950 + i * 40, .5, { dl: i * .055, d: .08, hard: 2 }); p.part('clack', 1.2, { dl: .48, size: 1.8 }); p.tone('sawtooth', 50, 130, .35, .25, { dl: .5, a: .1, lp: 700 }); p.room('box', .2); }, .17); },
      hit({ take }) { take('minigun_hit', .1, p => p.struck('stone', 700, 1), .25); },
    },
    limits: { lim: [.045, 5], loud: .8, extra: 5.4 },
  },
  // a hollow tube goes foomp, a moment of nothing, then the rocket tears off
  rpg: {
    sound({ take, tail, dip }) {
      take('rpg', 1.1, p => {
        p.crack(.5, 1200); p.struck('log', 92, 1.2, { d: 1.5 }); p.blast(1400, .14, .9); p.room('tube', .8);
        p.noise('bandpass', 380, 4200, .7, 3.4, { dl: .2, q: 2.5, a: .12, stay: .5, flut: [34, .5] });
        p.drop(50, 1.1, .2, { dirt: 4 });
      }, 1);
      tail(.3); dip(.45, .5);
    },
    sounds: {
      // the rocket slides down the tube and locks with a turn
      reload({ take }) { take('rpg_reload', 1, p => { p.struck('steel', 300, .8, { rub: .28, d: .3 }); p.noise('bandpass', 700, 1700, .26, .6, { q: 2, a: .1 }); p.struck('log', 105, 1.3, { dl: .28, d: 1.4 }); p.ticks(4, .04, 1700, .6, { dl: .42 }); p.part('clack', .9, { dl: .6, size: 1.5 }); p.room('tube', .5); }, .32); },
      hit({ take }) { take('rpg_hit', .3, p => p.struck('tin', 210, 1, { d: 1.5 }), .2); },
      // bits of the tube rain down
      boom({ take }) { take('rpg_boom', 1.4, p => p.drops('tin', 900, 7, 1, { dl: .25, gap: .16 }), .2, { rv: .4 }); },
    },
    limits: { loud: .68, reach: 18, extra: 2.8, feel: 'heavy' },
  },
  // two barrels, one a blink after the other, then it snaps open
  shotgun: {
    sound({ take, tail, dip }) {
      take('shotgun', .6, p => {
        p.crack(.8, 2600); p.blast(5500, .06, .9); p.crack(1.2, 2200, { dl: .075 });
        p.blast(8000, .42, 1.3, { dl: .075, dirt: 5 }); p.drop(45, 1.1, .36, { dl: .075, dirt: 6 }); p.struck('steel', 260, .35, { dl: .075, d: .25 }); p.room('room', .35);
      }, 1);
      take('shotgun open', .7, p => { p.part('hinge', 1, { size: 1.1 }); p.drops('plastic', 900, 4, .8, { dl: .2 }); }, .3, { dl: .4, own: 1 });
      tail(.45); dip(.3, .4);
    },
    sounds: {
      // two shells, thup thup, and shut
      reload({ take }) { take('shotgun_reload', 1, p => { p.part('hinge', .7); for (const t of [.26, .42]) { p.noise('bandpass', 1300, 700, .07, .7, { dl: t, a: .02, q: 2 }); p.struck('log', 260, .9, { dl: t + .05, d: .6 }); } p.part('clack', 1.5, { dl: .62, size: 1.4 }); p.struck('log', 150, .9, { dl: .62 }); }, .21); },
      hit({ take }) { take('shotgun_hit', .2, p => { p.noise('lowpass', 1300, 220, .1, 1, { grain: 4000 }); p.struck('flesh', 90, .8); }, 1.5); },
    },
    limits: { loud: .77, reach: 18, extra: 2.5, feel: 'heavy' },
  },
  // a whip as tall as a house, and a valley that answers
  sniper: {
    sound({ take, tail, dip, noise }) {
      take('sniper', 1, p => {
        p.crack(1.8, 6200); p.noise('highpass', 7000, 2200, .05, 1.2, { a: .0004 }); p.tone('sawtooth', 7200, 300, .09, .6, { sw: .06, stay: .3 }); p.noise('bandpass', 3600, 900, .16, .9, { q: .6 }); p.drop(95, .4, .08, { dirt: 5 });
        for (const [t, f, v] of [[.21, 1900, .7], [.45, 1300, .45]]) p.noise('bandpass', f, f * .45, .26, v, { dl: t, a: .025, q: .8 });
        p.room('hall', .35);
      }, 1);
      take('sniper bolt', .5, p => p.part('bolt', 1, { size: .8 }), .2, { dl: .68, own: 1 });
      tail(.6); dip(.2, .6);
    },
    sounds: {
      // up, back, forward, down
      reload({ take }) { take('sniper_reload', 1, p => { p.part('click', .8, { size: .8 }); p.noise('bandpass', 1500, 3100, .1, .7, { dl: .1, q: 2, a: .02, grain: 9000 }); p.part('clack', .6, { dl: .2, size: .7 }); p.part('shells', .5, { dl: .3 }); p.noise('bandpass', 3100, 1500, .09, .7, { dl: .46, q: 2, a: .02, grain: 9000 }); p.part('clack', 1.1, { dl: .55, size: .9 }); p.part('click', .9, { dl: .66, size: .7 }); }, .15); },
      hit({ take }) { take('sniper_hit', .3, p => { p.tone('sine', 4200, 1300, .07, 1); p.struck('glass', 1900, .5, { d: .3 }); }, .14); },
    },
    limits: { loud: .59, reach: 30, extra: 3.3 },
  },
  // whack, boi oi oi oing
  glove: {
    sound({ take }) {
      take('glove', .9, p => { p.struck('flesh', 95, 1.1, { d: 2 }); p.noise('lowpass', 1600, 300, .05, .9); p.spring(360, .6, 1.8, { gap: .068 }); p.struck('steel', 420, .2, { d: .5 }); p.drop(72, .5, .09); });
    },
    sounds: {
      hit({ take }) { take('glove_hit', .5, p => { p.struck('rubber', 130, 1, { d: 1.2 }); p.noise('lowpass', 2400, 400, .05, .9); p.spring(330, .22, .3, { dl: .05, gap: .04 }); }, .21); },
      reload({ take }) { take('glove_reload', .8, p => { for (let i = 0; i < 9; i++) p.struck('steel', 380 + i * 34, .6, { dl: i * .05, d: .12 }); p.part('clack', 1, { dl: .5 }); }, .097); },
    },
    limits: { loud: .28, extra: 7, feel: 'blunt' },
  },
  // flicked off the finger, whup whup whup
  boomerang: {
    sound({ take }) {
      take('boomerang', .6, p => { p.struck('wood', 560, .8, { d: 1.4 }); p.struck('log', 235, .5); for (let i = 0; i < 4; i++) p.air(900 + i * 130, .085, 1 - i * .17, { dl: .05 + i * .115, q: 4, edge: .3 }); });
    },
    sounds: {
      spin({ take }) { take('boomerang_spin', .1, p => p.air(1100, .09, 1, { q: 1.8, edge: .5 }), .14); },
      hit({ take }) { take('boomerang_hit', .3, p => { p.struck('wood', 480, 1, { d: 1.5 }); p.struck('log', 210, .8); }, .22); },
    },
    limits: { lim: [.1, 4], loud: .55, extra: 2.7, feel: 'blunt' },
  },
  // a spoon pulled out of a full jar. Blorp
  jam: {
    sound({ take }) {
      take('jam', .7, p => {
        p.say('uou', [64, 105, 52], .3, 1.2, { size: .75, breath: .25 }); p.noise('lowpass', 420, 1500, .13, .8, { q: 9 }); p.noise('lowpass', 1500, 240, .22, .9, { q: 8, dl: .1, stay: .2 });
        p.tone('sine', 150, 620, .06, .9, { dl: .33 }); p.struck('glass', 900, .5, { dl: .36, d: .5 }); p.drop(62, .7, .16);
      });
    },
    sounds: {
      reload({ take }) { take('jam_reload', .9, p => { p.struck('glass', 760, .5, { d: .4 }); for (let i = 0; i < 4; i++) { p.tone('sine', 150 + i * 50, 330 + i * 80, .07, .8, { dl: .06 + i * .12 }); p.noise('lowpass', 900, 300, .09, .6, { q: 9, dl: .08 + i * .12 }); } p.struck('tin', 820, 1, { dl: .58 }); }, .12); },
      hit({ take }) { take('jam_hit', .2, p => p.noise('lowpass', 1700, 260, .14, 1, { q: 9 }), .12); },
      boom({ take }) { take('jam_boom', .9, p => { p.noise('lowpass', 2400, 220, .45, 1, { q: 8 }); for (let i = 0; i < 6; i++) p.noise('lowpass', p.rr(900, 1600), 300, .07, .6, { q: 9, dl: .25 + i * p.rr(.07, .1) }); }, .21); },
    },
    limits: { loud: .28, extra: 5.9, feel: 'wet' },
  },
  // a knock on the hive and everybody is angry
  bees: {
    sound({ take }) {
      take('bees', .7, p => {
        p.struck('log', 400, .9, { d: .8 }); p.struck('wood', 760, .4);
        for (const [f, v, h] of [[205, .5, 13], [307, .5, 17]]) { const k = f * p.rr(.95, 1.05); p.tone('sawtooth', k, k * 1.9, p.rr(.46, .52), v, { dl: .035, a: .16, stay: .5, vib: [h, f * .06] }); }
        p.cut('highpass', 200); p.cut('lowpass', 1500);
      }, 1, { takes: 4, wild: .06 });
    },
    sounds: {
      hum({ take }) { take('bees_hum', .3, p => { p.tone('sawtooth', 215, 260, .25, 1, { a: .05, stay: .3, vib: [31, 18], flut: [52, .5], lp: 2600 }); }, .14, { wild: .1 }); },
      reload({ take }) { take('bees_reload', .7, p => { for (const t of [0, .19, .38]) { p.struck('log', 300, 1, { dl: t }); p.tone('sawtooth', 220, 330, .15, .4, { dl: t + .03, a: .03, vib: [33, 30], flut: [55, .5], lp: 3000 }); } }, .19); },
      hit({ take }) { take('bees_hit', .2, p => { p.tone('sawtooth', 620, 950, .09, .6, { vib: [60, 120], lp: 4000 }); p.tone('sine', 1900, 900, .03, .7); }, .16); },
    },
    limits: { lim: [.07, 4], loud: .24, extra: 4.9 },
  },
  // one long roar out of a bottle, with sizzling drops in it
  flame: {
    sound({ take, whirr }) {
      whirr({ f: 1, v: .7, parts: [['noise', 210, 1.8, .7], ['noise', 1500, .35, .7], ['sawtooth', 52, .3]], lp: 2800, hold: .17, down: .45, up: .05 });
      take('flame', .25, p => { p.noise('lowpass', 900, 260, .16, .8, { a: .03, flut: [38, .7] }); p.noise('bandpass', 1800, 900, .16, .9, { a: .01, q: .8, grain: 260 }); p.tone('sawtooth', 74, 58, .16, .45, { a: .03, lp: 320, flut: [29, .8] }); }, .55, { takes: 6, wild: .12 });
    },
    sounds: {
      // glug glug, and the pilot light
      reload({ take }) { take('flame_reload', 1, p => { for (let i = 0; i < 5; i++) { p.tone('sine', 250 + i * 45, 165 + i * 45, .07, .9, { dl: i * .09 }); p.noise('lowpass', 700, 400, .05, .3, { dl: i * .09, q: 4 }); } for (const t of [.52, .6]) p.noise('highpass', 4200, 3000, .02, .8, { dl: t, grain: 5000 }); p.noise('lowpass', 1400, 300, .28, .9, { dl: .62, a: .06, flut: [40, .6] }); }, .14); },
      hit({ take }) { take('flame_hit', .15, p => p.noise('highpass', 4200, 2600, .1, 1, { grain: 900 }), 1, { takes: 4 }); },
    },
    limits: { lim: [.06, 3], loud: .49, extra: 11, feel: 'wet' },
  },
  // ice cubes in a tall glass
  freeze: {
    sound({ take }) {
      take('freeze', .5, p => { p.noise('highpass', 5200, 3600, .035, .8, { a: .0005 }); p.struck('glass', 1680, .7, { d: .9 }); p.struck('glass', 2350, .55, { dl: .028, d: .7 }); p.struck('glass', 2980, .4, { dl: .062, d: .5 }); p.noise('highpass', 6500, 4800, .1, .4, { dl: .02, grain: 3000 }); p.struck('stone', 900, .5); p.drop(105, .35, .06); }, 1, { takes: 4, wild: .05 });
    },
    sounds: {
      reload({ take }) { take('freeze_reload', .9, p => { p.noise('bandpass', 2600, 1900, .3, .6, { grain: 300, a: .05 }); p.drops('glass', 2100, 6, 1, { dl: .1, d: .4, gap: .11 }); p.struck('plastic', 300, 1, { dl: .6 }); }, .077); },
      hit({ take }) { take('freeze_hit', .3, p => { p.struck('glass', 2700, .8, { d: .4 }); p.noise('highpass', 4200, 3000, .06, .7, { grain: 4000 }); }, .28); },
    },
    limits: { loud: .3, extra: 3.7, feel: 'blade' },
  },
  // the lever comes up, ka chunk, ding
  toaster: {
    sound({ take }) {
      take('toaster', .8, p => { p.part('clack', .8, { size: 1.2 }); p.struck('tin', 255, 1.1, { d: 1.6 }); p.spring(520, .16, .3, { dl: .01, gap: .03 }); p.drop(74, .9, .07); p.struck('bell', 1760, 1.6, { dl: .11, d: .55, hard: 2 }); });
    },
    sounds: {
      reload({ take }) { take('toaster_reload', .8, p => { p.struck('steel', 420, .7, { rub: .22, d: .2 }); p.ticks(6, .035, 1500, .6, { up: 1.08 }); p.struck('tin', 250, 1.1, { dl: .27, d: 1.3 }); p.part('clack', .9, { dl: .27 }); p.noise('bandpass', 420, 380, .25, .15, { dl: .32, flut: [50, .8], q: 4 }); }, .18); },
      hit({ take }) { take('toaster_hit', .15, p => p.noise('bandpass', 2400, 1000, .08, 1, { q: 1, grain: 1500 }), .26); },      // crunch
    },
    limits: { loud: .22, extra: 5.8, feel: 'blunt' },
  },
  // three bubbles on their way up, round and clean
  bubble: {
    sound({ take }) {
      take('bubble', .4, p => { [[0, 290, 1100, 1], [.1, 470, 1750, .8], [.185, 720, 2700, .6]].forEach(([t, a, b, v]) => { p.tone('sine', a * p.rr(.92, 1.1), b, .1, v, { dl: t, stay: .25, sw: .11 }); p.noise('bandpass', b * 1.5, b * 2, .015, .25, { dl: t, q: 4 }); }); p.drop(98, .4, .06); p.room('tube', .25); }, 1, { takes: 5, wild: .08 });
    },
    sounds: {
      reload({ take }) { take('bubble_reload', .8, p => { for (let i = 0; i < 10; i++) { const f = p.rr(280, 620); p.tone('sine', f, f * 1.7, .06, .6, { dl: i * .055 }); } p.noise('lowpass', 900, 600, .5, .2, { a: .1, flut: [17, .7] }); }, .1); },
      hit({ take }) { take('bubble_hit', .1, p => { p.tone('sine', 700, 1900, .05, 1); p.crack(.5, 4000); }, .18); },
    },
    limits: { loud: .4, extra: 2.6, feel: 'wet' },
  },
  // a cork out of a drain, and the rope runs after it
  plunger: {
    sound({ take }) {
      take('plunger', .6, p => {
        p.tone('sine', 120, 640, .07, 1, { stay: .3, hard: 1 }); p.struck('rubber', 105, 1, { dl: .05 }); p.crack(.5, 1800, { dl: .055 }); p.room('tube', .7);
        for (let i = 0, t = .13; i < 15; i++, t += .03 * .93 ** i + .006) p.struck('plastic', 900 + i * 65, .55, { dl: t, d: .8 });
        p.noise('bandpass', 900, 2400, .3, .45, { dl: .12, a: .05, q: 2, flut: [48, .8] });
      });
    },
    sounds: {
      hit({ take }) { take('plunger_hit', .3, p => { p.struck('rubber', 120, 1.1); p.tone('sine', 520, 120, .09, .8); p.noise('lowpass', 1200, 400, .06, .6, { q: 4 }); }, .32); },
      reload({ take }) { take('plunger_reload', .7, p => { for (let i = 0; i < 11; i++) p.struck('plastic', 1500 - i * 50, .6, { dl: i * .035 }); p.struck('rubber', 130, 1.2, { dl: .44 }); p.part('click', .7, { dl: .46 }); }, .17); },
    },
    limits: { loud: 1.28, extra: 1.6, feel: 'blunt' },
  },
  // the drop: a deep drum, a clap and a fat chord
  boombox: {
    sound({ take, tail, dip, semi }) {
      take('boombox', .7, p => {
        p.drop(46, 1.1, .24, { from: 5, dirt: 2 });
        for (const t of [.125, .137, .15]) p.noise('bandpass', 1700, 1300, t < .15 ? .014 : .13, .9, { dl: t, q: 1, a: .0008 });
        for (const n of [0, 3, 7, 10]) p.tone('sawtooth', 262 * semi(n), 262 * semi(n), .2, .34, { dl: .25, stay: .6, lp: 4200, fm: [1, .6, .1] }); p.drop(58, .8, .2, { dl: .25, dirt: 2 });
      }, 1, { wild: .005 });
      tail(.3); dip(.5, .25);
    },
    sounds: {
      hit({ take }) { take('boombox_hit', .3, p => p.struck('skin', 60, 1, { d: .8 }), 1.5); },
      // a new tape
      reload({ take }) { take('boombox_reload', 1, p => { p.part('clack', .9); p.struck('plastic', 420, 1, { dl: .24 }); p.struck('plastic', 520, .8, { dl: .3 }); p.part('clack', 1.2, { dl: .5, size: 1.2 }); p.tone('triangle', 300, 1400, .16, .5, { dl: .6, flut: [30, .5] }); }, .19); },
    },
    limits: { loud: .49, extra: 9.2, feel: 'heavy' },
  },
  // pyooo: the falling drum of every dance floor, and glitter
  disco: {
    sound({ take }) {
      take('disco', .9, p => { p.tone('sine', 2600, 130, .34, 1, { stay: .35, sw: .36 }); p.tone('square', 2600, 130, .28, .16, { stay: .3, sw: .36, lp: 4200 }); p.crack(.4, 3500); p.drops('glass', 3100, 6, .4, { dl: .2, d: .6, gap: .1 }); p.drop(84, .5, .1); p.room('room', .25); });
    },
    sounds: {
      // wicka wicka
      reload({ take }) { take('disco_reload', .7, p => { for (const [t, a, b, d] of [[0, 600, 2400, .12], [.16, 2400, 500, .14], [.34, 600, 2600, .07], [.42, 2600, 800, .07], [.5, 500, 3000, .12]]) { p.noise('bandpass', a, b, d, 1, { dl: t, q: 3, a: .02, stay: .4 }); p.tone('sawtooth', a / 4, b / 4, d, .3, { dl: t, a: .02, stay: .4, lp: 2400 }); } }, .087); },
      hit({ take }) { take('disco_hit', .3, p => p.struck('glass', 1568, 1, { d: .5 }), .13); },
      boom({ take, notes }) { notes('sawtooth', 523, [0, 4, 7, 12], .05, .22, .14, { lp: 3000, rv: .5 }); take('disco_boom', 1.3, p => { p.tone('sine', 1100, 70, .32, 1); p.drops('glass', 2300, 12, .7, { dl: .05, d: .7, gap: .14 }); p.noise('highpass', 5200, 4200, .5, .5, { grain: 1500 }); }, .18, { rv: .3 }); },
    },
    limits: { loud: .15, extra: 11, feel: 'heavy' },
  },
  // the rope goes, and all the keys on the way down
  piano: {
    sound({ take }) {
      take('piano', 1, p => { p.crack(.9, 3000); p.pluck(150, .12, .8, { soft: .5, bend: .5 }); p.struck('log', 170, .35, { dl: .02, d: .5 }); [19, 16, 12, 7, 4, 0, -5, -8].forEach((n, i) => p.pluck(523 * p.semi(n), .4, .75, { dl: .06 + i * .075, soft: .25 })); p.room('box', .3); });
    },
    sounds: {
      // it lands on every wrong key and stays there
      chord({ take }) { take('piano_chord', .6, p => { p.crack(.8, 2600); p.struck('log', 95, 1.2, { d: 1.2 }); for (const f of [131, 139, 185, 196, 277, 294, 415]) p.pluck(f, .55, .6, { soft: .15 }); p.room('box', .25); }, .6, { takes: 1 }); },
      // everything in it at once: strings, wood, and the lid comes down last
      boom({ take, dip }) {
        take('piano_boom', 2.6, p => {
          p.drop(38, 1, .6, { dirt: 5 }); p.struck('log', 75, 1.3, { d: 2 }); p.blast(2500, .35, .8);
          for (const f of [55, 65, 98, 139, 185, 262, 370, 494, 740]) p.pluck(f * p.rr(.985, 1.015), p.rr(1.4, 2.4), .5, { soft: .3 });
          p.drops('wood', 420, 9, .7, { dl: .15, gap: .16 }); for (let i = 0; i < 5; i++) p.pluck(p.rr(300, 1500), .5, .35, { dl: p.rr(.2, 1), soft: .2 }); p.struck('log', 110, .9, { dl: .95 }); p.room('hall', .35);
        }, .49, { takes: 1 }); dip(.3, .7);
      },
    },
    limits: { lim: [.25, 2], loud: .26, reach: 26, feel: 'heavy' },
  },
  // all the air runs backwards
  blackhole: {
    sound({ take, dip }) {
      take('blackhole', 1.3, p => { p.noise('bandpass', 260, 3600, .06, 1, { a: .32, q: 1.4 }); p.tone('sine', 90, 760, .04, .6, { a: .32, sw: .34 }); p.tone('sine', 420, 38, .6, .9, { dl: .38, sw: .3, stay: .2, vib: [9, 30] }); p.drop(40, 1, .6, { dl: .38, dirt: 2 }); p.room('hall', .4); });
      dip(.35, 1);
    },
    sounds: {
      // it opens and eats for as long as it stays
      open({ noise, tone, dip }) {
        tone('sine', 300, 34, 1.1, .9, { vib: [7, 14] }); tone('sawtooth', 46, 66, 2.6, .34, { lp: 420, a: .2, vib: [6, 9] });
        noise('bandpass', 240, 2400, 2.5, .5, { a: 1.6, q: 2, rv: .5 }); tone('sine', 170, 620, 2.5, .18, { a: 1.5, vib: [11, 30], rv: .6 }); dip(.35, 1);
      },
      boom({ take }) { take('blackhole_boom', 1.8, p => { p.struck('bell', 190, 1, { d: .9 }); p.tone('sine', 1900, 60, .5, .8); p.drop(42, .8, .5); }, .47, { rv: .5 }); },
    },
    limits: { loud: .46, feel: 'zap' },
  },
  // the biggest mortar there is, and an alarm that knows what comes next
  nuke: {
    sound({ take, tail, dip }) {
      take('nuke', 1.4, p => { p.blast(1600, .22, 1, { dirt: 5 }); p.drop(36, 1.1, .5, { dirt: 6 }); p.struck('log', 70, 1, { d: 2 }); p.room('tube', .5); for (let i = 0; i < 2; i++) p.tone('sawtooth', 620, 1240, .32, .9, { dl: .22 + i * .38, sw: .2, a: .02, stay: .7, lp: 3000 }); p.tone('sine', 2100, 240, 1.1, .3, { a: .15, sw: 1.1, stay: .6 }); });
      tail(.3); dip(.4, .8);
    },
    sounds: { boom({ take }) { take('nuke_boom', 2.4, p => { p.tone('sawtooth', 260, 30, 1.9, .7, { lp: 800, vib: [5, 16] }); p.drop(30, 1, 2, { dirt: 6, curve: 1 }); p.drops('stone', 300, 14, .5, { dl: .5, gap: .22 }); p.room('hall', .3); }, 1.5, { takes: 1 }); } },
    limits: { loud: .48, feel: 'heavy' },
  },
};
