// What the props sound like, same building blocks as the weapons (src/audio.ts)
const one = (reach, loud = 1, prio = 2, lim = [0.08, 3]) => ({ lim, loud, reach, prio });
export default {
  // pump about to go: gas hissing, rising, and a flame catching
  prop_hiss: {
    sound({ take }) {
      take(
        'p hiss',
        1.1,
        (p) => {
          p.noise('bandpass', 800, 2400, 1, 0.8, { a: 0.3, q: 1.4, stay: 0.7 });
          p.noise('lowpass', 500, 1400, 0.9, 0.6, { a: 0.1, grain: 900 });
          p.tone('sawtooth', 180, 900, 0.95, 0.25, { a: 0.5, lp: 2000, flut: [27, 0.8] });
        },
        0.9,
      );
    },
    limits: one(24, 1, 3),
  },
  prop_pump: {
    sound({ take, dip }) {
      take(
        'p pump',
        2,
        (p) => {
          p.blast(3600, 0.9, 1, { dirt: 4 });
          p.drop(34, 1, 0.9, { dirt: 6 });
          p.noise('lowpass', 1800, 120, 1.1, 0.7, { dl: 0.15, grain: 600 });
          p.drops('tin', 520, 6, 0.35, { dl: 0.5, gap: 0.16 });
          p.room('hall', 0.25);
        },
        1.3,
      );
      dip(0.35, 1.2);
    },
    limits: one(40, 1.4, 5, [0.1, 3]),
  },
  prop_barrel: {
    sound({ take }) {
      take(
        'p barrel',
        1.2,
        (p) => {
          p.crack(0.8, 2200);
          p.struck('log', 130, 1, { d: 1.4 });
          p.blast(2400, 0.6, 0.9, { dirt: 3 });
          p.drop(52, 0.9, 0.5);
          p.drops('tin', 300, 4, 0.4, { dl: 0.25, gap: 0.14 });
        },
        1.1,
        { takes: 2, wild: 0.08 },
      );
    },
    limits: one(34, 1.2, 4, [0.08, 3]),
  },
  // bottle off on its own: a whistling squeal
  prop_gas: {
    sound({ take }) {
      take(
        'p gas',
        1.5,
        (p) => {
          p.tone('sine', 700, 1900, 1.4, 0.55, { a: 0.05, stay: 0.8, vib: [13, 160] });
          p.noise('bandpass', 1300, 2200, 1.4, 0.45, { a: 0.03, stay: 0.8, q: 1.2 });
          p.struck('steel', 500, 0.8, { d: 0.5 });
        },
        0.85,
        { takes: 2, wild: 0.1 },
      );
    },
    limits: one(28, 1, 3),
  },
  prop_tire: {
    sound({ take }) {
      take(
        'p tire',
        0.6,
        (p) => {
          p.struck('rubber', 90, 1, { d: 1.8 });
          p.tone('sine', 110, 340, 0.28, 0.7, { dl: 0.03, vib: [17, 30] });
        },
        0.8,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: one(18),
  },
  // the hydrant bursts: a clang, a gush of fat bubbles and the spray pattering back down
  prop_water: {
    sound({ take }) {
      take(
        'p water',
        2.6,
        (p) => {
          p.struck('steel', 300, 1, { d: 0.6 });
          p.blast(2200, 0.35, 0.8);
          for (let i = 0; i < 150; i++) {
            const t = p.rr(0.03, 2.2),
              f = p.rr(220, 900);
            p.tone('sine', f, f * p.rr(1.4, 2.2), p.rr(0.02, 0.05), p.rr(0.15, 0.6) * (1 - t / 2.6), {
              dl: t,
              a: 0.004,
            });
          }
          p.noise('bandpass', 1300, 850, 2.4, 0.6, { a: 0.08, stay: 0.6, q: 0.8, grain: 900 });
          p.noise('lowpass', 500, 380, 2.4, 0.7, { a: 0.1, stay: 0.6, flut: [17, 0.7] });
        },
        0.9,
      );
    },
    limits: one(24, 0.9, 3),
  },
  prop_rattle: {
    sound({ take }) {
      take(
        'p rattle',
        0.6,
        (p) => {
          for (let i = 0; i < 5; i++) {
            p.struck('tin', 260 + ((i * 37) % 120), 0.8 - i * 0.1, { dl: i * 0.06, d: 0.5 });
          }
          p.drops('tin', 900, 3, 0.35, { dl: 0.25 });
        },
        0.85,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: one(20),
  },
  prop_break: {
    sound({ take }) {
      take(
        'p break',
        1.1,
        (p) => {
          p.struck('glass', 900, 0.8);
          p.struck('tin', 190, 1, { d: 1.2 });
          p.blast(1500, 0.3, 0.6);
          p.drops('brass', 1500, 8, 0.35, { dl: 0.15, gap: 0.06 });
        },
        1,
      );
    },
    limits: one(24, 1, 3),
  },
  prop_clunk: {
    sound({ take }) {
      take(
        'p clunk',
        0.35,
        (p) => {
          p.struck('plastic', 210, 1);
          p.struck('tin', 330, 0.5, { d: 0.6 });
        },
        0.6,
        { takes: 4, wild: 0.15 },
      );
    },
    limits: one(16, 0.8, 1),
  },
  prop_ball: {
    sound({ take }) {
      take(
        'p ball',
        0.4,
        (p) => {
          p.struck('rubber', 230, 1);
          p.noise('lowpass', 900, 300, 0.06, 0.5);
        },
        0.6,
        { takes: 3, wild: 0.14 },
      );
    },
    limits: one(16, 0.9, 1),
  },
  prop_glass: {
    sound({ take }) {
      take(
        'p glass',
        0.8,
        (p) => {
          p.noise('highpass', 5000, 3000, 0.05, 0.9);
          p.struck('glass', 1500, 1);
          p.drops('glass', 2400, 7, 0.4, { dl: 0.05, gap: 0.04 });
        },
        0.75,
        { takes: 3, wild: 0.1 },
      );
    },
    limits: one(20),
  },
  prop_bell: {
    sound({ take, dip }) {
      take(
        'p bell',
        3,
        (p) => {
          p.struck('bell', 520, 1, { d: 1.4, hard: 2 });
          p.struck('brass', 1040, 0.35, { d: 0.8 });
          p.room('hall', 0.3);
        },
        1.1,
      );
      dip(0.6, 0.8);
    },
    limits: one(60, 1.2, 4, [0.2, 2]),
  },
};
