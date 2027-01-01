// The eight zombies of the four areas. Each starts from the loose parts of tools/zombie.js with the clothes recoloured,
// and what it wears is sculpted here and joined into those parts, so it costs no more to draw than a walker.
// They are made a part at a time from the start of a game, long before the first area opens.
import * as THREE from 'three';
import { V, clamp, lerp, rr, pick } from '../core.js';
import { toon, inkMat } from '../toon.js';

const PI = Math.PI, ZOMBIES = 48;
const A = V(), K = new THREE.Color(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const ease = k => k * k * (3 - 2 * k);

// ---------- a small sculptor: signed distance, as tools/forge.js
const mk = (d, b) => ({ d, b });
const El = (c, r) => mk((x, y, z) => {
  x -= c[0]; y -= c[1]; z -= c[2];
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / r[0] / r[0], y / r[1] / r[1], z / r[2] / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}, [...c.map((v, i) => v - r[i]), ...c.map((v, i) => v + r[i])]);
const ball = (c, r) => El(c, [r, r, r]);
const Cp = (a, b, r0, r1 = r0) => {
  const d = b.map((v, i) => v - a[i]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
  return mk((x, y, z) => {
    const X = x - a[0], Y = y - a[1], Z = z - a[2], t = clamp((X * d[0] + Y * d[1] + Z * d[2]) / L, 0, 1);
    return Math.hypot(X - d[0] * t, Y - d[1] * t, Z - d[2] * t) - (r0 + (r1 - r0) * t);
  }, [...a.map((v, i) => Math.min(v - r0, b[i] - r1)), ...a.map((v, i) => Math.max(v + r0, b[i] + r1))]);
};
const Bx = (c, h, r = .04) => mk((x, y, z) => {
  const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, e = Math.abs(z - c[2]) - h[2] + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0) - r;
}, [...c.map((v, i) => v - h[i]), ...c.map((v, i) => v + h[i])]);
const bd = (b, x, y, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5]));
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const U = (k, ...f) => {
  f = f.flat();
  const b = [0, 1, 2, 3, 4, 5].map(i => (i < 3 ? Math.min : Math.max)(...f.map(q => q.b[i])) + (i < 3 ? -k : k) * .3);
  return mk((x, y, z) => { let m = 99; for (const q of f) if (bd(q.b, x, y, z) <= m + k) m = smin(m, q.d(x, y, z), k); return m; }, b);
};
const Su = (k, a, ...f) => { f = f.flat(); return mk((x, y, z) => { let m = a.d(x, y, z); for (const q of f) m = -smin(-m, q.d(x, y, z), k); return m; }, a.b); };
const In = (a, c) => mk((x, y, z) => Math.max(a.d(x, y, z), c.d(x, y, z)), a.b);
// a tube through points, as thick at each as rs says
const Tu = (k, pts, rs) => U(k, pts.slice(1).map((p, i) => Cp(pts[i], p, Array.isArray(rs) ? rs[i] : rs, Array.isArray(rs) ? rs[i + 1] : rs)));
const Ring = (c, R, r, flat = 1) => mk((x, y, z) => Math.hypot(Math.hypot(x - c[0], (z - c[2]) / flat) - R, y - c[1]) - r,
  [c[0] - R - r, c[1] - r, c[2] - (R + r) * flat, c[0] + R + r, c[1] + r, c[2] + (R + r) * flat]);
const Loop = (c, R, r) => mk((x, y, z) => Math.hypot(Math.hypot(x - c[0], y - c[1]) - R, z - c[2]) - r, [c[0] - R - r, c[1] - R - r, c[2] - r, c[0] + R + r, c[1] + R + r, c[2] + r]);
const P = (f, c, o = {}) => ({ f, c, o });

