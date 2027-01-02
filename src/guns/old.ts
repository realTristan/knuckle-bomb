// The sounds of the first 18 weapons, in the same form as the packs: sound, sounds, limits. See README.md.
// One idea each, painted as the thing it is. No two share a pitch range, a rhythm and a length.
export default {
  // a big angry motor, and a dull hammer on top of it
  minigun: {
    sound({ take, whirr, rr }) {
      whirr({
        f: 92,
        v: 0.1,
        parts: [
          ['sawtooth', 1, 1],
          ['sawtooth', 2.03, 0.5],
          ['square', 6.1, 0.1],
        ],
        lp: 1300,
        hold: 0.15,
        down: 0.9,
      });
      take(
        'minigun',
        0.25,
        (p) => {
          p.crack(0.5, 1900);
          p.drop(66, 1.2, 0.09, { dirt: 6, from: 3 });
          p.struck('log', 125, 0.9, { d: 0.5 });
          p.blast(1500, 0.09, 0.7);
          p.cut('lowpass', 2400);
        },
        1,
        { takes: 5, wild: 0.05 },
      );
      if (Math.random() < 0.2) {
        take('minigun shell', 0.4, (p) => p.struck('brass', 2700, 1, { d: 0.25 }), 0.07, {
          dl: rr(0.15, 0.3),
          pan: 0.5,
          own: 1,
          wild: 0.15,
        });
      }
    },
    sounds: {
      // the belt goes in link by link, the lid shuts, the motor wakes up
      reload({ take }) {
        take(
          'minigun_reload',
          1,
          (p) => {
            for (let i = 0; i < 8; i++) {
              p.struck('steel', 950 + i * 40, 0.5, { dl: i * 0.055, d: 0.08, hard: 2 });
            }
            p.part('clack', 1.2, { dl: 0.48, size: 1.8 });
            p.tone('sawtooth', 50, 130, 0.35, 0.25, { dl: 0.5, a: 0.1, lp: 700 });
            p.room('box', 0.2);
          },
          0.17,
        );
      },
      hit({ take }) {
        take('minigun_hit', 0.1, (p) => p.struck('stone', 700, 1), 0.25);
      },
    },
    limits: { lim: [0.045, 5], loud: 0.8, extra: 5.4 },
  },
  // a hollow tube goes foomp, a moment of nothing, then the rocket tears off
  rpg: {
    sound({ take, tail, dip }) {
      take(
        'rpg',
        1.1,
        (p) => {
          p.crack(0.5, 1200);
          p.struck('log', 92, 1.2, { d: 1.5 });
          p.blast(1400, 0.14, 0.9);
          p.room('tube', 0.8);
          p.noise('bandpass', 380, 4200, 0.7, 3.4, { dl: 0.2, q: 2.5, a: 0.12, stay: 0.5, flut: [34, 0.5] });
          p.drop(50, 1.1, 0.2, { dirt: 4 });
        },
        1,
      );
      tail(0.3);
      dip(0.45, 0.5);
    },
    sounds: {
      // the rocket slides down the tube and locks with a turn
      reload({ take }) {
        take(
          'rpg_reload',
          1,
          (p) => {
            p.struck('steel', 300, 0.8, { rub: 0.28, d: 0.3 });
            p.noise('bandpass', 700, 1700, 0.26, 0.6, { q: 2, a: 0.1 });
            p.struck('log', 105, 1.3, { dl: 0.28, d: 1.4 });
            p.ticks(4, 0.04, 1700, 0.6, { dl: 0.42 });
            p.part('clack', 0.9, { dl: 0.6, size: 1.5 });
            p.room('tube', 0.5);
          },
          0.32,
        );
      },
      hit({ take }) {
        take('rpg_hit', 0.3, (p) => p.struck('tin', 210, 1, { d: 1.5 }), 0.2);
      },
      // bits of the tube rain down
      boom({ take }) {
        take('rpg_boom', 1.4, (p) => p.drops('tin', 900, 7, 1, { dl: 0.25, gap: 0.16 }), 0.2, { rv: 0.4 });
      },
    },
    limits: { loud: 0.68, reach: 18, extra: 2.8, feel: 'heavy' },
  },
  // two barrels, one a blink after the other, then it snaps open
  shotgun: {
    sound({ take, tail, dip }) {
      take(
        'shotgun',
        0.6,
        (p) => {
          p.crack(0.8, 2600);
          p.blast(5500, 0.06, 0.9);
          p.crack(1.2, 2200, { dl: 0.075 });
          p.blast(8000, 0.42, 1.3, { dl: 0.075, dirt: 5 });
          p.drop(45, 1.1, 0.36, { dl: 0.075, dirt: 6 });
          p.struck('steel', 260, 0.35, { dl: 0.075, d: 0.25 });
          p.room('room', 0.35);
        },
        1,
      );
      take(
        'shotgun open',
        0.7,
        (p) => {
          p.part('hinge', 1, { size: 1.1 });
          p.drops('plastic', 900, 4, 0.8, { dl: 0.2 });
        },
        0.3,
        { dl: 0.4, own: 1 },
      );
      tail(0.45);
      dip(0.3, 0.4);
    },
    sounds: {
      // two shells, thup thup, and shut
      reload({ take }) {
        take(
          'shotgun_reload',
          1,
          (p) => {
            p.part('hinge', 0.7);
            for (const t of [0.26, 0.42]) {
              p.noise('bandpass', 1300, 700, 0.07, 0.7, { dl: t, a: 0.02, q: 2 });
              p.struck('log', 260, 0.9, { dl: t + 0.05, d: 0.6 });
            }
            p.part('clack', 1.5, { dl: 0.62, size: 1.4 });
            p.struck('log', 150, 0.9, { dl: 0.62 });
          },
          0.21,
        );
      },
      hit({ take }) {
        take(
          'shotgun_hit',
          0.2,
          (p) => {
            p.noise('lowpass', 1300, 220, 0.1, 1, { grain: 4000 });
            p.struck('flesh', 90, 0.8);
          },
          1.5,
        );
      },
    },
    limits: { loud: 0.77, reach: 18, extra: 2.5, feel: 'heavy' },
  },
  // a whip as tall as a house, and a valley that answers
  sniper: {
    sound({ take, tail, dip, noise }) {
      take(
        'sniper',
        1,
        (p) => {
          p.crack(1.8, 6200);
          p.noise('highpass', 7000, 2200, 0.05, 1.2, { a: 0.0004 });
          p.tone('sawtooth', 7200, 300, 0.09, 0.6, { sw: 0.06, stay: 0.3 });
          p.noise('bandpass', 3600, 900, 0.16, 0.9, { q: 0.6 });
          p.drop(95, 0.4, 0.08, { dirt: 5 });
          for (const [t, f, v] of [
            [0.21, 1900, 0.7],
            [0.45, 1300, 0.45],
          ]) {
            p.noise('bandpass', f, f * 0.45, 0.26, v, { dl: t, a: 0.025, q: 0.8 });
          }
          p.room('hall', 0.35);
        },
        1,
      );
      take('sniper bolt', 0.5, (p) => p.part('bolt', 1, { size: 0.8 }), 0.2, { dl: 0.68, own: 1 });
      tail(0.6);
      dip(0.2, 0.6);
    },
    sounds: {
      // up, back, forward, down
      reload({ take }) {
        take(
          'sniper_reload',
          1,
          (p) => {
            p.part('click', 0.8, { size: 0.8 });
            p.noise('bandpass', 1500, 3100, 0.1, 0.7, { dl: 0.1, q: 2, a: 0.02, grain: 9000 });
            p.part('clack', 0.6, { dl: 0.2, size: 0.7 });
            p.part('shells', 0.5, { dl: 0.3 });
            p.noise('bandpass', 3100, 1500, 0.09, 0.7, { dl: 0.46, q: 2, a: 0.02, grain: 9000 });
            p.part('clack', 1.1, { dl: 0.55, size: 0.9 });
            p.part('click', 0.9, { dl: 0.66, size: 0.7 });
          },
          0.15,
        );
      },
      hit({ take }) {
        take(
          'sniper_hit',
          0.3,
          (p) => {
            p.tone('sine', 4200, 1300, 0.07, 1);
            p.struck('glass', 1900, 0.5, { d: 0.3 });
          },
          0.14,
        );
      },
    },
    limits: { loud: 0.59, reach: 30, extra: 3.3 },
  },
  // whack, boi oi oi oing
  glove: {
    sound({ take }) {
      take('glove', 0.9, (p) => {
        p.struck('flesh', 95, 1.1, { d: 2 });
        p.noise('lowpass', 1600, 300, 0.05, 0.9);
        p.spring(360, 0.6, 1.8, { gap: 0.068 });
        p.struck('steel', 420, 0.2, { d: 0.5 });
        p.drop(72, 0.5, 0.09);
      });
    },
    sounds: {
      hit({ take }) {
        take(
          'glove_hit',
          0.5,
          (p) => {
            p.struck('rubber', 130, 1, { d: 1.2 });
            p.noise('lowpass', 2400, 400, 0.05, 0.9);
            p.spring(330, 0.22, 0.3, { dl: 0.05, gap: 0.04 });
          },
          0.21,
        );
      },
      reload({ take }) {
        take(
          'glove_reload',
          0.8,
          (p) => {
            for (let i = 0; i < 9; i++) {
              p.struck('steel', 380 + i * 34, 0.6, { dl: i * 0.05, d: 0.12 });
            }
            p.part('clack', 1, { dl: 0.5 });
          },
          0.097,
        );
      },
    },
    limits: { loud: 0.28, extra: 7, feel: 'blunt' },
  },
  // flicked off the finger, whup whup whup
  boomerang: {
    sound({ take }) {
      take('boomerang', 0.6, (p) => {
        p.struck('wood', 560, 0.8, { d: 1.4 });
        p.struck('log', 235, 0.5);
        for (let i = 0; i < 4; i++) {
          p.air(900 + i * 130, 0.085, 1 - i * 0.17, { dl: 0.05 + i * 0.115, q: 4, edge: 0.3 });
        }
      });
    },
    sounds: {
      spin({ take }) {
        take('boomerang_spin', 0.1, (p) => p.air(1100, 0.09, 1, { q: 1.8, edge: 0.5 }), 0.14);
      },
      hit({ take }) {
        take(
          'boomerang_hit',
          0.3,
          (p) => {
            p.struck('wood', 480, 1, { d: 1.5 });
            p.struck('log', 210, 0.8);
          },
          0.22,
        );
      },
    },
    limits: { lim: [0.1, 4], loud: 0.55, extra: 2.7, feel: 'blunt' },
  },
  // a spoon pulled out of a full jar. Blorp
  jam: {
    sound({ take }) {
      take('jam', 0.7, (p) => {
        p.say('uou', [64, 105, 52], 0.3, 1.2, { size: 0.75, breath: 0.25 });
        p.noise('lowpass', 420, 1500, 0.13, 0.8, { q: 9 });
        p.noise('lowpass', 1500, 240, 0.22, 0.9, { q: 8, dl: 0.1, stay: 0.2 });
        p.tone('sine', 150, 620, 0.06, 0.9, { dl: 0.33 });
        p.struck('glass', 900, 0.5, { dl: 0.36, d: 0.5 });
        p.drop(62, 0.7, 0.16);
      });
    },
    sounds: {
      reload({ take }) {
        take(
          'jam_reload',
          0.9,
          (p) => {
            p.struck('glass', 760, 0.5, { d: 0.4 });
            for (let i = 0; i < 4; i++) {
              p.tone('sine', 150 + i * 50, 330 + i * 80, 0.07, 0.8, { dl: 0.06 + i * 0.12 });
              p.noise('lowpass', 900, 300, 0.09, 0.6, { q: 9, dl: 0.08 + i * 0.12 });
            }
            p.struck('tin', 820, 1, { dl: 0.58 });
          },
          0.12,
        );
      },
      hit({ take }) {
        take('jam_hit', 0.2, (p) => p.noise('lowpass', 1700, 260, 0.14, 1, { q: 9 }), 0.12);
      },
      boom({ take }) {
        take(
          'jam_boom',
          0.9,
          (p) => {
            p.noise('lowpass', 2400, 220, 0.45, 1, { q: 8 });
            for (let i = 0; i < 6; i++) {
              p.noise('lowpass', p.rr(900, 1600), 300, 0.07, 0.6, { q: 9, dl: 0.25 + i * p.rr(0.07, 0.1) });
            }
          },
          0.21,
        );
      },
    },
    limits: { loud: 0.28, extra: 5.9, feel: 'wet' },
  },
  // a knock on the hive and everybody is angry
  bees: {
    sound({ take }) {
      take(
        'bees',
        0.7,
        (p) => {
          p.struck('log', 400, 0.9, { d: 0.8 });
          p.struck('wood', 760, 0.4);
          for (const [f, v, h] of [
            [205, 0.5, 13],
            [307, 0.5, 17],
          ]) {
            const k = f * p.rr(0.95, 1.05);
            p.tone('sawtooth', k, k * 1.9, p.rr(0.46, 0.52), v, { dl: 0.035, a: 0.16, stay: 0.5, vib: [h, f * 0.06] });
          }
          p.cut('highpass', 200);
          p.cut('lowpass', 1500);
        },
        1,
        { takes: 4, wild: 0.06 },
      );
    },
    sounds: {
      hum({ take }) {
        take(
          'bees_hum',
          0.3,
          (p) => {
            p.tone('sawtooth', 215, 260, 0.25, 1, { a: 0.05, stay: 0.3, vib: [31, 18], flut: [52, 0.5], lp: 2600 });
          },
          0.14,
          { wild: 0.1 },
        );
      },
      reload({ take }) {
        take(
          'bees_reload',
          0.7,
          (p) => {
            for (const t of [0, 0.19, 0.38]) {
              p.struck('log', 300, 1, { dl: t });
              p.tone('sawtooth', 220, 330, 0.15, 0.4, {
                dl: t + 0.03,
                a: 0.03,
                vib: [33, 30],
                flut: [55, 0.5],
                lp: 3000,
              });
            }
          },
          0.19,
        );
      },
      hit({ take }) {
        take(
          'bees_hit',
          0.2,
          (p) => {
            p.tone('sawtooth', 620, 950, 0.09, 0.6, { vib: [60, 120], lp: 4000 });
            p.tone('sine', 1900, 900, 0.03, 0.7);
          },
          0.16,
        );
      },
    },
    limits: { lim: [0.07, 4], loud: 0.24, extra: 4.9 },
  },
  // one long roar out of a bottle, with sizzling drops in it
  flame: {
    sound({ take, whirr }) {
      whirr({
        f: 1,
        v: 0.7,
        parts: [
          ['noise', 210, 1.8, 0.7],
          ['noise', 1500, 0.35, 0.7],
          ['sawtooth', 52, 0.3],
        ],
        lp: 2800,
        hold: 0.17,
        down: 0.45,
        up: 0.05,
      });
      take(
        'flame',
        0.25,
        (p) => {
          p.noise('lowpass', 900, 260, 0.16, 0.8, { a: 0.03, flut: [38, 0.7] });
          p.noise('bandpass', 1800, 900, 0.16, 0.9, { a: 0.01, q: 0.8, grain: 260 });
          p.tone('sawtooth', 74, 58, 0.16, 0.45, { a: 0.03, lp: 320, flut: [29, 0.8] });
        },
        0.55,
        { takes: 6, wild: 0.12 },
      );
    },
    sounds: {
      // glug glug, and the pilot light
      reload({ take }) {
        take(
          'flame_reload',
          1,
          (p) => {
            for (let i = 0; i < 5; i++) {
              p.tone('sine', 250 + i * 45, 165 + i * 45, 0.07, 0.9, { dl: i * 0.09 });
              p.noise('lowpass', 700, 400, 0.05, 0.3, { dl: i * 0.09, q: 4 });
            }
            for (const t of [0.52, 0.6]) {
              p.noise('highpass', 4200, 3000, 0.02, 0.8, { dl: t, grain: 5000 });
            }
            p.noise('lowpass', 1400, 300, 0.28, 0.9, { dl: 0.62, a: 0.06, flut: [40, 0.6] });
          },
          0.14,
        );
      },
      hit({ take }) {
        take('flame_hit', 0.15, (p) => p.noise('highpass', 4200, 2600, 0.1, 1, { grain: 900 }), 1, { takes: 4 });
      },
    },
    limits: { lim: [0.06, 3], loud: 0.49, extra: 11, feel: 'wet' },
  },
  // ice cubes in a tall glass
  freeze: {
    sound({ take }) {
      take(
        'freeze',
        0.5,
        (p) => {
          p.noise('highpass', 5200, 3600, 0.035, 0.8, { a: 0.0005 });
          p.struck('glass', 1680, 0.7, { d: 0.9 });
          p.struck('glass', 2350, 0.55, { dl: 0.028, d: 0.7 });
          p.struck('glass', 2980, 0.4, { dl: 0.062, d: 0.5 });
          p.noise('highpass', 6500, 4800, 0.1, 0.4, { dl: 0.02, grain: 3000 });
          p.struck('stone', 900, 0.5);
          p.drop(105, 0.35, 0.06);
        },
        1,
        { takes: 4, wild: 0.05 },
      );
    },
    sounds: {
      reload({ take }) {
        take(
          'freeze_reload',
          0.9,
          (p) => {
            p.noise('bandpass', 2600, 1900, 0.3, 0.6, { grain: 300, a: 0.05 });
            p.drops('glass', 2100, 6, 1, { dl: 0.1, d: 0.4, gap: 0.11 });
            p.struck('plastic', 300, 1, { dl: 0.6 });
          },
          0.077,
        );
      },
      hit({ take }) {
        take(
          'freeze_hit',
          0.3,
          (p) => {
            p.struck('glass', 2700, 0.8, { d: 0.4 });
            p.noise('highpass', 4200, 3000, 0.06, 0.7, { grain: 4000 });
          },
          0.28,
        );
      },
    },
    limits: { loud: 0.3, extra: 3.7, feel: 'blade' },
  },
  // the lever comes up, ka chunk, ding
  toaster: {
    sound({ take }) {
      take('toaster', 0.8, (p) => {
        p.part('clack', 0.8, { size: 1.2 });
        p.struck('tin', 255, 1.1, { d: 1.6 });
        p.spring(520, 0.16, 0.3, { dl: 0.01, gap: 0.03 });
        p.drop(74, 0.9, 0.07);
        p.struck('bell', 1760, 1.6, { dl: 0.11, d: 0.55, hard: 2 });
      });
    },
    sounds: {
      reload({ take }) {
        take(
          'toaster_reload',
          0.8,
          (p) => {
            p.struck('steel', 420, 0.7, { rub: 0.22, d: 0.2 });
            p.ticks(6, 0.035, 1500, 0.6, { up: 1.08 });
            p.struck('tin', 250, 1.1, { dl: 0.27, d: 1.3 });
            p.part('clack', 0.9, { dl: 0.27 });
            p.noise('bandpass', 420, 380, 0.25, 0.15, { dl: 0.32, flut: [50, 0.8], q: 4 });
          },
          0.18,
        );
      },
      hit({ take }) {
        take('toaster_hit', 0.15, (p) => p.noise('bandpass', 2400, 1000, 0.08, 1, { q: 1, grain: 1500 }), 0.26);
      }, // crunch
    },
    limits: { loud: 0.22, extra: 5.8, feel: 'blunt' },
  },
  // three bubbles on their way up, round and clean
  bubble: {
    sound({ take }) {
      take(
        'bubble',
        0.4,
        (p) => {
          [
            [0, 290, 1100, 1],
            [0.1, 470, 1750, 0.8],
            [0.185, 720, 2700, 0.6],
          ].forEach(([t, a, b, v]) => {
            p.tone('sine', a * p.rr(0.92, 1.1), b, 0.1, v, { dl: t, stay: 0.25, sw: 0.11 });
            p.noise('bandpass', b * 1.5, b * 2, 0.015, 0.25, { dl: t, q: 4 });
          });
          p.drop(98, 0.4, 0.06);
          p.room('tube', 0.25);
        },
        1,
        { takes: 5, wild: 0.08 },
      );
    },
    sounds: {
      reload({ take }) {
        take(
          'bubble_reload',
          0.8,
          (p) => {
            for (let i = 0; i < 10; i++) {
              const f = p.rr(280, 620);
              p.tone('sine', f, f * 1.7, 0.06, 0.6, { dl: i * 0.055 });
            }
            p.noise('lowpass', 900, 600, 0.5, 0.2, { a: 0.1, flut: [17, 0.7] });
          },
          0.1,
        );
      },
      hit({ take }) {
        take(
          'bubble_hit',
          0.1,
          (p) => {
            p.tone('sine', 700, 1900, 0.05, 1);
            p.crack(0.5, 4000);
          },
          0.18,
        );
      },
    },
    limits: { loud: 0.4, extra: 2.6, feel: 'wet' },
  },
  // a cork out of a drain, and the rope runs after it
  plunger: {
    sound({ take }) {
      take('plunger', 0.6, (p) => {
        p.tone('sine', 120, 640, 0.07, 1, { stay: 0.3, hard: 1 });
        p.struck('rubber', 105, 1, { dl: 0.05 });
        p.crack(0.5, 1800, { dl: 0.055 });
        p.room('tube', 0.7);
        for (let i = 0, t = 0.13; i < 15; i++, t += 0.03 * 0.93 ** i + 0.006) {
          p.struck('plastic', 900 + i * 65, 0.55, { dl: t, d: 0.8 });
        }
        p.noise('bandpass', 900, 2400, 0.3, 0.45, { dl: 0.12, a: 0.05, q: 2, flut: [48, 0.8] });
      });
    },
    sounds: {
      hit({ take }) {
        take(
          'plunger_hit',
          0.3,
          (p) => {
            p.struck('rubber', 120, 1.1);
            p.tone('sine', 520, 120, 0.09, 0.8);
            p.noise('lowpass', 1200, 400, 0.06, 0.6, { q: 4 });
          },
          0.32,
        );
      },
      reload({ take }) {
        take(
          'plunger_reload',
          0.7,
          (p) => {
            for (let i = 0; i < 11; i++) {
              p.struck('plastic', 1500 - i * 50, 0.6, { dl: i * 0.035 });
            }
            p.struck('rubber', 130, 1.2, { dl: 0.44 });
            p.part('click', 0.7, { dl: 0.46 });
          },
          0.17,
        );
      },
    },
    limits: { loud: 1.28, extra: 1.6, feel: 'blunt' },
  },
  // the drop: a deep drum, a clap and a fat chord
  boombox: {
    sound({ take, tail, dip, semi }) {
      take(
        'boombox',
        0.7,
        (p) => {
          p.drop(46, 1.1, 0.24, { from: 5, dirt: 2 });
          for (const t of [0.125, 0.137, 0.15]) {
            p.noise('bandpass', 1700, 1300, t < 0.15 ? 0.014 : 0.13, 0.9, { dl: t, q: 1, a: 0.0008 });
          }
          for (const n of [0, 3, 7, 10]) {
            p.tone('sawtooth', 262 * semi(n), 262 * semi(n), 0.2, 0.34, {
              dl: 0.25,
              stay: 0.6,
              lp: 4200,
              fm: [1, 0.6, 0.1],
            });
          }
          p.drop(58, 0.8, 0.2, { dl: 0.25, dirt: 2 });
        },
        1,
        { wild: 0.005 },
      );
      tail(0.3);
      dip(0.5, 0.25);
    },
    sounds: {
      hit({ take }) {
        take('boombox_hit', 0.3, (p) => p.struck('skin', 60, 1, { d: 0.8 }), 1.5);
      },
      // a new tape
      reload({ take }) {
        take(
          'boombox_reload',
          1,
          (p) => {
            p.part('clack', 0.9);
            p.struck('plastic', 420, 1, { dl: 0.24 });
            p.struck('plastic', 520, 0.8, { dl: 0.3 });
            p.part('clack', 1.2, { dl: 0.5, size: 1.2 });
            p.tone('triangle', 300, 1400, 0.16, 0.5, { dl: 0.6, flut: [30, 0.5] });
          },
          0.19,
        );
      },
    },
    limits: { loud: 0.49, extra: 9.2, feel: 'heavy' },
  },
  // pyooo: the falling drum of every dance floor, and glitter
  disco: {
    sound({ take }) {
      take('disco', 0.9, (p) => {
        p.tone('sine', 2600, 130, 0.34, 1, { stay: 0.35, sw: 0.36 });
        p.tone('square', 2600, 130, 0.28, 0.16, { stay: 0.3, sw: 0.36, lp: 4200 });
        p.crack(0.4, 3500);
        p.drops('glass', 3100, 6, 0.4, { dl: 0.2, d: 0.6, gap: 0.1 });
        p.drop(84, 0.5, 0.1);
        p.room('room', 0.25);
      });
    },
    sounds: {
      // wicka wicka
      reload({ take }) {
        take(
          'disco_reload',
          0.7,
          (p) => {
            for (const [t, a, b, d] of [
              [0, 600, 2400, 0.12],
              [0.16, 2400, 500, 0.14],
              [0.34, 600, 2600, 0.07],
              [0.42, 2600, 800, 0.07],
              [0.5, 500, 3000, 0.12],
            ]) {
              p.noise('bandpass', a, b, d, 1, { dl: t, q: 3, a: 0.02, stay: 0.4 });
              p.tone('sawtooth', a / 4, b / 4, d, 0.3, { dl: t, a: 0.02, stay: 0.4, lp: 2400 });
            }
          },
          0.087,
        );
      },
      hit({ take }) {
        take('disco_hit', 0.3, (p) => p.struck('glass', 1568, 1, { d: 0.5 }), 0.13);
      },
      boom({ take, notes }) {
        notes('sawtooth', 523, [0, 4, 7, 12], 0.05, 0.22, 0.14, { lp: 3000, rv: 0.5 });
        take(
          'disco_boom',
          1.3,
          (p) => {
            p.tone('sine', 1100, 70, 0.32, 1);
            p.drops('glass', 2300, 12, 0.7, { dl: 0.05, d: 0.7, gap: 0.14 });
            p.noise('highpass', 5200, 4200, 0.5, 0.5, { grain: 1500 });
          },
          0.18,
          { rv: 0.3 },
        );
      },
    },
    limits: { loud: 0.15, extra: 11, feel: 'heavy' },
  },
  // the rope goes, and all the keys on the way down
  piano: {
    sound({ take }) {
      take('piano', 1, (p) => {
        p.crack(0.9, 3000);
        p.pluck(150, 0.12, 0.8, { soft: 0.5, bend: 0.5 });
        p.struck('log', 170, 0.35, { dl: 0.02, d: 0.5 });
        [19, 16, 12, 7, 4, 0, -5, -8].forEach((n, i) =>
          p.pluck(523 * p.semi(n), 0.4, 0.75, { dl: 0.06 + i * 0.075, soft: 0.25 }),
        );
        p.room('box', 0.3);
      });
    },
    sounds: {
      // it lands on every wrong key and stays there
      chord({ take }) {
        take(
          'piano_chord',
          0.6,
          (p) => {
            p.crack(0.8, 2600);
            p.struck('log', 95, 1.2, { d: 1.2 });
            for (const f of [131, 139, 185, 196, 277, 294, 415]) {
              p.pluck(f, 0.55, 0.6, { soft: 0.15 });
            }
            p.room('box', 0.25);
          },
          0.6,
          { takes: 1 },
        );
      },
      // everything in it at once: strings, wood, and the lid comes down last
      boom({ take, dip }) {
        take(
          'piano_boom',
          2.6,
          (p) => {
            p.drop(38, 1, 0.6, { dirt: 5 });
            p.struck('log', 75, 1.3, { d: 2 });
            p.blast(2500, 0.35, 0.8);
            for (const f of [55, 65, 98, 139, 185, 262, 370, 494, 740]) {
              p.pluck(f * p.rr(0.985, 1.015), p.rr(1.4, 2.4), 0.5, { soft: 0.3 });
            }
            p.drops('wood', 420, 9, 0.7, { dl: 0.15, gap: 0.16 });
            for (let i = 0; i < 5; i++) {
              p.pluck(p.rr(300, 1500), 0.5, 0.35, { dl: p.rr(0.2, 1), soft: 0.2 });
            }
            p.struck('log', 110, 0.9, { dl: 0.95 });
            p.room('hall', 0.35);
          },
          0.49,
          { takes: 1 },
        );
        dip(0.3, 0.7);
      },
    },
    limits: { lim: [0.25, 2], loud: 0.26, reach: 26, feel: 'heavy' },
  },
  // all the air runs backwards
  blackhole: {
    sound({ take, dip }) {
      take('blackhole', 1.3, (p) => {
        p.noise('bandpass', 260, 3600, 0.06, 1, { a: 0.32, q: 1.4 });
        p.tone('sine', 90, 760, 0.04, 0.6, { a: 0.32, sw: 0.34 });
        p.tone('sine', 420, 38, 0.6, 0.9, { dl: 0.38, sw: 0.3, stay: 0.2, vib: [9, 30] });
        p.drop(40, 1, 0.6, { dl: 0.38, dirt: 2 });
        p.room('hall', 0.4);
      });
      dip(0.35, 1);
    },
    sounds: {
      // it opens and eats for as long as it stays
      open({ noise, tone, dip }) {
        tone('sine', 300, 34, 1.1, 0.9, { vib: [7, 14] });
        tone('sawtooth', 46, 66, 2.6, 0.34, { lp: 420, a: 0.2, vib: [6, 9] });
        noise('bandpass', 240, 2400, 2.5, 0.5, { a: 1.6, q: 2, rv: 0.5 });
        tone('sine', 170, 620, 2.5, 0.18, { a: 1.5, vib: [11, 30], rv: 0.6 });
        dip(0.35, 1);
      },
      boom({ take }) {
        take(
          'blackhole_boom',
          1.8,
          (p) => {
            p.struck('bell', 190, 1, { d: 0.9 });
            p.tone('sine', 1900, 60, 0.5, 0.8);
            p.drop(42, 0.8, 0.5);
          },
          0.47,
          { rv: 0.5 },
        );
      },
    },
    limits: { loud: 0.46, feel: 'zap' },
  },
  // the biggest mortar there is, and an alarm that knows what comes next
  nuke: {
    sound({ take, tail, dip }) {
      take('nuke', 1.4, (p) => {
        p.blast(1600, 0.22, 1, { dirt: 5 });
        p.drop(36, 1.1, 0.5, { dirt: 6 });
        p.struck('log', 70, 1, { d: 2 });
        p.room('tube', 0.5);
        for (let i = 0; i < 2; i++) {
          p.tone('sawtooth', 620, 1240, 0.32, 0.9, { dl: 0.22 + i * 0.38, sw: 0.2, a: 0.02, stay: 0.7, lp: 3000 });
        }
        p.tone('sine', 2100, 240, 1.1, 0.3, { a: 0.15, sw: 1.1, stay: 0.6 });
      });
      tail(0.3);
      dip(0.4, 0.8);
    },
    sounds: {
      boom({ take }) {
        take(
          'nuke_boom',
          2.4,
          (p) => {
            p.tone('sawtooth', 260, 30, 1.9, 0.7, { lp: 800, vib: [5, 16] });
            p.drop(30, 1, 2, { dirt: 6, curve: 1 });
            p.drops('stone', 300, 14, 0.5, { dl: 0.5, gap: 0.22 });
            p.room('hall', 0.3);
          },
          1.5,
          { takes: 1 },
        );
      },
    },
    limits: { loud: 0.48, feel: 'heavy' },
  },
};
