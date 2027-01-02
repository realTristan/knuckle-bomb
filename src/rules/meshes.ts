// The looks of the crates and the golden banana: built once, then moved and hidden each frame (draw). Nothing per frame
// is created.

import * as THREE from 'three';
import { PAL } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { thing } from '../world/build.ts';
import { makeMark } from '../variants/mark.ts';
import { paint } from './paint.ts';
import { MAX_CRATES } from './golden.ts';
import { G, R, P, NANA, normal } from './common.ts';

export const crateMeshes: (THREE.Group & { chute?: THREE.Object3D; beam?: THREE.Object3D })[] = [];

export let gold: THREE.Group & { body?: THREE.Object3D; beam?: THREE.Object3D } = null,
  sign = null;

// Once at start.
export function buildMeshes() {
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const wood = paint([
    [box(1.5, 1.3, 1.5), PAL.orange, 0, 0.7, 0],
    [box(1.62, 0.22, 1.62), PAL.purple, 0, 0.16, 0],
    [box(1.62, 0.22, 1.62), PAL.purple, 0, 1.24, 0],
    [box(0.34, 1.2, 1.6), PAL.yel, 0, 0.7, 0],
    [box(1.6, 1.2, 0.34), PAL.yel, 0, 0.7, 0],
  ]);
  const body = toon(),
    ink = inkMat(0.045);
  const beamGeo = new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true).translate(0, 20, 0);
  const beam = (colour, op) =>
    new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: op,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
  const mesh = (g, m) => {
    const o = new THREE.Mesh(g.geo, m);
    o.castShadow = true;
    o.add(new THREE.Mesh(g.ink, ink));
    return o;
  };
  for (let i = 0; i < MAX_CRATES + 1; i++) {
    const o = new THREE.Group() as (typeof crateMeshes)[number];
    o.add(
      G.assets?.geo.crate ? G.assets.mesh('crate') : mesh(wood, body),
      (o.chute = thing('match_chute')),
      (o.beam = beam(PAL.cyan, 0.22)),
    );
    o.chute.position.y = 1.47;
    o.visible = false;
    G.scene.add(o);
    crateMeshes.push(o);
  }
  gold = new THREE.Group();
  if (G.assets?.geo.goldban) {
    gold.add((gold.body = G.assets.mesh('goldban')));
  } else if (G.assets?.geo.banana) {
    gold.add((gold.body = G.assets.mesh('banana')));
  }
  gold.add((gold.beam = beam(PAL.yel, 0.3)));
  gold.visible = false;
  G.scene.add(gold);
}

// t in seconds, for the bobbing and swinging.
export function draw(t) {
  let n = 0;
  for (const c of R.crates.values()) {
    const m = crateMeshes[n++];
    if (!m) {
      break;
    }
    m.visible = true;
    m.chute.visible = !c.down;
    m.beam.visible = c.down;
    m.position.set(c.x, c.y, c.z);
    m.rotation.set(c.down ? 0 : Math.sin(t * 1.7 + c.i) * 0.12, c.i, c.down ? 0 : Math.cos(t * 1.4 + c.i) * 0.12);
  }
  for (; n < crateMeshes.length; n++) {
    crateMeshes[n].visible = false;
  }
  const g = R.golden;
  gold.visible = g.state != 'off';
  if (!gold.visible) {
    return;
  }
  // in the play of the match it sits on whoever had it then
  const show = G.replay?.on,
    h = show ? G.replay.cast().find((s) => s.p.golden && s.m.g.visible)?.p : g.state == 'held' && P(g.id);
  if (show && !h) {
    gold.visible = false;
    return;
  }
  gold.beam.visible = !h;
  if (gold.body) {
    gold.body.rotation.y = t * 2;
    gold.body.position.y = h ? 0 : 1.1 + Math.sin(t * 2.6) * 0.2;
    gold.body.scale.setScalar(h ? 0.9 : 1.3);
  }
  if (h) {
    gold.position.set(h.p.x, h.p.y + h.h * h.scale + 0.75, h.p.z);
  } else {
    gold.position.copy(g.p);
  }
  // where it lies or who runs off with it, also behind me
  sign ||= makeMark(NANA, PAL.yel);
  if (normal() && g.id !== G.me && !show) {
    sign.at(h ? h.p : g.p, h ? 4 : 2.6);
  } else {
    sign.off();
  }
}
