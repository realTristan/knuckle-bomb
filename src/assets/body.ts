// Monkes and first person forearms: skinned meshes with hat and jetpack, and the warming up of fur shaders.
import * as THREE from 'three';
import { toon, inkMat } from '../toon.ts';
import { G, FITS, meshFit } from '../core.ts';
import { liven } from '../wear.ts';
import type { RigModel } from '../types/core.ts';
import { kits, sleep } from './packs.ts';
import { twins, furs } from './skins.ts';
import { dress, LIMIT, rigged, mesh } from './mesh.ts';

// another body on the bones of one that is there: what a monster of Horror wears instead of its own. [body, outline]
export function skinned(k: string, g: RigModel): THREE.SkinnedMesh[] {
  return [g.mat, g.inkMat].map((m, line) => {
    const o = dress(new THREE.SkinnedMesh(undefined, m), k, line);
    o.boundingSphere = LIMIT.clone();
    g.add(o);
    o.bind(g.skeleton, new THREE.Matrix4());
    return o;
  });
}
// Rigged monke facing +z, so L is the +x side. Bones have zero rotation at rest.
// Returns a Group with .bones{name}, .mesh, .hat (on the head) and .jet (on the chest), .mat (own flash uniforms: mat.userData.u), .dispose()
export function body(char = 0, fit = 0): RigModel {
  // an outfit this page does not know, from a newer save or another player
  fit = FITS[fit] ? fit : 0;
  const f = meshFit(fit),
    skin = FITS[fit][2].skin || 0,
    plain = [`m${char}_0`, `m${char % 4}_0`],
    g = rigged(`m${char}_${f}`, skin, LIMIT, plain.find((k) => kits[k].has) || plain[0]);
  // hat and jet do not bend. With a material of their own three.js need not work out the shader again for each of them, every frame
  const mat = g.mat,
    m2 = (g.mat2 = toon({ skin })),
    i2 = twins[skin] || (twins[skin] = inkMat(0.024, skin));
  m2.userData.u = mat.userData.u;
  m2.onBeforeCompile = (s, r) => mat.onBeforeCompile(s, r);
  m2.customProgramCacheKey = () => mat.customProgramCacheKey();
  const on = (k, b) => {
    if (!kits[k]) {
      return null;
    }
    const o = mesh(k, m2, i2),
      r = g.rest[b];
    o.position.set(-r.x, -r.y, -r.z);
    g.bones[b].add(o);
    return o;
  };
  g.hat = on(`t${char}_${f}`, 'head');
  g.jet = on('jet', 'chest');
  g.live = liven(g, fit);
  return g;
}
// A fur is a program for the graphics card too. One monke in it is kept for each scene, so it is built only once, on the
// side. False while it is not ready. change = what that scene does to the material of a body
export function furred(fit: number, scene: THREE.Scene, change?: (body: RigModel) => void): boolean {
  if (!FITS[fit][2].skin) {
    return true;
  }
  const k = fit + scene.uuid;
  let d = furs.get(k);
  if (!d) {
    furs.set(k, (d = { ok: false, body: body(0, fit) }));
    change?.(d.body);
    Promise.race([G.gl.compileAsync(d.body, G.cam, scene), sleep(4000)])
      .catch(() => {})
      .then(() => {
        d.ok = true;
      });
  }
  return d.ok;
}
// First person forearm pointing along +z, palm down. L has its thumb on -x. Bones fore, hand, grip, tip, thumb. setGrip(0 open .. 1 fist)
// gives a forearm its fist: 0 open, 1 closed. The left hand mirrors the thumb
const gripper = (g: RigModel, side: 'L' | 'R') => {
  const q = side == 'L' ? -1 : 1,
    b = g.bones;
  g.setGrip = (k) => {
    b.grip.rotation.x = 1.6 * k;
    b.tip.rotation.x = 1.75 * k;
    b.thumb.rotation.set(0.5 * k, -0.75 * q * k, 0);
    g.grip = k;
  };
  g.setGrip(0.25);
};
export function arm(side: 'L' | 'R' = 'R', char = 0, fit = 0, own?: string): RigModel {
  if (own && kits[own + side]) {
    const g = rigged(own + side, 0, null);
    gripper(g, side);
    return g;
  }
  fit = FITS[fit] ? fit : 0;
  const s = kits[`arm${side}r_${fit}`] ? '_' + fit : char || '',
    g = rigged(`arm${side}r${s}`, FITS[fit][2].skin || 0, null, `arm${side}r`);
  gripper(g, side);
  return g;
}
