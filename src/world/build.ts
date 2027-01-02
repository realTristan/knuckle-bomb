// What maps are made of: blocks to break, smooth scenery with an ink outline, and the materials of both.
// js/maps/README.md says how to put a map together with it.
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { TIME, torchlit, setBack } from '../toon.ts';
import type { Cell, MapData, Spot } from '../types/world.ts';
import { shape, geo, hull as rind, painted, need, groupOf, arrived } from '../things.ts';
import { UNIT } from './bend.ts';
import { level } from './shapes.ts';

// cells across and half of that, for the map in use: see newMap
export let N = 92,
  HALF = 46;
export const TALL = 44;
export const STATIC = 65535; // grid value of a cell that is solid and never breaks
export const WAIT = 12; // seconds of quiet before broken blocks grow back
export const INK = '#1c1230',
  YEL = '#ffcb1f',
  CREAM = '#fff6e6',
  PINK = '#ee2f78',
  CYAN = '#4be1ff';
/** Index into m.grid of a cell, i and k counted from the west and north edge. */
export const cellAt = (i, j, k) => i + N * (k + N * j);
const tmpP = V(),
  tmpE = new THREE.Euler();

// one number in 0..1 from a seed and a block id, the same as rng(seed mixed with id)()
export function hash(seed, id) {
  const s = ((Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b)) + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ planning blocks

// A Plan collects the blocks of one building before they become typed arrays and one InstancedMesh.
/** A turn: around y alone, or all three angles. */
export type Turn = number | number[];
const angles = (r: Turn) => (Array.isArray(r) && r.length ? r : [0, r, 0]) as [number, number, number];

/** The blocks of one building while a map is being put together. */
export class Plan {
  name: string;
  o: any;
  cells: Map<string, Cell>;
  constructor(name, o: any = {}) {
    this.name = name;
    this.o = o;
    this.cells = new Map();
  }
  // no colour: nothing there
  set(x, y, z, c, o = {}) {
    if (!c || x < -HALF || x >= HALF || z < -HALF || z >= HALF || y < 0 || y >= TALL) {
      return;
    }
    this.cells.set(x + ',' + y + ',' + z, { x, y, z, c, glass: 0, a: 1, bx: 0, bz: 0, ...o });
  }
  del(x, y, z) {
    this.cells.delete(x + ',' + y + ',' + z);
  }
  fill(x, y, z, w, h, d, c, o?) {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          this.set(x + i, y + j, z + k, typeof c === 'function' ? c(i, j, k) : c, o);
        }
      }
    }
  }
  // a smooth ramp going up towards dir ('e','w','s','n'), one block up for every `run` blocks
  ramp(x, z, len, wide, dir, run, c) {
    const alongX = dir == 'e' || dir == 'w',
      up = dir == 'e' || dir == 's';
    for (let i = 0; i < len; i++) {
      for (let q = 0; q < wide; q++) {
        const at = up ? i : len - 1 - i,
          h0 = i / run,
          y = Math.floor(h0 + 1e-6),
          slope = 1 / run;
        const a = h0 - y + slope / 2,
          b = up ? slope : -slope;
        const px = x + (alongX ? at : q),
          pz = z + (alongX ? q : at);
        for (let j = 0; j < y; j++) {
          this.set(px, j, pz, c(i, q));
        }
        this.set(px, y, pz, c(i, q), { a, bx: alongX ? b : 0, bz: alongX ? 0 : b });
      }
    }
  }
}

