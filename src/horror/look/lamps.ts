// Horror, the look: the lamps of the map. They flicker, go out every half minute, tremble near the monster and turn
// red in the last half minute.
import { L, LAMPS, LAMP, ONE, S, sightless, BLIND, ALARM, A, SV, K, Q, C } from './shared.ts';
import * as THREE from 'three';
import { rng, V, clamp } from '../../core.ts';

// ---------- lamps ----------
// The ones of the map, or a few old lanterns where the crates of a normal match come down
export function findLamps() {
  const W = L.G.world,
    own = W.map?.lamps;
  L.posts.count = 0;
  if (own?.length) {
    L.lamps = own
      .slice(0, LAMPS)
      .map((p, i) => ({ p, c: p.c ? new THREE.Color(p.c) : LAMP, r: p.r || 5, fire: p.k == 'fire', i }));
  } else {
    const r = rng(11),
      l = [];
    for (const s of [...(W.crates || []), ...(W.spawns || [])]
      .map((s) => [r(), s])
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1])) {
      const y = W.ground(s.x, s.z, s.y + 1);
      if (l.length < 9 && !W.hazard(s.x, y, s.z) && !(W.map.deep > y) && l.every((q) => q.distanceTo(s) > 13)) {
        l.push(V(s.x + 1.2, y, s.z));
      }
    }
    for (const p of l) {
      L.posts.put(p, ONE, 1);
    }
    L.lamps = l.map((p, i) => ({ p: V(p.x, p.y + 3.34, p.z), c: LAMP, r: 5, fire: false, i }));
  }
  L.posts.done();
  for (const l of L.lamps) {
    l.y = W.ground(l.p.x, l.p.z, l.p.y) + 0.07;
  }
}
// how bright a lamp stays with the monster e metres away
function shyness(e, t, i) {
  if (e < 7.5) {
    return 0;
  }
  return e < 15 && Math.sin(t * 41 + i) + Math.sin(t * 17) > 0.2 ? 0.25 : 1;
}
// Every frame.
export function drawLamps(raw) {
  const c = L.G.cam.position,
    far = L.G.scene.fog.far;
  // every half minute all of them go out for a few seconds
  const gone = S().phase == 'hunt' && (L.G.time + 9) % 32 < 3.6;
  if (gone && !L.out) {
    L.G.audio?.play?.('horror_dark', { own: true, vol: 0.5 });
  }
  L.out = gone;
  L.gloom += ((gone ? 1 : 0) - L.gloom) * Math.min(1, raw * 3);
  const m = S().phase != 'wait' && L.G.players.get(S().monster);
  const none = sightless();
  for (const l of L.lamps) {
    const d = l.p.distanceTo(c);
    if (d > far + 12 || (none && d > BLIND + 3)) {
      continue;
    }
    const seen = clamp(1.25 - d / (far + 12), 0, 1),
      bad = l.i % 4 == 1 && Math.sin(L.t * 31) + Math.sin(L.t * 7.3 + l.i) > 1.1 ? 0.15 : 1; // every fourth lamp is broken
    // the light does not like the monster: it trembles, and dies when it stands below
    const e = m ? m.p.distanceTo(l.p) : 99,
      shy = shyness(e, L.t, l.i);
    // in the last half minute every lamp turns to a red alarm
    const panic = S().panic,
      c2 = panic ? ALARM : l.c,
      alarm = panic ? 0.45 + 0.55 * Math.max(0, Math.sin(L.t * 7)) : 1;
    const lit = gone && !panic ? 0 : bad * shy * alarm * (0.93 + Math.sin(L.t * 9 + l.i) * 0.05);
    const k = (l.fire ? 0.85 + Math.sin(L.t * 11) * 0.1 + Math.sin(L.t * 17) * 0.07 : lit) * seen;
    if (k < 0.02) {
      continue;
    }
    L.glows.put(l.p, c2, l.fire ? 7 : 3.4, k * 0.8);
    const r = l.fire ? 9 : l.r,
      h = l.p.y - l.y;
    L.pools.put(A.set(l.p.x, l.y, l.p.z), ONE, SV.set(r, 1, r), K.copy(c2).multiplyScalar(k * 0.42));
    if (!l.fire && h > 1.2) {
      L.cones.put(
        l.p,
        Q.setFromUnitVectors(C.set(0, 0, -1), A.set(0, -1, 0)),
        SV.set(r * 0.55, r * 0.55, h),
        K.copy(c2).multiplyScalar(k * 0.13),
      );
    }
  }
}
