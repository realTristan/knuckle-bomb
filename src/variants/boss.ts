// Boss raid: everybody together against one huge mech monke. Its parts come off one by one, the chest core last.
// The host walks it and says what it does. Every page draws it and hurts the players it owns, so an attack needs one
// message. A part is a thing in G.extra, so every weapon can hit it: a client gathers what it did and asks the host (bh).
// Every ten seconds something huge happens, and who is down still fights: shooting then calls a rocket on it (bc).
// The parts are in boss/. Host: brain.ts and sync.ts. Every page: attacks.ts, show.ts, hud.ts.
import { DOWN } from './boss/state.ts';
import { start, stop } from './boss/fight.ts';
import { update } from './boss/show.ts';
import { onDie, respawn, soon, fireTaken, deadText, over, bot, snapshot, restore, onUp } from './boss/players.ts';
import { draw, makeHud } from './boss/hud.ts';
import { hits } from './boss/targets.ts';
import { strike, onState, onMinis } from './boss/sync.ts';
import { onAttack } from './boss/attacks.ts';

export default {
  sculpts: ['modes'],
  coop: true,
  delay: DOWN,
  // friends can not hurt each other
  allow: () => false,
  start,
  stop,
  update,
  onDie,
  respawn,
  soon,
  fireTaken,
  deadText,
  over,
  bot,
  snapshot,
  restore,
  draw,
  hud: makeHud,
  asks: ['bh', 'bc'],
  on: { bh: hits, bc: strike, bs: onState, bm: onMinis, batk: onAttack, bup: onUp },
};
