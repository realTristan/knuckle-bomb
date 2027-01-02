// The Digger (tools/zombies/digger.js). How he digs and goes under: ../look2.js, which also heaps up the earth
export default {
  kind: 'digger',
  build: {
    body: 'digger_body',
    skull: 'digger_head',
    jaw: null,
    arm: 'digger_arm',
    leg: 'digger_leg',
    tall: 3.1,
    neck: [0.98, 0.2],
    sh: [0.64, 0.9],
    legs: [1.05, 0.9, 1.05],
    hip: 0.87,
  },
  parts: ['digger_mound'],
};
