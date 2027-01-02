import * as THREE from 'three';
import { toon, inkMat } from './toon.ts';
import { ALL, GEARS, drawn } from './skins/index.ts';
import { unpack } from './unpack.ts';
import { download } from './download.ts';
import { ASSETS as A } from './assets.data.js';
import fits from './avatars.data.js';
import { G, WEAPONS, FITS, meshFit } from './core.ts';
import { liven } from './wear.ts';
import type { AssetsApi, GunModel, RigModel, Skin } from './types/core.ts';
import a from './guns/a.data.js';
import b from './guns/b.data.js';
import c from './guns/c.data.js';
import d from './guns/d.data.js';
import e from './guns/e.data.js';
import f from './guns/f.data.js';
import g from './guns/g.data.js';
import h from './guns/h.data.js';
import { POWERS } from './powers.ts';
import { MORE } from './guns/index.ts';
import packJ from './guns/j.data.js';
import packI from './guns/i.data.js';
for (const k of ['packs', 'mesh', 'boxes', 'grips']) {
  Object.assign(A[k], packJ[k]);
}
for (const k of ['packs', 'mesh', 'boxes', 'grips']) {
  Object.assign(A[k], packI[k]);
}

for (const q of [a, b, c, d, e, f, g, h]) {
  for (const k of ['packs', 'mesh', 'boxes', 'grips']) {
    Object.assign(A[k], q[k]);
  }
}
// the outfits of tools/avatars.js have a list of their own. Their skeletons go behind the others
{
  const n = A.rigs.length;
  A.rigs.push(...fits.rigs);
  Object.assign(A.packs, fits.packs);
  for (const [k, q] of Object.entries(fits.mesh)) {
    A.mesh[k] = q[12] ? [...q.slice(0, 12), (q[12] as number) + n] : q;
  }
}

// Meshes come in files under js/data. 'core' is needed for the menu, 'match' for playing. Outfits (m0_2) and
// weapon skins (rpg3) are fetched when somebody wears them; until then the plain version is shown.
// A weapon of the packs is one file with everything it needs: pistol, pistol_slide (a part that moves), pistol.ball (flies).
// Every mesh exists from the start as an empty geometry and is filled in place, so nothing ever points at nothing.
/** one mesh: where it lies in its pack and the geometries that are filled in when the pack arrives */
type Kit = Record<string, any>;
/** one file under js/data */
type Pack = Record<string, any>;
const geo: Record<string, any> = {},
  ink: Record<string, any> = {},
  kits: Record<string, Kit> = {},
  packs: Record<string, Pack> = {};
const MATCH = ['match', 'power', 'm0_0', 'm1_0', 'm2_0', 'm3_0'];
const NONE = { position: [4, Uint16Array], normal: [4, Int8Array], color: [4, Uint8Array], aM: [4, Uint8Array] };
const empty: Record<string, any> = {};
for (const k in NONE) {
  empty[k] = new THREE.BufferAttribute(new NONE[k][1](0), NONE[k][0], k != 'position');
}

for (const S of [A, ...GEARS]) {
  for (const k in S.mesh) {
    const [pack, at, n, t, ti, l, li, mx, x, y, z, r, rig] = S.mesh[k],
      ball = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    const make = () => {
      const g = new THREE.BufferGeometry();
      for (const q in empty) {
        g.setAttribute(q, empty[q]);
      }
      g.boundingSphere = ball;
      return g;
    };
    const kit: Kit = (kits[k] = { k, pack, at, n, t, ti, l, li, mx, r, s: rig, has: false, g: [make(), make()] });
    // g = [body, outline], far = the same with fewer triangles
    kit.far = l ? [make(), make()] : kit.g;
    geo[k] = kit.g[0];
    ink[k] = kit.g[1];
    (
      packs[pack] ||
      (packs[pack] = {
        k: pack,
        file: S.packs[pack][0],
        size: S.packs[pack][1],
        got: 0,
        has: false,
        job: null,
        kits: [],
        then: [],
      })
    ).kits.push(kit);
  }
}