// A building with walls, windows, a floor every 5 blocks, stairs to every floor and a parapet on the roof.
// Openings: [side, offset, width, floor]. flip puts the first stairs at the south wall.
export function building(name, x0, z0, w, d, h, paint, glass, o: any = {}) {
  const p = new Plan(name, { x0, z0, w, d, h });
  const open = new Set();
  for (const [side, off, wide, fl = 0] of o.open || []) {
    for (let i = 0; i < wide; i++) {
      for (let y = 0; y < (fl ? 3 : 4); y++) {
        let x;
        if (side == 'w') {
          x = 0;
        } else if (side == 'e') {
          x = w - 1;
        } else {
          x = off + i;
        }
        let z;
        if (side == 'n') {
          z = 0;
        } else if (side == 's') {
          z = d - 1;
        } else {
          z = off + i;
        }

        open.add(x + ',' + (fl * 5 + y) + ',' + z);
      }
    }
  }
  for (let y = 0; y <= h; y++) {
    for (let z = 0; z < d; z++) {
      for (let x = 0; x < w; x++) {
        const ex = x == 0 || x == w - 1,
          ez = z == 0 || z == d - 1,
          edge = ex || ez,
          corner = ex && ez;
        const slab = y % 5 == 4 && y < h;
        if (!edge && !slab) {
          continue;
        }
        if (open.has(x + ',' + y + ',' + z)) {
          continue;
        }
        const c = ex ? z : x,
          n = ex ? d : w;
        if (o.frame && edge && !slab && !corner && c % 3) {
          if (y > 4 || y % 5) {
            continue;
          }
        }
        const isGlass = edge && !corner && y < h && (y % 5 == 1 || y % 5 == 2) && c % 3 && c < n - 1 && !o.frame;
        const band = edge && (slab || y == 0 || y == h);
        let colour2;
        if (!edge) {
          colour2 = o.floor || '#b9aec2';
        } else if (isGlass) {
          colour2 = glass;
        } else if (band) {
          colour2 = o.band || CREAM;
        } else {
          colour2 = paint;
        }
        p.set(x0 + x, y, z0 + z, colour2, {
          glass: isGlass ? 1 : 0,
        });
      }
    }
  }
  for (let f = 0; f < h / 5; f++) {
    const south = (f % 2 == 1) != !!o.flip,
      up = f % 2 == 0,
      base = f * 5;
    for (let i = 0; i < 5; i++) {
      for (const r of [1, 2]) {
        const ix = up ? 2 + i : w - 3 - i,
          iz = south ? d - 1 - r : r;
        for (let j = Math.max(0, i - 1); j < i; j++) {
          p.set(x0 + ix, base + j, z0 + iz, '#8d7f99');
        }
        p.del(x0 + ix, base + 4, z0 + iz);
        p.set(x0 + ix, base + i, z0 + iz, i % 2 ? '#ffd968' : YEL, { a: 0.5, bx: up ? 1 : -1 });
      }
    }
  }
  return p;
}

// ------------------------------------------------------------------ static scenery

