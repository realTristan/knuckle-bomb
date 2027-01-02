// The eight zombies of the four areas (tools/zombies/areas.js). How each one moves and what it gives off: ../look2.js
const own = (k, o) => ({ kind: k, body: `areas_${k}body`, skull: `areas_${k}head`, jaw: 'a_jaw', arm: `areas_${k}arm`, leg: `areas_${k}leg`, ...o });
export default [
  { kind: 'porter', build: own('porter'), parts: ['areas_portercase'] },
  { kind: 'sleeper', build: own('sleeper', { wide: [.86, 1, .88], arms: [.88, 1.04, .88] }), parts: ['areas_sleeperlids', 'areas_sleeperz'] },
  { kind: 'tin', build: own('tin', { wide: [1.12, 1, 1.08], sh: [.68, .9], legs: [1.25, .95, 1.2] }) },
  { kind: 'magnet', build: own('magnet', { wide: [1.04, 1, 1] }) },
  { kind: 'digger', build: own('digger', { arms: [1.08, .96, 1.08], sh: [.62, .9], legs: [1.1, .9, 1.1], hip: .87 }), parts: ['areas_diggermound'] },
  { kind: 'ghost', build: own('ghost', { jaw: 'areas_ghostjaw', leg: null, wide: [.92, 1.04, .92] }) },
  { kind: 'sparky', build: own('sparky'), parts: ['areas_sparkyzap'] },
  { kind: 'glow', build: own('glow', { wide: [1.16, 1, 1.14], sh: [.68, .88], legs: [1.2, .95, 1.15] }), parts: ['areas_glowpuddle'] },
];