// ---------- fetching ----------
// a pause that also works in a background tab, where timers are slowed down
const pause = (() => {
  const c = new MessageChannel(),
    q = [];
  c.port1.onmessage = () => q.shift()?.();
  return () =>
    new Promise((r) => {
      q.push(r);
      c.port2.postMessage(0);
    });
})();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const half = THREE.DataUtils.toHalfFloat,
  FLIES = new Set(['warhead', 'boomerangB', 'jamB', 'nukeB', 'bee', 'toast', 'plungerB', 'discoB', 'fistB']);
// the marks of tools/bodies.js for the jetpack's three parts (aM.y times 255)
const JET_BODY = 26,
  JET_BAND = 76,
  JET_FIN = 102;
function fill(kit, b) {
  const { n, mx } = kit,
    u = unpack(b, kit.at, kit),
    P = new Uint16Array(n * 4),
    at = (a, norm?) => new THREE.BufferAttribute(a, 4, norm);
  // half floats on the graphics card: 8 bytes for a place instead of 12
  for (let i = 0; i < n * 4; i++) {
    P[i] = i % 4 == 3 ? 15360 : half((u.p[i] / 32767) * mx);
  }
  // things that are fired wear the skin of their gun, but were baked without saying where the paint goes: all but ink and lights
  const flies = !A.boxes[kit.k] && (kit.k.includes('.') || FLIES.has(kit.k));
  if (flies) {
    for (let i = 0; i < n * 4; i += 4) {
      if (u.m[i + 2] < 128 && u.c[i] + u.c[i + 1] + u.c[i + 2] > 330) {
        u.m[i + 1] = 255;
      }
    }
  }
  // guns: the unused alpha says how high a point is, 0 lowest to 255 highest painted one, for icing and snow on top
  if (flies || A.boxes[kit.k]) {
    let lo = 1e9,
      hi = -1e9;
    const paint = (i) => u.m[i * 4 + 1] > 127,
      y = (i) => u.p[i * 4 + 1];
    for (let i = 0; i < n; i++) {
      if (paint(i)) {
        lo = Math.min(lo, y(i));
        hi = Math.max(hi, y(i));
      }
    }
    if (hi > lo) {
      for (let i = 0; i < n; i++) {
        u.c[i * 4 + 3] = Math.max(0, Math.min(255, ((y(i) - lo) / (hi - lo)) * 255));
      }
    }
  }
  // monkes: the same from the ground up, for the furs. An arm is as high as a hand hangs
  if (/^[mt]\d+_|^jet$/.test(kit.k)) {
    for (let i = 0; i < n; i++) {
      u.c[i * 4 + 3] = Math.max(0, Math.min(255, (((u.p[i * 4 + 1] / 32767) * mx) / 3.2) * 255));
    }
  } else if (/^arm[LR]r/.test(kit.k)) {
    for (let i = 0; i < n; i++) {
      u.c[i * 4 + 3] = 90;
    }
  }
  // the jetpack is marked as the clothes of tools/bodies.js are, so a fur leaves it plain: body, white bands, yellow fins
  if (kit.k == 'jet') {
    for (let i = 0; i < n * 4; i += 4) {
      const [r, g, b] = [u.c[i], u.c[i + 1], u.c[i + 2]];
      if (u.m[i + 1] > 127) {
        u.m[i + 1] = JET_BODY;
      } else if (r > 190 && g > 190 && b > 180) {
        u.m[i + 1] = JET_BAND;
      } else if (r > 190 && g > 130 && b < 130) {
        u.m[i + 1] = JET_FIN;
      }
    }
  }
  const list: Record<string, THREE.BufferAttribute> = {
    position: new THREE.Float16BufferAttribute(P, 4),
    normal: at(u.N, true),
    color: at(u.c, true),
    aM: at(u.m, true),
  };
  list.position.array = P;
  if (u.si) {
    list.skinIndex = at(u.si);
    list.skinWeight = at(u.sw, true);
  }
  const set = (pair, index, outlined) =>
    pair.forEach((g, i) => {
      for (const k in list) {
        if (!i || k != 'color') {
          g.setAttribute(k, list[k]);
        } else {
          g.deleteAttribute(k);
        }
      }
      g.setIndex(index);
      if (i) {
        g.setDrawRange(0, outlined);
      }
      g.boundingBox = null;
    });
  set(kit.g, at16(u.i), kit.ti);
  if (kit.l) {
    set(kit.far, at16(u.far), kit.li);
  }
  kit.has = true;
}
const at16 = (a) => new THREE.BufferAttribute(a, 1);
function load(name) {
  const p = packs[name];
  return (
    p.job ||
    (p.job = (async () => {
      const b = await download(p);
      let t = performance.now();
      for (const kit of p.kits) {
        if (!kit.has) {
          fill(kit, b);
        }
        if (performance.now() - t > 6) {
          await pause();
          t = performance.now();
        }
      }
      p.has = true;
      for (const f of p.then.splice(0)) {
        f();
      }
    })().catch((e) => {
      p.job = null;
      throw e;
    }))
  );
}
// runs f when mesh k has arrived, and sends for it
function when(k, f?) {
  const p = packs[kits[k].pack];
  if (f) {
    p.then.push(f);
  }
  load(p.k).catch((e) => console.warn(e.message));
}