function meshSDF(f, c) {
  const b = f.b, m = c * 2, ox = b[0] - m, oy = b[1] - m, oz = b[2] - m;
  const nx = Math.ceil((b[3] + m - ox) / c) + 1, ny = Math.ceil((b[4] + m - oy) / c) + 1, nz = Math.ceil((b[5] + m - oz) / c) + 1;
  const v = new Float32Array(nx * ny * nz), S = 5, far = S * c * .87 * 1.7;
  // blocks well away from the surface are not worth walking through
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const q = f.d(ox + (i + S / 2) * c, oy + (j + S / 2) * c, oz + (k + S / 2) * c), skip = Math.abs(q) > far;
    for (let z = k; z < Math.min(k + S, nz); z++) for (let y = j; y < Math.min(j + S, ny); y++) for (let x = i; x < Math.min(i + S, nx); x++) v[x + nx * (y + ny * z)] = skip ? q : f.d(ox + x * c, oy + y * c, oz + z * c);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], g = new Float32Array(8);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = x + nx * (y + ny * z);
    let s = 0;
    for (let t = 0; t < 8; t++) { g[t] = v[o + (t & 1) + nx * ((t >> 1 & 1) + ny * (t >> 2))]; if (g[t] < 0) s++; }
    if (!s || s == 8) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, d] of E) if (g[a] < 0 != g[d] < 0) {
      const t = g[a] / (g[a] - g[d]);
      px += (a & 1) + ((d & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((d >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((d >> 2) - (a >> 2)) * t; n++;
    }
    id[o] = pos.length / 3;
    pos.push(ox + (x + px / n) * c, oy + (y + py / n) * c, oz + (z + pz / n) * c);
  }
  const quad = (a, b, d, e, flip) => { if (a >= 0 && b >= 0 && d >= 0 && e >= 0) flip ? idx.push(a, b, d, a, d, e) : idx.push(a, d, b, a, e, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = x + nx * (y + ny * z), s = v[o] < 0;
    if (s != v[o + 1] < 0) quad(id[o - nx - nx * ny], id[o - nx * ny], id[o], id[o - nx], s);
    if (s != v[o + nx] < 0) quad(id[o - 1 - nx * ny], id[o - 1], id[o], id[o - nx * ny], s);
    if (s != v[o + nx * ny] < 0) quad(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], s);
  }
  const N = [], e = c * .35;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const a = f.d(x + e, y, z) - f.d(x - e, y, z), b2 = f.d(x, y + e, z) - f.d(x, y - e, z), d = f.d(x, y, z + e) - f.d(x, y, z - e), l = Math.hypot(a, b2, d) || 1;
    N.push(a / l, b2 / l, d / l);
  }
  return { pos, N, idx };
}

// ---------- fewer triangles: edges are folded away, cheapest first, by how far the surface would move (quadrics)
function thin({ pos, N, idx }, fine) {
  const n = pos.length / 3, q = new Float64Array(n * 10), tri = [], of = Array.from({ length: n }, () => []);
  const cross = (a, b, c) => {
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  let area = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]], c = cross(...t), l = Math.hypot(...c);
    area += l / 2;
    for (const v of t) of[v].push(tri.length);
    tri.push(t);
    if (!l) continue;
    const p = [c[0] / l, c[1] / l, c[2] / l];
    p.push(-(p[0] * pos[t[0] * 3] + p[1] * pos[t[0] * 3 + 1] + p[2] * pos[t[0] * 3 + 2]));
    for (const v of t) for (let a = 0, k = v * 10; a < 4; a++) for (let b = a; b < 4; b++) q[k++] += p[a] * p[b];
  }
  const cost = (u, v) => {
    const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 1];
    let sum = 0;
    for (let a = 0, k = 0; a < 4; a++) for (let b = a; b < 4; b++, k++) sum += (q[u * 10 + k] + q[v * 10 + k]) * p[a] * p[b] * (a == b ? 1 : 2);
    return sum;
  };
  // u goes onto v, unless that would turn a triangle over
  const fold = (u, v) => {
    for (const i of of[u]) {
      const t = tri[i];
      if (!t || t.includes(v)) continue;
      const a = cross(...t), b = cross(...t.map(w => (w == u ? v : w)));
      if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] <= .3 * Math.hypot(...a) * Math.hypot(...b)) return false;
    }
    for (const i of of[u]) {
      const t = tri[i];
      if (!t) continue;
      if (t.includes(v)) { tri[i] = null; left--; } else { t[t.indexOf(u)] = v; of[v].push(i); }
    }
    of[u] = [];
    for (let k = 0; k < 10; k++) q[v * 10 + k] += q[u * 10 + k];
    return true;
  };
  const want = Math.max(48, area * fine);
  let left = tri.length;
  for (let most = 1e-8; left > want && most < 2e-3; most *= 3) for (let i = 0; i < tri.length && left > want; i++) {
    for (let e = 0; e < 3 && tri[i]; e++) {
      const u = tri[i][e], v = tri[i][(e + 1) % 3];
      if (cost(u, v) < most) fold(u, v); else if (cost(v, u) < most) fold(v, u);
    }
  }
  // only the corners still used
  const to = new Map(), P = [], M = [], I = [];
  for (const t of tri) if (t) for (const v of t) {
    if (!to.has(v)) { to.set(v, to.size); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); M.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); }
    I.push(to.get(v));
  }
  return { pos: P, N: M, idx: I };
}

// ---------- parts: plain lists, out = outlined triangles, rest = the others
const empty = () => ({ p: [], n: [], c: [], m: [], out: [], rest: [] });
// sculpted shapes onto a list. Colours are kept as square roots, like the baked meshes
function add(G, parts, cell = .036) {
  for (const q of parts) {
    const r = thin(meshSDF(q.f, cell * (q.o.cs || 1)), q.o.cf ? 320 : 120), base = G.p.length / 3, line = q.o.e || q.o.nl ? G.rest : G.out;
    for (let i = 0; i < r.pos.length; i += 3) {
      const x = r.pos[i], y = r.pos[i + 1], z = r.pos[i + 2];
      K.set(q.o.cf ? q.o.cf(x, y, z) : q.c);
      // a little shade where shapes meet
      let dark = 0;
      if (!q.o.e) {
        const h = .09;
        let m = h;
        for (const s of parts) if (!s.o.e && bd(s.f.b, x, y, z) < h * 2) m = Math.min(m, s.f.d(x + r.N[i] * h, y + r.N[i + 1] * h, z + r.N[i + 2] * h));
        dark = clamp((h - m) / h, 0, 1) * .4;
      }
      const s = 1 - dark;
      G.p.push(x, y, z); G.n.push(r.N[i], r.N[i + 1], r.N[i + 2]);
      G.c.push(Math.sqrt(K.r * s), Math.sqrt(K.g * s), Math.sqrt(K.b * s), 1);
      G.m.push(q.o.m ? .9 : q.o.cl ? .6 : 0, 0, q.o.e ? 1 : 0, 0);
    }
    for (const i of r.idx) line.push(i + base);
  }
  return G;
}
// a copy of a baked part. paint(x, y, z, colour, what it was) may change the colour, keeping the shading
const WAS = Object.entries({ fur: '#6f8f55', violet: '#7a6a92', cloth: '#a35b45', pants: '#46668a', skin: '#b3bd8c' }).map(([k, h]) => {
  const c = new THREE.Color(h), s = c.r + c.g + c.b;
  return { k, r: c.r / s, g: c.g / s, b: c.b / s, l: lum(c) };
});
function lum(c) { return c.r * .3 + c.g * .6 + c.b * .1; }
function copy(geo, paint) {
  const G = empty(), a = geo.attributes, n = a.position.count, C = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i);
    let r = a.color.getX(i) ** 2, g = a.color.getY(i) ** 2, b = a.color.getZ(i) ** 2;
    const lit = a.aM.getZ(i) < .5, s = r + g + b || 1;
    if (lit && paint) {
      let was = null, near = .075;
      for (const w of WAS) { const d = Math.hypot(r / s - w.r, g / s - w.g, b / s - w.b); if (d < near) { near = d; was = w; } }
      const l = lum({ r, g, b }), to = paint(x, y, z, was?.k, l);
      if (to) {
        C.set(to);
        const shade = was ? clamp(l / was.l, .35, 1.1) : 1;
        r = C.r * shade; g = C.g * shade; b = C.b * shade;
      }
    }
    G.p.push(x, y, z); G.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
    G.c.push(Math.sqrt(r), Math.sqrt(g), Math.sqrt(b), 1);
    G.m.push(a.aM.getX(i), 0, a.aM.getZ(i), 0);
  }
  const ink = geo.userData.ink;
  for (let i = 0; i < geo.index.count; i++) (i < ink ? G.out : G.rest).push(geo.index.getX(i));
  return G;
}
const ATTR = [['position', 'p', 3], ['normal', 'n', 3], ['color', 'c', 4], ['aM', 'm', 4]];
function fill(geo, line, G) {
  const index = [...G.out, ...G.rest];
  for (const [name, k, size] of ATTR) {
    const a = new THREE.Float32BufferAttribute(G[k], size);
    geo.setAttribute(name, a);
    if (name != 'color') line.setAttribute(name, a);
  }
  geo.setIndex(index); line.setIndex(geo.index);
  line.setDrawRange(0, G.out.length);
  geo.computeBoundingSphere(); line.boundingSphere = geo.boundingSphere;
}

