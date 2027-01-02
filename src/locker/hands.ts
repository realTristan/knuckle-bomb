// Grabbing, spinning, poking and throwing the monke and the gun with the mouse or a finger. Read things.ts first.
// A gentle drag spins, a hard yank picks it up, letting go throws it. motion.ts does the flying.
//
// Careful: a drag must end even when the window loses focus (blur), or the thing stays stuck to the cursor.
import * as THREE from 'three';
import { G, V, clamp, rr, pick } from '../core.ts';
import { ST, view, rect, play, act, clampV, type Thing } from './things.ts';

const UP = V(0, 1, 0),
  FW = V(0, 0, 1);
const ray = new THREE.Raycaster(),
  ndc = new THREE.Vector2(),
  plane = new THREE.Plane(),
  hit = V(),
  ball = new THREE.Sphere();

function aim(e: PointerEvent) {
  ndc.set((e.clientX / G.W) * 2 - 1, 1 - (e.clientY / G.H) * 2);
  ray.setFromCamera(ndc, ST.cam);
  return ray.ray;
}
// the nearest thing under the cursor: three balls along the body, or along the barrel
function under(e: PointerEvent): Thing | null {
  const r = aim(e);
  let best = null,
    bd = 1e9;
  for (const o of [ST.M, ST.N]) {
    if (o.mode == 'back') {
      continue;
    }
    for (let i = -1; i < 2; i++) {
      ball.center
        .copy(o.big ? UP : FW)
        .applyQuaternion(o.turn.quaternion)
        .multiplyScalar(i * (o.big ? 0.85 : 1.05))
        .add(o.p);
      ball.radius = o.big ? 1.05 : 0.75;
      if (r.intersectSphere(ball, hit)) {
        const d = hit.distanceTo(r.origin);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
    }
  }
  return best;
}
// where the cursor is on the plane the things move in
function toPlane(e: PointerEvent, out: THREE.Vector3) {
  aim(e);
  plane.setComponents(0, 0, 1, -0.9);
  if (!ray.ray.intersectPlane(plane, out)) {
    out.copy(ST.M.p);
  }
  out.x = clamp(out.x, -view.hw, view.hw);
  return out;
}
export function down(e: PointerEvent) {
  if (e.button > 0 || ST.grab) {
    return;
  }
  const o = under(e);
  if (!o) {
    return;
  }
  ST.el.setPointerCapture?.(e.pointerId);
  ST.grab = {
    o,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    x0: e.clientX,
    y0: e.clientY,
    t0: performance.now(),
    at: V(),
    lt: performance.now(),
    // how big the thing is on the screen, in pixels
    px: (o.r * rect.h) / (view.hh * 2),
  };
  o.yawV = 0;
  o.idle = 0;
  ST.el.classList.add('grab');
  if (o.mode == 'fly') {
    lift(o, e);
  }
}
function lift(o: Thing, e: PointerEvent) {
  o.mode = 'held';
  toPlane(e, ST.grab.at);
  if (o.big) {
    act('flail', 99);
    play('yell', { own: 1, vol: 0.7 });
  } else {
    play('fling', { own: 1, vol: 0.6 });
  }
  o.ayv += 4;
}
export function move(e: PointerEvent) {
  const grab = ST.grab;
  if (!grab) {
    ST.el.classList.toggle('over', e.pointerType == 'mouse' && !!under(e));
    return;
  }
  if (e.pointerId != grab.id) {
    return;
  }
  const o: Thing = grab.o,
    now = performance.now(),
    dt = Math.max(1, now - grab.lt);
  const dx = e.clientX - grab.x,
    dy = e.clientY - grab.y,
    speed = Math.hypot(dx, dy) / dt;
  grab.x = e.clientX;
  grab.y = e.clientY;
  grab.lt = now;
  if (o.mode == 'held') {
    toPlane(e, grab.at);
    return;
  }
  if (o.mode != 'rest') {
    return;
  }
  const tx = Math.abs(e.clientX - grab.x0),
    ty = Math.abs(e.clientY - grab.y0);
  // gentle drag spins. A hard yank, or pulling well past the edge, picks it up
  if ((speed > 2.2 && tx + ty > 50) || ty > grab.px * 1.1 || tx > grab.px * 2.4) {
    lift(o, e);
    return;
  }
  o.yaw += dx * 0.011;
  o.yawV = ((dx * 0.011) / dt) * 1000;
  if (!o.big) {
    o.pitch = clamp(o.pitch + dy * 0.006, -0.9, 0.9);
  }
}
export function up(e: any) {
  const grab = ST.grab;
  if (!grab || e.pointerId != grab.id) {
    return;
  }
  const o: Thing = grab.o,
    now = performance.now();
  const small = Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 9 && now - grab.t0 < 350;
  if (o.mode == 'held') {
    // it was held still before letting go
    if (now - grab.lt > 90) {
      o.v.multiplyScalar(0.4);
    }
    fling(o, clampV(o.v.multiplyScalar(1.15), 20));
  } else if (small && e.type == 'pointerup') {
    poke(o);
  } else if (now - grab.lt > 90) {
    o.yawV = 0;
  }
  ST.grab = null;
  ST.el.classList.remove('grab');
}
/** Let go of whatever is held, for a window that lost focus. */
export function drop() {
  const grab = ST.grab;
  if (grab) {
    up({ type: 'blur', pointerId: grab.id, clientX: grab.x, clientY: grab.y });
  }
}
/** Throw a thing with velocity v. */
export function fling(o: Thing, v: THREE.Vector3) {
  o.mode = 'fly';
  o.v.copy(v);
  o.t = 0;
  o.still = 0;
  o.bounces = 0;
  o.w.set(rr(-2, 2), -v.x * 0.25 + rr(-1, 1), -v.x * 0.5);
  const s = v.length();
  if (o.big) {
    act('flail', 99);
    if (s > 6) {
      play('yell', { own: 1, pitch: rr(0.9, 1.3) });
    }
  }
  if (s > 3) {
    play('fling', { own: 1 });
  }
}
function poke(o: Thing) {
  o.ayv -= 9;
  o.idle = 0;
  play(o.big ? pick(['bubble', 'yell', 'pop']) : 'hit', { own: 1, vol: 0.6, pitch: rr(1, 1.4) });
  if (o.big) {
    ST.M.show.anim?.emote(pick(['laugh', 'wave', 'flex', 'flip', 'clap']));
    ST.M.actT = 0;
  } else {
    o.yawV += rr(-5, 5);
  }
}
