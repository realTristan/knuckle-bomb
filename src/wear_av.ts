// What moves on the outfits of tools/wear_av.js (places 35 to 73 in FITS, not 47 to 58, those are furs), and what cannot
// be baked: the glass of the snow globe, the dome over patient zero, the beekeeper's net. wear.ts calls dressAv once when
// a body is built and then AV[fit] every frame. Same arguments as the moves in wear.ts.
// The parts, in wear_av/: common.ts shared motions, street.ts 35 to 46, prestige.ts 59 to 70, glass.ts see-through parts.
// Careful: a bone named here must exist in the mesh of that outfit (bones in tools/wear_av.js), or the frame throws.
import { SHUT, gore } from './wear_av/common.ts';
import { STREET } from './wear_av/street.ts';
import { PRESTIGE } from './wear_av/prestige.ts';
import { dome, veil, globe } from './wear_av/glass.ts';

export const AV = { ...STREET, ...PRESTIGE };
// runs when a body is built, before anything moves: pictures show it like this
export function dressAv(rig, fit) {
  // the poison tank takes the place of the jetpack, nozzles and all
  if (fit == 59 && rig.jet) {
    rig.jet.visible = false;
  }
  // so do the drip stand and the cleaver, and the flight recorder of Crash test
  if ((fit == 69 || fit == 70 || fit == 73) && rig.jet) {
    rig.jet.visible = false;
  }
  rig.bones.lid?.scale.setScalar(SHUT);
  if (fit == 70) {
    gore(rig.bones);
  }
  if (fit == 69) {
    const o = dome();
    o.position.set(0, 1.22, 0.04);
    o.renderOrder = 4;
    rig.bones.head.add(o);
  }
  if (fit == 40) {
    const o = veil().clone();
    o.position.set(0, 0.56, 0.08);
    o.renderOrder = 4;
    rig.bones.head.add(o);
  }
  if (fit != 44) {
    return;
  }
  const o = globe().clone();
  o.position.set(0, 0.7, 0.1);
  o.renderOrder = 4;
  rig.bones.head.add(o);
}