// ---------- the eight
const TOOTH = '#fff1c9', GOLD = '#ffc93c', INKC = '#241a38', MUD = '#7a5232', MUD2 = '#5b3a22', STEEL = '#aab4c8', RED = '#e8323c', HAZ = '#ffd21f', OOZE = '#8dff3c', PALE = '#cfeaff';
const metal = { m: 1 }, gloss = { cl: 1 }, glows = { e: 1 }, fine = { cs: .7 };
const dress = (cloth, pants, more = {}) => (x, y, z, was) => (was == 'cloth' ? cloth : was == 'pants' ? pants : more[was]);
const porterCoat = dress('#d62f45', '#2b2a55');
const pyjamas = dress('#8cc6ff', '#78aef2');
const muddy = (x, y, z, was) => was == 'fur' ? MUD : was == 'violet' ? MUD2 : was == 'cloth' ? '#6d6246' : was == 'pants' ? '#4c4636' : was == 'skin' ? '#a98d68' : null;
const spooky = (x, y, z, was, l) => l < .02 ? '#33406a' : was == 'cloth' || was == 'pants' ? '#a9bdf2' : was == 'violet' ? '#b9c4ff' : l > .3 ? '#f4fbff' : PALE;
const hazmat = (x, y, z, was) => was ? HAZ : null;
const glowSkin = (x, y, z, was) => was == 'fur' ? '#79c93a' : was == 'violet' ? '#4fae4a' : was == 'skin' ? '#d4f78a' : null;
const scorched = dress('#3d4a6b', '#2c3350', { violet: '#55607a' });

