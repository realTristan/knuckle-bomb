// Inflatables. They never break and never move, for the game they are a few solid cells that throw you back up.
// What you see is vinyl: one drawn shape per kind, placed as often as the map likes, that gives way under whoever lands on it.
import * as THREE from 'three';
import { G, V, clamp, rr } from '../core.ts';
import { TIME, toon } from '../toon.ts';
import { Batch, N, HALF, STATIC, INK, cellAt, mats } from './build.ts';
import { geo } from '../things.ts';

// ------------------------------------------------------------------ vinyl

// Drawn round (0, 0, 0), where y 0 is one metre under the top of a flat one
export class Vinyl extends Batch {
  // a ring, or a part of one. flat: how high it is for its width
  ring(c, R, r, x = 0, y = 0, z = 0, flat = 1, from = 0, arc = 6.2832, ink = 0.05, seg = 30) {
    return this.add(
      new THREE.TorusGeometry(R, r, r < 0.2 ? 4 : 9, Math.max(3, Math.round((seg * arc) / 6.2832)), arc)
        .rotateZ(from)
        .rotateX(Math.PI / 2)
        .scale(1, flat, 1),
      c,
      this.at(x, y, z),
      ink,
    );
  }
  // the same in stripes of several colours, with a welded seam along the outside
  hoop(list, R, r, x = 0, y = 0, z = 0, flat = 1) {
    const a = 6.2832 / list.length;
    list.forEach((c, i) => this.ring(c, R, r, x, y, z, flat, a * i, a, 0.05));
    return this.ring('#3b2b66', R + r * 0.99, 0.035, x, y - 0.02, z, 1, 0, 6.2832, 0, 36);
  }
  // a box full of air: round edges, a belly on the top and the bottom
  cushion(c, w, h, d, x, y, z, { r = 0.32, puff = 0.14, ry = 0, rx = 0, rz = 0, ink = 0.05, seg = 6 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d, seg, 3, seg),
      P = g.attributes.position,
      a = V(),
      b = V(),
      q = Math.min(r, h / 2 - 0.01, w / 2 - 0.01, d / 2 - 0.01);
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i);
      b.set(clamp(a.x, q - w / 2, w / 2 - q), clamp(a.y, q - h / 2, h / 2 - q), clamp(a.z, q - d / 2, d / 2 - q));
      const u = 1 - ((2 * a.x) / w) ** 2,
        v = 1 - ((2 * a.z) / d) ** 2,
        t = Math.sign(a.y);
      a.sub(b);
      if (a.lengthSq() > 1e-9) {
        a.setLength(q);
      }
      a.add(b);
      if (Math.abs((2 * b.y) / h) > 0.2) {
        a.y += t * puff * Math.sqrt(Math.max(0, u * v));
      }
      P.setXYZ(i, a.x, a.y, a.z);
    }
    // the sides of a box do not share their corners. Shared normals make it one skin
    const sum = new Map(),
      key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((t) => Math.round(t * 500)).join();
    g.computeVertexNormals();
    const Q = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const k = key(i);
      if (!sum.has(k)) {
        sum.set(k, V());
      }
      sum.get(k).add(b.fromBufferAttribute(Q, i));
    }
    for (let i = 0; i < P.count; i++) {
      const n = b.copy(sum.get(key(i))).normalize();
      Q.setXYZ(i, n.x, n.y, n.z);
    }
    return this.add(g, c, this.at(x, y, z, rx, ry, rz), ink);
  }
  // a sausage from a to b
  tube(c, r, a, b, ink = 0.05, seg = 10) {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l || 1));
    return this.add(
      new THREE.CapsuleGeometry(r, l, 4, seg),
      c,
      new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V(1, 1, 1)),
      ink,
    );
  }
  // a bent one through many points, [x, y, z, radius], colour by how far along
  bend(c, list, seg = 10, ink = 0.05) {
    const curve = new THREE.CatmullRomCurve3(list.map((p) => V(p[0], p[1], p[2]))),
      n = list.length * 4,
      at = (t) => {
        const f = t * (list.length - 1),
          i = Math.min(list.length - 2, Math.floor(f));
        return list[i][3] + (list[i + 1][3] - list[i][3]) * (f - i);
      };
    const part = (from, to, col) => {
      const g = new THREE.TubeGeometry(curve, n, 1, seg, false),
        P = g.attributes.position,
        Q = g.attributes.normal,
        w = seg + 1,
        a = V(),
        b = V(),
        ix = [];
      for (let i = 0; i <= n; i++) {
        curve.getPointAt(i / n, a);
        for (let j = 0; j < w; j++) {
          b.fromBufferAttribute(Q, i * w + j);
          const r = at(i / n);
          P.setXYZ(i * w + j, a.x + b.x * r, a.y + b.y * r, a.z + b.z * r);
        }
      }
      for (let i = from; i < to; i++) {
        for (let j = 0; j < seg; j++) {
          const s = i * w + j;
          ix.push(s, s + w, s + 1, s + 1, s + w, s + w + 1);
        }
      }
      g.setIndex(ix);
      this.add(g, col, this.at(0, 0, 0), ink);
    };
    if (typeof c === 'string') {
      part(0, n, c);
    } else {
      c.forEach((q, i) => part(Math.round((n * i) / c.length), Math.round((n * (i + 1)) / c.length), q));
    }
    return this;
  }
  egg(c, x, y, z, rx, ry, rz, ink = 0.05, turn = 0, seg = 16) {
    return this.add(
      new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.65)).scale(rx, ry, rz),
      c,
      this.at(x, y, z, 0, turn, 0),
      ink,
    );
  }
  // an egg with its top cut flat at `cap`, to stand on, with a seam where the two halves are welded
  raft(c, rx, ry, rz, cap = 1, y = 0, low = c) {
    for (const up of [1, 0]) {
      const g = new THREE.SphereGeometry(1, 22, 5, 0, 6.2832, up ? 0 : Math.PI / 2, Math.PI / 2).scale(rx, ry, rz),
        P = g.attributes.position;
      // fuller than an egg, as the air wants out everywhere
      for (let i = 0; i < P.count; i++) {
        const t = ry * (Math.abs(P.getY(i)) / ry) ** 0.62;
        P.setY(i, up ? Math.min(t, cap - y + (t - cap + y) * 0.1) : -t);
      }
      g.computeVertexNormals();
      this.add(g, up ? c : low, this.at(0, y, 0), 0.05);
    }
    return this.add(
      new THREE.TorusGeometry(1, 0.012, 4, 26).rotateX(Math.PI / 2).scale(rx * 1.01, 3, rz * 1.01),
      '#3b2b66',
      this.at(0, y, 0),
      0,
    );
  }
  // both eyes of a friendly toy, along x
  eyes(x, y, z, r, more = 0) {
    for (const s of [1, -1]) {
      this.egg('#ffffff', x, y, z * s, r, r * 1.15, r * 0.5, 0.035);
      this.egg('#1c1230', x + r * 0.3, y, (z + r * 0.36) * s, r * 0.55, r * 0.68, r * 0.25, 0);
      this.egg('#ffffff', x + r * 0.46, y + r * 0.3, (z + r * 0.52) * s, r * 0.2, r * 0.2, r * 0.14, 0);
      if (more) {
        this.tube(INK, 0.06, [x - r, y + r * 1.25, (z + 0.02) * s], [x + r, y + r * 1.5, (z + 0.02) * s], 0, 5);
      }
    }
    return this;
  }
  // where the air goes in
  valve(x, y, z, a = 0) {
    const r = [Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57];
    return this.cyl('#ffffff', 0.2, 0.2, 0.05, x, y, z, 0.02, 10, a == null ? [0, 0, 0] : r).cyl(
      '#ffcb1f',
      0.1,
      0.12,
      0.16,
      x,
      y + 0.06,
      z,
      0.025,
      8,
      a == null ? [0, 0, 0] : r,
    );
  }
  handle(c, x, y, z, ry = 0, hang = 0) {
    return this.add(
      new THREE.TorusGeometry(0.3, 0.06, 5, 10, Math.PI).rotateZ(hang ? Math.PI : 0),
      c,
      this.at(x, y, z, 0, ry, 0),
      0.025,
    );
  }
}

