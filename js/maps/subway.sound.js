// The trains of Deep Line, see js/maps/subway.train.js. Same building blocks as the weapons, see js/guns/README.md
export default {
  // two long notes out of the tunnel
  train_horn: { sound({ take, dip }) { take('train horn', 2.8, p => { for (const [dl, d] of [[0, .7], [1, 1.4]]) for (const f of [233, 311, 370]) p.tone('sawtooth', f * .97, f, d, .4, { dl, a: .05, stay: .8, lp: 1500 }); p.room('hall', .5); }, 1.2, { takes: 2, wild: .03 }); dip(.5, 1.5); }, limits: { lim: [.5, 2], loud: 1.2, reach: 70, prio: 4 } },
  // wheels over the joints, da-dum da-dum, each pair closer than the last, on a deep rumble and a thin squeal of steel
  train_rush: { sound({ take, dip }) { take('train rush', 3, p => {
    for (let i = 0, t = .15; i < 9; i++, t += .36 - i * .02) for (const d of [0, .085]) { p.struck('steel', 170 + d * 500, .7, { dl: t + d, d: .35 }); p.struck('log', 80, .9, { dl: t + d }); p.drop(55, .5, .09, { dl: t + d, dirt: 3 }); }
    p.tone('sawtooth', 44, 56, 2.8, .8, { a: .6, stay: .6, lp: 220, flut: [19, .7] });
    p.noise('lowpass', 200, 700, 1.6, .6, { a: .7 }); p.noise('lowpass', 700, 160, 1.3, .5, { dl: 1.5, a: .05 });
    p.tone('sine', 2350, 2150, 1.4, .07, { dl: .9, a: .5, vib: [7, 30] });
  }, 1.2, { takes: 2, wild: .05 }); dip(.4, 1.8); }, limits: { lim: [.5, 2], loud: 1.2, reach: 60, prio: 4 } },
};
