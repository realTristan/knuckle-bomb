// Computer monkes and practice dummies. This file is only the front door, the code is in bots/.
// Only the HOST runs them (a bot's owner is the host); everybody else sees them like any other player. If the host leaves,
// the new host takes them over, so every client must be able to build the map of places (bots/nav.ts).
// G.bots = BotsApi in types/body.ts.
//
// The files:
//   table     names, difficulty levels, weapon tips      state     shared memory of all bots
//   roster    adding and removing bots and dummies       brain     one bot's memory, reset at every spawn
//   sight     seeing and choosing a foe                  arms      which weapon, streak items
//   goals     where to go                                duel      cover and peeking, one against one
//   path      following the map of places                zombie    co-op against zombies
//   think     ten times a second: foe, goal, unstick     move      steering each frame
//   shoot     aiming and firing                          drive     in a vehicle
//   manager   init, reset, update
//   body      the physics body (a copy of player/)       nav       places and paths
// Horror borrows some of this, see horror/bots.ts.
export { CAST, LEVEL, level } from './bots/table.ts';
export { init, reset, update } from './bots/manager.ts';