// each: what it is made from, the paint, and what is joined on. base null: sculpted from nothing
const MADE = {
  // bellhop: red jacket with gold buttons and braid, pillbox cap with a strap
  'porter.body': ['body', porterCoat, () => [
    P(U(0, [.42, .6, .78].flatMap(y => [-.14, .14].map(x => ball([x, y, .37 + (y - .42) * .12], .058)))), GOLD, { m: 1, cs: .6 }),
    P(U(.04, [-1, 1].map(s => El([s * .47, 1.06, 0], [.22, .075, .22]))), GOLD, metal),
    P(Ring([0, 1.07, .13], .24, .06), GOLD, metal)]],
  'porter.arm': ['arm', porterCoat, () => [P(Ring([0, -.34, -.04], .14, .045), GOLD, fine)]],
  'porter.leg': ['leg', porterCoat],
  'porter.head': ['head', null, () => [
    P(Su(.01, U(.03, Cp([.04, 1.04, -.02], [.07, 1.36, -.06], .33, .34)), Bx([0, .86, 0], [.6, .17, .6], 0), Bx([0, 1.68, 0], [.6, .24, .6], 0)), '#d62f45'),
    P(Ring([.05, 1.11, -.03], .33, .045), GOLD, metal), P(ball([.07, 1.47, -.06], .07), GOLD, metal),
    P(Tu(.02, [[-.3, 1.08, .06], [-.5, .68, .28], [-.24, .18, .6], [0, .08, .64]], .028), INKC, fine)]],
  'porter.case': [null, null, () => [
    P(Bx([0, -.42, 0], [.17, .33, .5], .1), '#a8642f', gloss),
    P(U(0, [-.27, .27].map(z => Bx([0, -.42, z], [.185, .345, .055], .02))), '#5a3418'),
    P(Tu(.03, [[0, -.1, -.16], [0, .02, -.1], [0, .02, .1], [0, -.1, .16]], .04), INKC),
    P(El([-.17, -.34, .02], [.03, .13, .13]), '#7fd8ff', fine), P(El([.17, -.52, -.1], [.03, .1, .14]), GOLD, fine),
    // a sock that did not make it in
    P(Tu(.03, [[0, -.7, .46], [0, -.84, .58], [0, -.8, .72]], [.05, .07, .05]), '#f1f6ff', fine)]],
  // pyjamas and a long floppy night cap
  'sleeper.body': ['body', pyjamas, () => [P(U(0, [.34, .56, .78].map(y => ball([0, y, .39 + (y - .34) * .1], .055))), '#f1f6ff', { cs: .6 }), P(Ring([0, .2, .01], .33, .04, .8), '#f1f6ff'),P(U(.03, [-1, 1].map(s => Cp([0, .9, .4], [s * .24, 1.07, .3], .05, .085))), '#f1f6ff', fine)]],
  'sleeper.arm': ['arm', pyjamas, () => [P(Ring([0, -.9, .08], .14, .05), '#f1f6ff', fine)]],
  'sleeper.leg': ['leg', pyjamas],
  'sleeper.head': ['head', null, () => [
    P(Tu(.1, [[0, 1.02, -.05], [.14, 1.38, -.16], [.52, 1.5, -.2], [.86, 1.24, -.14], [.96, .84, -.06]], [.42, .25, .14, .09, .05]), '#5a6fe0'),
    P(U(0, [[.06, 1.24, .22], [-.2, 1.14, .24], [.3, 1.42, -.02], [.58, 1.46, -.08], [.24, 1.2, -.44], [.82, 1.24, -.04]].map(p => ball(p, .065))), '#f1f6ff', fine),
    P(Ring([0, 1.01, -.04], .41, .09), '#f1f6ff'), P(ball([.98, .73, -.05], .15), '#f1f6ff')]],
  'sleeper.lids': [null, null, () => [
    P(U(0, In(ball([-.23, .55, .48], .196), Bx([-.23, .55, .68], [.22, .22, .2], 0)), In(ball([.25, .52, .52], .115), Bx([.25, .52, .68], [.14, .14, .18], 0))), '#9aa774', { cs: .7 }),
    P(U(0, Cp([-.36, .52, .675], [-.1, .52, .675], .022), Cp([.17, .51, .636], [.33, .51, .636], .018)), INKC, { nl: 1, cs: .55 })]],
  'sleeper.z': [null, null, () => [P(U(0, Cp([-.17, .17, 0], [.17, .17, 0], .055), Cp([.17, .17, 0], [-.17, -.17, 0], .055), Cp([-.17, -.17, 0], [.17, -.17, 0], .055)), '#dff1ff', { e: 1, cs: .7 })]],
  // a car door held in front and a bucket for a helmet
  'tin.body': ['body', null, () => [
    P(Su(.03, U(.04, Bx([0, .28, .68], [.7, .52, .075], .06), Bx([0, .84, .66], [.62, .34, .06], .2)), Bx([0, .86, .66], [.46, .22, .3], .12)), '#4f8fbf',
      metal),
    P(U(0, El([.14, .14, .752], [.17, .13, .02]), El([.24, .08, .752], [.1, .09, .02]), El([-.56, -.12, .752], [.12, .1, .02])), '#a8582a', fine),
    P(Bx([0, .5, .755], [.7, .035, .02], .015), STEEL, metal), P(Bx([.42, .34, .77], [.15, .045, .04], .03), STEEL, metal),
    P(U(.03, Cp([-.64, .64, .7], [-.86, .7, .74], .04), El([-.92, .74, .74], [.13, .1, .09])), '#4f8fbf', metal),
    P(U(0, [-.55, .55].flatMap(x => [-.13, .38].map(y => ball([x, y, .76], .04)))), INKC, fine),
    P(Tu(0, [[-.3, 1.04, .67], [-.22, .9, .67], [-.34, .78, .67]], .016), '#dff6ff', fine)]],
  'tin.head': ['head', null, () => [
    P(Su(.015, Cp([0, 1.04, -.04], [.05, 1.5, -.1], .53, .42), Bx([0, .58, 0], [.7, .24, .7], 0), Bx([0, 1.86, 0], [.7, .42, .7], 0)), STEEL,
      metal),
    P(U(0, El([.27, 1.1, .39], [.12, .09, .06]), El([-.3, 1.34, .3], [.09, .1, .07]), El([-.46, 1.02, -.2], [.06, .12, .1])), '#8a6a55', fine),
    P(Ring([0, .83, -.03], .53, .055), STEEL, metal), P(Ring([.03, 1.22, -.06], .49, .035), '#77829a', fine),
    P(Tu(.02, [[-.53, .86, 0], [-.6, .45, .2], [-.34, .08, .4], [0, -.02, .46]], .028), '#77829a', fine)]],
  // a horseshoe magnet as tall as it is, strapped to its back
  'magnet.body': ['body', dress('#5d6b52', '#54473c'), () => [
    P(Tu(.06, [[-.72, 1.82, -.52], [-.7, .92, -.52], [-.46, .52, -.52], [0, .38, -.52], [.46, .52, -.52], [.7, .92, -.52], [.72, 1.82, -.52]], .19), RED, gloss),
    P(U(0, [-1, 1].map(s => Cp([s * .72, 1.84, -.52], [s * .725, 2.14, -.52], .2))), '#dfe6f2', metal),
    P(U(.02, [-1, 1].map(s => Tu(.02, [[s * .4, .7, -.42], [s * .46, 1.08, -.06], [s * .3, .82, .34], [-s * .18, .4, .36]], .055))), INKC),
    // what has stuck to it
    P(U(.02, Loop([-.72, 1.46, -.32], .11, .038), Cp([.62, 1.2, -.34], [.94, 1.52, -.3], .035), El([.98, 1.57, -.3], [.09, .11, .04])), '#c9a24a', metal)]],
  'magnet.arm': ['arm', dress('#5d6b52', '#54473c')],
  'magnet.leg': ['leg', dress('#5d6b52', '#54473c')],
  // caked in mud, shovels where its hands were
  'digger.body': ['body', muddy, () => [P(U(.06, ball([.44, 1.04, -.04], .17), ball([-.42, 1.02, .02], .2), ball([-.16, .92, -.36], .19), ball([.26, .66, -.34], .13)), MUD2, { cf: (x, y) => Math.sin(x * 17 + y * 23) > .5 ? MUD : MUD2 })]],
  'digger.arm': ['arm', muddy, () => [
    // a pointed blade and the stump of its handle
    P(U(.06, Bx([0, -1.4, .29], [.3, .18, .06], .04), Cp([-.17, -1.52, .31], [0, -1.86, .36], .11, .02), Cp([.17, -1.52, .31], [0, -1.86, .36], .11, .02), El([0, -1.58, .32], [.22, .22, .055])), STEEL, { m: 1, cf: (x, y) => y < -1.66 + Math.sin(x * 25) * .04 ? MUD : '#aab4c8' }),
    P(U(.03, Cp([0, -.98, .14], [0, -1.24, .25], .16, .1), Bx([0, -1.22, .27], [.16, .045, .11], .03), Cp([0, -1.06, .18], [0, -.94, -.14], .07, .06), Cp([-.14, -.93, -.16], [.14, -.93, -.16], .065)), '#a8743c', fine)]],
  'digger.leg': ['leg', muddy],
  'digger.head': ['head', muddy, () => [
    P(U(.08, El([0, 1.04, -.06], [.42, .18, .38]), ball([.24, 1.12, .06], .15), ball([-.18, 1.14, -.14], .17)), MUD2),
    P(Tu(.02, [[-.02, 1.16, .02], [-.06, 1.4, .06], [.08, 1.5, .12], [.2, 1.4, .18]], [.07, .065, .06, .055]), '#f08a9b', gloss),
    P(U(0, ball([.17, 1.45, .23], .025), ball([.25, 1.42, .2], .025)), INKC, { e: 1, cs: .5 })]],
  'digger.mound': [null, null, () => [
    P(U(.12, El([0, 0, 0], [.85, .34, .85]), ball([.3, .2, .2], .22), ball([-.34, .16, -.1], .26), ball([0, .24, -.3], .2)), MUD, { cf: (x, y, z) => Math.sin(x * 9) * Math.sin(z * 11) > .25 ? MUD2 : MUD }),
    P(U(0, ball([.72, .12, .42], .13), ball([-.66, .1, .56], .1), ball([-.2, .12, -.84], .12)), MUD2)]],
  // see-through, with a wisp where the legs were
  'ghost.body': ['body', spooky, () => [P(Tu(.14, [[0, .14, 0], [0, -.22, -.04], [.14, -.5, -.2], [-.08, -.72, -.48], [.06, -.74, -.82]], [.38, .3, .18, .09, .025]), PALE, { nl: 0 })]],
  'ghost.arm': ['arm', spooky],
  'ghost.head': ['head', spooky, () => [P(Tu(.08, [[0, 1.02, -.08], [.02, 1.36, -.14], [-.14, 1.54, -.32], [-.06, 1.5, -.52]], [.24, .13, .07, .02]), PALE)]],
  'ghost.jaw': ['jaw', spooky],
  // wound up in cables, hair on end
  'sparky.body': ['body', scorched, () => [
    P(U(0, Tu(.02, [[-.46, .95, .18], [-.14, .78, .42], [.28, .62, .38], [.46, .52, 0], [.22, .44, -.34], [-.3, .36, -.28], [-.42, .26, .1], [-.1, .18, .34], [.34, .24, .2]], .06),
      Tu(.02, [[.46, 1.06, .1], [.2, .94, .38], [-.2, .58, .42], [-.46, .52, .04], [-.24, .7, -.38], [.3, .98, -.36], [.46, 1.06, .1]], .052)), '#2b2740', gloss),
    P(Tu(.02, [[-.3, .7, -.36], [-.72, 1.24, -.3], [-.86, 1.62, -.06], [-.6, 1.4, .16], [-.38, .98, .22]], .045), '#2b2740', gloss),
    P(Tu(.02, [[.34, .24, .2], [.62, .04, .3], [.72, -.34, .34]], .045), '#ffb627', gloss),
    P(Bx([.74, -.46, .34], [.11, .13, .08], .04), '#ffb627', gloss), P(U(0, [-.045, .045].map(x => Cp([.74 + x, -.58, .34], [.74 + x, -.72, .34], .022))), STEEL, { m: 1, cs: .55 })]],
  'sparky.arm': ['arm', scorched, () => [P(U(.01, [-.46, -.62, -.78].map((y, i) => Ring([0, y, -.08 + i * .04], .14, .045))), '#2b2740', { cl: 1, cs: .8 })]],
  'sparky.leg': ['leg', scorched],
  'sparky.head': ['head', null, () => [
    P(U(.05, [[-.5, 1.28, 0], [-.3, 1.55, .08], [0, 1.66, -.04], [.3, 1.52, .04], [.52, 1.3, -.06], [-.2, 1.42, -.42], [.22, 1.4, -.44]].map(([x, y, z]) => Cp([x * .4, .98, z * .4], [x, y, z], .1, .008))), '#e9e4ff', { cs: .8 }),
    P(Cp([.4, .98, .12], [.52, 1.12, .16], .07), STEEL, { m: 1, cs: .7 }), P(ball([.6, 1.25, .2], .14), '#fff27a', glows)]],
  'sparky.zap': [null, null, () => [
    P(U(0, [0, 1, 2, 3, 4].map(i => {
      const a = i * 1.257 + .3, c = Math.cos(a), s = Math.sin(a), at = (r, side) => [c * r - s * side, s * r + c * side, Math.sin(i * 2.4) * r * .5];
      return Tu(0, [at(.55, 0), at(.75, .14), at(.9, -.08), at(1.15, .05)], [.05, .045, .035, .008]);
    })), '#fff9a8', { e: 1, cs: .7 })]],
  // hazmat suit gone wrong: hood, air tank, ooze getting out everywhere
  'glow.body': ['body', hazmat, () => [
    P(U(.06, Cp([-.2, .42, -.44], [-.2, 1, -.52], .17), Cp([.2, .42, -.44], [.2, 1, -.52], .17)), '#e8edf5', metal),
    P(U(.03, [-1, 1].map(s => Tu(.02, [[s * .2, 1.14, -.5], [s * .52, 1.24, -.24], [s * .3, 1.12, .24]], .055))), INKC),
    P(Ring([0, .22, .01], .37, .065, .8), INKC), P(Bx([0, .22, .33], [.11, .085, .05], .03), STEEL, metal),
    P(U(.06, El([.18, .64, .36], [.15, .12, .07]), Cp([.2, .6, .38], [.22, .36, .36], .045, .03), ball([.22, .3, .36], .05), El([-.34, .92, .26], [.1, .08, .08])), OOZE, glows)]],
  'glow.arm': ['arm', (x, y, z, was) => was == 'skin' ? '#33304a' : was ? HAZ : null, () => [P(Ring([0, -.96, .11], .15, .055), INKC, fine), P(U(.04, ball([.1, -.44, 0], .07), Cp([.11, -.46, 0], [.12, -.68, .02], .04, .025)), OOZE, { e: 1, cs: .7 })]],
  'glow.leg': ['leg', (x, y, z, was) => y < -.72 ? '#33304a' : was ? HAZ : null],
  'glow.head': ['head', glowSkin, () => [
    P(Su(.03, El([0, .6, -.08], [.78, .76, .68]), El([0, .56, -.06], [.66, .64, .6]), El([0, .45, .6], [.56, .54, .52]), Bx([0, -.2, 0], [1, .36, 1], 0)), HAZ, gloss),
    P(Loop([0, .5, .48], .55, .06), INKC), P(Cp([-.46, .9, .36], [-.2, .68, .74], .018), '#dff6ff', { e: 1, cs: .5 }),
    P(U(.05, ball([.34, 1.22, .1], .1), Cp([.36, 1.2, .14], [.46, .98, .34], .055, .03)), OOZE, { e: 1, cs: .7 })]],
  'glow.puddle': [null, null, () => [
    P(U(.25, El([0, 0, 0], [1, .055, .9]), El([.8, 0, .5], [.4, .05, .36]), El([-.76, 0, -.42], [.46, .05, .4]), El([-.5, 0, .74], [.3, .045, .3]), ball([1.3, 0, -.4], .11)), OOZE, { e: 1, cs: 1.4 }),
    P(U(0, ball([.3, .04, .18], .09), ball([-.36, .04, -.06], .065), ball([.02, .04, -.44], .05)), '#e4ff9a', { e: 1, cs: .8 })]],
};
const SHADOW = /body|head/;