// ---------- meshes ----------
const INK = inkMat(0.024),
  BODY = toon(),
  guns = [],
  inks = {},
  twins = {},
  furs = new Map();
// one material pair per weapon skin, shared by everyone wearing it
function gunMat(s) {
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
function fitted(s, scene, f?) {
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
const LIMIT = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 3);

// Small on screen means fewer triangles. Runs as each mesh is drawn and takes effect in the next frame.
function detail(r, s, cam) {
  const kit = this.kit,
    e = this.matrixWorld.elements,
    c = cam.matrixWorld.elements;
  const d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]),
    size = kit.r * Math.hypot(e[4], e[5], e[6]);
  const px = (size / Math.max(0.1, d - size)) * cam.projectionMatrix.elements[5] * G.H * G.dpr * 0.5,
    lim = G.farSize || 34;
  // the gap between the two limits keeps it from switching back and forth
  const was = this.geometry === kit.far[this.line];
  let g = px < (was ? lim * 1.15 : lim) ? kit.far[this.line] : kit.g[this.line];
  if (this.line && px < G.noInk) {
    g = NOTHING;
  }
  if (this.geometry !== g) {
    this.geometry = g;
  }
}
const NOTHING = new THREE.BufferGeometry();
for (const q in empty) {
  NOTHING.setAttribute(q, empty[q]);
}
NOTHING.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
// the moving parts of each weapon
const moving: Record<string, any> = {};
for (const k in kits) {
  const [, w, n] = /^([a-z0-9]+)_(\w+)$/i.exec(k) || [];
  if (MORE[w] && kits[w] && n != 'left') {
    (moving[w] ||= []).push(n);
  }
}
function dress(o, k, line) {
  o.geometry = line ? ink[k] : geo[k];
  o.line = line;
  o.kit = kits[k];
  if (o.kit && (!o.onBeforeRender || o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender)) {
    o.onBeforeRender = detail;
  }
  return o;
}

// skinned cel mesh plus skinned outline on one skeleton
function rigged(k, skin, limit, plain?) {
  const g = new THREE.Group() as RigModel,
    bones: RigModel['bones'] = {},
    rest: RigModel['rest'] = {};
  const list = A.rigs[kits[k].s - 1].map((b) => {
    const o = new THREE.Bone();
    o.name = b.n;
    o.position.fromArray(b.p);
    bones[b.n] = o;
    rest[b.n] = o.position.clone();
    if (b.parent) {
      rest[b.n].add(rest[b.parent]);
      bones[b.parent].add(o);
    } else {
      g.add(o);
    }
    return o;
  });
  g.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list),
    mat = toon({ skin }),
    im = inks[skin] || (inks[skin] = inkMat(0.024, skin));
  const now = kits[k].has || !plain ? k : plain;
  const add = (m, line) => {
    const o = dress(new THREE.SkinnedMesh(undefined, m), now, line);
    if (limit) {
      o.boundingSphere = limit.clone();
    } else {
      o.frustumCulled = false;
    }
    g.add(o);
    o.bind(sk, new THREE.Matrix4());
    return o;
  };
  g.mesh = add(mat, 0);
  g.line = add(im, 1);
  g.mesh.castShadow = g.mesh.receiveShadow = true;
  if (!kits[k].has) {
    when(k, () => {
      dress(g.mesh, k, 0);
      dress(g.line, k, 1);
    });
  }
  return Object.assign(g, {
    bones,
    rest,
    mat,
    inkMat: im,
    skeleton: sk,
    dispose() {
      mat.dispose();
      g.mat2?.dispose();
      sk.dispose();
    },
  });
}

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

