// The numbers of every weapon in one table, DEFS. The first 18 are written out here, the rest come from the packs in
// src/guns (MORE). Read by the triggers, the bots, the HUD, the locker and the duel pick.
// Careful: a new pack weapon needs nothing here. DEFS is filled when this file loads, so MORE must be complete by then.
// Units: cd seconds between shots, clip shots before a reload of rel seconds, range metres, speed metres a second.
import type { WeaponDef } from '../types/arms.ts';
import { LEAN, AIM, MORE } from '../guns/index.ts';
import { WEAPONS } from '../core.ts';

// cd seconds between shots, clip shots before the quick reload rel, kick view recoil, shake and punch camera,
// range and speed (metres a second, Infinity = at once) help bots and aim assist. No clip means it only has a cooldown.
const OLD: Record<string, WeaponDef> = {
  minigun: { cd: 0.062, clip: 90, rel: 1.1, kick: 3.2, shake: 0.06, punch: 0.06, range: 45, batch: 1, spin: 0.5 },
  rpg: { cd: 0.72, clip: 4, rel: 1.3, kick: 16, shake: 0.25, punch: 0.4, range: 45, speed: 46 },
  shotgun: { cd: 0.3, clip: 2, rel: 0.85, kick: 20, shake: 0.38, punch: 0.7, range: 13 },
  sniper: { cd: 1.05, clip: 5, rel: 1.3, kick: 19, shake: 0.34, punch: 0.9, range: 80 },
  glove: { cd: 0.62, kick: 21, shake: 0.3, punch: 0.6, range: 12, speed: 95 },
  boomerang: { cd: 0.3, kick: 5, shake: 0.05, punch: 0.1, range: 20, speed: 34 },
  jam: { cd: 0.75, clip: 3, rel: 1.5, kick: 6, shake: 0.06, punch: 0.1, range: 30, speed: 17 },
  bees: { cd: 0.42, clip: 6, rel: 1.2, kick: 7, shake: 0.07, punch: 0.1, range: 30, speed: 18 },
  flame: { cd: 0.07, clip: 60, rel: 1.1, kick: 1.1, shake: 0.025, punch: 0, range: 8.5, batch: 1 },
  freeze: { cd: 0.15, clip: 14, rel: 1, kick: 5, shake: 0.05, punch: 0.05, range: 28, speed: 44 },
  toaster: { cd: 0.48, clip: 6, rel: 1, kick: 9, shake: 0.1, punch: 0.15, range: 24, speed: 33 },
  bubble: { cd: 0.34, clip: 6, rel: 0.9, kick: 5, shake: 0.03, punch: 0.05, range: 20, speed: 24 },
  plunger: { cd: 0.6, kick: 12, shake: 0.14, punch: 0.3, range: 42, speed: 68 },
  boombox: { cd: 0.36, kick: 12, shake: 0.2, punch: 0.35, range: 9 },
  disco: { cd: 0.7, clip: 2, rel: 1.7, kick: 6, shake: 0.05, punch: 0.1, range: 20, speed: 23 },
  piano: { cd: 0.9, kick: 8, shake: 0.1, punch: 0.2, range: 60, power: true },
  blackhole: { cd: 0.9, kick: 10, shake: 0.15, punch: 0.3, range: 28, speed: 22, power: true },
  nuke: { cd: 0.9, kick: 24, shake: 0.5, punch: 1, range: 50, speed: 21, power: true },
};

export const DEFS: Record<string, WeaponDef> = OLD;

// The sniper has a real scope, guns only tighten up, thrown and melee ones just lean in
for (const k in DEFS) {
  DEFS[k].zoom = ['glove', 'boomerang', 'jam', 'boombox', 'disco'].includes(k) || DEFS[k].power ? LEAN : AIM;
}

DEFS.sniper.zoom = { fov: 4.5, spread: 0.03, move: 0.6 };

Object.assign(DEFS, MORE);

for (const k in DEFS) {
  Object.assign(DEFS[k], { k, n: WEAPONS[k].n, speed: DEFS[k].speed || Infinity });
}
