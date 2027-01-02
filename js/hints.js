// The first time a weapon is in your hand, one short line says how it works: what to press and up to five words.
// Shown once for each weapon, save.hints keeps which. Only the ones that need it.
import { G } from './core.js';
import { touchIcon } from './input.js';

// weapon: [what to press (an action of keys.js, '' for nothing), words]
export const HINTS = {
  sniper: ['zoom', 'Aim through the scope'], shotgun: ['fire', 'Shoot down to leap'], rpg: ['fire', 'Shoot your feet, fly'],
  boomerang: ['', 'It comes back'], glove: ['fire', 'Punch a wall, fly'], plunger: ['fire', 'Hook a wall, zip'], boombox: ['fire', 'Loud enough to fly'],
  slingshot: ['fire', 'Hold, then let go'], bow: ['fire', 'Hold, then let go'], railgun: ['fire', 'Hold to charge'], snowball: ['fire', 'Hold for bigger'],
  bat: ['fire', 'Hold to swing big'], cleaver: ['fire', 'Hold to throw'], axe: ['fire', 'Hold to throw'], buzzsaw: ['fire', 'Hold, then let go'],
  tape: ['fire', 'Hold to swing'], magnet: ['fire', 'Pull them in close'], flush: ['fire', 'Shoot walls for doors'], parents: ['fire', 'Keep holding the remote'],
  butterfly: ['fire', 'Stab them in the back'], katana: ['fire', 'Swing back rockets'], nunchucks: ['fire', 'Swing back rockets'], tongue: ['fire', 'Pulls them to you'],
  shrinkray: ['fire', 'Shrink, then step on'], portal: ['fire', 'Two shots, two doors'], sticky: ['fire', 'Hold, let go to ring'], trampo: ['fire', 'Shoot floors, bounce pads'],
  // not weapons: on a wall, and running along one
  climb: ['jump', 'Leap up the wall'], wallrun: ['jump', 'Kick off the wall'],
  // and the moves nobody finds alone: high up, running, at a wall, in water. The last two are for who got no tips
  slam: ['slide', 'Slam down'], slide: ['slide', 'Slide'], wall: ['fwd', 'Climb any wall'], dive: ['slide', 'Dive'], fly: ['jump', 'Hold to fly'], flingoff: ['fling', 'Fling off walls'],
  orbital: ['fire', 'Hold, sweep, let go'], stopsign: ['', 'Hold it up, blocks rockets'], bed: ['fire', 'Misses make trampolines'], peel: ['fire', 'Leave it underfoot'], lift: ['fire', 'Sends them up'],
};
const TIME = 4200;
let box = null, until = 0, shown = '';
export function reset() { until = 0; shown = ''; if (box) box.hidden = true; }
// moves teach themselves, once each. Everything else is about the weapon held
const LESSONS = ['climb', 'wallrun', 'slam', 'slide', 'wall', 'dive', 'fly', 'flingoff'];
const high = me => me.p.y - (G.world?.ground?.(me.p.x, me.p.z, me.p.y + .3) ?? 0) > 3.5;
const FITS = {
  climb: me => me.move == 'climb' && !G.player.onRun, wallrun: me => me.move == 'climb' && G.player.onRun,
  slam: me => (me.move == 'air' || me.move == 'jet') && high(me),
  slide: me => me.move == 'ground' && Math.hypot(me.v.x, me.v.z) > 9,
  wall: me => G.player.atWall && me.move != 'climb',
  dive: me => me.move == 'swim',
  // a mouse and keys get these from the first match tips (js/ui.js)
  fly: me => (G.input?.touch || G.input?.pad) && me.move == 'ground',
  flingoff: me => (G.input?.touch || G.input?.pad) && G.player.atWall,
};
function subject(me) {
  const seen = G.save.data.hints || [];
  return LESSONS.find(k => !seen.includes(k) && FITS[k](me)) || me.w;
}
// the key or pad button (js/keys.js), for a finger the picture on its round button
export function button(a, cap) {
  const I = G.input;
  if (!a) return '';
  if (I.touch) { const i = touchIcon(a == 'zoom' ? 'alt' : a); return i ? `<kbd class="m">${i}</kbd>` : ''; }
  const k = I.keyOf(a);
  return k ? cap(k) : '';
}
// from the HUD, every frame. low = the column the other short messages stand in, busy = one of them is there
export function frame(low, me, busy, cap) {
  const now = performance.now(), on = !!box && !box.hidden;
  // what is up stays its whole time, a lesson also after the wall
  const key = !me?.alive ? '' : on && now <= until && (LESSONS.includes(shown) || shown == me.w) ? shown : subject(me);
  if (on && (now > until || key != shown)) { box.hidden = true; until = 0; }
  const h = key && key !== shown && Object.hasOwn(HINTS, key) ? HINTS[key] : null;
  if (!h || busy || now < until) { if (!h) shown = key; return; }
  const seen = G.save.data.hints ||= [];
  // the monster of Horror has its own tiles
  if (seen.includes(key) || G.horror?.on) { shown = key; return; }
  if (!box) { box = document.createElement('div'); box.id = 'cfh'; low.prepend(box); }
  shown = key;
  until = now + TIME;
  box.innerHTML = button(h[0], cap) + '<b></b>';
  box.lastChild.textContent = h[1];
  box.hidden = false;
  seen.push(key);
  G.save.write();
}
