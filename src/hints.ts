// The first time a weapon is in your hand (or a move is possible), one short line says how it works: what to press
// and up to five words. Shown once each, save.data.hints keeps which. once(k) is the same memory for lines other
// parts show themselves. The HUD calls frame() every frame, reset() when a match starts. learn(k) and seen(k) are for
// the first tips and the touch buttons, which keep their memory here too.
// Careful: a line counts as seen only after 1.5 s on the screen in play. It was marked the moment it was asked for, and
// lines that loaded behind the curtain, or went by with a weapon switch, were never said again.
// Careful: a new weapon or move needs a line in HINTS, and keys given to once() must be listed in HINTS too, or
// cleanSave (ui/save.ts) forgets them and they are said again.

import { downed } from './status/traits.ts';
import { G } from './core.ts';
import { touchIcon } from './input.ts';
import { KINDS } from './zombies/kinds.ts';

// weapon: [what to press (an action of keys.js, '' for nothing), words]
/** by the id of a weapon, ride or mode: [action whose key is drawn, the words] */
export const HINTS: Record<string, string[]> = {
  sniper: ['zoom', 'Aim through the scope'],
  shotgun: ['fire', 'Shoot down to leap'],
  rpg: ['fire', 'Shoot your feet, fly'],
  boomerang: ['', 'It comes back'],
  glove: ['fire', 'Punch a wall, fly'],
  plunger: ['fire', 'Hook a wall, zip'],
  boombox: ['fire', 'Loud enough to fly'],
  slingshot: ['fire', 'Hold, then let go'],
  bow: ['fire', 'Hold, then let go'],
  railgun: ['fire', 'Hold to charge'],
  snowball: ['fire', 'Hold for bigger'],
  bat: ['fire', 'Hold to swing big'],
  cleaver: ['fire', 'Hold to throw'],
  axe: ['fire', 'Hold to throw'],
  buzzsaw: ['fire', 'Hold, then let go'],
  tape: ['fire', 'Hold to swing'],
  magnet: ['fire', 'Pull them in close'],
  flush: ['fire', 'Shoot walls for doors'],
  parents: ['fire', 'Keep holding the remote'],
  butterfly: ['fire', 'Stab them in the back'],
  katana: ['fire', 'Swing back rockets'],
  pan: ['fire', 'Swing back rockets'],
  burst: ['zoom', 'Aim through the scope'],
  crossbow: ['zoom', 'Aim through the scope'],
  laser: ['zoom', 'Aim through the scope'],
  nunchucks: ['fire', 'Swing back rockets'],
  tongue: ['fire', 'Pulls them to you'],
  shrinkray: ['fire', 'Shrink, then step on'],
  portal: ['fire', 'Two shots, two doors'],
  sticky: ['fire', 'Hold, let go to ring'],
  trampo: ['fire', 'Shoot floors, bounce pads'],
  // not weapons: on a wall, and running along one
  climb: ['jump', 'Leap up the wall'],
  wallrun: ['jump', 'Kick off the wall'],
  // and the moves nobody finds alone: high up, running, at a wall, in water. The last two are for who got no tips
  slam: ['slide', 'Slam down'],
  slide: ['slide', 'Slide'],
  wall: ['fwd', 'Climb any wall'],
  dive: ['slide', 'Dive'],
  fly: ['jump', 'Hold to fly'],
  flingoff: ['fling', 'Fling off walls'],
  // streak items, and what stands about a map
  piano: ['fire', 'Drops a piano there'],
  blackhole: ['fire', 'Throw it, sucks everyone in'],
  nuke: ['fire', 'Flattens the whole map'],
  bigboy: ['fire', 'Bombs that drop bombs'],
  airstrike: ['fire', 'Planes bomb that spot'],
  meteor: ['fire', 'Rocks rain down there'],
  tornado: ['fire', 'Send a twister out'],
  ghosttrain: ['fire', 'A train runs through'],
  giant: ['fire', 'Grow huge and smash'],
  mechdrop: ['fire', 'Drops a mech to ride'],
  pbarrel: ['fire', 'Barrel: shoot it, boom'],
  pgas: ['fire', 'Gas can: shoot, it flies'],
  ppump: ['fire', 'Pump: shoot till it blows'],
  pvend: ['fire', 'Vending: shoot 3 times'],
  ptire: ['', 'Tires: blast them loose'],
  orbital: ['fire', 'Hold, sweep, let go'],
  stopsign: ['', 'Hold it up, blocks rockets'],
  bed: ['fire', 'Misses make trampolines'],
  peel: ['fire', 'Leave it underfoot'],
  lift: ['fire', 'Sends them up'],
};
// lines a mode says one time only, at the moment they matter
HINTS.zgoal = HINTS.zammo = ['', ''];
// keys of a ride or a mode, shown once (src/ui.ts, js/variants), and power ups explained once (src/powerups.ts)
for (const k of [
  'ride_buggy',
  'ride_tank',
  'ride_mech',
  'ride_boat',
  'ride_chopper',
  'kart_drift',
  'kart_gas',
  'kart_boost',
  'kart_rocket',
  'kart_blast',
  'kart_peel',
  'props_hide',
  'props_hunt',
  'streak_key',
  ...['speed', 'jump', 'shield', 'rage', 'fuel', 'ghost', 'heal'].map((k) => 'pow_' + k),
]) {
  HINTS[k] = ['', ''];
}
// and one for each later kind of zombie, said the first time one is met (src/zombies/hud.ts)
for (const k in KINDS) {
  if (KINDS[k].hint) {
    HINTS['z_' + k] = ['', ''];
  }
}
// the keys of a ride are shown three times (upTo): all three must be kept by cleanSave
for (const k of ['buggy', 'tank', 'mech', 'boat', 'chopper']) {
  HINTS[`ride_${k}_1`] = HINTS[`ride_${k}_2`] = ['', ''];
}
// for the tips and touch buttons: how often each was let go, and what was learnt
for (const k of ['move', 'look', 'fly', 'zoom', 'fling', 'fire', 'reload', 'swap', 'score', 'chat', 'emote']) {
  HINTS['t_' + k] = HINTS['t_' + k + '_1'] = HINTS['t_' + k + '_2'] = ['', ''];
}
for (const k of ['move', 'fire', 'jump', 'slide', 'fling', 'alt', 'swap', 'score']) {
  HINTS['b_' + k] = ['', ''];
}
export const seen = (k) => !!G.save.data.hints?.includes(k);
export function learn(k) {
  if (!seen(k)) {
    (G.save.data.hints ||= []).push(k);
    G.save.write();
  }
}
/** Seconds a line must be up before it counts as read. */
const READ = 1.5;
// said and not yet read: key → seconds still to go
const pending = new Map<string, number>();
export function once(k) {
  // a finger has no keys to read: the lines of a ride wait for one who has
  if (seen(k) || pending.has(k) || (G.input?.touch && k.startsWith('ride_'))) {
    return false;
  }
  pending.set(k, READ);
  return true;
}
/** True for the first n calls with this key, ever. */
export function upTo(k, n) {
  for (let i = 0; i < n; i++) {
    if (once(i ? k + '_' + i : k)) {
      return true;
    }
  }
  return false;
}
let last = 0;
// the time since the last frame, never more than one slow frame: a stall is not reading
function step() {
  const now = performance.now(),
    dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  return dt;
}
function read(dt) {
  if (G.screen || G.phase != 'play') {
    return;
  }
  for (const [k, left] of pending) {
    if (left > dt) {
      pending.set(k, left - dt);
    } else {
      pending.delete(k);
      learn(k);
    }
  }
}
const TIME = 4200,
  GAP = 5000;