// ------------------------------------------------------------------ placing

const KINDS = new WeakMap();
// Puts one on the map. draw(v) is its shape, kept under `kind` and shared by all of that kind on the map.
// o: kind, draw, x, z, y (its top, a whole number), turn: quarter turns, tint, cells: [x, z, top, blocks down] from its middle, or hit(x, z) over `wide` by `deep`,
// open: the cells are not filled, as a hard Plan does it,
// k: how much of a fall it gives back, most: how fast at most, up: throws everybody that high (a pad of radius r), flow: [x, z] takes you along
export function soft(m, o) {
  const L = (m.soft ||= []),
    map = (m.softAt ||= new Uint8Array(N * N)),
    { x, z, y } = o;
  const s = {
    kind: o.kind,
    x,
    z,
    y,
    ry: ((o.turn || 0) * Math.PI) / 2,
    tint: o.tint || '#ffffff',
    k: o.k ?? 0.5,
    most: o.most || 14,
    flow: o.flow || null,
    r: o.r || 2,
    still: !!o.still,
    s: 0,
    v: 0,
    tx: 0,
    tz: 0,
    vx: 0,
    vz: 0,
    load: 0,
    i: L.length,
  };
  L.push(s);
  const cells = o.cells || [];
  if (o.hit) {
    for (let a = -Math.ceil(o.wide / 2); a <= o.wide / 2; a++) {
      for (let b = -Math.ceil(o.deep / 2); b <= o.deep / 2; b++) {
        const X = Math.floor(x) + a,
          Z = Math.floor(z) + b;
        if (o.hit(X + 0.5 - x, Z + 0.5 - z)) {
          cells.push([X - x, Z - z]);
        }
      }
    }
  }
  const cos = Math.round(Math.cos(s.ry)),
    sin = Math.round(Math.sin(s.ry));
  for (const [a, b, top = y, down = 1] of cells) {
    const X = Math.floor(x + (a + 0.5) * cos + (b + 0.5) * sin),
      Z = Math.floor(z - (a + 0.5) * sin + (b + 0.5) * cos);
    if (X < -HALF || Z < -HALF || X >= HALF || Z >= HALF) {
      continue;
    }
    if (!o.open) {
      for (let j = 1; j <= down; j++) {
        m.grid[cellAt(X + HALF, top - j, Z + HALF)] = STATIC;
      }
    }
    map[X + HALF + N * (Z + HALF)] = s.i + 1;
  }
  if (o.up) {
    m.pads.push({ p: V(x, y, z), r: o.r || 2, up: o.up, soft: s });
  }
  const kinds = KINDS.get(m) || KINDS.set(m, new Map()).get(m);
  if (o.draw || o.thing) {
    if (!kinds.has(o.kind)) {
      kinds.set(o.kind, { draw: o.draw, thing: o.thing, all: [] });
    }
    kinds.get(o.kind).all.push(s);
  }
  return s;
}
// the shape, its outline and its material
function drawn(draw, mat) {
  const b = new Vinyl();
  draw(b);
  const o = b.mesh(mat),
    n = o.geometry.attributes.position.count,
    gloss = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    gloss[i * 4] = 1;
  }
  o.geometry.setAttribute('aM', new THREE.BufferAttribute(gloss, 4));
  return [o.geometry, (o.children[0] as THREE.Mesh)?.geometry, mat];
}
// call it once, when they are all there
export function inflate(m) {
  const mat = toon();
  (m.own ||= []).push(mat);
  for (const { draw, thing, all } of KINDS.get(m)?.values() || []) {
    // a sculpted one (tools/things), or drawn here
    const [body, line, skin] = thing ? [...geo(thing), mats.decor] : drawn(draw, mat),
      q = new THREE.InstancedMesh(body, skin, all.length),
      ink = line && new THREE.InstancedMesh(line, mats.ink, all.length);
    q.castShadow = q.receiveShadow = true;
    all.forEach((s, i) => {
      s.mesh = q;
      s.ink = ink;
      s.at = i;
      q.setColorAt(i, new THREE.Color(s.tint));
    });
    for (const t of [q, ink]) {
      if (t) {
        t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        t.frustumCulled = false;
        m.root.add(t);
      }
    }
    for (const s of all) {
      place(s, 0);
    }
  }
}
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  at = V(),
  size = V();
