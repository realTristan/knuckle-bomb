// What the zombies sound like. Same building blocks as the weapons, see src/guns/README.md
// Sound recipes of Zombies (names start with zombie_), registered with the audio engine. Data only.
const near = { lim: [0.08, 3], loud: 0.9, reach: 18, prio: 2 },
  all = { lim: [0.5, 1], loud: 1, reach: 24, prio: 5 };
// vowels and pitch of one moan each: groans that sag, whines that rise, gurgles
const MOANS: [string, number[], number][] = [
  ['uo', [105, 130, 78], 1.2],
  ['aou', [150, 118, 92], 1.4],
  ['eu', [92, 150, 120], 1],
  ['ooa', [78, 96, 66], 1.5],
  ['ie', [170, 205, 118], 0.9],
  ['aeu', [128, 100, 136, 84], 1.3],
  ['uaua', [112, 140, 100, 130], 1.2],
];
export default {
  // the dogs and the wolf: a rattle low in the throat
  zombie_growl: {
    sound({ take }) {
      take(
        'z growl',
        0.95,
        (p) => {
          p.say('oao', [82, 96, 74], 0.75, 1, { rough: 1, breath: 0.35, size: 0.75 });
          p.say('uu', [55, 62, 48], 0.75, 0.5, { rough: 1, size: 0.7 });
        },
        0.85,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.5, 2], loud: 0.75, reach: 14, prio: 1.5 },
  },
  // two sharp ones
  zombie_bark: {
    sound({ take }) {
      take(
        'z bark',
        0.55,
        (p) => {
          for (const [dl, f] of [
            [0, 330],
            [0.2, 300],
          ]) {
            p.say('ao', [f, f * 1.35, f * 0.65], 0.13, 1, { dl, rough: 0.75, breath: 0.25, size: 0.85 });
            p.struck('log', 190, 0.35, { dl, d: 0.25 });
          }
        },
        0.95,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.12, 3], loud: 0.95, reach: 22, prio: 2.5 },
  },
  // long and up, hanging there, falling away
  zombie_howl: {
    sound({ take, dip }) {
      take(
        'z howl',
        2.2,
        (p) => {
          p.say('uooou', [190, 390, 430, 415, 260], 1.9, 1, { rough: 0.25, breath: 0.25, size: 0.9 });
          p.say('uouu', [188, 300, 322, 200], 1.6, 0.45, { dl: 0.25, rough: 0.35, size: 0.8 });
          p.room('hall', 0.4);
        },
        1.2,
        { takes: 2, wild: 0.04 },
      );
      dip(0.5, 1.2);
    },
    limits: { lim: [0.6, 2], loud: 1.1, reach: 40, prio: 4 },
  },
  // hurt: a small high one
  zombie_whimper: {
    sound({ take }) {
      take(
        'z whimper',
        0.4,
        (p) => {
          p.struck('flesh', 210, 0.8, { d: 0.5 });
          p.say('ie', [560, 720, 430], 0.2, 0.75, { rough: 0.35, size: 1.2 });
        },
        0.75,
        { takes: 4, wild: 0.12 },
      );
    },
    limits: { lim: [0.15, 3], loud: 0.8, reach: 15, prio: 1.5 },
  },
  // and the last one: a yelp that sags, then the bits
  zombie_yelp: {
    sound({ take }) {
      take(
        'z yelp',
        1.1,
        (p) => {
          p.say('iau', [760, 520, 250, 160], 0.55, 1, { rough: 0.45, breath: 0.35, size: 1.1 });
          for (const [t, f] of [
            [0.42, 170],
            [0.55, 130],
            [0.68, 220],
          ]) {
            p.struck('flesh', f, 0.6, { dl: t });
          }
        },
        0.95,
        { takes: 3, wild: 0.09 },
      );
    },
    limits: near,
  },
  zombie_moan: {
    sound({ take, streak }) {
      const n = (streak(0) * 3) % MOANS.length,
        [v, f, d] = MOANS[n];
      take(
        'z moan' + n,
        d + 0.2,
        (p) => {
          p.say(v, f, d, 1, { rough: 0.75, breath: 0.45, size: 0.85 });
          if (n > 4) {
            p.drops('flesh', 300, 5, 0.25, { dl: 0.2, gap: 0.14 });
          }
        },
        0.75,
        { wild: 0.1 },
      );
    },
    limits: { lim: [0.3, 3], loud: 0.8, reach: 14, prio: 1 },
  },
  // it has seen you: a short screech going up, and feet
  zombie_run: {
    sound({ take, streak }) {
      const n = streak(0) % 2;
      take(
        'z run' + n,
        0.65,
        (p) => {
          p.say(n ? 'ae' : 'ie', n ? [260, 520, 430] : [310, 600, 380], 0.45, 1, {
            rough: 0.85,
            size: 1.1,
            breath: 0.3,
          });
          for (let i = 0; i < 3; i++) {
            p.struck('flesh', 110, 0.6, { dl: 0.2 + i * 0.13 });
          }
        },
        0.9,
        { wild: 0.1 },
      );
    },
    limits: { ...near, lim: [0.6, 2], reach: 20 },
  },
  // arms through the air and an effort
  zombie_swing: {
    sound({ take }) {
      take(
        'z swing',
        0.6,
        (p) => {
          p.say('ua', [120, 190], 0.25, 0.6, { rough: 0.8 });
          p.air(520, 0.3, 1, { at: 0.6, edge: 0.2, dl: 0.25 });
          p.struck('log', 150, 0.5, { dl: 0.46, d: 0.4 });
        },
        0.85,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: near,
  },
  // wet smack and a yelp
  zombie_hurt: {
    sound({ take }) {
      take(
        'z hurt',
        0.3,
        (p) => {
          p.struck('flesh', 190, 1, { d: 0.6 });
          p.noise('lowpass', 1500, 300, 0.09, 0.7, { q: 3 });
          p.say('e', [240, 170], 0.14, 0.5, { dl: 0.03, rough: 0.9, size: 1.1 });
        },
        0.75,
        { takes: 4, wild: 0.14 },
      );
    },
    limits: { lim: [0.09, 3], loud: 0.8, reach: 15, prio: 1.5 },
  },
  // the last groan falls down, then the bits of it do
  zombie_die: {
    sound({ take }) {
      take(
        'z die',
        1.1,
        (p) => {
          p.say('aou', [230, 130, 55], 0.6, 1, { rough: 0.8, breath: 0.35 });
          p.noise('lowpass', 2000, 180, 0.3, 0.8, { q: 5, dl: 0.12 });
          for (const [t, f] of [
            [0.4, 170],
            [0.52, 130],
            [0.6, 210],
            [0.76, 120],
          ]) {
            p.struck('flesh', f, 0.6, { dl: t });
          }
          p.struck('log', 240, 0.45, { dl: 0.68 });
        },
        1,
        { takes: 3, wild: 0.09 },
      );
    },
    limits: near,
  },
  // a hawk from deep down and out it goes
  zombie_spit: {
    sound({ take }) {
      take(
        'z spit',
        0.75,
        (p) => {
          p.say('o', [90, 145], 0.25, 0.7, { rough: 1, breath: 0.6 });
          p.drops('flesh', 420, 5, 0.4, { gap: 0.04 });
          p.air(900, 0.18, 1, { at: 0.2, edge: 0.15, dl: 0.3 });
          p.tone('sine', 300, 950, 0.12, 0.45, { dl: 0.3 });
          p.noise('highpass', 2600, 4200, 0.14, 0.4, { dl: 0.32 });
        },
        0.95,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: { ...near, reach: 22 },
  },
  // splat, then a sizzle
  zombie_splash: {
    sound({ take }) {
      take(
        'z splash',
        0.9,
        (p) => {
          p.noise('lowpass', 2600, 220, 0.16, 1, { q: 6 });
          p.struck('flesh', 140, 0.8);
          p.drops('flesh', 600, 7, 0.4, { dl: 0.05, gap: 0.03 });
          p.noise('bandpass', 2400, 1500, 0.65, 0.22, { dl: 0.1, a: 0.05, q: 1.5, grain: 900 });
        },
        0.9,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { ...near, lim: [0.12, 3] },
  },
  // a stretch, a boom and goo raining
  zombie_pop: {
    sound({ take, dip }) {
      take(
        'z pop',
        1.4,
        (p) => {
          p.tone('sine', 180, 620, 0.09, 0.6, { a: 0.03 });
          p.blast(1100, 0.6, 1, { dl: 0.08, dirt: 2 });
          p.drop(52, 1, 0.45, { dl: 0.08, dirt: 4 });
          p.noise('lowpass', 3000, 160, 0.35, 0.9, { q: 7, dl: 0.09 });
          p.drops('flesh', 380, 12, 0.55, { dl: 0.28, gap: 0.055 });
        },
        1.4,
        { takes: 2, wild: 0.07 },
      );
      dip(0.5, 0.5);
    },
    limits: { lim: [0.15, 2], loud: 1.2, reach: 30, prio: 4 },
  },
  // porter: a heave, a strap creak and the whoosh as the case goes
  zombie_throw: {
    sound({ take }) {
      take(
        'z throw',
        1.2,
        (p) => {
          p.say('eu', [85, 175], 0.6, 0.9, { rough: 0.8, size: 0.8 });
          p.struck('log', 320, 0.4, { dl: 0.15, d: 0.3 });
          p.air(420, 0.35, 1, { at: 0.5, edge: 0.25, dl: 0.6 });
          p.struck('plastic', 180, 0.5, { dl: 0.6 });
        },
        1,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: { ...near, reach: 24, prio: 3 },
  },
  // sleeper: a big snort and then a yell, awake
  zombie_snort: {
    sound({ take }) {
      take(
        'z snort',
        1,
        (p) => {
          p.noise('bandpass', 380, 900, 0.25, 0.9, { a: 0.1, q: 4, grain: 60 });
          p.say('aie', [120, 420, 330], 0.55, 1, { dl: 0.3, rough: 0.7, size: 1.15 });
        },
        1,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: { ...near, reach: 24, prio: 3 },
  },
  // tin: a bucket that is hit
  zombie_tin: {
    sound({ take }) {
      take(
        'z tin',
        0.4,
        (p) => {
          p.struck('tin', 520, 1, { d: 0.7 });
          p.struck('steel', 1240, 0.4, { d: 0.4 });
        },
        0.7,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.12, 2], loud: 0.9, reach: 20, prio: 2 },
  },
  // magnet: a hum that climbs, then throbs while it pulls
  zombie_magnet: {
    sound({ take }) {
      take(
        'z magnet',
        2.2,
        (p) => {
          p.tone('sawtooth', 70, 220, 0.6, 0.6, { a: 0.15, lp: 900 });
          p.tone('sine', 220, 520, 1.5, 0.7, { dl: 0.6, a: 0.05, stay: 0.8, vib: [11, 40] });
          p.tone('square', 110, 130, 1.5, 0.25, { dl: 0.6, stay: 0.8, lp: 700, flut: [11, 0.9] });
        },
        1,
      );
    },
    limits: { lim: [0.5, 2], loud: 1, reach: 26, prio: 4 },
  },
  // digger: gravel and a deep rumble
  zombie_dig: {
    sound({ take, dip }) {
      take(
        'z dig',
        1,
        (p) => {
          p.tone('sawtooth', 38, 62, 0.85, 0.8, { flut: [23, 1], lp: 260, a: 0.1, stay: 0.7 });
          p.noise('lowpass', 300, 900, 0.8, 0.8, { a: 0.2, grain: 300 });
          p.drops('stone', 340, 10, 0.4, { gap: 0.07 });
        },
        1.2,
        { takes: 2, wild: 0.06 },
      );
      dip(0.6, 0.6);
    },
    limits: { lim: [0.25, 2], loud: 1.1, reach: 28, prio: 4 },
  },
  // ghost: a high wavering woo
  zombie_ghost: {
    sound({ take }) {
      take(
        'z ghost',
        1.5,
        (p) => {
          p.tone('sine', 440, 720, 0.6, 0.6, { a: 0.2, stay: 0.6, vib: [6, 25] });
          p.tone('sine', 720, 390, 0.7, 0.5, { dl: 0.55, a: 0.05, stay: 0.4, vib: [6, 25] });
          p.tone('triangle', 445, 730, 0.6, 0.15, { a: 0.2 });
          p.room('hall', 0.6);
        },
        0.7,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: { ...near, lim: [0.4, 2], reach: 22 },
  },
  // sparky: crackles that get faster, then the snap
  zombie_zap: {
    sound({ take, dip }) {
      take(
        'z zap',
        1.2,
        (p) => {
          p.tone('sawtooth', 300, 1500, 0.75, 0.25, { a: 0.3, lp: 3000, flut: [31, 1] });
          for (const t of [0, 0.2, 0.36, 0.49, 0.59, 0.67, 0.73]) {
            p.noise('highpass', 3500, 5000, 0.03, 0.6, { dl: t });
          }
          p.crack(0.9, 2600, { dl: 0.8 });
          p.tone('square', 1900, 90, 0.22, 0.5, { dl: 0.8 });
        },
        0.9,
        { takes: 2, wild: 0.06 },
      );
      dip(0.6, 0.4);
    },
    limits: { lim: [0.2, 2], loud: 1, reach: 26, prio: 4 },
  },
  // glow: a wet splat, then bubbling that goes on
  zombie_ooze: {
    sound({ take }) {
      take(
        'z ooze',
        2.4,
        (p) => {
          p.noise('lowpass', 1800, 200, 0.2, 0.9, { q: 8 });
          for (let i = 0; i < 11; i++) {
            p.tone('sine', 190 + ((i * 71) % 260), 520 + ((i * 97) % 300), 0.07, 0.55, {
              dl: 0.15 + i * 0.19,
              a: 0.01,
            });
          }
          p.noise('bandpass', 1700, 1100, 1.8, 0.15, { dl: 0.2, a: 0.1, q: 1.5, grain: 700 });
        },
        0.9,
        { takes: 2, wild: 0.1 },
      );
    },
    limits: { ...near, lim: [0.3, 2], reach: 20 },
  },
  // big mouth: a shriek that climbs and wavers, long enough to hunt the mouth it comes from
  zombie_scream: {
    sound({ take, dip }) {
      take(
        'z scream',
        2.2,
        (p) => {
          p.say('aaie', [330, 640, 560, 700], 1.6, 1, { rough: 0.8, size: 1.2, breath: 0.3 });
          p.tone('sawtooth', 620, 980, 1.4, 0.25, { a: 0.2, stay: 0.7, vib: [9, 45], lp: 2600 });
          p.room('hall', 0.4);
        },
        1.1,
      );
      dip(0.6, 0.9);
    },
    limits: { lim: [0.5, 2], loud: 1.1, reach: 36, prio: 4 },
  },
  // two blasts of a rubber horn
  zombie_honk: {
    sound({ take }) {
      take(
        'z honk',
        0.7,
        (p) => {
          for (const [dl, f] of [
            [0, 233],
            [0.22, 311],
          ]) {
            p.tone('sawtooth', f, f * 0.94, 0.17, 0.6, { dl, a: 0.01, stay: 0.8, lp: 1900 });
            p.tone('square', f * 1.5, f * 1.42, 0.17, 0.25, { dl, stay: 0.8, lp: 1500 });
          }
        },
        0.9,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: { lim: [0.25, 2], loud: 1, reach: 30, prio: 3 },
  },
  // something soft and green: a rising shimmer
  zombie_heal: {
    sound({ take }) {
      take(
        'z heal',
        0.8,
        (p) => {
          [392, 523, 659].forEach((f, i) =>
            p.tone('sine', f, f * 1.06, 0.3, 0.5, { dl: i * 0.09, a: 0.03, vib: [7, 12] }),
          );
          p.drops('flesh', 700, 4, 0.2, { gap: 0.05 });
        },
        0.75,
      );
    },
    limits: { lim: [0.4, 2], loud: 0.9, reach: 24, prio: 3 },
  },
  // dry bones falling over each other
  zombie_bones: {
    sound({ take }) {
      take(
        'z bones',
        0.9,
        (p) => {
          for (let i = 0; i < 9; i++) {
            p.struck('log', 520 + ((i * 173) % 640), 0.6 - i * 0.04, { dl: i * 0.055 + (i % 3) * 0.015, d: 0.18 });
          }
        },
        0.85,
        { takes: 3, wild: 0.12 },
      );
    },
    limits: { lim: [0.15, 2], loud: 0.9, reach: 24, prio: 3 },
  },
  // an air drill in brick
  zombie_drill: {
    sound({ take }) {
      take(
        'z drill',
        0.6,
        (p) => {
          p.tone('square', 58, 52, 0.5, 0.7, { flut: [31, 1], lp: 900, stay: 0.8 });
          p.noise('bandpass', 1500, 1100, 0.5, 0.5, { q: 2, grain: 420 });
          p.drops('stone', 500, 5, 0.3, { gap: 0.07 });
        },
        0.9,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: { lim: [0.3, 2], loud: 0.9, reach: 24, prio: 3 },
  },
  // the ground answers
  zombie_stomp: {
    sound({ take, dip }) {
      take(
        'z stomp',
        1.3,
        (p) => {
          p.drop(34, 1, 0.7, { dirt: 6, from: 2.4 });
          p.struck('skin', 48, 1, { d: 1.6 });
          p.blast(420, 0.8, 0.6, { dl: 0.04, dirt: 4 });
          p.drops('log', 260, 9, 0.35, { dl: 0.15, gap: 0.07 });
        },
        1.4,
        { takes: 2, wild: 0.06 },
      );
      dip(0.4, 0.8);
    },
    limits: { lim: [0.3, 2], loud: 1.2, reach: 34, prio: 4 },
  },
  // the machine eats: coins down a pipe, a burp of a bell
  zombie_buy: {
    sound({ take }) {
      take(
        'z buy',
        0.9,
        (p) => {
          for (let i = 0; i < 4; i++) {
            p.struck('tin', 1300 + i * 210, 0.5, { dl: i * 0.06, d: 0.25 });
          }
          p.struck('bell', 1568, 0.6, { dl: 0.28, d: 0.6 });
          p.struck('steel', 180, 0.6, { dl: 0.26 });
        },
        0.8,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: { lim: [0.12, 2], loud: 0.9, reach: 24, prio: 3 },
  },
  // static and a wobbly whistle from an old radio
  zombie_radio: {
    sound({ take }) {
      take(
        'z radio',
        1.4,
        (p) => {
          p.noise('bandpass', 1800, 2600, 1, 0.5, { a: 0.05, q: 3, grain: 500 });
          p.tone('sine', 900, 520, 0.9, 0.35, { dl: 0.15, a: 0.05, vib: [9, 60] });
          p.struck('tin', 700, 0.5, { dl: 1 });
        },
        0.8,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: { lim: [0.5, 2], loud: 0.9, reach: 26, prio: 4 },
  },
  zombie_note: {
    sound({ take }) {
      take(
        'z note',
        0.6,
        (p) => {
          p.tone('triangle', 523, 523, 0.45, 0.7, { a: 0.01, stay: 0.4 });
          p.struck('bell', 1046, 0.3, { d: 0.5 });
        },
        0.8,
      );
    },
    limits: { lim: [0.1, 3], loud: 0.9, reach: 26, prio: 4 },
  },
  // found it: a rising run and a long chord
  zombie_secret: {
    sound({ take, dip }) {
      take(
        'z secret',
        2.2,
        (p) => {
          [392, 494, 587, 784, 988].forEach((f, i) => {
            p.tone('triangle', f, f, i == 4 ? 1 : 0.18, 0.6, { dl: i * 0.11, a: 0.006, stay: 0.4 });
            p.struck('bell', f * 2, 0.25, { dl: i * 0.11, d: 0.6 });
          });
          p.room('hall', 0.4);
        },
        1.1,
      );
      dip(0.4, 1.4);
    },
    limits: { lim: [1, 1], loud: 1, reach: 30, prio: 5 },
  },
  // the big one roars: long, low and with an echo
  zombie_chief: {
    sound({ take, dip }) {
      take(
        'z chief',
        2.6,
        (p) => {
          p.say('uaaou', [62, 104, 92, 70, 44], 1.9, 1, { rough: 0.9, size: 0.52, breath: 0.25 });
          p.tone('sawtooth', 44, 36, 1.6, 0.6, { flut: [19, 0.9], lp: 420, a: 0.2, stay: 0.5 });
          p.drop(30, 0.8, 1.2, { dirt: 5, dl: 0.1 });
          p.room('hall', 0.45);
        },
        1.4,
      );
      dip(0.3, 1.6);
    },
    limits: { lim: [2, 1], loud: 1.2, reach: 60, prio: 5 },
  },
  // a wave: three war drums, then a horn over them
  zombie_wave: {
    sound({ take, dip }) {
      take(
        'z wave',
        3,
        (p) => {
          for (const [t, v] of [
            [0, 0.7],
            [0.3, 0.8],
            [0.6, 1],
            [1.5, 0.6],
            [1.65, 0.8],
          ]) {
            p.struck('skin', 66, v, { dl: t, d: 1.2 });
            p.drop(46, v, 0.25, { dl: t, dirt: 3 });
          }
          for (const [f, v] of [
            [98, 1],
            [147, 0.7],
            [196, 0.45],
          ]) {
            p.tone('sawtooth', f * 0.92, f, 0.45, v * 0.7, { dl: 0.7, a: 0.08, stay: 0.7, lp: 1100 });
            p.tone('sawtooth', f * 1.19, f * 1.19, 1.2, v * 0.7, { dl: 1.1, a: 0.06, stay: 0.6, lp: 1300 });
          }
          p.room('hall', 0.35);
        },
        1.3,
      );
      dip(0.3, 2);
    },
    limits: all,
  },
  // done: a breath out and three bright notes up
  zombie_break: {
    sound({ take }) {
      take(
        'z break',
        1.6,
        (p) => {
          [523, 659, 784].forEach((f, i) => {
            p.tone('triangle', f, f, i == 2 ? 0.8 : 0.2, 0.6, { dl: i * 0.14, a: 0.006, stay: 0.3 });
            p.struck('bell', f * 2, 0.25, { dl: i * 0.14, d: 0.5 });
          });
          p.noise('bandpass', 1300, 500, 0.6, 0.18, { dl: 0.45, a: 0.15, q: 1.2 });
          p.room('hall', 0.3);
        },
        0.9,
      );
    },
    limits: all,
  },
  // a new part of the map: a bar drops, the gate groans open and two notes go up
  zombie_open: {
    sound({ take, dip }) {
      take(
        'z open',
        2,
        (p) => {
          p.struck('log', 90, 1, { d: 1 });
          p.struck('bell', 240, 0.5, { dl: 0.08, d: 0.6 });
          p.tone('sawtooth', 70, 150, 0.8, 0.5, { dl: 0.15, a: 0.1, flut: [23, 0.8], lp: 900 });
          p.drop(40, 1, 0.5, { dl: 0.85, dirt: 5 });
          [392, 587].forEach((f, i) => p.tone('triangle', f, f, 0.45, 0.6, { dl: 0.9 + i * 0.18, a: 0.01, stay: 0.5 }));
          p.room('hall', 0.35);
        },
        1.3,
      );
      dip(0.3, 1.8);
    },
    limits: all,
  },
  // somebody drops: two falling notes and a thud
  zombie_down: {
    sound({ take }) {
      take(
        'z down',
        1,
        (p) => {
          p.tone('square', 440, 415, 0.2, 0.4, { lp: 1800 });
          p.tone('square', 294, 247, 0.45, 0.45, { dl: 0.22, lp: 1500 });
          p.struck('flesh', 85, 1, { d: 1.2 });
          p.drop(55, 0.8, 0.2, { dirt: 3 });
        },
        1,
      );
    },
    limits: { lim: [0.3, 2], loud: 1, reach: 40, prio: 5 },
  },
  // and gets up again
  zombie_lift: {
    sound({ take }) {
      take(
        'z lift',
        0.8,
        (p) => {
          p.tone('sine', 280, 840, 0.32, 0.7, { a: 0.02, stay: 0.4 });
          [659, 988].forEach((f, i) => p.tone('triangle', f, f, 0.22, 0.5, { dl: 0.28 + i * 0.1, a: 0.005 }));
          p.struck('bell', 1976, 0.3, { dl: 0.38, d: 0.5 });
        },
        0.9,
      );
    },
    limits: { lim: [0.3, 2], loud: 1, reach: 30, prio: 4 },
  },
  // all down: a slow sad horn that sinks, and one last moan
  zombie_over: {
    sound({ take, dip }) {
      take(
        'z over',
        3.6,
        (p) => {
          [220, 196, 174, 110].forEach((f, i) => {
            p.tone('sawtooth', f, f * (i == 3 ? 0.82 : 0.98), i == 3 ? 1.5 : 0.45, 0.7, {
              dl: i * 0.48,
              a: 0.05,
              stay: 0.6,
              lp: 900,
              vib: i == 3 ? [5, 7] : undefined,
            });
          });
          p.struck('skin', 52, 1, { dl: 1.44, d: 1.8 });
          p.say('uou', [92, 118, 60], 1.4, 0.6, { dl: 2, rough: 0.8, breath: 0.4 });
          p.room('hall', 0.4);
        },
        1.1,
      );
      dip(0.15, 3);
    },
    limits: all,
  },
};
