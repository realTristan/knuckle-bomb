// Entering and leaving photo mode, the posed stand-in of my monke, filter and frame choice.

import type { Show } from '../types/ui.ts';
import { V, skinOf } from '../core.ts';
import { record, downed } from '../status/traits.ts';
import { showMonke } from '../locker.ts';
import { G } from './ctx.ts';
import { PH } from './state.ts';
import { FILTERS, POSES, css } from './tables.ts';
import { at, fwd, held, touches } from './camera.ts';

export let on = false;
export let bare = false;
export let framed = false;
let rig = null;
export let filter = 0;
let third: boolean | null = null; // what me.third was, null when it was not touched
export const S = { p: V(), yaw: 0, pitch: 0, roll: 0, fov: 60 };

export const may = () => !G.online && G.mode != 'menu' && G.phase == 'play';

export function stand(i) {
  PH.E.poses.forEach((b, j) => b.setAttribute('aria-pressed', j == i));
  if (!rig) {
    return;
  }
  const [, how, armed] = POSES[i],
    a = rig.m.anim;
  rig.m.g.visible = !!how;
  if (!how) {
    return;
  }
  a.revive();
  if (rig.gun) {
    rig.gun.visible = !!armed;
  }
  if (rig.second) {
    rig.second.visible = !!armed;
  }
  const state = {
    v: V(0, how.move == 'air' ? 5 : 0, 0),
    yaw: rig.yaw,
    pitch: 0,
    move: how.move || 'ground',
    fire: false,
    gun: armed ? rig.w : null,
    scale: rig.scale,
    steer: 0,
    fx: null,
    play: how.play || (how.emote || how.move ? null : 'rest'),
  };
  if (how.emote) {
    a.emote(how.emote);
  }
  // run the pose on to a good moment, then leave it there
  for (let n = 0; n < (how.emote ? 20 : 45); n++) {
    a.update(1 / 30, state);
  }
}
function makeRig(me) {
  const m = showMonke(me.look) as unknown as Show,
    scale = me.scale || 1;
  m.g.position.copy(me.p);
  m.g.rotation.y = me.yaw + Math.PI;
  m.g.scale.setScalar(scale);
  G.scene.add(m.g);
  const r = { m, w: me.w, yaw: me.yaw, scale, gun: null, second: null };
  if (me.w) {
    const o = (r.gun = G.assets.gun(me.w, skinOf(me.look, me.w)));
    m.anim.hold.add(o);
    if (o.second) {
      r.second = o.second;
      m.anim.hold2.add(o.second);
      o.second.position.set(0, 0, 0);
      o.second.rotation.set(0, 0, 0);
    }
  }
  return r;
}
export function enter() {
  if (on || !may()) {
    return;
  }
  const me = G.self(),
    cam = G.cam;
  on = true;
  bare = false;
  held.clear();
  touches.clear();
  S.p.copy(cam.position);
  S.yaw = cam.rotation.y;
  S.pitch = cam.rotation.x;
  S.roll = 0;
  S.fov = 55;
  if (me?.alive && !G.vehicles?.of?.(me.id)) {
    third = !!me.third;
    // a plain monke gets a stand-in to pose. Anything else is the real thing or the picture lies: down, frozen,
    // burning, crowned, a prop, a Horror role
    const plain = !record(me) && !me.disguised && !G.horror?.on;
    rig = plain ? makeRig(me) : null;
    me.third = !plain;
    // step out in front of my monke and look back at him, from above if he lies there
    const flat = downed(me),
      big = Math.max(1, me.scale || 1),
      back = flat ? 1.4 * big : 0;
    at.copy(me.p);
    at.x += Math.sin(me.yaw) * back;
    at.z += Math.cos(me.yaw) * back;
    at.y += (flat ? 0.4 : 1.5) * big;
    const want = (flat ? 6 : 8) * big,
      from = (up) => G.world.ray?.(at, fwd.set(-Math.sin(me.yaw), up, -Math.cos(me.yaw)).normalize(), want);
    let hit = from(flat ? 1.2 : 0.22);
    // under a low roof: from lower down
    if (flat && hit && hit.t < 4) {
      hit = from(0.4);
    }
    const d = hit ? Math.max(1.5, hit.t - 0.5) : want;
    S.p.copy(at).addScaledVector(fwd, d);
    S.yaw = me.yaw + Math.PI;
    // the buttons fill the lower half: looking below him puts him above them. On a low wide screen they stand at the side
    const side = matchMedia('(orientation:landscape) and (max-height:520px)').matches;
    S.pitch = -Math.asin(fwd.y) - (side ? 0.03 : 0.24);
  }
  PH.box.hidden = false;
  PH.box.classList.remove('ph-bare');
  document.body.classList.add('ph-on');
  PH.E.fov.value = S.fov;
  PH.E.roll.value = 0;
  pick(0);
  stand(0);
  PH.E.poserow.hidden = !rig;
  PH.E.hint.textContent = controlsLine();
  G.setScreen('photo');
}
export function leave() {
  if (!on) {
    return;
  }
  on = false;
  rig?.m.drop();
  rig = null;
  const me = G.self();
  if (me && third !== null) {
    me.third = third;
  }
  third = null;
  G.gl.domElement.style.filter = '';
  PH.box.hidden = true;
  document.body.classList.remove('ph-on');
}
// one step back: first the controls come back, then the pause screen
export function back() {
  G.audio?.ui?.('back');
  if (bare) {
    return hide(false);
  }
  leave();
  G.setScreen('pause');
}
export function hide(v) {
  bare = v;
  PH.box.classList.toggle('ph-bare', v);
}
export function pick(i) {
  filter = i;
  G.gl.domElement.style.filter = css(FILTERS[i][1]);
  PH.E.filters.forEach((b, j) => b.setAttribute('aria-pressed', j == i));
}
export function frameIt(v) {
  framed = v;
  PH.box.classList.toggle('ph-framed', v);
  PH.E.frame.setAttribute('aria-pressed', v);
}

// what the line over the buttons says, by what is in your hands
function controlsLine() {
  if (G.input?.touch) {
    return 'Drag to look, pinch to fly';
  }
  return G.input?.pad ? 'Sticks to fly and look, triggers for height' : 'Drag to look. WASD, Q and E to fly';
}
