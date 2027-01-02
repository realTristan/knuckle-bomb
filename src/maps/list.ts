// The maps in the order the players see them. src/net/schema.ts only lets these through.
// Every id has a file src/maps/<id>.js. The city comes with the page, the others are fetched when they are needed
export const NAMES = {
  city: 'City',
  sea: 'Splash bay',
  island: 'Villain island',
  space: 'Space station',
  snow: 'Snow base',
  temple: 'Jungle temple',
  forest: 'Whisper Woods',
  stop: 'Last Stop',
  train: 'Runaway train',
  volcano: 'Volcano lab',
  sky: 'Sky islands',
  mall: 'Mega mall',
  park: 'Theme park',
  kitchen: 'Giant kitchen',
  studio: 'Movie studio',
  ship: 'Storm freighter',
  mansion: 'Creaky mansion',
  subway: 'Deep Line',
};
export const MAPS = Object.keys(NAMES);
// Made for the modes Horror and Zombies. A host can pick them for any match, but the random draw of the others leaves them out
export const HORROR = 'forest',
  ZOMBIE = 'stop',
  HORRORS = ['forest', 'mansion'],
  ZOMBIES = ['stop', 'subway'],
  DRAW = MAPS.filter((id) => !HORRORS.includes(id) && !ZOMBIES.includes(id));

// A picture of every map, taken in the game by dev/map.shot.js. No map picked: a dice
const DICE =
  '<svg viewBox="0 0 96 60" aria-hidden="true" stroke="#1c1230" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><rect width="96" height="60" fill="#7c3df0" stroke="none"/><path d="M30 21 48 12 66 21V42L48 52 30 42z" fill="#fff6e6"/><path d="M30 21 48 30 66 21M48 30V52" fill="none"/><g fill="#1c1230" stroke="none"><ellipse cx="48" cy="21" rx="3.4" ry="2"/><circle cx="36" cy="31" r="2.2"/><circle cx="42" cy="42" r="2.2"/><circle cx="54" cy="42" r="2.2"/><circle cx="57" cy="37" r="2.2"/><circle cx="60" cy="31" r="2.2"/></g></svg>';
export const picOf = (id) =>
  NAMES[id] ? `<img src="art/maps/${id}.webp" alt="" width="480" height="300" loading="lazy" draggable="false">` : DICE;
