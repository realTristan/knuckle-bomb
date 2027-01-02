// Horror, the look: turning the scene into night (night, prepare) and back into day for every other mode (day).
// Careful: anything night() changes on the shared scene or world must be undone in day().
import { sightless, BLIND, L, S, calm, BOLT, DEEP, K, BLOOD, A, NIGHT } from './shared.ts';
import { rr, V } from '../../core.ts';
import { U } from '../../world/build.ts';
import * as THREE from 'three';
import { findLamps } from './lamps.ts';
import { undress } from './monster.ts';
import { TORCH } from '../../toon.ts';

// ---------- night ----------
// what the weather does to it: how far one sees, and a colour in the fog
const AIR = {
  day: [1],
  night: [0.88],
  rain: [0.9, '#101c2e', 0.4],
  sand: [0.8, '#2c1d10', 0.6],
  fog: [0.68, '#1c2432', 0.6],
};
// how far one can see. The monster and ghosts see farther than runners
function fogFar(under, N, r, air) {
  if (under) {
    return 24;
  }
  if (sightless()) {
    return BLIND;
  }
  const far = { monster: 1.45, ghost: 1.4 }[r] || 1;
  const thick = r == 'monster' || r == 'ghost' ? (1 + air[0]) / 2 : air[0];
  return N.fog[1] * far * (1 - L.gloom * 0.18) * thick;
}

// Every frame: fog, sky and moon.
export function night(raw) {
  const W = L.G.world,
    env = W.env,
    f = L.G.scene.fog,
    r = S().phase == 'wait' ? '' : L.G.horror.role(L.G.me),
    under = W.map.deep && L.G.cam.position.y < W.map.deep;
  // now and then the sky lights up, and a moment later one hears it
  if ((L.boltT -= raw) < 0) {
    L.boltT = rr(19, 42);
    L.bolt = 1;
    setTimeout(
      () => {
        if (L.dark) {
          L.G.audio?.play?.('horror_thunder', { own: true, vol: rr(0.4, 0.9) });
        }
      },
      rr(500, 1800),
    );
  }
  L.bolt = Math.max(0, L.bolt - raw * 1.9);
  const b = (calm.matches ? 0.25 : 1) * L.bolt * (L.bolt > 0.72 || L.bolt < 0.5 ? 1 : 0.2);
  const sky = L.G.weather?.now || 'day',
    air = AIR[sky] || AIR.day;
  if (sky == 'rain') {
    L.boltT -= raw;
  } // twice the lightning in the rain
  U.top.value.copy(L.N.top).lerp(BOLT, b * 0.5);
  U.low.value.copy(under ? DEEP : L.N.low).lerp(BOLT, b * 0.3);
  if (air[1] && !under) {
    U.low.value.lerp(K.set(air[1]), air[2]);
  }
  if (S().panic && S().phase == 'hunt' && !calm.matches) {
    U.low.value.lerp(BLOOD, Math.max(0, Math.sin(L.t * 7)) * 0.6);
  }
  f.color.copy(U.low.value);
  f.near = under ? -4 : L.N.fog[0];
  f.far = fogFar(under, L.N, r, air);
  env.sun.color.copy(L.N.sun);
  env.sun.intensity = L.N.power * (sky == 'day' ? 1 : 0.7) + b * 2.2;
  env.hemi.color.copy(L.N.up);
  env.hemi.groundColor.copy(L.N.down);
  env.hemi.intensity = L.N.hemi * (r == 'monster' || r == 'ghost' ? 3 : 1) + b * 0.9;
  U.dark.value = 1;
  env.clouds.visible = false;
  // under water the sky belongs to the water (src/world/water.ts)
  env.sky.material.uniforms.a = U.top;
  env.sky.material.uniforms.b = U.low;
  // what the fog hides need not be drawn. A map with a moon of its own hangs it further out
  const far = L.N.own ? 420 : f.far + 8;
  if (Math.abs(L.G.cam.far - far) > 0.5) {
    L.G.cam.far = far;
    L.G.cam.updateProjectionMatrix();
  }
  L.moon.visible = !L.N.own;
  if (!L.N.own) {
    L.moon.position.copy(L.G.cam.position).addScaledVector(L.N.moon, 30);
    L.moon.lookAt(L.G.cam.position);
    L.glows.put(A.copy(L.G.cam.position).addScaledVector(L.N.moon, f.far + 4), K.set('#8fa8ff'), 24, 0.3);
  }
}
// At the start of a Horror match: lamps, sky.
export function prepare() {
  const q = L.G.world.map?.night,
    own = q?.top,
    n = { ...NIGHT, ...(own ? q : {}) },
    c = (x) => new THREE.Color(x);
  L.N = {
    own: !!own,
    top: c(n.top),
    low: c(n.low),
    fog: n.fog,
    sun: c(n.sun[0]),
    power: n.sun[1],
    up: c(n.hemi[0]),
    down: c(n.hemi[1]),
    hemi: n.hemi[2],
    moon: V(...n.moon).normalize(),
  };
  // the map made for this is the darkest, whatever it asks for
  if (own) {
    L.N.fog = [1, Math.min(14, n.fog[1])];
    L.N.power *= 0.22;
    L.N.hemi *= 0.26;
    L.N.top.multiplyScalar(0.35);
    L.N.low.multiplyScalar(0.2);
  }
  findLamps();
}
// Give the scene back to the other modes.
export function day() {
  if (!L.dark) {
    return;
  }
  L.dark = false;
  L.root.visible = false;
  if (L.hand) {
    L.hand.visible = false;
  }
  undress();
  TORCH.value = U.dark.value = 0;
  if (L.claws) {
    L.claws.visible = false;
  }
  L.G.world.day();
  L.G.world.env.clouds.visible = !L.G.world.map.stars && !L.G.world.map.night;
  L.G.cam.far = 420;
  L.G.cam.updateProjectionMatrix();
}
