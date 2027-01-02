// Sculpted things on maps. Sculpted in tools/things/<group>.js, baked by tools/export.js into one small pack for each
// group: the list src/things/<group>.data.js and the meshes js/data/thing_<group>.*.bin. Nothing is fetched before
// somebody needs it. Every shape exists from the start and is filled in place; a pack that never comes leaves a plain
// box, nothing breaks. How they get onto a map: thing() and crowd() in world/build.
// A pack that failed is asked for again by itself; what was built with boxes meanwhile hears of it through arrived().
//
// Used by the world and maps on every screen, and by dev/check.maps.js without a browser (no fetching there).
// State it owns: the shapes and their shared geometries, which live as long as the page.
// Careful: geometry from geo() is shared by everybody, so do not change or dispose it.
import * as THREE from 'three';
import { unpack } from './unpack.ts';
import { download } from './download.ts';

const shapes: Record<string, any> = {},
  groups = {};
// a thing is named <group>_<name>
export const groupOf = (name) => name.slice(0, name.indexOf('_'));

// name → { n: number of points, 0 until it is here, P places, N normals, C colours, G gloss, light and paint, I triangles, Q the outline, K its triangles }
export const shape = (name) => (shapes[name] ||= { name, n: 0, geo: new Map() });

// fetches groups. Never fails: the promise is done when they are here, or when they will not come
export const need = (...names) =>
  Promise.all([...new Set(names.flat())].filter(Boolean).map((g) => (groups[g] ||= { job: load(g) }).job));
export const here = (...names) => names.flat().every((g) => !g || groups[g]?.done);
// runs f once all of these are really here: at once, or after a later try
const hoping: [string[], () => void][] = [];
export function arrived(names: string[], f: () => void) {
  if (here(names)) {
    f();
  } else {
    hoping.push([names, f]);
  }
}
const lists: Record<string, any> = {},
  fails: Record<string, number> = {};
// every group that was asked for, and how far a list of them is in bytes (a guess until its list is here)
export const asked = () => Object.keys(lists);
export function progress(names: Iterable<string>) {
  let all = 0,
    have = 0;
  for (const g of names) {
    const size = lists[g]?.size || 3e5;
    all += size;
    have += here(g) ? size : Math.min(lists[g]?.got || 0, size) * 0.97;
  }
  return { all, have };
}

async function load(g) {
  lists[g] ||= {};
  let list: Record<string, any> = {},
    b = null;
  try {
    list = (await import(`./things/${g}.data.js`)).default;
    lists[g] = list;
    // without a browser (dev/check.maps.js) there is nothing to fetch and nothing to look at
    if (document.baseURI) {
      b = await download(list);
    }
  } catch (e) {
    console.warn('things ' + g, e.message);
  }
  const mesh = list.mesh || {};
  for (const k in mesh) {
    shape(k);
  }
  for (const k in shapes) {
    if (groupOf(k) == g) {
      try {
        if (b && mesh[k]) {
          open(shapes[k], b, mesh[k]);
        } else {
          box(shapes[k], mesh[k]);
        }
      } catch (e) {
        console.warn(k, e.message);
        box(shapes[k], mesh[k]);
      }
    }
  }
  if (b) {
    groups[g].done = true;
    for (let i = hoping.length; i--;) {
      if (here(hoping[i][0])) {
        hoping.splice(i, 1)[0][1]();
      }
    }
  } else if (document.baseURI) {
    // the next one to ask tries again, and so does a clock, as most ask only once
    setTimeout(() => {
      delete groups[g];
    });
    setTimeout(() => need(g), Math.min(30000, 2000 * 2 ** (fails[g] = (fails[g] | 0) + 1)));
  }
}