// merges simple shapes into one vertex coloured mesh, plus one inverted hull for the ink outline
export class Batch {
  /** positions, normals, colours and indices of the merged mesh */
  p: number[];
  n: number[];
  c: number[];
  i: number[];
  /** positions and indices of the ink hull */
  q: number[];
  k: number[];
  /** gloss marks of sculpted things, by first vertex */
  g?: [number, Uint8Array | number[]][];
  /** things whose file was not there yet */
  late?: any[] | null;
  asked?: boolean;
  /** every sculpted thing in it, for world/impact.ts */
  had: any[] = [];
  again = false;
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.q = [];
    this.k = [];
  }
  add(g, color, m, ink = 0) {
    const P = g.attributes.position,
      Q = g.attributes.normal,
      base = this.p.length / 3,
      kb = this.q.length / 3;
    const nm = new THREE.Matrix3().getNormalMatrix(m),
      c = new THREE.Color(color),
      a = V(),
      b = V(),
      sm = new Map(),
      pts = [];
    for (let v = 0; v < P.count; v++) {
      a.fromBufferAttribute(P, v).applyMatrix4(m);
      b.fromBufferAttribute(Q, v).applyMatrix3(nm).normalize();
      this.p.push(a.x, a.y, a.z);
      this.n.push(b.x, b.y, b.z);
      this.c.push(c.r, c.g, c.b);
      if (ink) {
        const key = a
          .toArray()
          .map((t) => t.toFixed(3))
          .join();
        if (!sm.has(key)) {
          sm.set(key, V());
        }
        const s = sm.get(key),
          same = s._l || (s._l = []);
        if (!same.some((o) => o.dot(b) > 0.99)) {
          same.push(b.clone());
          s.add(b);
        }
        pts.push([a.clone(), key]);
      }
    }
    const ix = g.index ? g.index.array : [...Array(P.count).keys()];
    for (const v of ix) {
      this.i.push(base + v);
    }
    if (ink) {
      for (const [q, key] of pts) {
        const s = sm.get(key);
        q.addScaledVector(tmpP.copy(s).clampLength(0, 1.7), ink);
        this.q.push(q.x, q.y, q.z);
      }
      for (const v of ix) {
        this.k.push(kb + v);
      }
    }
    g.dispose();
    return this;
  }
  at(x, y, z, rx = 0, ry = 0, rz = 0) {
    return new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromEuler(tmpE.set(rx, ry, rz)),
      V(1, 1, 1),
    );
  }
  // r: a turn around y, or all three
  box(c, w, h, d, x, y, z, ink = 0.05, r: Turn = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, this.at(x, y, z, ...angles(r)), ink);
  }
  cyl(c, top, bot, h, x, y, z, ink = 0.05, seg = 20, r: number[] = [0, 0, 0]) {
    return this.add(
      new THREE.CylinderGeometry(top, bot, h, seg),
      c,
      this.at(x, y, z, ...(r as [number, number, number])),
      ink,
    );
  }
  ball(c, r, x, y, z, ink = 0.05, sy = 1, seg = 14) {
    return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.6)).scale(1, sy, 1), c, this.at(x, y, z), ink);
  }
  // a beam, rope or pipe from a to b, arrays of three
  beam(c, r, a, b, ink = 0.04, seg = 7) {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l));
    return this.add(
      new THREE.CylinderGeometry(r, r, l, seg),
      c,
      new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V(1, 1, 1)),
      ink,
    );
  }
  // a rope that hangs through
  rope(c, r, a, b, sag = 1, n = 6) {
    const at = (t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
      a[2] + (b[2] - a[2]) * t,
    ];
    for (let i = 0; i < n; i++) {
      this.beam(c, r, at(i / n), at((i + 1) / n), 0.03, 5);
    }
    return this;
  }
  // a sculpted thing, see js/things.js. yaw: a turn around y, or all three. tint: the colour of its paint
  thing(name, x, y, z, yaw: Turn = 0, size = 1, tint = '') {
    const s = shape(name);
    if (!this.again) {
      this.had.push([name, x, y, z, yaw, size, tint]);
    }
    // not here yet, or only a box because the line was down: ask once more
    if (!s.n || (s.box && !this.asked)) {
      (this.late ||= []).push([name, x, y, z, yaw, size, tint]);
      need(groupOf(name));
      return this;
    }
    const e = this.at(x, y, z, ...angles(yaw)).elements,
      C = painted(s, tint),
      base = this.p.length / 3,
      kb = this.q.length / 3;
    const put = (to, P, k, move?) => {
      for (let i = 0; i < P.length; i += 3) {
        const a = P[i] * k,
          b = P[i + 1] * k,
          c = P[i + 2] * k;
        for (let j = 0; j < 3; j++) {
          to.push(e[j] * a + e[4 + j] * b + e[8 + j] * c + (move ? e[12 + j] : 0));
        }
      }
    };
    put(this.p, s.P, size, 1);
    put(this.n, s.N, 1);
    put(this.q, rind(s, size), size, 1);
    for (const v of C) {
      this.c.push(v);
    }
    for (const v of s.I) {
      this.i.push(base + v);
    }
    for (let i = 0; i < s.ink; i++) {
      this.k.push(kb + s.I[i]);
    }
    (this.g ||= []).push([base, s.G]);
    return this;
  }
  mesh(mat, cast?) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    if (this.g) {
      const a = new Uint8Array((this.p.length / 3) * 4);
      for (const [at, G] of this.g) {
        a.set(G, at * 4);
      }
      g.setAttribute('aG', new THREE.BufferAttribute(a, 4, true));
    }
    if (this.late) {
      return this.wait(mat, cast);
    }
    const o = new THREE.Mesh(g, mat);
    o.castShadow = !!cast;
    o.receiveShadow = true;
    o.userData.things = this.had.slice();
    if (this.k.length) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(this.q, 3));
      q.setIndex(this.k);
      o.add(new THREE.Mesh(q, mats.ink));
    }
    return o;
  }
  // built before its pack was here: the same mesh gets the rest when it comes
  wait(mat, cast) {
    const l = this.late;
    this.late = null;
    const o = this.mesh(mat, cast);
    if (!o.children.length) {
      o.add(new THREE.Mesh(new THREE.BufferGeometry(), mats.ink));
    }
    const names = l.map((q) => groupOf(q[0]));
    o.ready = need(names).then(() => {
      this.asked = true;
      // how far the batch was without them, to do it again if they were only boxes
      const keep = [this.p, this.n, this.c, this.i, this.q, this.k, this.g || []].map((a) => [a, a.length] as const);
      const fill = () => {
        for (const [a, n] of keep) {
          a.length = n;
        }
        this.again = true;
        for (const q of l) {
          this.thing(...(q as [string, number, number, number]));
        }
        const f = this.mesh(mat, cast);
        for (const [a, b] of [
          [o, f],
          [o.children[0], f.children[0]],
        ]) {
          if (b) {
            a.geometry.dispose();
            for (const k in b.geometry.attributes) {
              a.geometry.setAttribute(k, b.geometry.attributes[k]);
            }
            a.geometry.setIndex(b.geometry.index);
            a.geometry.boundingBox = a.geometry.boundingSphere = null;
          }
        }
        if (cast) {
          G.world?.shadows?.();
        }
      };
      fill();
      if (l.some((q) => shape(q[0]).box)) {
        arrived(names, fill);
      }
    });
    return o;
  }
}
// a sculpted thing of its own, for what moves. All of one name and tint share their shape
export function thing(name, tint?, cast = true) {
  const [g, q] = geo(name, tint),
    o = new THREE.Mesh(g, mats.decor);
  o.castShadow = cast;
  o.receiveShadow = true;
  o.add(new THREE.Mesh(q, mats.ink));
  return o;
}
// the same thing in many places, drawn at once. list: [x, y, z, yaw, size]. Better than a Batch from about 20 on
export function crowd(name, list, tint?) {
  const pair = geo(name, tint).map((g, i) => new THREE.InstancedMesh(g, i ? mats.ink : mats.decor, list.length)),
    [o, line] = pair;
  const m = new THREE.Matrix4(),
    up = V(0, 1, 0),
    q = new THREE.Quaternion();
  list.forEach(([x, y, z, yaw = 0, size = 1], i) => {
    m.compose(V(x, y, z), q.setFromAxisAngle(up, yaw), V(size, size, size));
    for (const p of pair) {
      p.setMatrixAt(i, m);
    }
  });
  o.castShadow = o.receiveShadow = true;
  o.add(line);
  if (!shape(name).n || shape(name).box) {
    need(groupOf(name));
    // the bounds of all of them change when the shape does
    arrived([groupOf(name)], () => {
      for (const p of pair) {
        p.boundingSphere = p.boundingBox = null;
      }
      G.world?.shadows?.();
    });
  }
  return o;
}

