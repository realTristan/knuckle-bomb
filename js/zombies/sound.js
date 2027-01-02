// What the zombies sound like. Same building blocks as the weapons, see js/guns/README.md
const near = { lim: [.08, 3], loud: .9, reach: 18, prio: 2 }, all = { lim: [.5, 1], loud: 1, reach: 24, prio: 5 };
// vowels and pitch of one moan each: groans that sag, whines that rise, gurgles
const MOANS = [['uo', [105, 130, 78], 1.2], ['aou', [150, 118, 92], 1.4], ['eu', [92, 150, 120], 1], ['ooa', [78, 96, 66], 1.5], ['ie', [170, 205, 118], .9], ['aeu', [128, 100, 136, 84], 1.3], ['uaua', [112, 140, 100, 130], 1.2]];
export default {
  zombie_moan: { sound({ take, streak }) { const n = streak(0) * 3 % MOANS.length, [v, f, d] = MOANS[n]; take('z moan' + n, d + .2, p => { p.say(v, f, d, 1, { rough: .75, breath: .45, size: .85 }); if (n > 4) p.drops('flesh', 300, 5, .25, { dl: .2, gap: .14 }); }, .75, { wild: .1 }); }, limits: { lim: [.3, 3], loud: .8, reach: 14, prio: 1 } },
  // it has seen you: a short screech going up, and feet
  zombie_run: { sound({ take, streak }) { const n = streak(0) % 2; take('z run' + n, .65, p => { p.say(n ? 'ae' : 'ie', n ? [260, 520, 430] : [310, 600, 380], .45, 1, { rough: .85, size: 1.1, breath: .3 }); for (let i = 0; i < 3; i++) p.struck('flesh', 110, .6, { dl: .2 + i * .13 }); }, .9, { wild: .1 }); }, limits: { ...near, lim: [.6, 2], reach: 20 } },
  // arms through the air and an effort
  zombie_swing: { sound({ take }) { take('z swing', .6, p => { p.say('ua', [120, 190], .25, .6, { rough: .8 }); p.air(520, .3, 1, { at: .6, edge: .2, dl: .25 }); p.struck('log', 150, .5, { dl: .46, d: .4 }); }, .85, { takes: 3, wild: .1 }); }, limits: near },
  // wet smack and a yelp
  zombie_hurt: { sound({ take }) { take('z hurt', .3, p => { p.struck('flesh', 190, 1, { d: .6 }); p.noise('lowpass', 1500, 300, .09, .7, { q: 3 }); p.say('e', [240, 170], .14, .5, { dl: .03, rough: .9, size: 1.1 }); }, .75, { takes: 4, wild: .14 }); }, limits: { lim: [.09, 3], loud: .8, reach: 15, prio: 1.5 } },
  // the last groan falls down, then the bits of it do
  zombie_die: { sound({ take }) { take('z die', 1.1, p => { p.say('aou', [230, 130, 55], .6, 1, { rough: .8, breath: .35 }); p.noise('lowpass', 2000, 180, .3, .8, { q: 5, dl: .12 }); for (const [t, f] of [[.4, 170], [.52, 130], [.6, 210], [.76, 120]]) p.struck('flesh', f, .6, { dl: t }); p.struck('log', 240, .45, { dl: .68 }); }, 1, { takes: 3, wild: .09 }); }, limits: near },
  // a hawk from deep down and out it goes
  zombie_spit: { sound({ take }) { take('z spit', .75, p => { p.say('o', [90, 145], .25, .7, { rough: 1, breath: .6 }); p.drops('flesh', 420, 5, .4, { gap: .04 }); p.air(900, .18, 1, { at: .2, edge: .15, dl: .3 }); p.tone('sine', 300, 950, .12, .45, { dl: .3 }); p.noise('highpass', 2600, 4200, .14, .4, { dl: .32 }); }, .95, { takes: 2, wild: .08 }); }, limits: { ...near, reach: 22 } },
  // splat, then a sizzle
  zombie_splash: { sound({ take }) { take('z splash', .9, p => { p.noise('lowpass', 2600, 220, .16, 1, { q: 6 }); p.struck('flesh', 140, .8); p.drops('flesh', 600, 7, .4, { dl: .05, gap: .03 }); p.noise('bandpass', 2400, 1500, .65, .22, { dl: .1, a: .05, q: 1.5, grain: 900 }); }, .9, { takes: 3, wild: .1 }); }, limits: { ...near, lim: [.12, 3] } },
  // a stretch, a boom and goo raining
  zombie_pop: { sound({ take, dip }) { take('z pop', 1.4, p => { p.tone('sine', 180, 620, .09, .6, { a: .03 }); p.blast(1100, .6, 1, { dl: .08, dirt: 2 }); p.drop(52, 1, .45, { dl: .08, dirt: 4 }); p.noise('lowpass', 3000, 160, .35, .9, { q: 7, dl: .09 }); p.drops('flesh', 380, 12, .55, { dl: .28, gap: .055 }); }, 1.4, { takes: 2, wild: .07 }); dip(.5, .5); }, limits: { lim: [.15, 2], loud: 1.2, reach: 30, prio: 4 } },
  // porter: a heave, a strap creak and the whoosh as the case goes
  zombie_throw: { sound({ take }) { take('z throw', 1.2, p => { p.say('eu', [85, 175], .6, .9, { rough: .8, size: .8 }); p.struck('log', 320, .4, { dl: .15, d: .3 }); p.air(420, .35, 1, { at: .5, edge: .25, dl: .6 }); p.struck('plastic', 180, .5, { dl: .6 }); }, 1, { takes: 2, wild: .08 }); }, limits: { ...near, reach: 24, prio: 3 } },
  // sleeper: a big snort and then a yell, awake
  zombie_snort: { sound({ take }) { take('z snort', 1, p => { p.noise('bandpass', 380, 900, .25, .9, { a: .1, q: 4, grain: 60 }); p.say('aie', [120, 420, 330], .55, 1, { dl: .3, rough: .7, size: 1.15 }); }, 1, { takes: 2, wild: .08 }); }, limits: { ...near, reach: 24, prio: 3 } },
  // tin: a bucket that is hit
  zombie_tin: { sound({ take }) { take('z tin', .4, p => { p.struck('tin', 520, 1, { d: .7 }); p.struck('steel', 1240, .4, { d: .4 }); }, .7, { takes: 3, wild: .1 }); }, limits: { lim: [.12, 2], loud: .9, reach: 20, prio: 2 } },
  // magnet: a hum that climbs, then throbs while it pulls
  zombie_magnet: { sound({ take }) { take('z magnet', 2.2, p => { p.tone('sawtooth', 70, 220, .6, .6, { a: .15, lp: 900 }); p.tone('sine', 220, 520, 1.5, .7, { dl: .6, a: .05, stay: .8, vib: [11, 40] }); p.tone('square', 110, 130, 1.5, .25, { dl: .6, stay: .8, lp: 700, flut: [11, .9] }); }, 1); }, limits: { lim: [.5, 2], loud: 1, reach: 26, prio: 4 } },
  // digger: gravel and a deep rumble
  zombie_dig: { sound({ take, dip }) { take('z dig', 1, p => { p.tone('sawtooth', 38, 62, .85, .8, { flut: [23, 1], lp: 260, a: .1, stay: .7 }); p.noise('lowpass', 300, 900, .8, .8, { a: .2, grain: 300 }); p.drops('stone', 340, 10, .4, { gap: .07 }); }, 1.2, { takes: 2, wild: .06 }); dip(.6, .6); }, limits: { lim: [.25, 2], loud: 1.1, reach: 28, prio: 4 } },
  // ghost: a high wavering woo
  zombie_ghost: { sound({ take }) { take('z ghost', 1.5, p => { p.tone('sine', 440, 720, .6, .6, { a: .2, stay: .6, vib: [6, 25] }); p.tone('sine', 720, 390, .7, .5, { dl: .55, a: .05, stay: .4, vib: [6, 25] }); p.tone('triangle', 445, 730, .6, .15, { a: .2 }); p.room('hall', .6); }, .7, { takes: 2, wild: .06 }); }, limits: { ...near, lim: [.4, 2], reach: 22 } },
  // sparky: crackles that get faster, then the snap
  zombie_zap: { sound({ take, dip }) { take('z zap', 1.2, p => { p.tone('sawtooth', 300, 1500, .75, .25, { a: .3, lp: 3000, flut: [31, 1] }); for (const t of [0, .2, .36, .49, .59, .67, .73]) p.noise('highpass', 3500, 5000, .03, .6, { dl: t }); p.crack(.9, 2600, { dl: .8 }); p.tone('square', 1900, 90, .22, .5, { dl: .8 }); }, .9, { takes: 2, wild: .06 }); dip(.6, .4); }, limits: { lim: [.2, 2], loud: 1, reach: 26, prio: 4 } },
  // glow: a wet splat, then bubbling that goes on
  zombie_ooze: { sound({ take }) { take('z ooze', 2.4, p => { p.noise('lowpass', 1800, 200, .2, .9, { q: 8 }); for (let i = 0; i < 11; i++) p.tone('sine', 190 + i * 71 % 260, 520 + i * 97 % 300, .07, .55, { dl: .15 + i * .19, a: .01 }); p.noise('bandpass', 1700, 1100, 1.8, .15, { dl: .2, a: .1, q: 1.5, grain: 700 }); }, .9, { takes: 2, wild: .1 }); }, limits: { ...near, lim: [.3, 2], reach: 20 } },
  // big mouth: a shriek that climbs and wavers, long enough to hunt the mouth it comes from
  zombie_scream: { sound({ take, dip }) { take('z scream', 2.2, p => { p.say('aaie', [330, 640, 560, 700], 1.6, 1, { rough: .8, size: 1.2, breath: .3 }); p.tone('sawtooth', 620, 980, 1.4, .25, { a: .2, stay: .7, vib: [9, 45], lp: 2600 }); p.room('hall', .4); }, 1.1); dip(.6, .9); }, limits: { lim: [.5, 2], loud: 1.1, reach: 36, prio: 4 } },
  // two blasts of a rubber horn
  zombie_honk: { sound({ take }) { take('z honk', .7, p => { for (const [dl, f] of [[0, 233], [.22, 311]]) { p.tone('sawtooth', f, f * .94, .17, .6, { dl, a: .01, stay: .8, lp: 1900 }); p.tone('square', f * 1.5, f * 1.42, .17, .25, { dl, stay: .8, lp: 1500 }); } }, .9, { takes: 2, wild: .06 }); }, limits: { lim: [.25, 2], loud: 1, reach: 30, prio: 3 } },
  // something soft and green: a rising shimmer
  zombie_heal: { sound({ take }) { take('z heal', .8, p => { [392, 523, 659].forEach((f, i) => p.tone('sine', f, f * 1.06, .3, .5, { dl: i * .09, a: .03, vib: [7, 12] })); p.drops('flesh', 700, 4, .2, { gap: .05 }); }, .75); }, limits: { lim: [.4, 2], loud: .9, reach: 24, prio: 3 } },
  // dry bones falling over each other
  zombie_bones: { sound({ take }) { take('z bones', .9, p => { for (let i = 0; i < 9; i++) p.struck('log', 520 + i * 173 % 640, .6 - i * .04, { dl: i * .055 + i % 3 * .015, d: .18 }); }, .85, { takes: 3, wild: .12 }); }, limits: { lim: [.15, 2], loud: .9, reach: 24, prio: 3 } },
  // an air drill in brick
  zombie_drill: { sound({ take }) { take('z drill', .6, p => { p.tone('square', 58, 52, .5, .7, { flut: [31, 1], lp: 900, stay: .8 }); p.noise('bandpass', 1500, 1100, .5, .5, { q: 2, grain: 420 }); p.drops('stone', 500, 5, .3, { gap: .07 }); }, .9, { takes: 2, wild: .08 }); }, limits: { lim: [.3, 2], loud: .9, reach: 24, prio: 3 } },
  // the ground answers
  zombie_stomp: { sound({ take, dip }) { take('z stomp', 1.3, p => { p.drop(34, 1, .7, { dirt: 6, from: 2.4 }); p.struck('skin', 48, 1, { d: 1.6 }); p.blast(420, .8, .6, { dl: .04, dirt: 4 }); p.drops('log', 260, 9, .35, { dl: .15, gap: .07 }); }, 1.4, { takes: 2, wild: .06 }); dip(.4, .8); }, limits: { lim: [.3, 2], loud: 1.2, reach: 34, prio: 4 } },
  // the machine eats: coins down a pipe, a burp of a bell
  zombie_buy: { sound({ take }) { take('z buy', .9, p => { for (let i = 0; i < 4; i++) p.struck('tin', 1300 + i * 210, .5, { dl: i * .06, d: .25 }); p.struck('bell', 1568, .6, { dl: .28, d: .6 }); p.struck('steel', 180, .6, { dl: .26 }); }, .8, { takes: 2, wild: .06 }); }, limits: { lim: [.12, 2], loud: .9, reach: 24, prio: 3 } },
  // static and a wobbly whistle from an old radio
  zombie_radio: { sound({ take }) { take('z radio', 1.4, p => { p.noise('bandpass', 1800, 2600, 1, .5, { a: .05, q: 3, grain: 500 }); p.tone('sine', 900, 520, .9, .35, { dl: .15, a: .05, vib: [9, 60] }); p.struck('tin', 700, .5, { dl: 1 }); }, .8, { takes: 2, wild: .06 }); }, limits: { lim: [.5, 2], loud: .9, reach: 26, prio: 4 } },
  zombie_note: { sound({ take }) { take('z note', .6, p => { p.tone('triangle', 523, 523, .45, .7, { a: .01, stay: .4 }); p.struck('bell', 1046, .3, { d: .5 }); }, .8); }, limits: { lim: [.1, 3], loud: .9, reach: 26, prio: 4 } },
  // found it: a rising run and a long chord
  zombie_secret: { sound({ take, dip }) { take('z secret', 2.2, p => { [392, 494, 587, 784, 988].forEach((f, i) => { p.tone('triangle', f, f, i == 4 ? 1 : .18, .6, { dl: i * .11, a: .006, stay: .4 }); p.struck('bell', f * 2, .25, { dl: i * .11, d: .6 }); }); p.room('hall', .4); }, 1.1); dip(.4, 1.4); }, limits: { lim: [1, 1], loud: 1, reach: 30, prio: 5 } },
  // the big one roars: long, low and with an echo
  zombie_chief: { sound({ take, dip }) { take('z chief', 2.6, p => { p.say('uaaou', [62, 104, 92, 70, 44], 1.9, 1, { rough: .9, size: .52, breath: .25 }); p.tone('sawtooth', 44, 36, 1.6, .6, { flut: [19, .9], lp: 420, a: .2, stay: .5 }); p.drop(30, .8, 1.2, { dirt: 5, dl: .1 }); p.room('hall', .45); }, 1.4); dip(.3, 1.6); }, limits: { lim: [2, 1], loud: 1.2, reach: 60, prio: 5 } },
  // a wave: three war drums, then a horn over them
  zombie_wave: { sound({ take, dip }) { take('z wave', 3, p => { for (const [t, v] of [[0, .7], [.3, .8], [.6, 1], [1.5, .6], [1.65, .8]]) { p.struck('skin', 66, v, { dl: t, d: 1.2 }); p.drop(46, v, .25, { dl: t, dirt: 3 }); } for (const [f, v] of [[98, 1], [147, .7], [196, .45]]) { p.tone('sawtooth', f * .92, f, .45, v * .7, { dl: .7, a: .08, stay: .7, lp: 1100 }); p.tone('sawtooth', f * 1.19, f * 1.19, 1.2, v * .7, { dl: 1.1, a: .06, stay: .6, lp: 1300 }); } p.room('hall', .35); }, 1.3); dip(.3, 2); }, limits: all },
  // done: a breath out and three bright notes up
  zombie_break: { sound({ take }) { take('z break', 1.6, p => { [523, 659, 784].forEach((f, i) => { p.tone('triangle', f, f, i == 2 ? .8 : .2, .6, { dl: i * .14, a: .006, stay: .3 }); p.struck('bell', f * 2, .25, { dl: i * .14, d: .5 }); }); p.noise('bandpass', 1300, 500, .6, .18, { dl: .45, a: .15, q: 1.2 }); p.room('hall', .3); }, .9); }, limits: all },
  // a new part of the map: a bar drops, the gate groans open and two notes go up
  zombie_open: { sound({ take, dip }) { take('z open', 2, p => { p.struck('log', 90, 1, { d: 1 }); p.struck('bell', 240, .5, { dl: .08, d: .6 }); p.tone('sawtooth', 70, 150, .8, .5, { dl: .15, a: .1, flut: [23, .8], lp: 900 }); p.drop(40, 1, .5, { dl: .85, dirt: 5 }); [392, 587].forEach((f, i) => p.tone('triangle', f, f, .45, .6, { dl: .9 + i * .18, a: .01, stay: .5 })); p.room('hall', .35); }, 1.3); dip(.3, 1.8); }, limits: all },
  // somebody drops: two falling notes and a thud
  zombie_down: { sound({ take }) { take('z down', 1, p => { p.tone('square', 440, 415, .2, .4, { lp: 1800 }); p.tone('square', 294, 247, .45, .45, { dl: .22, lp: 1500 }); p.struck('flesh', 85, 1, { d: 1.2 }); p.drop(55, .8, .2, { dirt: 3 }); }, 1); }, limits: { lim: [.3, 2], loud: 1, reach: 40, prio: 5 } },
  // and gets up again
  zombie_lift: { sound({ take }) { take('z lift', .8, p => { p.tone('sine', 280, 840, .32, .7, { a: .02, stay: .4 }); [659, 988].forEach((f, i) => p.tone('triangle', f, f, .22, .5, { dl: .28 + i * .1, a: .005 })); p.struck('bell', 1976, .3, { dl: .38, d: .5 }); }, .9); }, limits: { lim: [.3, 2], loud: 1, reach: 30, prio: 4 } },
  // all down: a slow sad horn that sinks, and one last moan
  zombie_over: { sound({ take, dip }) { take('z over', 3.6, p => { [220, 196, 174, 110].forEach((f, i) => { p.tone('sawtooth', f, f * (i == 3 ? .82 : .98), i == 3 ? 1.5 : .45, .7, { dl: i * .48, a: .05, stay: .6, lp: 900, vib: i == 3 ? [5, 7] : undefined }); }); p.struck('skin', 52, 1, { dl: 1.44, d: 1.8 }); p.say('uou', [92, 118, 60], 1.4, .6, { dl: 2, rough: .8, breath: .4 }); p.room('hall', .4); }, 1.1); dip(.15, 3); }, limits: all },
};
