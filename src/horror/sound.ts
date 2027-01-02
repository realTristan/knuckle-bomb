// What the night sounds like. Same building blocks as the weapons, see src/guns/README.md. Forest maps ask for crow and creak too
//
// Plain data for audio.ts: every horror_ sound by name, played with G.audio.play. bar() is the music, audio.ts calls it.
const wood = (p, f, d) => {
  p.struck('log', f, 1, { rub: d, d: 0.5 });
  p.tone('sawtooth', f * 1.9, f * 2.7, d, 0.5, { a: 0.1, stay: 0.5, flut: [19, 0.9], lp: 1500 });
};
const far = { lim: [0.5, 2], loud: 0.8, reach: 22, prio: 2 },
  mine = { lim: [0.1, 2], loud: 1, reach: 20, prio: 4 };
export default {
  // wind that comes and goes between the trunks: narrow howls, and leaves that stir in each gust
  horror_wind: {
    sound({ take }) {
      take(
        'h wind',
        6,
        (p) => {
          p.noise('bandpass', 250, 430, 3.2, 1, { a: 1.7, q: 11 });
          p.noise('bandpass', 430, 290, 3.4, 0.8, { dl: 2.4, a: 1.5, q: 12 });
          p.noise('bandpass', 620, 780, 2.6, 0.4, { dl: 1.1, a: 1.3, q: 15 });
          for (const at of [1.1, 3.6]) {
            for (let i = 0; i < 70; i++) {
              p.noise('bandpass', p.rr(1800, 4600), 1500, p.rr(0.008, 0.02), p.rr(0.05, 0.22), {
                dl: at + p.rr(0, 1.5),
                q: 1.5,
              });
            }
          }
          p.tone('sine', 62, 55, 5.6, 0.18, { a: 2, flut: [3, 0.6] });
        },
        1,
        { takes: 2, wild: 0.1 },
      );
    },
    limits: { lim: [3, 2], loud: 0.4, prio: 2 },
  },
  // lub dub, and the pitch goes up with the fear
  horror_beat: {
    sound({ take }) {
      take(
        'h beat',
        0.42,
        (p) => {
          p.drop(46, 1, 0.13, { dirt: 2, from: 1.2 });
          p.struck('skin', 62, 0.5, { d: 0.3 });
          p.drop(39, 0.8, 0.16, { dirt: 2, from: 1, dl: 0.17 });
        },
        1.1,
        { takes: 2, wild: 0.01 },
      );
      // two octaves up, on its own so that the deep thud does not paint it small: all that a laptop plays of the heart
      take(
        'h beat high',
        0.42,
        (p) => {
          p.struck('skin', 190, 1, { d: 0.3 });
          p.struck('skin', 165, 0.8, { d: 0.3, dl: 0.17 });
        },
        0.9,
        { takes: 2, wild: 0.01 },
      );
    },
    limits: { lim: [0.2, 2], loud: 1, prio: 5 },
  },
  horror_breath: {
    sound({ take, streak }) {
      const out = streak(4) % 2;
      take(
        'h breath' + out,
        0.6,
        (p) => {
          p.noise('bandpass', out ? 1500 : 900, out ? 700 : 1900, 0.5, 1, { a: 0.16, q: 1.6 });
          p.say(out ? 'ea' : 'ie', out ? [190, 130] : [170, 210], 0.4, 0.12, { breath: 1 });
        },
        0.5,
        { takes: 3, wild: 0.08 },
      );
    },
    limits: { lim: [0.4, 1], loud: 0.6, prio: 3 },
  },
  // the saw somewhere out there: putt, putt, and sometimes somebody pulls the trigger
  horror_saw: {
    sound({ take, streak }) {
      const n = streak(1) % 11;
      take(
        'h saw' + (n > 8),
        0.7,
        (p) => {
          if (n > 8) {
            p.tone('sawtooth', 80, 205, 0.55, 0.8, { fm: [0.5, 0.8, 0.4], a: 0.08, stay: 0.5, lp: 1400 });
            p.noise('bandpass', 1000, 1900, 0.5, 0.3, { a: 0.1, q: 2 });
          }
          for (let i = 0; i < 3; i++) {
            p.struck('log', 98, 1, { dl: i * 0.15 });
            p.noise('lowpass', 420, 170, 0.07, 0.8, { dl: i * 0.15 });
          }
        },
        1,
        { takes: 3, wild: 0.05 },
      );
    },
    limits: { lim: [0.3, 2], loud: 1, reach: 24, prio: 3 },
  },
  // it is you: a low horn, and something big turns round
  horror_reveal: {
    sound({ take, dip }) {
      take(
        'h reveal',
        2.6,
        (p) => {
          for (const [f, v] of [
            [55, 1],
            [58.3, 0.8],
            [82.4, 0.6],
            [116.5, 0.4],
          ]) {
            p.tone('sawtooth', f * 0.97, f, 2.2, v, { a: 0.25, stay: 0.4, lp: 700 });
          }
          p.drop(33, 1.1, 1.6, { dirt: 5 });
          p.struck('bell', 92, 0.8, { d: 1.6, dl: 0.05 });
          p.say('oau', [88, 70, 52], 1.7, 0.8, { dl: 0.35, rough: 0.8, size: 0.62 });
          p.room('hall', 0.4);
        },
        1.5,
      );
      dip(0.1, 2);
    },
    limits: mine,
  },
  // it has seen you: three strings, all a bit wrong
  horror_sting: {
    sound({ take, dip }) {
      take(
        'h sting',
        1.3,
        (p) => {
          for (const [f, d] of [
            [740, 0],
            [784, 0.05],
            [1109, 0.1],
            [1175, 0.1],
          ]) {
            p.tone('sawtooth', f, f * 1.03, 0.9, 0.6, { dl: d, a: 0.004, vib: [7, 9], lp: 4200 });
          }
          p.struck('skin', 58, 1.2, { d: 1 });
          p.noise('highpass', 5200, 3400, 0.1, 0.5);
          p.room('hall', 0.35);
        },
        1,
      );
      dip(0.25, 1);
    },
    limits: mine,
  },
  // nothing at all, for a moment
  horror_hush: {
    sound({ take, dip }) {
      take(
        'h hush',
        0.8,
        (p) => {
          p.noise('lowpass', 120, 60, 0.7, 0.3, { a: 0.3 });
          p.say('m', [190, 150], 0.7, 0.06, { breath: 0.2 });
        },
        0.2,
      );
      dip(0.02, 0.9);
    },
    limits: mine,
  },
  // the fright when it gets you, and a clap when the jaws shut (src/horror/fright.ts)
  horror_fright: {
    sound({ take, dip }) {
      take(
        'h fright',
        1.4,
        (p) => {
          p.say('aeia', [420, 760, 690, 300], 0.8, 1.2, { rough: 0.6, size: 0.8 });
          p.tone('sawtooth', 130, 62, 0.7, 0.9, { fm: [1.41, 1.6, 0.5], a: 0.004 });
          p.drop(41, 1.2, 0.5, { dirt: 6 });
          p.struck('log', 320, 1.2, { dl: 0.99, hard: 2 });
          p.struck('log', 250, 1, { dl: 1.05, hard: 2 });
        },
        1.5,
      );
      dip(0.05, 1.3);
    },
    limits: mine,
  },
  horror_growl: {
    sound({ take }) {
      take(
        'h growl',
        0.9,
        (p) => {
          p.say('uou', [74, 96, 60], 0.8, 1, { rough: 0.95, size: 0.6, breath: 0.3 });
          p.tone('sawtooth', 48, 40, 0.7, 0.5, { flut: [23, 0.9], lp: 500, a: 0.06, stay: 0.4 });
        },
        1,
        { takes: 3, wild: 0.07 },
      );
    },
    limits: { lim: [1, 2], loud: 1, reach: 20, prio: 3 },
  },
  horror_step: {
    sound({ take }) {
      take(
        'h step',
        0.32,
        (p) => {
          p.drop(44, 1, 0.16, { dirt: 4, from: 2 });
          p.struck('flesh', 78, 0.9, { d: 0.8 });
          p.drops('log', 420, 2, 0.2, { dl: 0.08, gap: 0.07 });
        },
        1,
        { takes: 4, wild: 0.07 },
      );
    },
    limits: { lim: [0.12, 4], loud: 1.1, reach: 17, prio: 2 },
  },
  horror_lunge: {
    sound({ take }) {
      take(
        'h lunge',
        0.7,
        (p) => {
          p.air(700, 0.5, 1, { at: 0.35, edge: 0.25 });
          p.say('oa', [110, 190, 90], 0.5, 0.9, { rough: 0.8, size: 0.66 });
          p.struck('skin', 70, 0.8);
        },
        1.2,
      );
    },
    limits: { ...mine, reach: 24 },
  },
  // a flash bulb that whines, pops and blinks out
  horror_flash: {
    sound({ take }) {
      take(
        'h flash',
        0.7,
        (p) => {
          p.struck('glass', 1900, 1, { d: 0.5, hard: 2 });
          p.noise('highpass', 7000, 2200, 0.12, 1, { a: 0.001 });
          p.tone('sine', 3200, 9000, 0.5, 0.22, { a: 0.05, stay: 0.3 });
          p.struck('tin', 900, 0.6, { d: 0.5 });
        },
        1,
      );
    },
    limits: mine,
  },
  horror_dazed: {
    sound({ take }) {
      take(
        'h dazed',
        1,
        (p) => {
          p.say('auo', [150, 230, 120], 0.7, 1, { rough: 0.7, size: 0.66 });
          [0, 0.16, 0.32, 0.48].forEach((t, i) =>
            p.struck('bell', 1500 + (i % 2) * 260, 0.35, { dl: 0.2 + t, d: 0.2 }),
          );
        },
        1.1,
      );
    },
    limits: { ...mine, reach: 24 },
  },
  // wheee, and down it goes
  horror_slip: {
    sound({ take }) {
      take(
        'h slip',
        1.1,
        (p) => {
          p.tone('sine', 480, 1700, 0.28, 0.8, { a: 0.02, stay: 0.5 });
          p.tone('sine', 1700, 260, 0.34, 0.7, { dl: 0.28, a: 0.01 });
          p.struck('flesh', 95, 1.3, { dl: 0.62, d: 1.4 });
          p.drop(50, 1, 0.24, { dl: 0.62, dirt: 4 });
          p.struck('tin', 520, 0.5, { dl: 0.7, d: 1.5 });
        },
        1.2,
      );
    },
    limits: { ...mine, reach: 24 },
  },
  horror_boo: {
    sound({ take }) {
      take(
        'h boo',
        1.1,
        (p) => {
          p.say('uuou', [330, 420, 260], 0.9, 1, { breath: 0.7, size: 1.05 });
          p.tone('sine', 660, 520, 0.9, 0.3, { vib: [6, 24], a: 0.05, stay: 0.4 });
          p.room('hall', 0.6);
        },
        1,
      );
    },
    limits: { lim: [0.2, 3], loud: 0.9, reach: 20, prio: 3 },
  },
  horror_pick: {
    sound({ take }) {
      take(
        'h pick',
        0.35,
        (p) => {
          p.part('click', 1, { size: 1.3 });
          p.tone('triangle', 520, 520, 0.07, 0.6, { dl: 0.06 });
          p.tone('triangle', 780, 780, 0.14, 0.6, { dl: 0.13 });
        },
        0.9,
      );
    },
    limits: mine,
  },
  // metal set down on wood, and two small chimes: a gun is lying about
  horror_gun: {
    sound({ take }) {
      take(
        'h gun',
        0.8,
        (p) => {
          p.struck('steel', 640, 0.7, { d: 0.25 });
          p.struck('log', 180, 0.6);
          p.tone('sine', 880, 880, 0.18, 0.35, { dl: 0.14, a: 0.02 });
          p.tone('sine', 1320, 1320, 0.4, 0.3, { dl: 0.28, a: 0.02 });
          p.room('hall', 0.35);
        },
        0.6,
      );
    },
    limits: { lim: [0.2, 2], loud: 0.6, reach: 22, prio: 3 },
  },
  horror_drop: {
    sound({ take }) {
      take(
        'h drop',
        0.2,
        (p) => {
          p.noise('lowpass', 1700, 500, 0.08, 1, { q: 4 });
          p.struck('flesh', 260, 0.8);
        },
        0.9,
      );
    },
    limits: mine,
  },
  horror_free: {
    sound({ take }) {
      take(
        'h free',
        1.5,
        (p) => {
          p.tone('sine', 220, 660, 1.1, 0.5, { vib: [5, 14], a: 0.2, stay: 0.4 });
          p.tone('sine', 331, 990, 1.1, 0.3, { vib: [5, 20], a: 0.3, stay: 0.4 });
          p.noise('bandpass', 900, 2600, 1, 0.3, { a: 0.4, q: 4 });
          p.room('hall', 0.5);
        },
        0.9,
      );
    },
    limits: mine,
  },
  horror_dark: {
    sound({ take }) {
      take(
        'h dark',
        0.8,
        (p) => {
          p.struck('tin', 180, 1, { d: 1.2 });
          p.tone('sawtooth', 120, 30, 0.6, 0.6, { flut: [31, 1], lp: 900 });
          p.struck('glass', 2400, 0.4, { dl: 0.05, d: 0.3 });
        },
        1,
      );
    },
    limits: { ...far, loud: 1 },
  },
  // a tearing crack, the clap, and claps further and further off that roll it away
  horror_thunder: {
    sound({ take, dip }) {
      take(
        'h thunder',
        6,
        (p) => {
          for (let i = 0; i < 8; i++) {
            p.noise('highpass', p.rr(900, 2800), 600, p.rr(0.02, 0.05), p.rr(0.3, 0.9), {
              dl: i * p.rr(0.014, 0.028),
              a: 0.0005,
            });
          }
          p.crack(1.2, 1400, { dl: 0.2 });
          p.blast(4800, 0.4, 1, { dl: 0.2, dirt: 4 });
          p.drop(34, 1.1, 1.2, { dl: 0.2, dirt: 5, from: 1.5 });
          for (let i = 0, t = 0.55; i < 10; i++, t += p.rr(0.22, 0.5)) {
            p.blast(1100 - i * 85, p.rr(0.5, 1.1), 0.75 * 0.84 ** i, { dl: t, dirt: 2.5 });
            p.drop(p.rr(28, 46), 0.5 * 0.85 ** i, 0.8, { dl: t, dirt: 2, from: 0.4 });
          }
          p.noise('lowpass', 240, 70, 5.4, 0.8, { dl: 0.4, a: 0.3, stay: 0.2, flut: [7, 0.8] });
          p.room('hall', 0.5);
        },
        1,
        { takes: 2, wild: 0.1 },
      );
      dip(0.4, 1.5);
    },
    limits: { lim: [2, 1], loud: 0.8, prio: 2 },
  },
  horror_owl: {
    sound({ take }) {
      take(
        'h owl',
        1.5,
        (p) => {
          p.say('uu', [370, 350], 0.2, 1, { breath: 0.3 });
          p.say('uuu', [380, 400, 330], 0.6, 1, { dl: 0.42, breath: 0.3 });
          p.room('hall', 0.5);
        },
        1,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: far,
  },
  horror_branch: {
    sound({ take }) {
      take(
        'h branch',
        0.45,
        (p) => {
          p.struck('wood', 520, 1.3, { hard: 2, d: 0.5 });
          p.noise('bandpass', 2600, 1200, 0.05, 1, { grain: 2600 });
          p.drops('wood', 800, 4, 0.5, { dl: 0.07, gap: 0.05 });
        },
        1.2,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: far,
  },
  horror_bats: {
    sound({ take }) {
      take(
        'h bats',
        1.2,
        (p) => {
          for (let i = 0; i < 16; i++) {
            p.noise('bandpass', p.rr(900, 1700), 600, 0.04, p.rr(0.3, 0.8), { dl: i * 0.06 + p.rr(0, 0.03), q: 2 });
          }
          for (let i = 0; i < 7; i++) {
            p.tone('sine', p.rr(4200, 5600), p.rr(3000, 3600), 0.05, 0.4, { dl: p.rr(0, 0.9) });
          }
        },
        0.9,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: far,
  },
  horror_whisper: {
    sound({ take }) {
      take(
        'h whisper',
        1.6,
        (p) => {
          for (let i = 0; i < 6; i++) {
            p.noise('bandpass', p.rr(1500, 3800), p.rr(1400, 3200), p.rr(0.1, 0.24), 1, {
              dl: 0.1 + i * 0.22,
              a: 0.05,
              q: 4,
            });
          }
          p.say('aoie', [150, 140, 150, 120], 1.3, 0.25, { breath: 1.2 });
        },
        0.9,
        { takes: 2, wild: 0.06 },
      );
    },
    limits: far,
  },
  // the Stalker: claws through the air, gone with a suck and there again, and knuckles that click while it walks
  horror_claw: {
    sound({ take }) {
      take(
        'h claw',
        0.4,
        (p) => {
          p.air(1600, 0.25, 1, { at: 0.15, edge: 0.6 });
          p.struck('flesh', 190, 0.6, { dl: 0.16 });
          p.noise('highpass', 4200, 2500, 0.08, 0.6, { dl: 0.1 });
        },
        1.1,
        { takes: 3, wild: 0.08 },
      );
    },
    limits: { lim: [0.15, 3], loud: 0.9, reach: 20, prio: 3 },
  },
  // a cut that lands: cloth and three tears
  horror_rip: {
    sound({ take }) {
      take(
        'h slash',
        0.45,
        (p) => {
          for (let i = 0; i < 3; i++) {
            p.noise('bandpass', 3000 - i * 600, 600, 0.11, 1 - i * 0.15, { dl: i * 0.04, grain: 1600, q: 1.1 });
          }
          p.struck('flesh', 130, 1.2);
          p.drop(52, 0.9, 0.2, { dirt: 4 });
        },
        1.2,
        { takes: 3, wild: 0.08 },
      );
    },
    limits: { lim: [0.15, 3], loud: 1, reach: 24, prio: 4 },
  },
  // the Howler's bite: a wet snarl, and teeth that meet
  horror_bite: {
    sound({ take }) {
      take(
        'h bite',
        0.5,
        (p) => {
          p.say('a', [130, 210, 80], 0.2, 0.9, { rough: 0.95, size: 0.62, breath: 0.3 });
          p.struck('log', 340, 1.3, { dl: 0.14, hard: 2 });
          p.struck('china', 900, 0.5, { dl: 0.14, d: 0.3 });
          p.struck('flesh', 160, 0.9, { dl: 0.15 });
          p.noise('lowpass', 1400, 400, 0.08, 0.7, { dl: 0.15, q: 3 });
        },
        1.2,
        { takes: 3, wild: 0.07 },
      );
    },
    limits: { lim: [0.15, 3], loud: 1, reach: 22, prio: 3 },
  },
  horror_blink: {
    sound({ take }) {
      take(
        'h blink',
        0.8,
        (p) => {
          p.tone('sine', 900, 60, 0.45, 0.9, { a: 0.3, stay: 0.6 });
          p.noise('bandpass', 2400, 200, 0.5, 0.6, { a: 0.25, q: 5 });
          p.drop(38, 0.8, 0.25, { dl: 0.42, dirt: 3 });
        },
        1,
      );
    },
    limits: { lim: [0.3, 2], loud: 0.8, reach: 24, prio: 3 },
  },
  horror_tick: {
    sound({ take }) {
      take(
        'h tick',
        0.5,
        (p) => {
          for (let i = 0; i < 4; i++) {
            p.struck('wood', p.rr(1300, 2300), p.rr(0.4, 0.9), { dl: i * 0.07 + p.rr(0, 0.03), d: 0.15, hard: 2 });
          }
        },
        0.8,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.2, 3], loud: 0.7, reach: 18, prio: 2 },
  },
  // the Howler: a scream that goes right through, and wet sniffing
  horror_scream: {
    sound({ take, dip }) {
      take(
        'h scream',
        1.8,
        (p) => {
          p.say('aiae', [640, 1250, 1100, 500], 1.4, 1.2, { rough: 0.8, size: 0.7, breath: 0.4 });
          p.tone('sawtooth', 900, 1500, 1.2, 0.35, { fm: [1.43, 1.4, 0.4], a: 0.08, vib: [19, 40], lp: 5200 });
          p.noise('bandpass', 2800, 1600, 1.2, 0.35, { a: 0.1, q: 3 });
          p.drop(44, 1, 0.7, { dirt: 5 });
          p.room('hall', 0.5);
        },
        1.6,
      );
      dip(0.1, 1.6);
    },
    limits: { lim: [1, 2], loud: 1.2, reach: 45, prio: 5 },
  },
  horror_sniff: {
    sound({ take }) {
      take(
        'h sniff',
        0.9,
        (p) => {
          for (const d of [0, 0.18, 0.36]) {
            p.noise('bandpass', 900, 2300, 0.11, 1, { dl: d, a: 0.06, q: 3 });
          }
          p.say('uo', [88, 70], 0.3, 0.5, { dl: 0.52, rough: 0.9, size: 0.65 });
        },
        0.8,
        { takes: 3, wild: 0.08 },
      );
    },
    limits: { lim: [0.8, 2], loud: 0.8, reach: 18, prio: 2 },
  },
  // the Puppeteer: wood on wood, a string that snaps tight, and a laugh from a box
  horror_clack: {
    sound({ take }) {
      take(
        'h clack',
        0.3,
        (p) => {
          p.struck('wood', 760, 1, { hard: 2, d: 0.2 });
          p.struck('log', 430, 0.8, { dl: 0.09, hard: 2 });
        },
        0.8,
        { takes: 4, wild: 0.12 },
      );
    },
    limits: { lim: [0.15, 3], loud: 0.7, reach: 20, prio: 2 },
  },
  horror_twang: {
    sound({ take }) {
      take(
        'h twang',
        0.8,
        (p) => {
          p.tone('sawtooth', 330, 318, 0.6, 0.8, { a: 0.002, vib: [23, 12], lp: 2600 });
          p.tone('triangle', 662, 650, 0.4, 0.5, { a: 0.002 });
          p.struck('wood', 900, 0.5);
        },
        0.9,
      );
    },
    limits: { lim: [0.2, 3], loud: 0.8, reach: 22, prio: 3 },
  },
  horror_giggle: {
    sound({ take }) {
      take(
        'h giggle',
        1.1,
        (p) => {
          for (let i = 0; i < 6; i++) {
            p.say('i', [560 - i * 34, 500 - i * 34], 0.09, 1 - i * 0.08, { dl: i * 0.13, size: 1.25, rough: 0.3 });
          }
          p.tone('sine', 1760, 1700, 0.6, 0.12, { dl: 0.2, vib: [8, 30] });
          p.room('hall', 0.45);
        },
        1,
        { takes: 2, wild: 0.07 },
      );
    },
    limits: { lim: [0.6, 2], loud: 0.9, reach: 26, prio: 3 },
  },
  // hiding places: a hinge, and a door torn open
  horror_door: {
    sound({ take }) {
      take(
        'h hinge',
        0.6,
        (p) => {
          p.tone('sawtooth', 230, 380, 0.3, 0.4, { a: 0.1, flut: [27, 0.9], lp: 1800 });
          p.struck('log', 170, 0.9, { dl: 0.34 });
        },
        0.8,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.15, 3], loud: 0.7, reach: 16, prio: 2 },
  },
  horror_smash: {
    sound({ take }) {
      take(
        'h rip',
        0.6,
        (p) => {
          p.struck('wood', 240, 1.3, { hard: 2 });
          p.struck('log', 130, 1, { dl: 0.05 });
          p.noise('bandpass', 2200, 700, 0.16, 0.8, { grain: 2200 });
          p.drops('wood', 700, 5, 0.5, { dl: 0.1, gap: 0.06 });
        },
        1.2,
        { takes: 2, wild: 0.1 },
      );
    },
    limits: { lim: [0.3, 2], loud: 1, reach: 24, prio: 4 },
  },
  // jobs: a motor that coughs, a spark, a squealing wheel, the bell, a fuse that goes home
  horror_gen: {
    sound({ take }) {
      take(
        'h gen',
        0.6,
        (p) => {
          for (let i = 0; i < 5; i++) {
            p.noise('lowpass', 600, 220, 0.07, 0.9, { dl: i * 0.1 });
            p.struck('tin', 130, 0.4, { dl: i * 0.1, d: 0.2 });
          }
        },
        1,
        { takes: 3, wild: 0.08 },
      );
    },
    limits: { lim: [0.3, 2], loud: 0.8, reach: 22, prio: 2 },
  },
  horror_spark: {
    sound({ take }) {
      take(
        'h spark',
        0.4,
        (p) => {
          p.noise('highpass', 5200, 3600, 0.12, 1, { grain: 3000 });
          p.tone('square', 110, 100, 0.18, 0.25, { lp: 2000 });
        },
        0.9,
        { takes: 3, wild: 0.15 },
      );
    },
    limits: { lim: [0.3, 2], loud: 0.6, reach: 18, prio: 2 },
  },
  horror_valve: {
    sound({ take }) {
      take(
        'h valve',
        0.6,
        (p) => {
          p.tone('sine', 1100, 1450, 0.22, 0.35, { a: 0.05, flut: [31, 0.8] });
          p.noise('bandpass', 900, 1600, 0.4, 0.45, { a: 0.1, q: 2, flut: [22, 0.6] });
          p.struck('steel', 300, 0.4, { dl: 0.25 });
        },
        0.9,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: { lim: [0.3, 2], loud: 0.7, reach: 20, prio: 2 },
  },
  horror_bell: {
    sound({ take }) {
      take(
        'h bell',
        1.6,
        (p) => {
          p.struck('bell', 330, 1.3, { d: 1.4 });
          p.struck('bell', 497, 0.5, { d: 1, dl: 0.01 });
          p.room('hall', 0.35);
        },
        1.1,
      );
    },
    limits: { lim: [0.4, 2], loud: 1, reach: 45, prio: 3 },
  },
  horror_fuse: {
    sound({ take }) {
      take(
        'h fuse',
        0.35,
        (p) => {
          p.part('click', 1, { size: 1.6 });
          p.struck('tin', 420, 0.6, { dl: 0.06 });
          p.tone('square', 60, 60, 0.2, 0.25, { dl: 0.08, lp: 500 });
        },
        1,
      );
    },
    limits: { lim: [0.3, 2], loud: 0.7, reach: 18, prio: 2 },
  },
  horror_miss: {
    sound({ take }) {
      take(
        'h miss',
        1,
        (p) => {
          p.struck('tin', 150, 1.4, { d: 1.6, hard: 2 });
          p.struck('steel', 520, 1, { dl: 0.04, d: 0.6 });
          p.noise('highpass', 4000, 1500, 0.3, 0.7);
          p.drops('tin', 300, 4, 0.6, { dl: 0.15, gap: 0.09 });
        },
        1.4,
      );
    },
    limits: { lim: [0.3, 3], loud: 1.2, reach: 45, prio: 4 },
  },
  horror_ok: {
    sound({ take }) {
      take(
        'h ok',
        0.2,
        (p) => {
          p.tone('triangle', 880, 880, 0.06, 0.6);
          p.tone('triangle', 1320, 1320, 0.1, 0.6, { dl: 0.06 });
        },
        0.8,
      );
    },
    limits: mine,
  },
  horror_done: {
    sound({ take }) {
      take(
        'h done',
        0.8,
        (p) => {
          for (const [f, d] of [
            [523, 0],
            [659, 0.1],
            [784, 0.2],
            [1047, 0.3],
          ]) {
            p.tone('triangle', f, f, 0.35, 0.5, { dl: d, a: 0.008 });
          }
          p.room('hall', 0.35);
        },
        0.9,
      );
    },
    limits: mine,
  },
  // the way out: a heavy bar drops and the gate creaks open
  horror_gate: {
    sound({ take, dip }) {
      take(
        'h gate',
        2,
        (p) => {
          p.struck('steel', 120, 1.3, { d: 1.4, hard: 2 });
          p.tone('sawtooth', 110, 190, 1.2, 0.35, { dl: 0.3, a: 0.2, flut: [15, 0.9], lp: 1400 });
          p.struck('bell', 220, 0.8, { dl: 0.1, d: 1.6 });
          p.room('hall', 0.5);
        },
        1.2,
      );
      dip(0.4, 1);
    },
    limits: mine,
  },
  creak: {
    sound({ take }) {
      take(
        'h creak',
        1.2,
        (p) => {
          wood(p, p.rr(150, 190), 0.7);
          p.struck('log', 130, 0.6, { dl: 0.8 });
        },
        0.9,
        { takes: 3, wild: 0.12 },
      );
    },
    limits: far,
  },
  crow: {
    sound({ take }) {
      take(
        'h crow',
        0.8,
        (p) => {
          for (const [t, f] of [
            [0, 560],
            [0.34, 500],
          ]) {
            p.say('ae', [f, f * 1.1, f * 0.8], 0.26, 1, { dl: t, rough: 0.9, breath: 0.35, size: 1.15 });
            p.noise('bandpass', 1900, 1400, 0.22, 0.35, { dl: t, q: 3, a: 0.03 });
          }
        },
        1,
        { takes: 3, wild: 0.09 },
      );
    },
    limits: { ...far, reach: 26 },
  },
};
// four slow bars: one low note that never stops, a note too many on top, and a music box that has lost its tune
export function bar(s, o, tone, noise, fear) {
  const b = s % 16,
    m = (s >> 4) % 8,
    semi = (n) => 2 ** (n / 12),
    root = 36.7 * semi([0, 0, 1, 0, 0, -2, 1, -1][m]);
  if (b == 0) {
    tone('sawtooth', root * 2, root * 2, 3.4, 0.2, { ...o, a: 0.7, stay: 0.4, lp: 210 });
    tone('sine', root, root, 3.4, 0.5, { ...o, a: 0.5, stay: 0.5 });
    // the same note two and three octaves up: all that a small speaker has of it
    tone('triangle', root * 4, root * 4, 3.4, 0.11, { ...o, a: 0.9, stay: 0.4 });
    tone('triangle', root * 8, root * 7.96, 3.4, 0.035, { ...o, a: 1.2, stay: 0.3 });
  }
  if (b == 8 && m % 2) {
    tone('triangle', root * 8 * semi(1), root * 8 * semi(1.3), 1.8, 0.06, { ...o, a: 0.6, stay: 0.3 });
  }
  const box = [
    [0, 12],
    [3, 15],
    [6, 19],
    [10, 18],
  ].find((x) => x[0] == b);
  if (box && m % 4 == 1) {
    tone('sine', 587 * semi(box[1] - 12), 585 * semi(box[1] - 12), 1, 0.1, { ...o, a: 0.004 });
  }
  if (fear > 0.4 && b % 4 == 0) {
    tone('sine', 92, 40, 0.22, 0.4 + fear * 0.4, o);
    tone('triangle', 220, 120, 0.18, 0.18 + fear * 0.2, o);
  }
  if (fear > 0.7 && b % 2) {
    noise('highpass', 6200, 5200, 0.03, 0.1, o);
  }
}
