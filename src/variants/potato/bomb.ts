// The bomb over the holder's head, the arrow, the words, and who it could go to. The model is kept for the whole page.
import * as THREE from 'three';
import { paint } from '../../rules.ts';
import { V, PAL, tallOf, clamp } from '../../core.ts';
import { toon, inkMat } from '../../toon.ts';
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
  const at = (g, x, y, z, rz = 0) => g.rotateZ(rz).translate(x, y, z);
  const bomb = paint([
    [new THREE.SphereGeometry(0.5, 18, 14), '#3a2b59'],
    [at(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.4, 0.5), -0.22, 0.17, 0.39, 0.6), '#fff6e6'],
    [at(new THREE.CylinderGeometry(0.19, 0.23, 0.12, 14), 0.17, 0.46, 0, -0.36), '#8d7f99'],
    [at(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 14), 0.21, 0.56, 0, -0.36), '#b9aec2'],
    [
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([V(0.23, 0.6, 0), V(0.3, 0.82, 0), V(0.48, 0.86, 0), V(0.56, 0.74, 0)]),
        12,
        0.045,
        7,
      ),
      '#e3aa62',
    ],
  ]);
  const shape = new THREE.Shape(
    [
      [0, -0.6],
      [0.62, 0.08],
      [0.26, 0.08],
      [0.26, 0.6],
      [-0.26, 0.6],
      [-0.26, 0.08],
      [-0.62, 0.08],
    ].map((q) => new THREE.Vector2(...q)),
  );
  const arrow = paint([
    [
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.2,
        bevelThickness: 0.08,
        bevelSize: 0.07,
        bevelSegments: 2,
      }).translate(0, 0, -0.1),
      PAL.pink,
    ],
  ]);
  const group = (parts, ink, over?) => {
    const g = new THREE.Group(),
      body = new THREE.Mesh(parts.geo, over ? new THREE.MeshBasicMaterial({ color: PAL.pink }) : toon()),
      line = new THREE.Mesh(parts.ink, inkMat(ink));
    g.add(line, body);
    // the mark shows through walls
    if (over) {
      const onTop: [THREE.Mesh<THREE.BufferGeometry, THREE.Material>, number][] = [
        [line, 10],
        [body, 11],
      ];
      for (const [m, n] of onTop) {
        m.material.depthTest = false;
        m.material.transparent = true;
        m.renderOrder = n;
      }
    }
    for (const m of [body, line]) {
      m.userData.shared = true;
    }
    return g;
  };
  const b = group(bomb, 0.05),
    spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: PAL.yel }));
  spark.position.set(0.57, 0.72, 0);
  spark.userData.shared = true;
  b.add(spark);
  return setKit({ bomb: b, spark, mark: group(arrow, 0.06, true) });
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
  K.spark.rotation.set(G.time * 9, G.time * 7, 0);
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
