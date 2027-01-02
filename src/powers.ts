// What the power ups are: plain facts, no imports, so anything may read them (locker, ranks, HUD, the host).
// n: name, d: one line for the player, rank: 1 is easy to get and 100 is hard, c: colour, mesh: key for G.assets.mesh,
// secs: how long it lasts (0 works at once). What each one does is in powerups.ts and powerups/.
// Careful: a new kind also needs its effect (state.ts, grant.ts), a sound pitch (TUNE in grant.ts), an icon in ICON
// (powerups/hud.ts) and a mesh. The keys are sent over the network and saved, so never rename one.
export const POWERS = {
  heal: { n: 'Heal', d: 'Health back', rank: 3, c: '#ff4f93', mesh: 'pwHeal', secs: 0 },
  speed: { n: 'Speed', d: 'Run faster', rank: 9, c: '#ffcb1f', mesh: 'pwSpeed', secs: 10 },
  jump: { n: 'Super jump', d: 'Jump higher', rank: 18, c: '#3fe06a', mesh: 'pwJump', secs: 12 },
  shield: { n: 'Shield', d: 'Soaks up hits', rank: 30, c: '#4b9bff', mesh: 'pwShield', secs: 12 },
  fuel: { n: 'Endless jet', d: 'Jets never run dry', rank: 43, c: '#ff8a2a', mesh: 'pwFuel', secs: 10 },
  rage: { n: 'Rage', d: 'Harder hits', rank: 58, c: '#ff4438', mesh: 'pwRage', secs: 8 },
  ghost: { n: 'Invisible', d: 'Unseen until you shoot', rank: 74, c: '#a56bff', mesh: 'pwGhost', secs: 8 },
};
export const KINDS = Object.keys(POWERS);