// the palms, firs, parasols and pads are sculpted: tools/things/common.js
export function palm(b, map, x, z, h, lean = 0) {
  const tx = Math.sin(lean) * 0.5,
    tz = Math.cos(lean) * 0.5,
    tall = h >= 10,
    k = h / (tall ? 13 : 7);
  b.thing(tall ? 'common_palm_tall' : 'common_palm_trunk', x, 0, z, lean, k);
  b.thing('common_palm_crown', x + tx * k, h, z + tz * k, lean, tall ? 1.15 : 1);
  map.posts.push({ x: x + tx * 0.3, z: z + tz * 0.3, r: 0.3, h });
}

// a fir with snow on it, its face to the middle
export function pine(b, map, x, z, h, c = '#1f7a5c') {
  for (const name of ['common_fir', 'common_firface']) {
    b.thing(name, x, 0, z, Math.atan2(-x, -z), h / 8, name == 'common_fir' ? c : '');
  }
  map.posts.push({ x, z, r: 0.42, h: h * 0.9 });
}
// with a deck chair beside it
export function umbrella(b, map, x, z, c) {
  b.thing('common_parasol', x, 0, z, 0, 1, c);
  map.posts.push({ x, z, r: 0.1, h: 3.4 });
}

// the arrow points to the middle
export function pad(b, map, x, y, z, up = 27) {
  b.thing('common_pad', x, y, z, Math.atan2(x, z));
  map.pads.push({ p: V(x, y, z), r: 1.7, up });
}