export const assets: AssetsApi = {
  geo,
  ink,
  BODY,
  INK,
  gunMat,
  grips: A.grips,
  // is this mesh here right now
  has: (k) => {
    if (!(k in kits)) {
      return !!geo[k];
    }
    // a weapon of the packs is here when everything it needs is
    return MORE[k] ? packs[kits[k].pack].has : kits[k].has;
  },
  // send for a mesh nobody shows yet
  want(k) {
    if (kits[k] && !assets.has(k)) {
      when(k);
    }
  },
  light: (k) => kits[k]?.far,
  // is everything a pack name or list stands for here. ready('match') = all a match needs
  ready: (k) => (k == 'match' ? MATCH : [k]).every((p) => packs[p]?.has),
  // cel shaded mesh with an ink outline child. Give it its own toon() material only if it must flash or tint.
  mesh(k, m = BODY, i = INK) {
    const o = dress(new THREE.Mesh(undefined, m), k, 0);
    o.castShadow = o.receiveShadow = true;
    o.add(dress(new THREE.Mesh(undefined, i), k, 1));
    if (kits[k] && !kits[k].has) {
      when(k);
    }
    return o;
  },
  swap(o, k) {
    dress(o, k, 0);
    dress(o.children[0], k, 1);
  },
  // weapon with a skin, as a Group. Barrel points along +z. call g.animate(t) each frame for its moving pieces.
  // g.parts holds the pieces that move, g.second the left one of a pair. g.toy = something else until the real one is here
  // scene: where it will be drawn, see fitted
  gun(k, s = 0, scene = G.scene) {
    if (!drawn(s)) {
      s = 0;
    }
    if (MORE[k] && !assets.has(k)) {
      assets.want(k);
      const q = MORE[k].stand || 'shotgun',
        g = Object.assign(assets.gun(MORE[q] ? 'shotgun' : q, s, scene), { toy: true });
      if (WEAPONS[k].two) {
        g.second = assets.gun('shotgun', s, scene);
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
    const mesh = (k) => {
        const o = assets.mesh(k);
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
    const m = mesh(saw || (kits[own]?.has ? own : k));
    g.add(m);
    g.body = m;
    g.parts = {};
    g.moving = [];
    for (const n of moving[k] || []) {
      const o = (g.parts[n] = mesh((saw || k) + '_' + n));
      o.name = n;
      g.add(o);
      g.moving.push(o);
    }
    if (!saw && kits[own] && !kits[own].has) {
      when(own, () => assets.swap(m, own));
    }
    if (k == 'minigun') {
      const b = new THREE.Group(),
        q = mesh('barrels');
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
      o.add(mesh(kits[k + '_left'] ? k + '_left' : k));
      for (const q of g.moving) {
        o.add((o.parts[q.name] = mesh(k + '_' + q.name)));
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
            const o = mesh(n);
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
  },
  // builds a skin ahead of time. Gives a promise
  wear: (s) =>
    new Promise<void>((r) => {
      if (!drawn(s) || fitted(s, G.scene, r)) {
        r();
      }
    }),
  fitted: (s, scene) => fitted(s, scene),
  // another body on the bones of one that is there: what a monster of Horror wears instead of its own. [body, outline]
  skinned(k, g) {
    return [g.mat, g.inkMat].map((m, line) => {
      const o = dress(new THREE.SkinnedMesh(undefined, m), k, line);
      o.boundingSphere = LIMIT.clone();
      g.add(o);
      o.bind(g.skeleton, new THREE.Matrix4());
      return o;
    });
  },
  // Rigged monke facing +z, so L is the +x side. Bones have zero rotation at rest.
  // Returns a Group with .bones{name}, .mesh, .hat (on the head) and .jet (on the chest), .mat (own flash uniforms: mat.userData.u), .dispose()
  body(char = 0, fit = 0) {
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
      const o = assets.mesh(k, m2, i2),
        r = g.rest[b];
      o.position.set(-r.x, -r.y, -r.z);
      g.bones[b].add(o);
      return o;
    };
    g.hat = on(`t${char}_${f}`, 'head');
    g.jet = on('jet', 'chest');
    g.live = liven(g, fit);
    return g;
  },
  // A fur is a program for the graphics card too. One monke in it is kept for each scene, so it is built only once, on the
  // side. False while it is not ready. change = what that scene does to the material of a body
  furred(fit, scene, change) {
    if (!FITS[fit][2].skin) {
      return true;
    }
    const k = fit + scene.uuid;
    let d = furs.get(k);
    if (!d) {
      furs.set(k, (d = { ok: false, body: assets.body(0, fit) }));
      change?.(d.body);
      Promise.race([G.gl.compileAsync(d.body, G.cam, scene), sleep(4000)])
        .catch(() => {})
        .then(() => {
          d.ok = true;
        });
    }
    return d.ok;
  },
  // First person forearm pointing along +z, palm down. L has its thumb on -x. Bones fore, hand, grip, tip, thumb. setGrip(0 open .. 1 fist)
  arm(side = 'R', char = 0, fit = 0, own) {
    if (own && kits[own + side]) {
      const g = rigged(own + side, 0, null),
        q = side == 'L' ? -1 : 1,
        b = g.bones;
      g.setGrip = (k) => {
        b.grip.rotation.x = 1.6 * k;
        b.tip.rotation.x = 1.75 * k;
        b.thumb.rotation.set(0.5 * k, -0.75 * q * k, 0);
        g.grip = k;
      };
      g.setGrip(0.25);
      return g;
    }
    const s = kits[`arm${side}r_${fit}`] ? '_' + fit : char || '',
      g = rigged(`arm${side}r${s}`, FITS[fit][2].skin || 0, null, `arm${side}r`),
      q = side == 'L' ? -1 : 1,
      b = g.bones;
    g.setGrip = (k) => {
      b.grip.rotation.x = 1.6 * k;
      b.tip.rotation.x = 1.75 * k;
      b.thumb.rotation.set(0.5 * k, -0.75 * q * k, 0);
      g.grip = k;
    };
    g.setGrip(0.25);
    return g;
  },
  // For pictures of things ('gun:rpg:3', 'pow:speed', 'fit:2:0', 'char:1'): true when every mesh is here, otherwise sends for them
  picture(key) {
    const [kind, a, b] = key.split(':'),
      c = kind == 'char' ? a : b || 0,
      f = kind == 'fit' ? meshFit(+a) : 0;
    let meshes = [`m${c}_${f}`, 'jet'];
    if (kind == 'pow') {
      meshes = [POWERS[a]?.mesh];
    } else if (kind == 'gun') {
      meshes = [a, ALL[b]?.own ? a + b : a, a == 'minigun' ? 'barrels' : a, ...((A.boxes[a] && ALL[b]?.gear) || [])];
    }
    const need = meshes.filter((k) => kits[k] && !assets.has(k));
    for (const k of need) {
      when(k);
    }
    return !need.length;
  },
  // the menu: core and what you wear. Then the match files. Both give a promise, progress gets 0..1
  first(progress) {
    const { char, fit } = G.save.data,
      own = `m${char}_${meshFit(fit)}`;
    return group(['core', packs[own] ? own : 'm0_0'], progress);
  },
  rest: (progress) => group(MATCH, progress),
};
async function group(names, progress) {
  const all = names.map((k) => packs[k]),
    size = all.reduce((a, p) => a + p.size, 0);
  const tell = () => progress?.(all.reduce((a, p) => a + (p.has ? p.size : p.got * 0.97), 0) / size),
    t = setInterval(tell, 80);
  try {
    await Promise.all(names.map(load));
    tell();
  } finally {
    clearInterval(t);
  }
}
G.assets = assets;
