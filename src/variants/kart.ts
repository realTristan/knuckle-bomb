// Kart chaos: four laps in buggies on a track that hangs over the map and loses pieces every lap.
// The buggies are the ones of src/vehicles.ts, but on this track they drive by drive() below (G.surface), an arcade
// kart: raised edges bounce, drifting charges a turbo, a gap always has a ramp before it and a broken half leaves a lane.
// The track follows from X.seed alone. The host says who sits where, who got a box, what flies and who is hit;
// every page moves its own buggies.
// The parts are in kart/. Careful: vehicles.ts calls drive() and G.surface; stop() must undo both.
import { start, stop } from './kart/race.ts';
import { update } from './kart/frame.ts';
import { respawn, end, bot, snapshot, restore } from './kart/rules.ts';
import { draw, makeHud } from './kart/hud.ts';
import { onState, onFin } from './kart/host.ts';
import { onFall } from './kart/breaks.ts';
import { onBox, onGo, onHit, use } from './kart/items.ts';

export default {
  sculpts: ['modes'],
  locked: true,
  delay: 2,
  // empty hands: fire is for the item
  weapon: () => '',
  // only the buggies take the knocks
  allow: () => false,
  start,
  stop,
  update,
  respawn,
  over: end,
  bot,
  snapshot,
  restore,
  draw,
  hud: makeHud,
  asks: ['kuse'],
  on: { ks: onState, kfin: onFin, kfall: onFall, kbox: onBox, kgo: onGo, khit: onHit, kuse: use },
};