// rounded rectangle outline, size hx,hz
export function rim(hx, hz, R, seg = 8) {
  const o = [];
  for (const [sx, sz, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ]) {
    for (let i = 0; i <= seg; i++) {
      const a = ((a0 + i / seg) * Math.PI) / 2;
      o.push([sx * (hx - R) + Math.cos(a) * R, sz * (hz - R) + Math.sin(a) * R]);
    }
  }
  return o;
}
// flat land, then a beach that runs into the sea
export function land(b, hx, hz, c4 = ['#f2dcc0', '#f7e3c4', '#e3bd92', '#d9ae82']) {
  const R = 12,
    rings = [
      [0, 0],
      [3, -0.55],
      [4.6, -1],
      [9, -2.4],
    ].map((r, i) => [...r, c4[i]] as [number, number, string]);
  const pts = rings.map((r) => rim(hx + r[0], hz + r[0], R + r[0])),
    n = pts[0].length,
    c = new THREE.Color();
  const tri = (a, e, f, color) => {
    const s = b.p.length / 3,
      u = V().subVectors(e, a),
      w = V().subVectors(f, a).cross(u).negate().normalize();
    c.set(color);
    for (const q of [a, e, f]) {
      b.p.push(q.x, q.y, q.z);
      b.n.push(w.x, w.y, w.z);
      b.c.push(c.r, c.g, c.b);
    }
    b.i.push(s, s + 1, s + 2);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      q = (r, t) => V(pts[r][t][0], rings[r][1], pts[r][t][1]);
    tri(V(0, 0, 0), q(0, j), q(0, i), rings[0][2]);
    for (let r = 1; r < rings.length; r++) {
      tri(q(r - 1, i), q(r - 1, j), q(r, j), rings[r][2]);
      tri(q(r - 1, i), q(r, j), q(r, i), rings[r][2]);
    }
  }
}

// ------------------------------------------------------------------ materials

export const mats: Record<string, any> = {},
  U = {
    ice: { value: 0 },
    land: { value: new THREE.Vector4(41, 41, 12, 0) },
    hot: { value: 0 },
    dark: { value: 0 },
    lit: { value: 0 },
    top: { value: new THREE.Color('#1596d6') },
    low: { value: new THREE.Color('#ffd9b0') },
  };
export const cube = new THREE.BoxGeometry(1, 1, 1);

