// The materials of weapon skins: one pair per skin, shared by everybody. Every skin is a shader program of its own, so
// it is built on the side (fitted) and the gun stays plain until it is ready. tidy() drops the ones nobody wears.
import * as THREE from 'three';
import { toon, inkMat } from '../toon.ts';
import { ALL } from '../skins/index.ts';
import { G } from '../core.ts';
import type { Skin } from '../types/core.ts';
import { sleep } from './packs.ts';
import { NOTHING } from './mesh.ts';

// ---------- meshes ----------
export const INK = inkMat(0.024),
  BODY = toon(),
  guns = [],
  inks = {},
  twins = {},
  furs = new Map();
// one material pair per weapon skin, shared by everyone wearing it
export function gunMat(s) {
  const e =
    guns[s] ||
    (guns[s] = {
      m: toon({ skin: s }),
      i:
        (ALL[s] as Skin).move || (ALL[s] as Skin).line || /\bsee\b/.test((ALL[s] as Skin).color) || !s
          ? inkMat(0.02, s)
          : gunMat(0).i,
      in: new Map(),
    });
  e.used = performance.now();
  return e;
}
// Every skin is a program for the graphics card, which takes a moment to build. So it is built on the side, and the gun
// is plain until it is ready. Runs f later and gives false while a skin is not ready for a scene. No scene: dress at once
export function fitted(s, scene, f?) {
  if (!s || !scene) {
    return true;
  }
  const e = gunMat(s),
    d = e.in.get(scene);
  if (d?.ok) {
    return true;
  }
  if (d) {
    if (f) {
      d.then.push(f);
    }
    return false;
  }
  const job = { ok: false, then: f ? [f] : [] },
    g = new THREE.Group();
  e.in.set(scene, job);
  g.add(new THREE.Mesh(NOTHING, e.m), new THREE.Mesh(NOTHING, e.i));
  Promise.race([G.gl.compileAsync(g, G.cam, scene), sleep(4000)])
    .catch(() => {})
    .then(() => {
      job.ok = true;
      for (const q of job.then.splice(0)) {
        q();
      }
      tidy();
    });
  return false;
}
// somebody who tries on everything in the locker should not fill the graphics card
function tidy() {
  const worn = new Set([0]),
    looks = [G.save.data, ...[...G.players.values()].map((p) => p.look)];
  for (const l of looks) {
    for (const s of [l.skin, ...Object.values(l.skins || {})]) {
      worn.add(s);
    }
  }
  const old = guns
    .map((e, s) => s)
    .filter((s) => !worn.has(s) && [...guns[s].in.values()].every((d) => d.ok))
    .sort((a, b) => guns[b].used - guns[a].used);
  for (const s of old.slice(14)) {
    guns[s].m.dispose();
    if (guns[s].i !== guns[0]?.i) {
      guns[s].i.dispose();
    }
    delete guns[s];
  }
}
