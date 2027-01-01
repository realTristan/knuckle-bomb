// What the night sounds like. Same building blocks as the weapons, see js/guns/README.md. Forest maps ask for crow and creak too
const wood = (p, f, d) => { p.struck('log', f, 1, { rub: d, d: .5 }); p.tone('sawtooth', f * 1.9, f * 2.7, d, .5, { a: .1, stay: .5, flut: [19, .9], lp: 1500 }); };
const far = { lim: [.5, 2], loud: .8, reach: 22, prio: 2 }, mine = { lim: [.1, 2], loud: 1, reach: 20, prio: 4 };
export default {
  // wind that comes and goes between the trunks
  horror_wind: { sound({ take }) { take('h wind', 6, p => { p.noise('bandpass', 240, 420, 5.8, .9, { a: 2.2, q: 2.2, stay: .15 }); p.noise('bandpass', 620, 380, 5, .35, { a: 2.6, q: 6, dl: .6 }); p.noise('lowpass', 160, 120, 5.8, .9, { a: 2, stay: .2 }); }, 1, { takes: 2, wild: .1 }); }, limits: { lim: [3, 2], loud: .4, prio: 2 } },
  // lub dub, and the pitch goes up with the fear
  horror_beat: { sound({ take }) { take('h beat', .42, p => { p.drop(46, 1, .13, { dirt: 2, from: 1.2 }); p.struck('skin', 62, .5, { d: .3 }); p.drop(39, .8, .16, { dirt: 2, from: 1, dl: .17 }); }, 1.1, { takes: 2, wild: .01 }); }, limits: { lim: [.2, 2], loud: 1, prio: 5 } },
  horror_breath: { sound({ take, streak }) { const out = streak(4) % 2; take('h breath' + out, .6, p => { p.noise('bandpass', out ? 1500 : 900, out ? 700 : 1900, .5, 1, { a: .16, q: 1.6 }); p.say(out ? 'ea' : 'ie', out ? [190, 130] : [170, 210], .4, .12, { breath: 1 }); }, .5, { takes: 3, wild: .08 }); }, limits: { lim: [.4, 1], loud: .6, prio: 3 } },
  // the saw somewhere out there: putt, putt, and sometimes somebody pulls the trigger
  horror_saw: { sound({ take, streak }) { const n = streak(1) % 11; take('h saw' + (n > 8), .7, p => { if (n > 8) { p.tone('sawtooth', 80, 205, .55, .8, { fm: [.5, .8, .4], a: .08, stay: .5, lp: 1400 }); p.noise('bandpass', 1000, 1900, .5, .3, { a: .1, q: 2 }); } for (let i = 0; i < 3; i++) { p.struck('log', 98, 1, { dl: i * .15 }); p.noise('lowpass', 420, 170, .07, .8, { dl: i * .15 }); } }, 1, { takes: 3, wild: .05 }); }, limits: { lim: [.3, 2], loud: 1, reach: 24, prio: 3 } },
  // it is you: a low horn, and something big turns round
  horror_reveal: { sound({ take, dip }) { take('h reveal', 2.6, p => { for (const [f, v] of [[55, 1], [58.3, .8], [82.4, .6], [116.5, .4]]) p.tone('sawtooth', f * .97, f, 2.2, v, { a: .25, stay: .4, lp: 700 }); p.drop(33, 1.1, 1.6, { dirt: 5 }); p.struck('bell', 92, .8, { d: 1.6, dl: .05 }); p.say('oau', [88, 70, 52], 1.7, .8, { dl: .35, rough: .8, size: .62 }); p.room('hall', .4); }, 1.5); dip(.1, 2); }, limits: mine },
  // it has seen you: three strings, all a bit wrong
  horror_sting: { sound({ take, dip }) { take('h sting', 1.3, p => { for (const [f, d] of [[740, 0], [784, .05], [1109, .1], [1175, .1]]) p.tone('sawtooth', f, f * 1.03, .9, .6, { dl: d, a: .004, vib: [7, 9], lp: 4200 }); p.struck('skin', 58, 1.2, { d: 1 }); p.noise('highpass', 5200, 3400, .1, .5); p.room('hall', .35); }, 1); dip(.25, 1); }, limits: mine },
  // nothing at all, for a moment
  horror_hush: { sound({ take, dip }) { take('h hush', .8, p => { p.noise('lowpass', 120, 60, .7, .3, { a: .3 }); }, .2); dip(.02, .9); }, limits: mine },
  // the fright when it gets you, and a clap when the jaws shut (js/horror/fright.js)
  horror_fright: { sound({ take, dip }) { take('h fright', 1.4, p => { p.say('aeia', [420, 760, 690, 300], .8, 1.2, { rough: .6, size: .8 }); p.tone('sawtooth', 130, 62, .7, .9, { fm: [1.41, 1.6, .5], a: .004 }); p.drop(41, 1.2, .5, { dirt: 6 }); p.struck('log', 320, 1.2, { dl: .99, hard: 2 }); p.struck('log', 250, 1, { dl: 1.05, hard: 2 }); }, 1.5); dip(.05, 1.3); }, limits: mine },
  horror_growl: { sound({ take }) { take('h growl', .9, p => { p.say('uou', [74, 96, 60], .8, 1, { rough: .95, size: .6, breath: .3 }); p.tone('sawtooth', 48, 40, .7, .5, { flut: [23, .9], lp: 500, a: .06, stay: .4 }); }, 1, { takes: 3, wild: .07 }); }, limits: { lim: [1, 2], loud: 1, reach: 20, prio: 3 } },
  horror_step: { sound({ take }) { take('h step', .32, p => { p.drop(44, 1, .16, { dirt: 4, from: 2 }); p.struck('flesh', 78, .9, { d: .8 }); p.drops('log', 420, 2, .2, { dl: .08, gap: .07 }); }, 1, { takes: 4, wild: .07 }); }, limits: { lim: [.12, 4], loud: 1.1, reach: 17, prio: 2 } },
  horror_lunge: { sound({ take }) { take('h lunge', .7, p => { p.air(700, .5, 1, { at: .35, edge: .25 }); p.say('oa', [110, 190, 90], .5, .9, { rough: .8, size: .66 }); p.struck('skin', 70, .8); }, 1.2); }, limits: { ...mine, reach: 24 } },
  // a flash bulb that whines, pops and blinks out
  horror_flash: { sound({ take }) { take('h flash', .7, p => { p.struck('glass', 1900, 1, { d: .5, hard: 2 }); p.noise('highpass', 7000, 2200, .12, 1, { a: .001 }); p.tone('sine', 3200, 9000, .5, .22, { a: .05, stay: .3 }); p.struck('tin', 900, .6, { d: .5 }); }, 1); }, limits: mine },
  horror_dazed: { sound({ take }) { take('h dazed', 1, p => { p.say('auo', [150, 230, 120], .7, 1, { rough: .7, size: .66 }); [0, .16, .32, .48].forEach((t, i) => p.struck('bell', 1500 + i % 2 * 260, .35, { dl: .2 + t, d: .2 })); }, 1.1); }, limits: { ...mine, reach: 24 } },
  // wheee, and down it goes
  horror_slip: { sound({ take }) { take('h slip', 1.1, p => { p.tone('sine', 480, 1700, .28, .8, { a: .02, stay: .5 }); p.tone('sine', 1700, 260, .34, .7, { dl: .28, a: .01 }); p.struck('flesh', 95, 1.3, { dl: .62, d: 1.4 }); p.drop(50, 1, .24, { dl: .62, dirt: 4 }); p.struck('tin', 520, .5, { dl: .7, d: 1.5 }); }, 1.2); }, limits: { ...mine, reach: 24 } },
  horror_boo: { sound({ take }) { take('h boo', 1.1, p => { p.say('uuou', [330, 420, 260], .9, 1, { breath: .7, size: 1.05 }); p.tone('sine', 660, 520, .9, .3, { vib: [6, 24], a: .05, stay: .4 }); p.room('hall', .6); }, 1); }, limits: { lim: [.2, 3], loud: .9, reach: 20, prio: 3 } },
  horror_pick: { sound({ take }) { take('h pick', .35, p => { p.part('click', 1, { size: 1.3 }); p.tone('triangle', 520, 520, .07, .6, { dl: .06 }); p.tone('triangle', 780, 780, .14, .6, { dl: .13 }); }, .9); }, limits: mine },
  // metal set down on wood, and two small chimes: a gun is lying about
  horror_gun: { sound({ take }) { take('h gun', .8, p => { p.struck('steel', 640, .7, { d: .25 }); p.struck('log', 180, .6); p.tone('sine', 880, 880, .18, .35, { dl: .14, a: .02 }); p.tone('sine', 1320, 1320, .4, .3, { dl: .28, a: .02 }); p.room('hall', .35); }, .6); }, limits: { lim: [.2, 2], loud: .6, reach: 22, prio: 3 } },
  horror_drop: { sound({ take }) { take('h drop', .2, p => { p.noise('lowpass', 1700, 500, .08, 1, { q: 4 }); p.struck('flesh', 260, .8); }, .9); }, limits: mine },
  horror_free: { sound({ take }) { take('h free', 1.5, p => { p.tone('sine', 220, 660, 1.1, .5, { vib: [5, 14], a: .2, stay: .4 }); p.tone('sine', 331, 990, 1.1, .3, { vib: [5, 20], a: .3, stay: .4 }); p.noise('bandpass', 900, 2600, 1, .3, { a: .4, q: 4 }); p.room('hall', .5); }, .9); }, limits: mine },
  horror_dark: { sound({ take }) { take('h dark', .8, p => { p.struck('tin', 180, 1, { d: 1.2 }); p.tone('sawtooth', 120, 30, .6, .6, { flut: [31, 1], lp: 900 }); p.struck('glass', 2400, .4, { dl: .05, d: .3 }); }, 1); }, limits: { ...far, loud: 1 } },
  horror_thunder: { sound({ take, dip }) { take('h thunder', 3.6, p => { p.blast(1500, 3.2, 1, { dirt: 5 }); p.drop(31, .9, 2.4, { dirt: 6, curve: 1.3, from: 1 }); p.blast(600, 2.4, .8, { dl: .6, dirt: 3 }); p.room('hall', .4); }, 1, { takes: 2, wild: .1 }); dip(.4, 1.5); }, limits: { lim: [2, 1], loud: .8, prio: 2 } },
  horror_owl: { sound({ take }) { take('h owl', 1.5, p => { p.say('uu', [370, 350], .2, 1, { breath: .3 }); p.say('uuu', [380, 400, 330], .6, 1, { dl: .42, breath: .3 }); p.room('hall', .5); }, 1, { takes: 2, wild: .06 }); }, limits: far },
  horror_branch: { sound({ take }) { take('h branch', .45, p => { p.struck('wood', 520, 1.3, { hard: 2, d: .5 }); p.noise('bandpass', 2600, 1200, .05, 1, { grain: 2600 }); p.drops('wood', 800, 4, .5, { dl: .07, gap: .05 }); }, 1.2, { takes: 3, wild: .1 }); }, limits: far },
  horror_bats: { sound({ take }) { take('h bats', 1.2, p => { for (let i = 0; i < 16; i++) p.noise('bandpass', p.rr(900, 1700), 600, .04, p.rr(.3, .8), { dl: i * .06 + p.rr(0, .03), q: 2 }); for (let i = 0; i < 7; i++) p.tone('sine', p.rr(4200, 5600), p.rr(3000, 3600), .05, .4, { dl: p.rr(0, .9) }); }, .9, { takes: 2, wild: .08 }); }, limits: far },
  horror_whisper: { sound({ take }) { take('h whisper', 1.6, p => { for (let i = 0; i < 6; i++) p.noise('bandpass', p.rr(1500, 3800), p.rr(1400, 3200), p.rr(.1, .24), 1, { dl: .1 + i * .22, a: .05, q: 4 }); p.say('aoie', [150, 140, 150, 120], 1.3, .25, { breath: 1.2 }); }, .9, { takes: 2, wild: .06 }); }, limits: far },
  creak: { sound({ take }) { take('h creak', 1.2, p => { wood(p, p.rr(150, 190), .7); p.struck('log', 130, .6, { dl: .8 }); }, .9, { takes: 3, wild: .12 }); }, limits: far },
  crow: { sound({ take }) { take('h crow', .8, p => { for (const [t, f] of [[0, 560], [.34, 500]]) { p.say('ae', [f, f * 1.1, f * .8], .26, 1, { dl: t, rough: .9, breath: .35, size: 1.15 }); p.noise('bandpass', 1900, 1400, .22, .35, { dl: t, q: 3, a: .03 }); } }, 1, { takes: 3, wild: .09 }); }, limits: { ...far, reach: 26 } },
};
// four slow bars: one low note that never stops, a note too many on top, and a music box that has lost its tune
export function bar(s, o, tone, noise, fear) {
  const b = s % 16, m = (s >> 4) % 8, semi = n => 2 ** (n / 12), root = 36.7 * semi([0, 0, 1, 0, 0, -2, 1, -1][m]);
  if (b == 0) { tone('sawtooth', root * 2, root * 2, 3.4, .2, { ...o, a: .7, stay: .4, lp: 210 }); tone('sine', root, root, 3.4, .5, { ...o, a: .5, stay: .5 }); }
  if (b == 8 && m % 2) tone('triangle', root * 8 * semi(1), root * 8 * semi(1.3), 1.8, .06, { ...o, a: .6, stay: .3 });
  const box = [[0, 12], [3, 15], [6, 19], [10, 18]].find(x => x[0] == b);
  if (box && m % 4 == 1) tone('sine', 587 * semi(box[1] - 12), 585 * semi(box[1] - 12), 1, .1, { ...o, a: .004 });
  if (fear > .4 && b % 4 == 0) tone('sine', 92, 40, .22, .4 + fear * .4, o);
  if (fear > .7 && b % 2) noise('highpass', 6200, 5200, .03, .1, o);
}