// The paint of scenery. What was sculpted is marked with aG (gloss, shines by itself, sculpted): it gets the light of the
// monkes and the weapons, in flat steps with a hard highlight. Everything else stays as it was
export function decor() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  (m as THREE.MeshLambertMaterial & { defaultAttributeValues: object }).defaultAttributeValues = { aG: [0, 0, 0, 0] };
  m.onBeforeCompile = (s) => {
    torchlit(s);
    s.vertexShader =
      'attribute vec4 aG;varying vec3 vG;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG.xyz;');
    s.fragmentShader =
      'varying vec3 vG;\n' +
      s.fragmentShader
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      if(vG.z>.5){float k=dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse*=(.42*smoothstep(.0,.05,k)+.5*smoothstep(.4,.45,k))/max(k,.02);
      reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.07;}
      #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `if(vG.z>.5){vec3 vd=normalize(vViewPosition);float rim=smoothstep(.66,.7,1.-dot(normal,vd))*smoothstep(-.1,.25,normal.y);
      outgoingLight+=outgoingLight*rim*.3;float sp=max(dot(normal,normalize(vd+normalize(vec3(-.35,.8,.45)))),0.);
      outgoingLight+=outgoingLight*vG.x*(smoothstep(.965,.972,sp)*1.6+smoothstep(.86,.875,sp)*.3);}
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,vG.y);\n#include <opaque_fragment>`,
        );
  };
  return m;
}
// where a corner of the block goes: the slope of the top (aS), and for bent blocks the offsets of bend.ts
const SLOPED = 'vec3 transformed=position;if(position.y>0.)transformed.y=aS.x-.5+aS.y*position.x+aS.z*position.z;';
const BENT = `attribute vec4 aK0,aK1;
vec3 kAt(vec3 s){int i=int(s.x>0.)+2*int(s.y>0.)+4*int(s.z>0.);float v=i<4?aK0[i]:aK1[i-4];
if(s.y>0.)s.y=aS.x-.5+aS.y*s.x+aS.z*s.z;
return s+(vec3(mod(v,256.),mod(floor(v/256.),256.),floor(v/65536.))-128.)/${UNIT}.;}
`;
// no ink on an edge where the face goes on almost straight into the next one, as round a rim
const SOFT = `vec3 kNormal(vec3 a){vec3 u=abs(a.yzx)*.5,v=abs(a.zxy)*.5,p=a*.5;
vec3 n=cross(kAt(p+u+v)-kAt(p-u-v),kAt(p-u+v)-kAt(p+u-v));float l=length(n);return l<.02?vec3(0.):n*(dot(n,a)<0.?-1.:1.)/l;}
float kSoft(vec3 n,vec3 a){return abs(dot(a,normal))>.5?0.:step(.82,dot(n,kNormal(a)));}
`;
// aS = height in the middle, slope x, slope z, and a bit for every side that is open to the air
function blockMat(bent) {
  const m = new THREE.MeshLambertMaterial({ flatShading: bent });
  m.onBeforeCompile = (s) => {
    torchlit(s);
    // some windows are lit at night (js/weather.js)
    s.uniforms.uLit = U.lit;
    const soft = bent ? 'varying vec3 vUp,vDown;\n' : '',
      move = bent
        ? `vec3 transformed=kAt(position);{vec3 n=kNormal(normal);
vUp=vec3(kSoft(n,vec3(1,0,0)),kSoft(n,vec3(0,1,0)),kSoft(n,vec3(0,0,1)));
vDown=vec3(kSoft(n,vec3(-1,0,0)),kSoft(n,vec3(0,-1,0)),kSoft(n,vec3(0,0,-1)));}`
        : SLOPED;
    s.vertexShader =
      'attribute vec4 aS;varying vec3 vL,vF;varying float vK,vH;\n' +
      soft +
      (bent ? BENT + SOFT : '') +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 objectNormal=normal;if(normal.y>.5)objectNormal=normalize(vec3(-aS.y,1.,-aS.z));',
        )
        .replace(
          '#include <begin_vertex>',
          move +
            'vL=position;vF=normal;vK=aS.w+.5;vH=fract(sin(dot(floor(instanceMatrix[3].xyz*.5),vec3(12.99,78.23,37.72)))*43758.5453);',
        );
    const smooth = (a) => (bent ? `*(1.-(vL.${a}>0.?vUp.${a}:vDown.${a}))` : '');
    s.fragmentShader =
      soft +
      `uniform float uLit;varying vec3 vL,vF;varying float vK,vH;
      float open_(float s,float a,float b){return s>0.?mod(floor(vK/a),2.):mod(floor(vK/b),2.);}
      float edge_(float q,float w){float f=fwidth(q)*.75+.002;return smoothstep(.5-w-f,.5-w+f,abs(q))*min(1.,w*2.2/f);}\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      vec3 fn=abs(vF);float ink=0.,seam=0.;
      if(fn.x<.5){float e=edge_(vL.x,.055);ink=max(ink,e*open_(vL.x,1.,2.)${smooth('x')});seam=max(seam,edge_(vL.x,.012));}
      if(fn.y<.5){float e=edge_(vL.y,.055);ink=max(ink,e*open_(vL.y,4.,8.)${smooth('y')});seam=max(seam,edge_(vL.y,.012));}
      if(fn.z<.5){float e=edge_(vL.z,.055);ink=max(ink,e*open_(vL.z,16.,32.)${smooth('z')});seam=max(seam,edge_(vL.z,.012));}
      if(vK>63.5&&fn.y<.5){float g=vL.y+(fn.x>.5?vL.z:vL.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.28*(step(abs(g-.12),.1)+step(abs(g+.14),.045)));}
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*seam),vec3(.012,.006,.03),ink);`,
        )
        .replace(
          '#include <opaque_fragment>',
          'if(uLit>0.&&vK>63.5&&vH<.55&&abs(vF.y)<.5)outgoingLight=mix(outgoingLight,vec3(1.,.62,.16),uLit*.85*(1.-ink));\n#include <opaque_fragment>',
        );
  };
  m.customProgramCacheKey = () => (bent ? 'bent' : 'block');
  return m;
}
function depthMat(bent) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec4 aS;\n' +
      (bent ? BENT : '') +
      s.vertexShader.replace('#include <begin_vertex>', bent ? 'vec3 transformed=kAt(position);' : SLOPED);
  };
  m.customProgramCacheKey = () => (bent ? 'bentDepth' : 'blockDepth');
  return m;
}
/** Made once, before any map. */
export function makeMaterials() {
  mats.ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  mats.ink.onBeforeCompile = setBack;
  mats.decor = decor();
  mats.ground = new THREE.MeshLambertMaterial({ vertexColors: true });
  mats.ground.onBeforeCompile = (s) => {
    torchlit(s);
    s.uniforms.uIce = U.ice;
    s.uniforms.uT = TIME;
    s.vertexShader =
      'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader =
      'varying vec3 vW;uniform float uIce,uT;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      if(uIce>0.){float a=sin(vW.x*.9+vW.z*.5)+sin(vW.z*.7-vW.x*.35);float k=step(1.25,a)*.6+step(.985,sin(vW.x*1.3+vW.z*1.3));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.25+vec3(.3,.6,.85),vec3(.95,1.,1.),min(1.,k)),uIce);}`,
      );
  };
  mats.block = blockMat(false);
  mats.bent = blockMat(true);
  // shadows need the sloped tops and bent corners too
  mats.depth = depthMat(false);
  mats.bentDepth = depthMat(true);
  mats.sign = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4 });
}

