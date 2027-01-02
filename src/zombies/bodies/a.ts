// Look A, rotten monkes: players once, dead a few weeks (tools/zombies/a.js)
const own = { jaw: 'a_jaw' };
export default {
  walker: {
    build: {
      ...own,
      body: 'a_body',
      skull: 'a_head',
      arm: 'a_arm',
      armR: 'a_arm2',
      leg: 'a_leg',
      legR: 'a_leg2',
      on: ['a_hair'],
    },
    // one arm reaching, the broken one hanging, head over to one side
    pose(z, P, c) {
      if (z.act != 'walk') {
        return;
      }
      const { step, walk, sway } = c;
      P.aL = -0.38 + sway * 0.1 + step * 0.12 * walk;
      P.aR = -0.06 - step * 0.16 * walk;
      P.oL = 0.34;
      P.oR = -0.28;
      P.hz = 0.16 + sway * 0.05;
      P.lean = 0.18;
    },
  },
  runner: {
    build: {
      ...own,
      body: 'a_runbody',
      skull: 'a_runhead',
      arm: 'a_runarm',
      leg: 'a_runleg',
      on: ['a_knife'],
      wide: [0.86, 1, 0.84],
      head: 0.94,
      arms: [0.82, 1.06, 0.82],
      sh: [0.51, 0.9],
      hip: 1.03,
      legs: [0.86, 1.08, 0.86],
    },
    // low and coiled, arms trailing back, chin out
    pose(z, P, c) {
      if (z.act != 'walk') {
        return;
      }
      const { step, walk, sway } = c;
      P.lean = 0.42;
      P.hx = -0.2;
      P.aL = 0.5 + step * 0.5 * walk;
      P.aR = 0.15 - step * 0.5 * walk;
      P.oL = 0.62;
      P.oR = -0.5;
      P.hz = -0.14 + sway * 0.04;
      if (walk < 0.5) {
        P.lL = -0.34;
        P.lR = 0.3;
      }
    },
  },
  brute: {
    build: {
      ...own,
      body: 'a_brute',
      skull: 'a_brutehead',
      arm: 'a_fist',
      leg: 'a_bruteleg',
      tall: 3.15,
      head: 0.85,
      neck: [1.34, 0.36],
      sh: [0.94, 1.16],
      hip: 0.86,
      legs: [1.55, 0.91, 1.45],
      stance: 0.1,
    },
    pose(z, P, c) {
      if (z.act != 'walk') {
        return;
      }
      const { step, walk, sway } = c;
      P.lean = 0.24;
      P.hx = 0.02;
      P.aL = -0.28 + step * 0.2 * walk;
      P.aR = -0.28 - step * 0.2 * walk;
      P.oL = 0.32;
      P.oR = -0.32;
      P.hz = sway * 0.03;
    },
  },
};
