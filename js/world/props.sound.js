// What the props sound like, same building blocks as the weapons (js/audio.js)
const one = (reach, loud = 1, prio = 2, lim = [.08, 3]) => ({ lim, loud, reach, prio });
export default {
  // pump about to go: gas hissing, rising, and a flame catching
  prop_hiss: { sound({ take }) { take('p hiss', 1.1, p => { p.noise('bandpass', 2600, 7000, 1, .8, { a: .3, q: 1.4, stay: .7 }); p.noise('highpass', 5000, 8000, .9, .4, { a: .1, grain: 900 }); p.tone('sawtooth', 180, 900, .95, .25, { a: .5, lp: 2000, flut: [27, .8] }); }, .9); }, limits: one(24, 1, 3) },
  prop_pump: { sound({ take, dip }) { take('p pump', 2, p => { p.blast(3600, .9, 1, { dirt: 4 }); p.drop(34, 1, .9, { dirt: 6 }); p.noise('lowpass', 1800, 120, 1.1, .7, { dl: .15, grain: 600 }); p.drops('tin', 520, 6, .35, { dl: .5, gap: .16 }); p.room('hall', .25); }, 1.3); dip(.35, 1.2); }, limits: one(40, 1.4, 5, [.1, 3]) },
  prop_barrel: { sound({ take }) { take('p barrel', 1.2, p => { p.crack(.8, 2200); p.struck('log', 130, 1, { d: 1.4 }); p.blast(2400, .6, .9, { dirt: 3 }); p.drop(52, .9, .5); p.drops('tin', 300, 4, .4, { dl: .25, gap: .14 }); }, 1.1, { takes: 2, wild: .08 }); }, limits: one(34, 1.2, 4, [.08, 3]) },
  // bottle off on its own: a whistling squeal
  prop_gas: { sound({ take }) { take('p gas', 1.5, p => { p.tone('sine', 700, 1900, 1.4, .55, { a: .05, stay: .8, vib: [13, 160] }); p.noise('bandpass', 3800, 5600, 1.4, .6, { a: .03, stay: .8, q: 1.2 }); p.struck('steel', 500, .8, { d: .5 }); }, .85, { takes: 2, wild: .1 }); }, limits: one(28, 1, 3) },
  prop_tire: { sound({ take }) { take('p tire', .6, p => { p.struck('rubber', 90, 1, { d: 1.8 }); p.tone('sine', 110, 340, .28, .7, { dl: .03, vib: [17, 30] }); }, .8, { takes: 3, wild: .1 }); }, limits: one(18) },
  // the hydrant bursts: a clang, a gush of fat bubbles and the spray pattering back down
  prop_water: { sound({ take }) { take('p water', 2.6, p => {
    p.struck('steel', 300, 1, { d: .6 }); p.blast(2200, .35, .8);
    for (let i = 0; i < 150; i++) { const t = p.rr(.03, 2.2), f = p.rr(220, 900); p.tone('sine', f, f * p.rr(1.4, 2.2), p.rr(.02, .05), p.rr(.15, .6) * (1 - t / 2.6), { dl: t, a: .004 }); }
    p.noise('bandpass', 2600, 1800, 2.4, .6, { a: .08, stay: .6, q: .8, grain: 900 }); p.noise('lowpass', 500, 380, 2.4, .7, { a: .1, stay: .6, flut: [17, .7] });
  }, .9); }, limits: one(24, .9, 3) },
  prop_rattle: { sound({ take }) { take('p rattle', .6, p => { for (let i = 0; i < 5; i++) p.struck('tin', 260 + i * 37 % 120, .8 - i * .1, { dl: i * .06, d: .5 }); p.drops('tin', 900, 3, .35, { dl: .25 }); }, .85, { takes: 3, wild: .1 }); }, limits: one(20) },
  prop_break: { sound({ take }) { take('p break', 1.1, p => { p.struck('glass', 900, .8); p.struck('tin', 190, 1, { d: 1.2 }); p.blast(1500, .3, .6); p.drops('brass', 1500, 8, .35, { dl: .15, gap: .06 }); }, 1); }, limits: one(24, 1, 3) },
  prop_clunk: { sound({ take }) { take('p clunk', .35, p => { p.struck('plastic', 210, 1); p.struck('tin', 330, .5, { d: .6 }); }, .6, { takes: 4, wild: .15 }); }, limits: one(16, .8, 1) },
  prop_ball: { sound({ take }) { take('p ball', .4, p => { p.struck('rubber', 230, 1); p.noise('lowpass', 900, 300, .06, .5); }, .6, { takes: 3, wild: .14 }); }, limits: one(16, .9, 1) },
  prop_glass: { sound({ take }) { take('p glass', .8, p => { p.noise('highpass', 5000, 3000, .05, .9); p.struck('glass', 1500, 1); p.drops('glass', 2400, 7, .4, { dl: .05, gap: .04 }); }, .75, { takes: 3, wild: .1 }); }, limits: one(20) },
  prop_bell: { sound({ take, dip }) { take('p bell', 3, p => { p.struck('bell', 520, 1, { d: 1.4, hard: 2 }); p.struck('brass', 1040, .35, { d: .8 }); p.room('hall', .3); }, 1.1); dip(.6, .8); }, limits: one(60, 1.2, 4, [.2, 2]) },
};
