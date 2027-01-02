// How a monke goes: the skin on the weapon that knocked it out picks one of these little shows. Only looks and sounds,
// nothing here is known to the rules, so a show may be skipped, cut short or look different on another screen.
// endOf(skin) -> name of its show or null. play(monke, skin, {...}) -> a running show {step(dt), stop()} or null (then the
// classic pop). Per frame: begin(), step() of each show, end(). At most MOST at once, fewer on slow machines.
//   ends/who.ts     which skin has which show     ends/show.ts    what a running show can do
//   ends/shows.ts   the scripts                   ends/props.ts   shared meshes
//   ends/shader.ts  bending and painting bodies   ends/math.ts    numbers and scratch vectors
import { slots, G } from './ends/props.ts';
import { WHO } from './ends/who.ts';
import { MOST, FAR } from './ends/math.ts';
import { Show } from './ends/show.ts';
import { ENDS } from './ends/shows.ts';
export { endOf, light } from './ends/who.ts';
export { uniforms, shade } from './ends/shader.ts';
export { begin, end, stage, init } from './ends/props.ts';

export const running = () => slots.filter((s) => s.busy).length;

// ---------- one show
// a: {g, body, anim, u}, where g holds the body. Uniforms have to be there (fadeable in js/monkes.js)
// o: p feet, yaw, sc size of the monke, top height of its hat, dir {x,z} and force of the blow, colour of the monke. For a preview also
//    cam, fx (the pools of js/fx.js or something like them), play (sound), floor
export function play(a, skin, o) {
  const who = WHO[skin],
    slot = who && slots.find((s) => !s.busy),
    cam = o.cam || G.cam;
  if (!slot || running() >= (G.low ? 2 : MOST) || cam.position.distanceTo(o.p) > FAR) {
    return null;
  }
  return new Show(a, slot, who, o, cam);
}

// for js/audio.js, which plays them as end_hole and so on
export const SOUNDS: Record<string, any> = {};

for (const k in ENDS) {
  SOUNDS['end_' + k] = { sound: ENDS[k].sound, limits: { lim: [0.12, 3], loud: ENDS[k].loud, reach: 22, prio: 2.6 } };
}

export const shows = Object.keys(ENDS);
