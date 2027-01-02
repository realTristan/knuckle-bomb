// What there is to load: the mesh lists (assets.data.js, the weapon packs, avatars), one record per mesh (kits) with its
// empty geometry, one per file (packs), and the fetching of them. load() unzips a file and fills its meshes a few
// milliseconds at a time, so the loading bar keeps moving. watch() says how far a list of meshes is.
// Careful: most callers ask once and then wait, so a file that failed is asked for again by itself, for as long as the
// page lives, with longer pauses (and at once when the line comes back). A failure must never be final.
import * as THREE from 'three';
import { GEARS } from '../skins/index.ts';
import { download } from '../download.ts';
import { ASSETS as A } from '../assets.data.js';
import fits from '../avatars.data.js';
import a from '../guns/a.data.js';
import b from '../guns/b.data.js';
import c from '../guns/c.data.js';
import d from '../guns/d.data.js';
import e from '../guns/e.data.js';
import f from '../guns/f.data.js';
import g from '../guns/g.data.js';
import h from '../guns/h.data.js';
import { MORE } from '../guns/index.ts';
import packJ from '../guns/j.data.js';
import packI from '../guns/i.data.js';
import { fill } from './fill.ts';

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
export const geo: Record<string, any> = {},
  ink: Record<string, any> = {},
  kits: Record<string, Kit> = {},
  packs: Record<string, Pack> = {};
export const MATCH = ['match', 'power', 'm0_0', 'm1_0', 'm2_0', 'm3_0'];
const NONE = { position: [4, Uint16Array], normal: [4, Int8Array], color: [4, Uint8Array], aM: [4, Uint8Array] };
export const empty: Record<string, any> = {};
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
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const at16 = (a) => new THREE.BufferAttribute(a, 1);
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
      later(p);
      throw e;
    }))
  );
}
const failed = new Set<Pack>();
function later(p: Pack) {
  failed.add(p);
  p.timer ||= setTimeout(() => again(p), Math.min(30000, 1500 * 2 ** (p.fails = (p.fails | 0) + 1)));
}
function again(p: Pack) {
  clearTimeout(p.timer);
  p.timer = 0;
  failed.delete(p);
  if (!p.has) {
    load(p.k).catch((e) => console.warn(e.message));
  }
}
globalThis.addEventListener?.('online', () => [...failed].forEach(again));
// send for these meshes and say how far they are: bytes that are here, bytes in all
export function watch(keys: Iterable<string>) {
  const set = new Set<Pack>();
  for (const k of keys) {
    if (kits[k] && !has(k)) {
      set.add(packs[kits[k].pack]);
      want(k);
    }
  }
  let all = 0,
    have = 0;
  for (const p of set) {
    all += p.size;
    have += Math.min(p.got, p.size) * 0.97;
  }
  return { all, have, done: !set.size };
}
// runs f when mesh k has arrived, and sends for it
export function when(k, f?) {
  const p = packs[kits[k].pack];
  if (f) {
    p.then.push(f);
  }
  load(p.k).catch((e) => console.warn(e.message));
}
// is this mesh here right now
export function has(k: string): boolean {
  if (!(k in kits)) {
    return !!geo[k];
  }
  // a weapon of the packs is here when everything it needs is
  return MORE[k] ? packs[kits[k].pack].has : kits[k].has;
}
// send for a mesh nobody shows yet
export function want(k: string): void {
  if (kits[k] && !has(k)) {
    when(k);
  }
}
export async function group(names, progress) {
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