// how each is put together, on top of the walker's build
export function build(walker) {
  const own = (k, more) => ({ ...walker, body: k + '.body', arm: 'arm', tint: [1, 1, 1], kind: k, ...more });
  // head is how big the head is, skull which one it wears
  const parts = (...p) => Object.fromEntries(p.map(([slot, k]) => [slot == 'head' ? 'skull' : slot, k + '.' + slot]));
  const all = k => parts(['arm', k], ['leg', k], ['head', k]);
  return {
    porter: own('porter', all('porter')),
    sleeper: own('sleeper', { ...all('sleeper'), wide: [.84, 1, .86], arms: [.86, 1.04, .86] }),
    tin: own('tin', { skull: 'tin.head', wide: [1.12, 1, 1.08], sh: [.66, .9], legs: [1.25, .95, 1.2], tint: [.92, .98, .95] }),
    magnet: own('magnet', { ...parts(['arm', 'magnet'], ['leg', 'magnet']), wide: [1.04, 1, 1] }),
    digger: own('digger', { ...all('digger'), arms: [1.08, .96, 1.08], sh: [.6, .9], legs: [1.1, .9, 1.1], hip: .87 }),
    ghost: own('ghost', { arm: 'ghost.arm', skull: 'ghost.head', jaw: 'ghost.jaw', leg: null, wide: [.92, 1.04, .92] }),
    sparky: own('sparky', all('sparky')),
    glow: own('glow', { ...all('glow'), wide: [1.16, 1, 1.14], sh: [.66, .88], legs: [1.2, .95, 1.15] }),
  };
}

