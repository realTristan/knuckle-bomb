// A hider's side: holding on to where a shot lands, keeping still, and paying for a wrong shot.
import { G } from '../../core.ts';
import { X, B, C, hooked, setHooked, S, spin } from './state.ts';
import { onShot, onBoom } from './shots.ts';

// from behind, so you see what you are
function pull(cam) {
  const me = G.self();
  if (!X || !me?.disguised || !me.alive || G.photo?.on) {
    return;
  }
  B.set(0, 0, 1).applyQuaternion(cam.quaternion);
  C.set(me.p.x, me.p.y + 2.2, me.p.z);
  const room = () => {
    const hit = G.world.ray(C, B, 6.4);
    return hit ? Math.max(0.4, hit.t - 0.4) : 6;
  };
  let far = room();
  // the back against a wall: first swing round to a side, so the picture is not all wall
  if (far < 2.5) {
    const at = B.clone();
    for (const a of [0.7, -0.7, 1.4, -1.4]) {
      B.set(at.x * Math.cos(a) + at.z * Math.sin(a), at.y, at.z * Math.cos(a) - at.x * Math.sin(a));
      if (room() >= 3.5) {
        cam.position.copy(C).addScaledVector(B, room());
        cam.position.y = Math.max(0.5, cam.position.y);
        cam.lookAt(C);
        return;
      }
    }
    B.copy(at);
    // boxed in: look down from above instead of from inside the thing
    const flat = Math.hypot(B.x, B.z) || 1,
      near = far,
      x = B.x / flat,
      z = B.z / flat;
    C.y -= 1;
    for (const up of [1.2, 2.5, 6]) {
      B.set(x, up, z).normalize();
      far = room();
      if (far >= 2.5) {
        break;
      }
    }
    if (far > near) {
      cam.position.copy(C).addScaledVector(B, far);
      cam.lookAt(C);
      return;
    }
  }
  cam.position.copy(C).addScaledVector(B, far);
  cam.position.y = Math.max(0.5, cam.position.y);
}
// Listens to shots and blasts, once per page
export function hook() {
  if (hooked) {
    return;
  }
  setHooked(true);
  const hidden = G.powers?.hidden;
  if (hidden) {
    G.powers.hidden = (p) => !!p?.disguised || hidden(p);
  }
  const camera = G.fx?.camera;
  if (camera) {
    G.fx.camera = (cam) => {
      pull(cam);
      camera.call(G.fx, cam);
    };
  }
  G.on('shot', onShot);
  G.on('boom', onBoom);
}

// ---------- shooting the wrong thing ----------
// the hunter's own page takes the health, the host tells everybody about the bang
export function pay(p, q, n) {
  if (G.time - (S.hurt.get(p.id) ?? -9) < 0.4) {
    return;
  }
  S.hurt.set(p.id, G.time);
  X.ask('poops', { a: p.id, k: q.k, p: spin([q.x, q.y, q.z]) });
  p.safe = 0;
  G.rules.hit(p, n, { by: p.id, w: 'spike' });
}
