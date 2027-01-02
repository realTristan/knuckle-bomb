// The bot's body: the same body the player has (player/), driven by a few wishes instead of keys. bots/manager.ts calls
// move() every frame for every bot and dummy the host runs; dev/check.maps.js drives it to test maps. Code in body/.
// Careful: this is a second copy of the player's movement. A change in player/ (ground, air, walls, water) must be made
// here as well, or bots move differently from people.
export { makeBody, clean } from './body/state.ts';
export { move } from './body/step.ts';
export { fling } from './body/fling.ts';
