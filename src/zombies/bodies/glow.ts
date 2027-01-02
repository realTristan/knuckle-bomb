// Glow (tools/zombies/glow.js). How it waddles and oozes: ../look2.js, which also lays its puddles
export default {
  kind: 'glow',
  build: {
    body: 'glow_body',
    skull: 'glow_head',
    jaw: null,
    arm: 'glow_arm',
    leg: 'glow_leg',
    tall: 3.1,
    neck: [1.04, 0.1],
    sh: [0.72, 0.9],
    legs: [1.15, 0.95, 1.12],
    stance: 0.06,
  },
  parts: ['glow_puddle'],
};
