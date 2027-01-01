// The trains of Deep Line, see js/maps/subway.train.js. Same building blocks as the weapons, see js/guns/README.md
export default {
  // two long notes out of the tunnel
  train_horn: { sound({ take, dip }) { take('train horn', 2.8, p => { for (const [dl, d] of [[0, .7], [1, 1.4]]) for (const f of [233, 311, 370]) p.tone('sawtooth', f * .97, f, d, .4, { dl, a: .05, stay: .8, lp: 1500 }); p.room('hall', .5); }, 1.2, { takes: 2, wild: .03 }); dip(.5, 1.5); }, limits: { lim: [.5, 2], loud: 1.2, reach: 70, prio: 4 } },
  // wheels over the joints and a lot of air
  train_rush: { sound({ take, dip }) { take('train rush', 2.6, p => { p.noise('lowpass', 300, 1400, 1.2, .9, { a: .3, grain: 200 }); p.noise('bandpass', 900, 250, 1.6, .7, { dl: .9, q: 1.2 }); p.tone('sawtooth', 52, 44, 2.2, .5, { a: .2, stay: .7, flut: [13, .9], lp: 300 }); for (let i = 0; i < 9; i++) p.struck('steel', 150 + i % 2 * 40, .5, { dl: .3 + i * .19, d: .4 }); }, 1.2, { takes: 2, wild: .05 }); dip(.4, 1.8); }, limits: { lim: [.5, 2], loud: 1.2, reach: 60, prio: 4 } },
};
