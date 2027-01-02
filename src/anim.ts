// Procedural monke animator, no recorded animations. Used by the match (monkes), the locker, the podium, the home page.
//
//   const body=G.assets.body(char,fit), anim=makeAnim(body);
//   parent.add(body);                 // parent holds position, yaw and player scale. anim owns body position, rotation and scale
//   anim.hold.add(gun);               // the gun rides in anim.hold, anim.gun='minigun' picks the grip
//   anim.hold2.add(other);            // the left one of a pair
//   anim.update(dt,state);            // every frame
//
// state (reuse one object, every field is optional): v velocity Vector3, yaw, pitch, fire bool, gun key or null, scale,
//   move 'ground'|'air'|'slide'|'climb'|'jet'|'slam'|'ride'|'swim', steer -1..1,
//   beat 0..1 phase of the music, dances lock to it,
//   dance a name from DANCES, or one is picked,
//   fx null|'stun'|'ice'|'bubble'|'dance'   play null|'victory'|'sad'|'rest' (rest = idle with the gun lowered)
// one shots: hit(x,z,power,head) direction of the blow in the world, recoil(side), reload(sec), toss(), fling(point,parent),
//   emote(name), spawn(), die(), revive(), pop(power) squash kick
// reads: step -1|0|1 the foot that landed this frame, dying 0..1
//
// The parts, in anim/:  poses.ts the tables of poses, channels and timing;  moving.ts and playing.ts the poses
// themselves;  holds.ts how each gun is held;  ik.ts arms and legs;  animator.ts blends it all.
// A new weapon needs nothing here unless it is held differently (guns/*: hold). A new dance: extras/dances.ts, or a pose
// in playing.ts plus its length in EM_T.
import { EMOTES, SILLY, DANCES } from './anim/poses.ts';
import { HOLDS, setGrips } from './anim/holds.ts';
import { makeAnim } from './anim/animator.ts';

export { EMOTES, SILLY, DANCES, HOLDS, setGrips, makeAnim };
