// My own monke in first person: how it moves (walk, slide, jump, jetpack, climb, wall run, swim, fling, slam) and where the
// camera is. This file is only the front door, the code is in player/:
//   tuning   the movement numbers and the flat stand-in world
//   state    what is shared between the files, and everything that is cleared on spawn
//   setup    init: G.player and the events this part listens to
//   update   one frame: who has the camera, who may move, then fixed steps and the camera
//   step     one physics step; ground, air, walls, water, fling, slam do the ways of moving
//   bodies   monkes, vehicles and heads as things that push and bounce
//   life     spawn, teleport, hits that throw me around
//   camera, deadcam, effects
// Who calls it: main.ts calls init once, reset at every match start and update every frame. bots/body.ts borrows the numbers
// (T), apart() and the slam helpers: a bot's body is a copy of this one, so a change of movement belongs in BOTH places.
export { T } from './player/tuning.ts';
export { apart } from './player/bodies.ts';
export { init } from './player/setup.ts';
export { reset } from './player/life.ts';
export { update, frozen, jetTime, zoomOf } from './player/update.ts';
export { moveName } from './player/step.ts';
export { slamWall, slamCars } from './player/slam.ts';
