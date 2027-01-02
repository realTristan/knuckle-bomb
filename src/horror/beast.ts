// The heads of the four Horror monsters, put together from the baked meshes (tools/beast.js). Each is in monke body space: middle of
// the head at (0,2.16,.1), facing +z. The meshes are filled in when they arrive, so it can be built before they are here
//
// Used by look/monster.ts, look/claws.ts and fright.ts. Runs on every screen, no state of its own.
// Careful: a new monster kind needs HEADS, FIT, HEADK here, MONSTERS (monsters.ts), HOW (hud/news.ts) and its meshes in PARTS.
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { atOnce } from '../loading.ts';
import { toon, inkMat } from '../toon.ts';
import type { BeastHead, BeastHand, BeastSet } from '../types/horror.ts';
import type { Kind, HeadShape } from '../types/horror.ts';

// pre: the first part of the mesh names. jaw: where it turns. eye: half way apart, height, depth. slide: the jaw drops instead of turning
export const HEADS: Record<Kind, HeadShape> = {
  saw: { pre: 'beast', jaw: [0, 1.88, 0.05], eye: [0.285, 2.295, 0.95], glow: '#ff8a1e' },
  stalk: { pre: 'beast_stalk', jaw: [0, 2.0, 0.08], eye: [0.17, 2.33, 0.78], glow: '#dff4ff' },
  howl: { pre: 'beast_howl', jaw: [0, 1.93, 0.06], eye: [0.12, 1.9, 0.82], glow: '#ff4a2e' },
  puppet: { pre: 'beast_doll', jaw: [0, 1.9, 0.4], eye: [0.25, 2.27, 0.86], glow: '#ff5ab0', slide: true },
};
// The mesh names to fetch before a Horror match.
export const PARTS = [
  ...Object.values(HEADS).flatMap((h) => ['head', 'jaw', 'eyes'].map((k) => `${h.pre}_${k}`)),
  ...['stalk', 'howl', 'doll'].flatMap((k) => [`beast_${k}_back`, `beast_${k}_hand`]),
  'beast_back',
  'beast_stalk_claws',
  'beast_puppet',
  ...['beast', 'beast_stalk', 'beast_howl', 'beast_doll'].map((k) => `${k}_body`),
  'beast_armL',
  'beast_armR',
  ...['', '_top', '_low', '_nose', '_leaf'].map((k) => 'beast_saw' + k),
];
// seen from the first moment of Horror: the curtain fetches them
atOnce.push((mode) => (mode == 'horror' ? PARTS : []));

// one baked mesh with its outline
export function part(k, mat, ink?) {
  const m = new THREE.Mesh(G.assets.geo[k], mat);
  if (ink) {
    m.add(new THREE.Mesh(G.assets.ink[k], ink));
  }
  return m;
}
// A head that can open its mouth and blink: for the monster in the match and the fright.
export function makeHead(kind, inkWidth) {
  const H: HeadShape = HEADS[kind] || HEADS.saw,
    mat = toon(),
    ink = inkMat(inkWidth),
    o = new THREE.Group() as BeastHead,
    y = H.eye[1];
  o.skin = part(`${H.pre}_head`, mat, ink);
  o.eyes = part(`${H.pre}_eyes`, mat);
  o.jaw = new THREE.Group();
  o.jaw.position.set(...H.jaw);
  const jaw = part(`${H.pre}_jaw`, mat, ink);
  jaw.position.copy(o.jaw.position).negate();
  o.jaw.add(jaw);
  o.add(o.skin, o.eyes, o.jaw);
  // 0 closed, .75 wide open, 1 as far as it goes
  o.open = (x) => {
    const k = clamp(x, 0, 1);
    if (H.slide) {
      o.jaw.position.y = H.jaw[1] - k * 0.34;
    } else {
      o.jaw.rotation.x = k;
    }
  };
  // 0 eyes open, 1 shut: they squash towards their own middle. A mouth that glows does not blink
  o.blink = (x) => {
    if (kind == 'howl') {
      return;
    }
    const s = 1 - 0.92 * clamp(x, 0, 1);
    o.eyes.scale.y = s;
    o.eyes.position.y = y * (1 - s);
  };
  o.eyeAt = [-1, 1].map((s) => V(s * H.eye[0], y, H.eye[2]));
  o.glow = H.glow;
  return o;
}

// ---------- putting it all on a monke ----------
// how big the head sits on each, as the body is pulled long or wide, and how small the head and the fists of the monke are
// drawn under it, so that no ear or finger looks out
const FIT = { saw: [1, 1, 1], stalk: [1.2, 0.86, 1.2], howl: [0.95, 1.04, 0.95], puppet: [1.1, 0.94, 1.1] };
const HEADK = { saw: 0.8, stalk: 0.52, howl: 0.8, puppet: 0.66 },
  FIST = 0.42;
export const PAW = 1.05; // how big a monster hand is. The Sawman has none: it holds its saw

// the blades the Stalker has grown, for one hand
export const talons = () => part('beast_stalk_claws', toon(), inkMat(0.012));
// the head, what is on the back and the hands of one kind, built once. line: how thick the outline is
export function makeSet(kind, line = 0.024) {
  const set: BeastSet = { kind, head: makeHead(kind, line), hands: [] },
    pre = HEADS[kind].pre,
    mat = toon(),
    ink = inkMat(line);
  set.back = part(`${pre}_back`, mat, ink);
  if (kind != 'saw') {
    for (const s of [1, -1]) {
      const o = part(`${pre}_hand`, mat, ink) as BeastHand;
      o.side = s;
      o.rotation.z = s * 0.7;
      if (kind == 'stalk') {
        o.add(talons());
      }
      set.hands.push(o);
    }
  }
  return set;
}
// When this player becomes the monster: hang the set on the bones of the monke.
export function putOn(set, body) {
  const pre = HEADS[set.kind].pre,
    B = body.bones,
    h = body.rest.head,
    c = body.rest.chest,
    fit = FIT[set.kind],
    k = HEADK[set.kind],
    head = set.head;
  B.head.scale.setScalar(k);
  head.scale.set(...fit).divideScalar(k);
  // pulled about its own middle, so it stays on the neck
  head.position
    .set(0, 2.16 * (1 - fit[1]), 0.1 * (1 - fit[2]))
    .sub(h)
    .divideScalar(k);
  head.userData.home = head.position.clone();
  set.back.position.copy(c).negate();
  B.head.add(head);
  B.chest.add(set.back);
  // its own body on the same bones, once the mesh is here
  set.skin ||= new Map();
  if (!set.skin.has(body) && G.assets.has(`${pre}_body`)) {
    set.skin.set(body, G.assets.skinned(`${pre}_body`, body));
  }
  set.own = set.skin.get(body) || null;
  for (const o of set.own || []) {
    body.add(o);
  }
  if (set.own) {
    for (const o of [body.mesh, body.line]) {
      o.layers.disableAll();
    }
  }
  for (const o of set.hands) {
    const b = o.side > 0 ? B.handL : B.handR;
    b.scale.setScalar(FIST);
    o.scale.setScalar(PAW / FIST);
    b.add(o);
  }
}
// Back to a plain monke. Must undo everything putOn did.
export function takeOff(set, body) {
  set.head.removeFromParent();
  set.back.removeFromParent();
  for (const o of set.hands) {
    o.removeFromParent();
  }
  for (const n of ['head', 'handL', 'handR']) {
    body.bones[n].scale.setScalar(1);
  }
  for (const o of set.own || []) {
    o.removeFromParent();
  }
  for (const o of [body.mesh, body.line]) {
    o.layers.set(0);
  }
}
