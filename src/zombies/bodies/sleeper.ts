// The Sleeper (tools/zombies/sleeper.js). How he walks and dozes: ../look2.js, which also shuts his eyes and draws the Zs
export default {
  kind: 'sleeper',
  build: {
    body: 'sleeper_body',
    skull: 'sleeper_head',
    jaw: 'sleeper_jaw',
    arm: 'sleeper_arm',
    leg: 'sleeper_leg',
    legR: 'sleeper_leg2',
    wide: [0.94, 1, 0.94],
    arms: [0.92, 1, 0.92],
  },
  parts: ['sleeper_lids', 'sleeper_zees'],
};