// ------------------------------------------------------------------ a map

// What every map starts as. bx, bz: half its size, above 45 the grid gets wider, and again above 63, 95 at most. wait: seconds of quiet before broken blocks grow back.
// The engine in js/world.js turns `plans` into blocks. Everything else a map can set is in js/maps/README.md
export function newMap(kind, bx, bz, wait): MapData {
  if (Math.max(bx, bz) < 46) {
    HALF = 46;
  } else if (Math.max(bx, bz) < 64) {
    HALF = 64;
  } else {
    HALF = 96;
  }
  N = HALF * 2;
  return {
    kind,
    bx,
    bz,
    wait,
    root: new THREE.Group(),
    grid: new Uint16Array(N * N * TALL),
    builds: [],
    posts: [],
    pads: [],
    spawns: [],
    crates: [],
    spots: {},
    plans: [],
    labels: [],
    signs: [],
    still: [],
    many: [],
  };
}
/** Block id at a point, -1 for none, static or put. */
export const blockAt = (m, x, y, z) => {
  const i = Math.floor(x) + HALF,
    j = Math.floor(y),
    k = Math.floor(z) + HALF;
  if (i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= TALL) {
    return -1;
  }
  const v = m.grid[cellAt(i, j, k)];
  return v && v < 64000 ? v - 1 : -1;
};
/** Marks cells solid that never break. */
export const fix = (m, x, y, z, w, h, d) => {
  for (let j = 0; j < h; j++) {
    for (let k = 0; k < d; k++) {
      for (let i = 0; i < w; i++) {
        m.grid[cellAt(x + i + HALF, y + j, z + k + HALF)] = STATIC;
      }
    }
  }
};
/** A place with a facing, towards the middle by default. */
export const spot = (x, y, z, yaw?) => {
  const v: Spot = V(x, y, z);
  v.yaw = yaw ?? Math.atan2(x, z);
  return v;
};