// ---------- the meshes
let mesh, queue = [], puddles = [], wait = 0;
const made = new Set();
export function init(all, many, mat, ink) {
  mesh = all;
  // the ghost has materials of its own: solid enough to hide its insides, and nearly gone while it fades
  const veil = (op, o) => { const m = toon({ op }); m.depthWrite = o; return m; };
  const thin = veil(.6, true), faint = veil(.22, false), line = inkMat(.028);
  line.transparent = true; line.opacity = .45;
  const blank = () => {
    const g = new THREE.BufferGeometry();
    for (const [name, , size] of ATTR) g.setAttribute(name, new THREE.Float32BufferAttribute([], size));
    return g;
  };
  const make = (name, geo, lines, m, lm, order = 0) => {
    const o = many(geo, m, ZOMBIES, SHADOW.test(name) && m === mat);
    o.setColorAt(0, K.set('#fff'));
    o.renderOrder = order;
    if (lm) {
      o.ink = many(lines, lm, ZOMBIES);
      o.ink.instanceMatrix = o.instanceMatrix;
      o.ink.renderOrder = order && order + 1;
    }
    mesh[name] = o;
    return o;
  };
  for (const name in MADE) {
    const g = blank(), l = blank().deleteAttribute('color'), ghost = name.startsWith('ghost'), flat = /puddle|zap|\.z$/.test(name);
    if (ghost) {
      make(name, g, l, thin, line, 2);
      make(name + '~', g, l, faint, null, 2);
    } else if (name == 'glow.puddle') make(name, g, l, veil(.72, false), null, 1);
    else make(name, g, l, mat, flat ? null : ink);
    mesh[name].lines = l;
  }
  queue = Object.keys(MADE);
}
function cook(name, geo) {
  if (made.has(name)) return;
  made.add(name);
  const [base, paint, more] = MADE[name];
  let G = empty();
  if (base) {
    const b = geo['zombie_' + base];
    b.userData.ink = inkCount(geo, base);
    G = copy(b, paint);
  }
  if (more) add(G, more(), name == 'digger.mound' || name == 'glow.puddle' ? .06 : .036);
  fill(mesh[name].geometry, mesh[name].lines, G);
}
let INKS;
const inkCount = (geo, base) => { const n = INKS['zombie_' + base].drawRange.count; return Number.isFinite(n) ? n : geo['zombie_' + base].index.count; };
// one part every few frames until all are there
export function prepare(assets) {
  INKS = assets.ink;
  if (!queue.length || (wait = (wait + 1) % 4)) return;
  cook(queue.shift(), assets.geo);
}
// a zombie of this kind is here now: whatever it needs is made at once
export function need(kind, assets) {
  INKS = assets.ink;
  if (made.has(kind)) return;
  made.add(kind);
  for (const name in MADE) if (name.startsWith(kind + '.')) cook(name, assets.geo);
}
export function clear() { puddles.length = 0; }

