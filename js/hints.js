// The first time a weapon is in your hand, one short line says how it works: what to press and up to five words.
// Shown once for each weapon, save.hints keeps which. Only the ones that need it.
import { G } from './core.js';

// weapon: [what to press (an action of keys.js, '' for nothing), words]
export const HINTS = {
  sniper: ['zoom', 'Aim through the scope'], shotgun: ['fire', 'Shoot down to leap'], rpg: ['fire', 'Shoot your feet, fly'],
  boomerang: ['', 'It comes back'], glove: ['fire', 'Punch a wall, fly'], plunger: ['fire', 'Hook a wall, zip'], boombox: ['fire', 'Loud enough to fly'],
  slingshot: ['fire', 'Hold, then let go'], bow: ['fire', 'Hold, then let go'], railgun: ['fire', 'Hold to charge'], snowball: ['fire', 'Hold for bigger'],
  bat: ['fire', 'Hold to swing big'], cleaver: ['fire', 'Hold to throw'], axe: ['fire', 'Hold to throw'], buzzsaw: ['fire', 'Hold, then let go'],
  tape: ['fire', 'Hold to swing'], magnet: ['fire', 'Pull them in close'], flush: ['fire', 'Shoot walls for doors'], parents: ['fire', 'Keep holding the remote'],
  stopsign: ['fire', 'Swing to block rockets'], bed: ['fire', 'Misses make trampolines'], peel: ['fire', 'Leave it underfoot'], lift: ['fire', 'Sends them up'],
};
const TIME = 4200;
let box = null, until = 0, shown = '';
export function reset() { until = 0; shown = ''; if (box) box.hidden = true; }
// from the HUD, every frame. low = the column the other short messages stand in, busy = one of them is there
export function frame(low, me, busy, cap) {
  const now = performance.now();
  if (box && !box.hidden && (now > until || me?.w != shown || !me?.alive)) { box.hidden = true; until = 0; }
  const h = me?.alive && me.w !== shown && Object.hasOwn(HINTS, me.w) ? HINTS[me.w] : null;
  if (!h || busy || now < until) { if (!h) shown = me?.w || ''; return; }
  const seen = G.save.data.hints ||= [], I = G.input;
  // a finger and a pad have their own buttons, and the monster of Horror its own tiles
  if (seen.includes(me.w) || I?.touch || I?.pad || G.horror?.on) { shown = me.w; return; }
  if (!box) { box = document.createElement('div'); box.id = 'cfh'; low.prepend(box); }
  shown = me.w;
  until = now + TIME;
  box.innerHTML = (h[0] ? cap(I.keyOf(h[0])) : '') + '<b></b>';
  box.lastChild.textContent = h[1];
  box.hidden = false;
  seen.push(me.w);
  G.save.write();
}