function open(s, b, [at, , n, t, ink, mx, w]) {
  const u = unpack(b, at, { n, t }),
    f = mx / 32767;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Float32Array(n * 3),
    G = new Uint8Array(n * 4);
  let top = 0,
    out = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      P[i * 3 + j] = u.p[i * 4 + j] * f;
      N[i * 3 + j] = u.N[i * 4 + j] / 127;
      C[i * 3 + j] = (u.c[i * 4 + j] / 255) ** 2;
    }
  }
  for (let i = 0; i < n; i++) {
    G[i * 4] = u.m[i * 4];
    G[i * 4 + 1] = u.m[i * 4 + 2];
    G[i * 4 + 2] = 255;
    G[i * 4 + 3] = u.m[i * 4 + 1];
    if (G[i * 4 + 3] > 127) {
      top = Math.max(top, light(C, i));
    }
  }
  // the triangles with an outline come first, and so do their points
  for (let i = 0; i < ink; i++) {
    out = Math.max(out, u.i[i] + 1);
  }
  Object.assign(s, { P, N, C, G, I: u.i, out, ink, w, top, n, box: false });
  for (const [tint, q] of s.geo) {
    dress(s, tint, q);
  }
}
function box(s, q) {
  if (s.n) {
    return;
  }
  const [a, b, c, d, e, f] = q?.[7] || [-0.5, 0, -0.5, 0.5, 1, 0.5],
    g = new THREE.BoxGeometry(d - a, e - b, f - c).translate((a + d) / 2, (b + e) / 2, (c + f) / 2),
    n = g.attributes.position.count;
  Object.assign(s, {
    P: g.attributes.position.array,
    N: g.attributes.normal.array,
    C: new Float32Array(n * 3).fill(0.35),
    G: new Uint8Array(n * 4),
    I: g.index.array,
    out: n,
    ink: g.index.count,
    w: 0.03,
    top: 0,
    n,
    box: true,
  });
  for (const [tint, p] of s.geo) {
    dress(s, tint, p);
  }
}
const light = (C, i) => C[i * 3] * 0.3 + C[i * 3 + 1] * 0.59 + C[i * 3 + 2] * 0.11;
// the colours with the paint (sk: 1 when sculpted) in another colour. Its shade stays
export function painted(s, tint) {
  if (!tint || !s.top) {
    return s.C;
  }
  const C = s.C.slice(),
    c = new THREE.Color(tint);
  for (let i = 0; i < s.n; i++) {
    if (s.G[i * 4 + 3] > 127) {
      const k = light(s.C, i) / s.top;
      C[i * 3] = c.r * k;
      C[i * 3 + 1] = c.g * k;
      C[i * 3 + 2] = c.b * k;
    }
  }
  return C;
}
// the outline: pushed out along the normals, as wide in metres at every size
export function hull(s, size = 1) {
  const Q = new Float32Array(s.out * 3),
    w = s.w / size;
  for (let i = 0; i < Q.length; i++) {
    Q[i] = s.P[i] + s.N[i] * w;
  }
  return Q;
}
// shared by everything that shows it: [body, outline]
export function geo(name, tint = '') {
  const s = shape(name);
  let q = s.geo.get(tint);
  if (!q) {
    s.geo.set(tint, (q = [new THREE.BufferGeometry(), new THREE.BufferGeometry()]));
    for (const g of q) {
      g.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      g.userData.thing = name;
    }
    if (s.n) {
      dress(s, tint, q);
    } else {
      need(groupOf(name));
    }
  }
  return q;
}
function dress(s, tint, [g, q]) {
  const put = (k, a, n, norm?) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
  put('position', s.P, 3);
  put('normal', s.N, 3);
  put('color', painted(s, tint), 3);
  put('aG', s.G, 4, true);
  g.setIndex(new THREE.BufferAttribute(s.I, 1));
  q.setAttribute('position', new THREE.BufferAttribute(hull(s), 3));
  q.setIndex(new THREE.BufferAttribute(s.I.slice(0, s.ink), 1));
  for (const o of [g, q]) {
    o.boundingBox = o.boundingSphere = null;
  }
}
