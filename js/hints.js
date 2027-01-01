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
  // not weapons: on a wall, and running along one
  climb: ['jump', 'Leap up the wall'], wallrun: ['jump', 'Kick off the wall'],
  stopsign: ['fire', 'Swing to block rockets'], bed: ['fire', 'Misses make trampolines'], peel: ['fire', 'Leave it underfoot'], lift: ['fire', 'Sends them up'],
};
const TIME = 4200;
let box = null, until = 0, shown = '';
export function reset() { until = 0; shown = ''; if (box) box.hidden = true; }
// a wall teaches its own moves, once each. Everything else is about the weapon held
const LESSONS = ['climb', 'wallrun'];
function subject(me) {
  const lesson = me.move == 'climb' && LESSONS[G.player.onRun ? 1 : 0];
  return lesson && !G.save.data.hints?.includes(lesson) ? lesson : me.w;
}
// from the HUD, every frame. low = the column the other short messages stand in, busy = one of them is there
export function frame(low, me, busy, cap) {
  const now = performance.now(), on = !!box && !box.hidden;
  // a lesson stays its whole time, also after the wall
  const key = !me?.alive ? '' : on && now <= until && LESSONS.includes(shown) ? shown : subject(me);
  if (on && (now > until || key != shown)) { box.hidden = true; until = 0; }
  const h = key && key !== shown && Object.hasOwn(HINTS, key) ? HINTS[key] : null;
  if (!h || busy || now < until) { if (!h) shown = key; return; }
  const seen = G.save.data.hints ||= [], I = G.input;
  // a finger and a pad have their own buttons, and the monster of Horror its own tiles
  if (seen.includes(key) || I?.touch || I?.pad || G.horror?.on) { shown = key; return; }
  if (!box) { box = document.createElement('div'); box.id = 'cfh'; low.prepend(box); }
  shown = key;
  until = now + TIME;
  box.innerHTML = (h[0] ? cap(I.keyOf(h[0])) : '') + '<b></b>';
  box.lastChild.textContent = h[1];
  box.hidden = false;
  seen.push(key);
  G.save.write();
}
