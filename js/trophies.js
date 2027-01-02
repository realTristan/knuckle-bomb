// What only Zombies and Horror give: twelve things, each for one goal. Plain facts, anything may import it. Nothing else opens
// them, not bananas, not a rank, not the secret code. A skin says so with won in js/skins/r.js, an outfit with won in FITS of
// core.js, an extra with the fourth field of its entry in js/extras/list.js: the number is the place in this list.
// The save counts in d.won: escapes (esc), escapes on Hard (escHard), in Hardcore (escCore), Horror games won (hor), as the
// monster (horBeast), on Hard (horHard)
export const TROPHIES = [null,
  { mode: 'zombie', kind: 'pet', name: 'Crawling hand', by: 'esc', n: 1, how: 'Escape once' },
  { mode: 'zombie', kind: 'skin', name: 'Infected', by: 'esc', n: 3, how: 'Escape 3 times' },
  { mode: 'zombie', kind: 'trail', name: 'Guts', by: 'esc', n: 6, how: 'Escape 6 times' },
  { mode: 'zombie', kind: 'avatar', name: 'Patient zero', by: 'esc', n: 10, how: 'Escape 10 times' },
  { mode: 'zombie', kind: 'entry', name: 'Grave rise', by: 'escHard', n: 1, how: 'Escape on Hard' },
  { mode: 'zombie', kind: 'skin', name: 'Last stand', by: 'escCore', n: 1, how: 'Escape in Hardcore' },
  { mode: 'horror', kind: 'pet', name: 'Cursed doll', by: 'hor', n: 1, how: 'Win once' },
  { mode: 'horror', kind: 'skin', name: 'Nightmare', by: 'hor', n: 3, how: 'Win 3 times' },
  { mode: 'horror', kind: 'trail', name: 'Shadow hands', by: 'hor', n: 6, how: 'Win 6 times' },
  { mode: 'horror', kind: 'avatar', name: 'Slasher', by: 'hor', n: 10, how: 'Win 10 times' },
  { mode: 'horror', kind: 'entry', name: 'Dead channel', by: 'horBeast', n: 1, how: 'Win a round as the monster' },
  { mode: 'horror', kind: 'skin', name: 'Blood moon', by: 'horHard', n: 1, how: 'Win on Hard' },
];
