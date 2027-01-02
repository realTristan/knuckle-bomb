// G.assets: every mesh of the game and how it is dressed. This file is the front door.
//
// Meshes come in files under js/data. 'core' is needed for the menu, 'match' for playing. Outfits (m0_2) and weapon
// skins (rpg3) are fetched when somebody wears them; until then the plain version is shown. A weapon of the packs is one
// file with everything it needs: pistol, pistol_slide (a part that moves), pistol.ball (flies). Every mesh exists from
// the start as an empty geometry and is filled in place, so nothing ever points at nothing.
//
// Who calls it: main.ts loads first() then rest(); everybody else asks for meshes (see AssetsApi in types/core.ts).
// Runs the same on every screen, online or not.
//
// The parts, in assets/: packs.ts what there is and fetching it; fill.ts unpacking into geometry; skins.ts materials of
// weapon skins; mesh.ts making meshes and their detail by distance; gun.ts weapons; body.ts monkes and forearms.
// Careful:
// - A mesh asked for may not be here yet. Use has(), or keep the object: its geometry fills itself.
// - Materials of skins are shared and thrown away by tidy() when nobody wears them: do not keep one yourself.
// - A new weapon pack (guns/*.data.js) must be merged in packs.ts. A new outfit list too.
import { ALL, drawn } from './skins/index.ts';
import { ASSETS as A } from './assets.data.js';
import { G, meshFit } from './core.ts';
import type { AssetsApi } from './types/core.ts';
import { POWERS } from './powers.ts';
import { kits, has, when, geo, ink, want, watch, MATCH, packs, group } from './assets/packs.ts';
import { BODY, INK, gunMat, fitted } from './assets/skins.ts';
import { mesh, swap } from './assets/mesh.ts';
import { gun } from './assets/gun.ts';
import { skinned, body, furred, arm } from './assets/body.ts';

// For pictures of things ('gun:rpg:3', 'pow:speed', 'fit:2:0', 'char:1'): true when every mesh is here, otherwise sends for them
function picture(key: string): boolean {
  const [kind, a, b] = key.split(':'),
    c = kind == 'char' ? a : b || 0,
    f = kind == 'fit' ? meshFit(+a) : 0;
  let meshes = [`m${c}_${f}`, 'jet'];
  if (kind == 'pow') {
    meshes = [POWERS[a]?.mesh];
  } else if (kind == 'gun') {
    meshes = [a, ALL[b]?.own ? a + b : a, a == 'minigun' ? 'barrels' : a, ...((A.boxes[a] && ALL[b]?.gear) || [])];
  }
  const need = meshes.filter((k) => kits[k] && !has(k));
  for (const k of need) {
    when(k);
  }
  return !need.length;
}
export const assets: AssetsApi = {
  geo,
  ink,
  BODY,
  INK,
  gunMat,
  grips: A.grips,
  // is this mesh here right now
  has,
  // send for a mesh nobody shows yet
  want,
  light: (k) => kits[k]?.far,
  // is everything a pack name or list stands for here. ready('match') = all a match needs
  ready: (k) => (k == 'match' ? MATCH : [k]).every((p) => packs[p]?.has),
  // cel shaded mesh with an ink outline child. Give it its own toon() material only if it must flash or tint.
  mesh,
  swap,
  // weapon with a skin, as a Group. Barrel points along +z. call g.animate(t) each frame for its moving pieces.
  // g.parts holds the pieces that move, g.second the left one of a pair. g.toy = something else until the real one is here
  // scene: where it will be drawn, see fitted
  gun,
  // builds a skin ahead of time. Gives a promise
  wear: (s) =>
    new Promise<void>((r) => {
      if (!drawn(s) || fitted(s, G.scene, r)) {
        r();
      }
    }),
  fitted: (s, scene) => fitted(s, scene),
  // another body on the bones of one that is there: what a monster of Horror wears instead of its own. [body, outline]
  skinned,
  // Rigged monke facing +z, so L is the +x side. Bones have zero rotation at rest.
  // Returns a Group with .bones{name}, .mesh, .hat (on the head) and .jet (on the chest), .mat (own flash uniforms: mat.userData.u), .dispose()
  body,
  // A fur is a program for the graphics card too. One monke in it is kept for each scene, so it is built only once, on the
  // side. False while it is not ready. change = what that scene does to the material of a body
  furred,
  // First person forearm pointing along +z, palm down. L has its thumb on -x. Bones fore, hand, grip, tip, thumb. setGrip(0 open .. 1 fist)
  arm,
  // For pictures of things ('gun:rpg:3', 'pow:speed', 'fit:2:0', 'char:1'): true when every mesh is here, otherwise sends for them
  picture,
  // sends for a list of meshes and says how far they are, in bytes. Names that are no mesh are left out
  watch,
  // the menu: core and what you wear. Then the match files. Both give a promise, progress gets 0..1
  first(progress) {
    const { char, fit } = G.save.data,
      own = `m${char}_${meshFit(fit)}`;
    return group(['core', packs[own] ? own : 'm0_0'], progress);
  },
  rest: (progress) => group(MATCH, progress),
};
G.assets = assets;