let box = null,
  until = 0,
  shown = '',
  rest = 0;
export function reset() {
  pending.clear();
  lesson = '';
  until = 0;
  shown = '';
  rest = 0;
  if (box) {
    box.hidden = true;
  }
}
// moves teach themselves, once each. Everything else is about the weapon held
const LESSONS = [
  'climb',
  'wallrun',
  'slam',
  'slide',
  'wall',
  'dive',
  'fly',
  'flingoff',
  'pbarrel',
  'pgas',
  'ppump',
  'pvend',
  'ptire',
];
const high = (me) => me.p.y - (G.world?.ground?.(me.p.x, me.p.z, me.p.y + 0.3) ?? 0) > 3.5;
// one of them still whole, a few steps away
const prop = (me, k) =>
  G.variants?.id != 'props' &&
  (G.props?.list || []).some(
    (q) => q.k == k && !q.s && Math.hypot(q.x - me.p.x, q.z - me.p.z) < 8 && Math.abs(q.y - me.p.y) < 4,
  );
const FITS = {
  ...Object.fromEntries(['barrel', 'gas', 'pump', 'vend', 'tire'].map((k) => ['p' + k, (me) => prop(me, k)])),
  climb: (me) => me.move == 'climb' && !G.player.onRun,
  wallrun: (me) => me.move == 'climb' && G.player.onRun,
  slam: (me) => (me.move == 'air' || me.move == 'jet') && high(me),
  slide: (me) => me.move == 'ground' && Math.hypot(me.v.x, me.v.z) > 9,
  // not at a shut gate of Zombies: nobody climbs over that one
  wall: (me) =>
    G.player.atWall &&
    me.move != 'climb' &&
    !G.world.map?.shut?.(me.p.x - Math.sin(me.yaw) * 2, me.p.z - Math.cos(me.yaw) * 2),
  dive: (me) => me.move == 'swim',
  // a mouse and keys get these from the first match tips (src/ui.ts)
  fly: (me) => (G.input?.touch || G.input?.pad) && me.move == 'ground',
  flingoff: () => (G.input?.touch || G.input?.pad) && G.player.atWall,
};
function subject(me) {
  return LESSONS.find((k) => !seen(k) && FITS[k](me)) || me.w;
}
// the key or pad button (src/keys.ts), for a finger the picture on its round button
export function button(a, cap) {
  const I = G.input;
  if (!a) {
    return '';
  }
  if (I.touch) {
    const i = touchIcon(a == 'zoom' ? 'alt' : a);
    return i ? `<kbd class="m">${i}</kbd>` : '';
  }
  const k = I.keyOf(a);
  return k ? cap(k) : '';
}
// from the HUD, every frame. low = the column the other short messages stand in, busy = one of them is there
export function frame(low, me, busy, cap) {
  const dt = step(),
    now = performance.now(),
    on = !!box && !box.hidden;
  read(dt);
  if (on && busy) {
    // its time stands still while something else has the screen
    until += dt * 1000;
  } else if (on && lesson && !G.screen) {
    toRead -= dt;
    if (toRead <= 0) {
      learn(lesson);
      lesson = '';
    }
  }
  // what is up stays its whole time, a lesson also after the wall
  const key = lessonFor(me, now, on);
  if (on && (now > until || key != shown || downed(me))) {
    box.hidden = true;
    until = 0;
    rest = now + GAP;
  }
  const h = key && key !== shown && Object.hasOwn(HINTS, key) ? HINTS[key] : null;
  // a prompt or a toast goes first, the lesson keeps out of its way
  if (box) {
    box.classList.toggle('wait', busy);
  }
  if (!h || busy || now < until || (now < rest && LESSONS.includes(key))) {
    if (!h) {
      shown = key;
    }
    return;
  }
  // the monster of Horror has its own tiles
  if (seen(key) || G.horror?.on) {
    shown = key;
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'cfh';
    low.prepend(box);
  }
  shown = key;
  until = now + TIME;
  box.innerHTML = button(h[0], cap) + '<b></b>';
  box.lastChild.textContent = h[1];
  box.hidden = false;
  lesson = key;
  toRead = READ;
}
let lesson = '',
  toRead = 0;

// the weapon the line is about: the one whose lesson still runs, else whatever is new
function lessonFor(me, now, on) {
  if (!me?.alive) {
    return '';
  }
  const running = on && now <= until && (LESSONS.includes(shown) || shown == me.w);
  return running ? shown : subject(me);
}
