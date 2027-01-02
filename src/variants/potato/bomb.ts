// The bomb over the holder's head, the arrow, the words, and who it could go to. The model is kept for the whole page.
import * as THREE from 'three';
import { thing } from '../../world/build.ts';
import { PAL, tallOf, clamp } from '../../core.ts';
import { G, kit, setKit, S, P, live, sign, pulse, setPulse, hot, out } from './state.ts';

// ---------- the bomb on the head and the mark over it ----------
// kept for the whole page, so the room's clearing away leaves them alone
// the banner when the bomb lands on somebody
export function bombTitle(last, p) {
  if (last) {
    return 'Last bomb';
  }
  return p.id == G.me ? 'You have it' : 'Hot potato';
}
// what the box on top says about whoever holds it
export function carrierText(p, idle) {
  if (!p) {
    return idle;
  }
  return p.id == G.me ? 'Shoot or bump to pass' : p.name + ' has it';
}
// The bomb and arrow models, once per page
export function make() {
  if (kit) {
    return kit;
  }
  // sculpted, see tools/things/modes.js. over: the mark, drawn in front of everything so it shows through walls
  const group = (name, tint, over?) => {
    const g = new THREE.Group(),
      m = thing(name, tint);
    m.traverse((q: THREE.Mesh) => {
      q.userData.shared = true;
      if (over) {
        q.renderOrder = 10;
        q.castShadow = false;
        q.onBeforeRender = (r) => r.getContext().depthRange(0, 0.02);
        q.onAfterRender = (r) => r.getContext().depthRange(0, 1);
      }
    });
    g.add(m);
    return g;
  };
  const b = group('modes_potato', ''),
    spark = thing('modes_star');
  spark.traverse((q) => {
    q.userData.shared = true;
  });
  spark.position.set(0.57, 0.72, 0);
  b.add(spark);
  return setKit({ bomb: b, spark, mark: group('modes_arrow', PAL.pink, true) });
}
// Puts them on the holder each frame
export function place(dt) {
  // in the play of the match it ticks over whoever had it then
  const replay = G.replay?.on,
    K = kit,
    p = replay ? G.replay.cast().find((s) => s.p.bomb && s.m.g.visible)?.p : S.holder && P(S.holder),
    show = !!p && p.alive && (replay || live());
  const own = show && p.id == G.me && !p.third;
  K.bomb.visible = show && !own;
  K.mark.visible = show && !replay && p.id != G.me;
  if (!show) {
    return sign?.off();
  }
  setPulse(Math.max(0, pulse - dt * 6));
  const y = p.p.y + tallOf(p.look) * p.scale,
    k = clamp(1 - (S.at - G.time) / S.len, 0, 1),
    jitter = hot() ? 0.12 : 0;
  // it swells as it goes, and at the end it will not hold still
  K.bomb.position.set(
    p.p.x + Math.sin(G.time * 61) * jitter,
    y + 0.25 + k * 0.3,
    p.p.z + Math.cos(G.time * 53) * jitter,
  );
  K.bomb.scale.setScalar(p.scale * (1 + k * 0.6 + pulse * 0.28));
  K.bomb.rotation.y = G.time * 1.3;
  K.spark.rotation.set(0, G.time * 7, G.time * 9);
  K.spark.scale.setScalar(1 + pulse);
  K.mark.position.set(p.p.x, y + 1.9 + Math.sin(G.time * 7) * 0.18, p.p.z);
  K.mark.rotation.y = Math.atan2(G.cam.position.x - p.p.x, G.cam.position.z - p.p.z);
  // when it is mine, the way to the nearest one to give it to
  const to = !replay && p.id == G.me && victim(p);
  if (to) {
    sign?.at(to.p, 4.5);
  } else {
    sign?.off();
  }
}

function victim(h) {
  let best = null,
    near = 1e9;
  for (const q of G.players.values()) {
    if (q === h || !q.alive || q.dummy || out.has(q.id) || (q.id == S.back && G.time < S.backT)) {
      continue;
    }
    const d = h.p.distanceTo(q.p);
    if (d < near) {
      near = d;
      best = q;
    }
  }
  return best;
}