function place(s, t) {
  const q = clamp(s.s, -0.3, 0.42),
    a = t * 0.9 + s.i * 1.7;
  E.set(s.tx + (s.still ? 0 : Math.sin(a) * 0.012), s.ry, s.tz + (s.still ? 0 : Math.cos(a * 0.8) * 0.012), 'XYZ');
  M.compose(
    at.set(s.x, s.y - 1 + (s.still ? 0 : Math.sin(a * 1.1) * 0.03), s.z),
    Q.setFromEuler(E),
    size.set(1 + q * 0.3, 1 - q, 1 + q * 0.3),
  );
  s.mesh.setMatrixAt(s.at, M);
  s.mesh.instanceMatrix.needsUpdate = true;
  if (s.ink) {
    s.ink.setMatrixAt(s.at, M);
    s.ink.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ in the game

// the inflatable somebody stands on, or nothing
export function under(m, p) {
  if (!m?.softAt) {
    return null;
  }
  const i = Math.floor(p.x) + HALF,
    k = Math.floor(p.z) + HALF,
    j = Math.floor(p.y - 0.2);
  if (i < 0 || k < 0 || i >= N || k >= N || j < 0 || j >= 44) {
    return null;
  }
  const n = m.softAt[i + N * k];
  const v = n && m.grid[cellAt(i, j, k)];
  return v == STATIC || (v && v < 64000 && m.builds[m.B[v - 1]].hard) ? m.soft[n - 1] : null;
}
const feet = new Map();
function press(s, p, hard) {
  s.v += 4 + hard * 7;
  const d = Math.hypot(p.p.x - s.x, p.p.z - s.z) || 1,
    e = Math.min(1, d / (s.r + 1)) * (0.5 + hard) * 0.9;
  // it dips where you land
  s.vx += ((p.p.z - s.z) / d) * e;
  s.vz -= ((p.p.x - s.x) / d) * e;
  if (G.cam.position.distanceToSquared(p.p) > 2500) {
    return;
  }
  const big = clamp(s.r / 4, 0.3, 1.4);
  G.audio?.play?.('boing', {
    ...(p === G.self() ? { own: true } : { p: p.p }),
    vol: 0.3 + hard * 0.7,
    pitch: clamp(1.5 - big * 0.55 + rr(-0.06, 0.06), 0.6, 1.6),
  });
  if (hard > 0.25) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rr(0, 0.5);
      G.fx?.puff?.({
        p: V(p.p.x + Math.cos(a) * 0.7, p.p.y + 0.1, p.p.z + Math.sin(a) * 0.7),
        v: V(Math.cos(a) * 3.5, rr(0.4, 1.2), Math.sin(a) * 3.5),
        drag: 4,
        s: rr(0.1, 0.2),
        grow: 0.05,
        c: '#ffffff',
        c2: '#c8f2ff',
        op: 0.7,
        life: 0.35,
      });
    }
  }
}
// gives way and swings back. Everybody sees it from where the others are, nothing has to be sent
export function tick(m, dt) {
  if (!m.soft) {
    return;
  }
  for (const p of G.players.values()) {
    let f = feet.get(p.id);
    if (!f) {
      feet.set(p.id, (f = { vy: 0, on: null }));
    }
    const vy = p.v.y,
      close =
        p.alive && p.move != 'ride'
          ? under(m, p.p) || (p.p.y > 1.2 ? under(m, at.set(p.p.x, p.p.y - 0.7, p.p.z)) : null)
          : null;
    if (close && f.vy < -3 && vy > f.vy + 3) {
      press(close, p, clamp(-f.vy / 24, 0.1, 1));
    } else if (close && p.ground) {
      close.load++;
      if (!f.on && f.vy >= -3) {
        close.v += 0.8;
      }
    }
    f.vy = vy;
    f.on = close && p.ground ? close : null;
  }
  if (feet.size > 40) {
    for (const id of feet.keys()) {
      if (!G.players.has(id)) {
        feet.delete(id);
      }
    }
  }
  const e = Math.min(dt, 0.033),
    t = TIME.value;
  for (const s of m.soft) {
    const to = Math.min(0.2, (s.load * 0.28) / (s.r + 1));
    s.load = 0;
    s.v += ((to - s.s) * 130 - s.v * 6.5) * e;
    s.s += s.v * e;
    s.vx += (-s.tx * 90 - s.vx * 5) * e;
    s.tx += s.vx * e;
    s.vz += (-s.tz * 90 - s.vz * 5) * e;
    s.tz += s.vz * e;
    if (s.mesh) {
      place(s, t);
    }
  }
}
