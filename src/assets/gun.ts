// A weapon in a hand or on a page: body, moving parts, the left one of a pair, and what its skin hangs on it (sit).
// Barrel points along +z. Call g.animate(t) every frame for the pieces of the skin.
import * as THREE from 'three';
import { toon } from '../toon.ts';
import { ALL, drawn } from '../skins/index.ts';
import { ASSETS as A } from '../assets.data.js';
import { G, WEAPONS } from '../core.ts';
import type { GunModel, Skin } from '../types/core.ts';
import { MORE } from '../guns/index.ts';
import { has, want, kits, when } from './packs.ts';
import { guns, gunMat, fitted } from './skins.ts';
import { mesh, moving, swap } from './mesh.ts';

// Puts o on the outside of the gun's painted parts. u 0..1 from the back to the front, a around the barrel: 0 top, 1.57 left.
// up moves it away from the surface. o's y axis points outwards
const UP = new THREE.Vector3(0, 1, 0),
  out = new THREE.Vector3();
function sit(kit, b, o, u, a, up = 0) {
  let r = o.seat;
  if (r === undefined) {
    r = b.r;
    if (kit.has) {
      const P = kit.g[0].attributes.position,
        M = kit.g[0].attributes.aM,
        z = b.z0 + (b.z1 - b.z0) * u,
        s = Math.sin(a),
        c = Math.cos(a);
      r = -1e9;
      for (let i = 0; i < P.count; i++) {
        if (M.getY(i) < 0.5 || Math.abs(P.getZ(i) - z) > 0.07) {
          continue;
        }
        const x = P.getX(i),
          y = P.getY(i) - b.c,
          d = x * s + y * c;
        if (d > r && Math.abs(x * c - y * s) < 0.09) {
          r = d;
        }
      }
      o.seat = r = r > -1e9 ? r : b.r * 0.8;
    }
  }
  out.set(Math.sin(a), Math.cos(a), 0);
  o.position.set(0, b.c, b.z0 + (b.z1 - b.z0) * u).addScaledVector(out, r + up);
  o.quaternion.setFromUnitVectors(UP, out);
}
// weapon with a skin, as a Group. Barrel points along +z. call g.animate(t) each frame for its moving pieces.
// g.parts holds the pieces that move, g.second the left one of a pair. g.toy = something else until the real one is here
// scene: where it will be drawn, see fitted
export function gun(k: string, s = 0, scene: THREE.Scene = G.scene): GunModel {
  if (!drawn(s)) {
    s = 0;
  }
  if (MORE[k] && !has(k)) {
    want(k);
    const q = MORE[k].stand || 'shotgun',
      g = Object.assign(gun(MORE[q] ? 'shotgun' : q, s, scene), { toy: true });
    if (WEAPONS[k].two) {
      g.second = gun('shotgun', s, scene);
      g.second.position.x = 0.9;
      g.add(g.second);
    }
    return g;
  }
  const g = new THREE.Group() as GunModel,
    D = ALL[s] as Skin,
    own = D.own ? k + s : k,
    late = [];
  // in Horror the only chainsaw is the Sawman's own: rusty, and no hearts
  const saw = k == 'chainsaw' && G.horror?.on && kits.beast_saw ? 'beast_saw' : '';
  // a skin that changes during a match needs a material of its own on every gun: the program is the same one
  const live = D.idle && { v: new THREE.Vector4(...D.idle), t: 0, skin: s };
  let mine;
  const body = (M) => (live && M === guns[s] ? (mine ||= toon({ skin: s, live: live.v })) : M.m);
  g.live = live || undefined;
  const part = (k) => {
      const o = mesh(k);
      wear(o, M);
      late.push(o);
      return o;
    },
    wear = (o, M) => {
      o.material = body(M);
      o.children[0].material = M.i;
      o.renderOrder = o.under ? -1 : 0;
      const over = M.i.transparent ? 1 : 0;
      o.children[0].renderOrder = o.under ? -1 : over;
    },
    go = () => {
      for (const o of late) {
        wear(o, gunMat(s));
      }
    };
  // the outline of a see-through gun comes after it, so it only shows around it
  const M = gunMat(fitted(s, scene, go) ? s : 0);
  const m = part(saw || (kits[own]?.has ? own : k));
  g.add(m);
  g.body = m;
  g.parts = {};
  g.moving = [];
  for (const n of moving[k] || []) {
    const o = (g.parts[n] = part((saw || k) + '_' + n));
    o.name = n;
    g.add(o);
    g.moving.push(o);
  }
  if (!saw && kits[own] && !kits[own].has) {
    when(own, () => swap(m, own));
  }
  if (k == 'minigun') {
    const b = new THREE.Group(),
      q = part('barrels');
    b.position.y = 0.12;
    q.position.y = -0.12;
    b.add(q);
    g.add(b);
    g.spin = b;
  }
  // a pair lies crossed until somebody takes the left one out
  if (WEAPONS[k]?.two) {
    const o = (g.second = new THREE.Group() as GunModel);
    o.parts = {};
    o.add(part(kits[k + '_left'] ? k + '_left' : k));
    for (const q of g.moving) {
      o.add((o.parts[q.name] = part(k + '_' + q.name)));
    }
    o.position.set(0.4, 0.5, -0.2);
    o.rotation.set(-0.3, -0.45, 0);
    g.add(o);
  }
  const box = A.boxes[k],
    b = box && {
      z0: box.z0,
      z1: box.z1,
      c: box.c,
      r: box.r,
      L: box.z1 - box.z0,
      m: (box.z0 + box.z1) / 2,
      v: live?.v,
      sit: (o, u, a, up) => sit(kits[k], box, o, u, a, up),
    };
  const L = b
    ? (D.gear || [])
        .filter((n) => kits[n])
        .map((n) => {
          const o = part(n);
          o.castShadow = false;
          g.add(o);
          return o;
        })
    : [];
  // pieces inside a see through gun are drawn before it
  for (const i of D.under || []) {
    if (L[i]) {
      const o = L[i] as THREE.Mesh & { under?: boolean };
      o.under = true;
      o.renderOrder = o.children[0].renderOrder = -1;
    }
  }
  g.animate = (t) =>
    L.forEach((o, i) => {
      o.visible = true;
      o.scale.setScalar(1);
      o.rotation.set(0, 0, 0);
      D.at(o, i, t, b);
    });
  g.animate(0);
  return g;
}
