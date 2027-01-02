// What each of the ten prestiges gives. Plain facts, anything may import it. Nothing else opens these, not even the secret code.
// A skin says so with pres in src/skins/p.ts and q.js, an outfit with pres in FITS of core.js, an extra with the third
// field of its entry in src/extras/list.ts. All of them are found by name.
export const PRESTIGE = [
  null,
  {
    name: 'Toxic',
    c: ['#a8ff3d', '#2fae3a', '#16331c'],
    skin: 'Biohazard',
    fit: 'Hazmat',
    title: 'Radioactive',
    extra: ['trail', 'Toxic cloud'],
  },
  {
    name: 'Viper',
    c: ['#ffd23a', '#0f8f6a', '#0c2e2a'],
    skin: 'Viper',
    fit: 'Cobra king',
    title: 'Cold blooded',
    extra: ['pet', 'Viper'],
  },
  {
    name: 'Hitman',
    c: ['#ff2a3d', '#2a2a36', '#0d0d14'],
    skin: 'Blackout',
    fit: 'Hitman',
    title: 'Hired muscle',
    extra: ['entry', 'Blackout'],
  },
  {
    name: 'Hellfire',
    c: ['#ff5a1e', '#b3121f', '#2a0a12'],
    skin: 'Hellfire',
    fit: 'Demon',
    title: 'Born in hell',
    extra: ['trail', 'Hellfire'],
  },
  {
    name: 'Kraken',
    c: ['#3df5ff', '#5a3dff', '#0a1440'],
    skin: 'Kraken',
    fit: 'Kraken',
    title: 'Ship breaker',
    extra: ['pet', 'Baby kraken'],
  },
  {
    name: 'Clockwork',
    c: ['#ffc766', '#b0662a', '#2c1a12'],
    skin: 'Clockwork',
    fit: 'Clockmaker',
    title: 'Out of time',
    extra: ['entry', 'Time rift'],
  },
  {
    name: 'Warlord',
    c: ['#ff4632', '#e8dcc0', '#3a1414'],
    skin: 'Warlord',
    fit: 'Warlord',
    title: 'Warlord',
    extra: ['trail', 'War smoke'],
  },
  {
    name: 'Supernova',
    c: ['#fff3b0', '#ff7ae0', '#2a0f5e'],
    skin: 'Supernova',
    fit: 'Star eater',
    title: 'Star eater',
    extra: ['pet', 'Pocket sun'],
  },
  {
    name: 'Reaper',
    c: ['#b6fff0', '#4a5a8c', '#0b0d1c'],
    skin: 'Reaper',
    fit: 'Reaper',
    title: 'Last thing you see',
    extra: ['trail', 'Lost souls'],
  },
  {
    name: 'Ape god',
    c: ['#ffe27a', '#ff3da5', '#3a0f6a'],
    skin: 'Ape god',
    fit: 'Ape god',
    title: 'Ape god',
    extra: ['entry', 'Wrath of the gods'],
  },
];
export const MOST = PRESTIGE.length - 1;
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
