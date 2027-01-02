// Buggy, tank, helicopter, boat and the mech (a streak item). This file is only the front door, the code is in vehicles/.
//
// Who decides what, and this is the thing to know before fixing anything here:
//   the client that owns the DRIVER moves the vehicle and reports it twelve times a second (k 's'),
//   the HOST moves empty ones and alone decides who gets in, when one blows up and when it comes back.
// Everything travels in the one event 'veh' (VehMsg in types/body.ts), k: ask exit own s hurt hp die smash gun horn, or a
// kind name (this vehicle now stands here, brand new). The handlers are in vehicles/messages.ts.
// Somebody who joins late gets snapshot() / restore().
//
// The files:
//   kinds      numbers per kind        state      the list of vehicles and what is shared
//   setup      init: G.vehicles, reset: place them for a map
//   build      models, new and removed ones       riding     getting in and out
//   damage     hurt and blowing up     messages   the 'veh' event, snapshot
//   frame      one frame, who moves what, what is heard
//   wheels, walls, boat, chopper, mech            how each kind moves
//   unstick    stuck, bumping, running people over
//   guns       mounted guns, shells, bombs, missiles
//   looks, mechlook                               what is seen
//   camera     the chase camera
// No vehicles in menu, duel and horror.
export { KINDS } from './vehicles/kinds.ts';
export { init, reset } from './vehicles/setup.ts';
export { update } from './vehicles/frame.ts';