// ---------- how they move. Only z.sp and z.sk say what special thing is going on
const special = z => (z.sp > 0 ? { sk: z.sk, sp: clamp(z.sp, 0, 1) } : { sk: '', sp: 0 });
export function pose(z, Q, v, t, dead) {
  const { sk, sp } = dead ? { sk: '', sp: 0 } : special(z), s = z.seed % 997, go = z.act == 'walk', busy = z.act == 'swing' || z.act == 'rise';
  const walk = Math.min(1, v.speed / 2), step = Math.sin(v.ph);
  if (z.k == 'porter') {
    // hauling: bent to one side, the case arm trailing
    if (!busy) { Q.aR = .5 + step * .06 * walk; Q.oR = -.24; Q.roll += .1; Q.lean += .1; }
    if (sk == 'throw') {
      const up = ease(clamp(sp / .5, 0, 1)), go2 = ease(clamp((sp - .55) / .12, 0, 1)), back = ease(clamp((sp - .75) / .25, 0, 1));
      Q.aR = lerp(lerp(lerp(.5, 2.3, up), -2.1, go2), .5, back); Q.oR = -.3;
      Q.aL = lerp(-1.4 * up, -.2, back); Q.twist = (-.7 * up + 1.2 * go2) * (1 - back); Q.lean = .14 - .3 * up + .65 * go2 * (1 - back); Q.jaw = .5 * up;
    }
  } else if (z.k == 'sleeper') {
    if (go) { Q.aL = -1.45 + step * .08; Q.aR = -1.38 - step * .08; Q.hz += .25; }
    if (sk == 'doze') {
      const k = Math.min(1, sp * 8), breath = Math.sin(t * 2 + s);
      Q.lean = lerp(Q.lean, .24 + breath * .03, k); Q.roll = lerp(Q.roll, Math.sin(t * .9 + s) * .09, k);
      Q.hx = lerp(Q.hx, .34 + breath * .07, k); Q.hz = lerp(Q.hz, .42, k); Q.hy *= 1 - k; Q.jaw = lerp(Q.jaw, .1 + breath * .1, k);
      Q.aL = lerp(Q.aL, -.08, k); Q.aR = lerp(Q.aR, -.12, k); Q.lL *= 1 - k; Q.lR *= 1 - k;
    }
  } else if (z.k == 'tin') {
    // both hands on the door
    Q.lean *= .6; Q.hx += .05;
    if (z.act != 'swing') { Q.aL = -1.05 + step * .05; Q.aR = -1.05 - step * .05; Q.oL = .22; Q.oR = -.22; }
    Q.roll += step * .08 * walk; Q.y = Math.abs(Math.cos(v.ph)) * .06 * walk;
  } else if (z.k == 'magnet') {
    if (go) Q.lean += .16;
    if (sk == 'pull') {
      const k = Math.min(1, sp * 5) * Math.min(1, (1 - sp) * 8 + .2), shake = Math.sin(t * 38) * .05;
      Q.lean = lerp(Q.lean, 1.02, k); Q.hx = lerp(Q.hx, -.3, k); Q.aL = lerp(Q.aL, .9 + shake, k); Q.aR = lerp(Q.aR, .9 - shake, k);
      Q.oL = lerp(Q.oL, .75, k); Q.oR = lerp(Q.oR, -.75, k); Q.lL = lerp(Q.lL, -.5, k); Q.lR = lerp(Q.lR, .5, k); Q.roll += shake * k; Q.jaw = lerp(Q.jaw, .7, k);
    }
  } else if (z.k == 'digger' || z.k == 'mole') {
    if (go) { Q.lean += .26; Q.aL = -.55 - step * .8 * walk; Q.aR = -.55 + step * .8 * walk; Q.oL = .22; Q.oR = -.22; }
    if (sk == 'under') {
      // head first down, then up with both shovels in the air
      const down = ease(clamp(sp / .22, 0, 1)), up = ease(clamp((sp - .78) / .22, 0, 1)), depth = down * (1 - up);
      Q.y -= depth * 3.4;
      Q.lean = sp < .5 ? .14 + down * 1.1 : -.25 * (1 - up);
      const dig = Math.sin(t * 30) * .7;
      Q.aL = sp < .5 ? -2.4 + dig : -2.7; Q.aR = sp < .5 ? -2.4 - dig : -2.7; Q.oL = sp < .5 ? .2 : .7; Q.oR = -Q.oL; Q.jaw = .6;
    }
  } else if (z.k == 'ghost') {
    const bob = Math.sin(t * 2.2 + s);
    if (z.act != 'rise') Q.y = .34 + bob * .12;
    if (go || z.act == 'run') { Q.lean = .3 + bob * .04; Q.aL = -1.3 + Math.sin(t * 3 + s) * .25; Q.aR = -1.3 + Math.sin(t * 3 + s + 2) * .25; Q.oL = .3; Q.oR = -.3; Q.hx = -.25; }
    Q.roll = Math.sin(t * 1.4 + s) * .12;
    if (sk == 'fade') { const k = Math.sin(sp * PI); Q.lean += .45 * k; Q.aL -= .5 * k; Q.aR -= .5 * k; Q.jaw = .6 * k; }
  } else if (z.k == 'sparky') {
    // it cannot keep still
    const jerk = Math.sin(t * 23 + s) * Math.max(0, Math.sin(t * 3.1 + s));
    Q.roll += jerk * .07; Q.hz += jerk * .16; Q.aL += jerk * .2; Q.aR -= jerk * .2;
    if (sk == 'zap') {
      const k = Math.min(1, sp * 6), q = Math.sin(t * 55) * .14;
      Q.aL = lerp(Q.aL, -.5 + q, k); Q.aR = lerp(Q.aR, -.5 - q, k); Q.oL = lerp(Q.oL, 1.75 + q, k); Q.oR = lerp(Q.oR, -1.75 + q, k);
      Q.lean = lerp(Q.lean, -.22, k); Q.hx = lerp(Q.hx, -.4, k); Q.roll += q * k * .6; Q.lL = lerp(Q.lL, -.25, k); Q.lR = lerp(Q.lR, .25, k); Q.jaw = .8 * k;
    }
  } else if (z.k == 'glow') {
    if (go) { Q.roll += step * .17 * walk; Q.oL = .34; Q.oR = -.34; }
    if (sk == 'ooze') {
      const k = Math.sin(sp * PI), q = Math.sin(t * 31) * .07;
      Q.y -= .3 * k; Q.lean += .35 * k; Q.hx -= .4 * k; Q.aL = lerp(Q.aL, -.3, k); Q.aR = lerp(Q.aR, -.3, k); Q.oL = lerp(Q.oL, 1, k); Q.oR = lerp(Q.oR, -1, k);
      Q.lL = lerp(Q.lL, -.45, k); Q.lR = lerp(Q.lR, -.45, k); Q.roll += q * k; Q.jaw += .5 * k;
    }
  }
}
// how much bigger its belly is just now
export const swell = (z, t) => (z.k == 'glow' && z.sk == 'ooze' && z.sp > 0 ? Math.sin(clamp(z.sp, 0, 1) * PI) * (.14 + Math.sin(t * 26) * .05) : 0);
// a ghost that is fading is drawn with the faint meshes
export const faded = (z, name) => (z.k == 'ghost' && z.sk == 'fade' && z.sp > .12 && z.sp < .88 ? name + '~' : name);