/** A flower box of blocks. */
export function planter(s, x, z, w, d) {
  s.fill(x, 0, z, w, 1, d, CREAM);
  s.fill(x, 1, z, w, 1, d, (i, j, k) => {
    if ((i * 3 + k * 5) % 4 == 1) {
      return '#ff6fa8';
    }
    if ((i + k) % 2) {
      return '#2fb56b';
    }
    return '#35c46a';
  });
}
/** A small stack of wooden crates. */
export function crateStack(s, x, z) {
  const c = (i, j, k) => ((i + j + k) % 2 ? '#d99a52' : '#c6823c');
  s.fill(x, 0, z, 2, 2, 2, c);
  s.fill(x + 2, 0, z, 1, 1, 2, c);
  s.set(x, 2, z, '#e3aa62');
}
/** A shipping container along z. */
export function container(s, x, z, c, c2) {
  s.fill(x, 0, z, 3, 3, 6, (i, j, k) => (k % 2 ? c : c2));
}
/** Warning colours in turn. */
export const stripe = (i) => (i % 2 ? INK : YEL);
// a container anywhere, also lying the other way
export function can(s, x, y, z, c, c2, long?) {
  s.fill(x, y, z, long ? 6 : 3, 3, long ? 3 : 6, (i, j, k) => ((long ? i : k) % 2 ? c : c2));
}
// like Plan.ramp, but from any height y on, with `under` blocks below it
export function rise(s, x, y, z, len, wide, dir, run, c, under = 1) {
  const t = new Plan('');
  t.ramp(x, z, len, wide, dir, run, c);
  for (const q of t.cells.values()) {
    const top = q.bx || q.bz;
    if (top || y) {
      s.set(q.x, q.y + y, q.z, q.c, top ? { a: q.a, bx: q.bx, bz: q.bz } : {});
    }
    if (top) {
      for (let j = 1; j <= under; j++) {
        if (q.y + y - j >= 0) {
          s.set(q.x, q.y + y - j, q.z, q.c);
        }
      }
    }
  }
}
// The body of a ship: floor in the water, sides, deck and rail. o: {x, z} the middle, len, wide, along 'x' or 'z' (the bow points to plus),
// deck: height of the deck blocks, shape(t): part of the width at t, -1 stern to 1 bow, side(y), planks(u, v), rail: every how many blocks a gap.
// Gives back put(u, y, v, c, o) that counts along and across the ship
export function hull(s, o) {
  const L = o.len >> 1,
    W = o.wide >> 1,
    half = (u) => Math.round(W * o.shape(u / L));
  // the sides are a curve, not the whole blocks nearest to it
  s.o.shape = level((x, _, z) => {
    const along = o.along == 'x' ? x - o.x : z - o.z,
      across = o.along == 'x' ? z - o.z : x - o.x;
    return Math.abs(across - 0.5) - W * o.shape(clamp((along - 0.5) / L, -1, 1)) - 0.5;
  });
  const put = (u, y, v, c, q?) =>
    o.along == 'x' ? s.set(o.x + u, y, o.z + v, c, q) : s.set(o.x + v, y, o.z + u, c, q);
  const del = (u, y, v) => (o.along == 'x' ? s.del(o.x + u, y, o.z + v) : s.del(o.x + v, y, o.z + u));
  for (let u = -L; u <= L; u++) {
    const h = half(u),
      near = u == -L || u == L ? -1 : Math.min(half(u - 1), half(u + 1));
    for (let v = -h; v <= h; v++) {
      const edge = Math.abs(v) == h || Math.abs(v) > near;
      put(u, 0, v, o.side(0));
      put(u, o.deck, v, edge ? o.side(o.deck) : o.planks(u, v));
      if (edge) {
        for (let y = 1; y < o.deck; y++) {
          put(u, y, v, o.side(y));
        }
      }
      if (edge && (!o.rail || u % o.rail)) {
        put(u, o.deck + 1, v, o.top || o.side(o.deck + 1));
      }
    }
  }
  const fill = (u, y, v, a, h, b, c, q?) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < b; k++) {
        for (let i = 0; i < a; i++) {
          put(u + i, y + j, v + k, typeof c === 'function' ? c(i, j, k) : c, q);
        }
      }
    }
  };
  const cut = (u, y, v, a, h, b) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < b; k++) {
        for (let i = 0; i < a; i++) {
          del(u + i, y + j, v + k);
        }
      }
    }
  };
  return { put, del, fill, cut, half };
}
// a white line where the lowest blocks of m.plans meet the water
export function foam(m, y, wide = 0.4, c = '#ffffff') {
  const wet = new Set<string>(),
    p = [],
    ix = [];
  for (const s of m.plans) {
    for (const q of s.cells.values()) {
      if (!q.y) {
        wet.add(q.x + ',' + q.z);
      }
    }
  }
  for (const k of wet) {
    const [x, z] = (k as string).split(',').map(Number);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (wet.has(x + a + ',' + (z + b))) {
        continue;
      }
      const s = p.length / 3,
        u = x + 0.5 + a * 0.52,
        v = z + 0.5 + b * 0.52;
      // longer on a corner that sticks out
      const e = wet.has(x + b + ',' + (z + a)) ? 0.5 : 0.5 + wide,
        f = wet.has(x - b + ',' + (z - a)) ? 0.5 : 0.5 + wide;
      p.push(
        u + b * e,
        0,
        v + a * e,
        u - b * f,
        0,
        v - a * f,
        u - b * f + a * wide,
        0,
        v - a * f + b * wide,
        u + b * e + a * wide,
        0,
        v + a * e + b * wide,
      );
      ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const o = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  o.position.y = y;
  (m.own ||= []).push(o.material);
  m.root.add(o);
  return o;
}
// takes away the blocks of a wild shape that hang on nothing
export function tidy(s) {
  const see = new Set<string>(),
    L: Cell[] = [];
  for (const [k, q] of s.cells) {
    if (!q.y) {
      see.add(k);
      L.push(q);
    }
  }
  while (L.length) {
    const q = L.pop();
    for (const [a, b, c] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]) {
      const k = q.x + a + ',' + (q.y + b) + ',' + (q.z + c),
        n = s.cells.get(k);
      if (n && !see.has(k)) {
        see.add(k);
        L.push(n);
      }
    }
  }
  for (const k of [...s.cells.keys()]) {
    if (!see.has(k)) {
      s.cells.delete(k);
    }
  }
}