function mound(c, x, y, z, s) {
  c.put(mesh['digger.mound'], M.compose(A.set(x, y, z), c.Q.identity(), c.S.setScalar(s)), c.K);
}
// true when all of it is below ground and only the heap shows
export function under(z, c) {
  if (z.k != 'digger' && z.k != 'mole' || z.sk != 'under' || !(z.sp > 0)) return false;
  const sp = clamp(z.sp, 0, 1), { x, y, z: w } = z.p, buried = sp > .22 && sp < .78;
  c.K.setRGB(1, 1, 1);
  mound(c, x, y, w, z.scale * (buried ? 1 + Math.sin(c.t * 18) * .07 : .6 + Math.sin(Math.min(1, Math.min(sp, 1 - sp) / .22) * PI / 2) * .5));
  if (c.tick) for (let i = 0; i < (buried ? 1 : 3); i++) c.bit('cube', x + rr(-.6, .6), y + .2, w + rr(-.6, .6), rr(-2, 2), rr(2, 5), rr(-2, 2), rr(.09, .2), rr(.3, .7), pick([MUD, MUD2]), 18);
  return buried;
}

// ---------- what it carries and gives off. Called when the zombie's own parts are in place
export function extras(z, c) {
  const k = z.k, { sk, sp } = c.dead ? { sk: '', sp: 0 } : special(z), { x, y, z: w } = z.p, size = z.scale || 1, t = c.t;
  if (k == 'porter') {
    // gone once thrown, back in hand when the next throw is over
    if (sk == 'throw' && sp > .6) return;
    const swing = z.act == 'swing' || sk == 'throw';
    c.piece('porter.case', c.joint(M2, c.ARM, -.04, -1.22, .2, swing ? 0 : -c.P.aR * .85, 0, swing ? 0 : .1));
    if (c.tick && !c.dead && !swing && c.speed > 1) c.bit('puff', x + Math.sin(z.yaw) * .7, y + .15, w + Math.cos(z.yaw) * .7, 0, .5, 0, rr(.15, .3), .5, '#b39a76', 0, '#6e5844', .5);
  } else if (k == 'sleeper' && sk == 'doze') {
    c.piece('sleeper.lids', c.HEAD);
    for (let i = 0; i < 3; i++) {
      const a = (t * .45 + i / 3 + (z.seed % 10) / 10) % 1, s = (.35 + a * .75) * Math.min(1, (1 - a) * 4) * size;
      c.put(mesh['sleeper.z'], M.compose(A.set(x + (.4 + a * .7 + Math.sin(a * 9) * .14) * size, y + (3 + a * 1.5) * size, w), c.cam, c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
    }
  } else if (k == 'magnet' && sk == 'pull' && c.tick) {
    // bits of scrap fly in from the front
    const fx = -Math.sin(z.yaw), fz = -Math.cos(z.yaw);
    for (let i = 0; i < 3; i++) {
      const d = rr(2.5, 7), side = rr(-.35, .35) * d, h = rr(.3, 2.6), px = x + fx * d - fz * side, pz = w + fz * d + fx * side, life = .3;
      c.bit('cube', px, y + h, pz, (x - px) / life, (1.9 * size - h) / life, (w - pz) / life, rr(.07, .15), life * .9, pick(['#ff5a6a', '#dfe6f2', '#7fb8ff']));
    }
  } else if (k == 'sparky' && !c.dead) {
    // a crackle now and then, and a storm of it when it zaps
    const zap = sk == 'zap', beat = t * 14 + z.seed % 97 | 0;
    if (zap || Math.sin(beat * 12.9898) > .45) {
      const s = size * (zap ? .9 + sp * .8 + Math.sin(t * 40) * .15 : .45);
      c.put(mesh['sparky.zap'], M.compose(A.set(x + (zap ? 0 : Math.sin(beat * 7.3) * .4), y + (zap ? 1.8 : 1.6 + Math.sin(beat * 3.1) * .8) * size, w), c.spin(beat * 2.4), c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
    }
    if (c.tick && (zap || Math.random() < .25)) for (let i = zap ? 4 : 1; i--;) c.bit('cube', x + rr(-.5, .5) * size, y + rr(.6, 2.8) * size, w + rr(-.5, .5) * size, rr(-4, 4) * (zap ? 1.6 : .6), rr(-1, 4), rr(-4, 4) * (zap ? 1.6 : .6), rr(.05, .1), rr(.15, .35), pick(['#fff9a8', '#8fe6ff', '#ffffff']), 12);
  } else if (k == 'glow') {
    if (c.dead) return;
    let last = c.v.puddle;
    if (sk == 'ooze') {
      if (!last || last.done) puddles.push(last = c.v.puddle = { x, y, z: w, born: c.now, sp: 0, size, turn: (z.seed % 628) / 100, done: false });
      last.sp = Math.max(last.sp, sp);
    } else if (last) last.done = true;
    if (c.tick && Math.random() < (sk == 'ooze' ? 1 : .12)) c.bit('cube', x + rr(-.5, .5) * size, y + rr(.8, 2.2) * size, w + rr(-.5, .5) * size, rr(-.4, .4), rr(-.5, 1), rr(-.4, .4), rr(.07, .13), .6, pick([OOZE, '#c9ff5a']), 14);
  }
}
// the puddles stay a while after the zombie has moved on, then dry up
export function drawPuddles(c) {
  for (let i = puddles.length; i--;) {
    const p = puddles[i], age = c.now - p.born;
    if (age > 6 || age < 0) { puddles.splice(i, 1); continue; }
    const s = ease(clamp(p.sp * 1.3, 0, 1)) * clamp((6 - age) / 1.5, 0, 1) * p.size * 1.15;
    c.put(mesh['glow.puddle'], M.compose(A.set(p.x, p.y + .05, p.z), c.spin(p.turn), c.S.setScalar(s)), c.K.setRGB(1, 1, 1));
  }
}
