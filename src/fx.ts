import * as THREE from 'three';
import { G, V, PAL, clamp, lerp, rr, pick } from './core.ts';
import { FX, HEAT, GORE, toon, inkMat } from './toon.ts';
import { surface } from './world/water.ts';
import { ammo, dye, dyed, dyeing, DRAWN } from './skins/ammo.ts';
import { less as calm } from './comfort.ts';

// Every effect in the game lives in a handful of fixed size pools: soft cartoon puffs, cubes, sparks,
// bananas, rings, splats and muzzle stars. Each pool is one draw call and is hidden when empty.
// While a gun with a skin is at work its colours are mixed in with dyed(), and its own bits and bullets join, see skins/ammo.js.
const TAU = Math.PI * 2,
  INK = '#231a3a',
  YEL = PAL.yel;
const CAP = { soft: 480, cubes: 420, sparks: 400, bans: 90, rings: 18, splats: 18, stars: 14, pieces: 320, pops: 24 };
const UP = V(0, 1, 0),
  Z = V(0, 0, 1);
const A = V(),
  B = V(),
  D = V(),
  camP = V(),
  camF = V(0, 0, -1);
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4();
const SOUND = (name, o) => G.audio?.play?.(name, o);
const floorAt = (x, z, y) => {
  const g = G.world?.ground?.(x, z, y);
  return Number.isFinite(g) ? g : 0;
};

// ---------- colours, parsed once
const colours = new Map(),
  lights = new Map();
function col(c) {
  if (c?.isColor) {
    c = c.getHex();
  }
  let k = colours.get(c);
  if (!k) {
    if (colours.size > 600) {
      colours.clear();
    }
    const l = new THREE.Color(c),
      s = l.clone().convertLinearToSRGB();
    colours.set(c, (k = { l, s }));
  }
  return k;
}
function lighter(c) {
  const key = c?.isColor ? c.getHex() : c;
  let k = lights.get(key);
  if (!k) {
    lights.set(key, (k = '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.45).getHexString()));
  }
  return k;
}
function rndDir(out, lowY = -1) {
  do {
    out.set(rr(-1, 1), rr(lowY, 1), rr(-1, 1));
  } while (out.lengthSq() < 0.01);
  return out.normalize();
}
// upload only the part of an instance buffer that is in use
function upload(a, n) {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}

// ---------- pools
class Slots {
  /** size of the pool, the next slot to try, how many are alive, the slots */
  n: number;
  at: number;
  live: number;
  a: any[];
  constructor(n, make) {
    this.n = n;
    this.at = 0;
    this.live = 0;
    this.a = Array.from({ length: n }, make);
    for (const o of this.a) {
      o.t = 1;
      o.life = 0;
    }
  }
  // a free slot near the cursor, otherwise the oldest one is reused
  take(life) {
    const { a, n } = this;
    let i = this.at;
    for (let k = 0; k < 32; k++) {
      const j = (this.at + k) % n;
      if (a[j].t >= a[j].life) {
        i = j;
        break;
      }
    }
    this.at = (i + 1) % n;
    const o = a[i];
    if (o.t >= o.life) {
      this.live++;
    }
    o.t = 0;
    o.life = life;
    return o;
  }
  clear() {
    for (const o of this.a) {
      o.t = 1;
      o.life = 0;
    }
    this.live = 0;
  }
}

// solid bits: cubes, sparks, bananas, muzzle stars
class Bits extends Slots {
  m: THREE.InstancedMesh;
  constructor(geo, mat, n, shadow?) {
    super(n, () => ({ p: V(), v: V(), r: V(), w: V(), from: V(), c: null, c2: null }));
    const m = (this.m = new THREE.InstancedMesh(geo, mat, n));
    m.frustumCulled = false;
    m.castShadow = !!shadow;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    G.scene.add(m);
  }
  add(x, y, z, vx, vy, vz, s, life, c) {
    const o = this.take(life);
    o.p.set(x, y, z);
    o.v.set(vx, vy, vz);
    o.r.set(rr(0, 6), rr(0, 6), rr(0, 6));
    o.w.set(rr(-9, 9), rr(-9, 9), rr(-9, 9));
    o.s = s;
    o.c = col(c || '#fff');
    o.c2 = null;
    o.g = 0;
    o.b = 0;
    o.fl = 0.3;
    o.drag = 0;
    o.grow = 0;
    o.line = 0;
    o.hold = 0;
    o.snd = null;
    o.held = false;
    o.u = 0;
    o.to = null;
    o.wait = 0;
    return o;
  }
  step(dt) {
    if (!this.live) {
      this.m.count = 0;
      return;
    }
    const mats = this.m.instanceMatrix.array,
      cols = this.m.instanceColor.array;
    let q = 0;
    for (const o of this.a) {
      if (o.t >= o.life) {
        continue;
      }
      if ((o.t += dt) >= o.life || (o.to && !flyHome(o, dt))) {
        o.t = o.life;
        continue;
      }
      if (!o.held) {
        this.move(o, dt);
      }
      const k = o.t / o.life;
      let s = o.s;
      if (o.grow && o.t < o.grow) {
        s *= Math.sqrt(o.t / o.grow);
      }
      if (!o.hold && k > 0.6) {
        s *= 1 - (k - 0.6) / 0.4;
      }
      s = Math.max(0.0001, s);
      if (o.line) {
        D.copy(o.v).normalize();
        M.makeRotationFromQuaternion(Q.setFromUnitVectors(Z, D));
        A.set(s * 0.5 * (o.fat || 1), s * 0.5 * (o.fat || 1), s * o.line);
      } else {
        M.makeRotationFromEuler(E.set(o.r.x, o.r.y, o.r.z));
        A.setScalar(s);
      }
      M.scale(A)
        .setPosition(o.p)
        .toArray(mats, q * 16);
      const c = o.c.l,
        e = o.c2?.l,
        f = e ? Math.min(1, k * 1.5) : 0;
      cols[q * 3] = e ? lerp(c.r, e.r, f) : c.r;
      cols[q * 3 + 1] = e ? lerp(c.g, e.g, f) : c.g;
      cols[q * 3 + 2] = e ? lerp(c.b, e.b, f) : c.b;
      q++;
    }
    this.live = this.m.count = q;
    if (q) {
      upload(this.m.instanceMatrix, q);
      upload(this.m.instanceColor, q);
    }
  }
  move(o, dt) {
    o.v.y -= o.g * G.air * dt;
    if (o.drag) {
      o.v.multiplyScalar(Math.exp(-o.drag * dt));
    }
    o.p.addScaledVector(o.v, dt);
    o.r.addScaledVector(o.w, dt);
    if (o.b && o.p.y < o.fl && o.v.y < 0) {
      o.p.y = o.fl;
      if (o.v.y < -3 && o.snd) {
        o.snd(o);
      }
      o.v.y *= -o.b;
      o.v.x *= 0.7;
      o.v.z *= 0.7;
      o.w.multiplyScalar(0.6);
    }
  }
}

// bananas pop out, bounce, then race to whoever earned them. Returns false when they arrive
function flyHome(o, dt) {
  if (o.t < o.wait) {
    return true;
  }
  const own = o.to === G.me,
    who = G.players.get(o.to);
  if (!who) {
    return false;
  }
  if (!o.held) {
    o.held = true;
    o.from.copy(o.p);
    o.u = 0;
  }
  o.u += dt * o.rush;
  const e = Math.min(1, o.u * o.u);
  if (own) {
    A.copy(camP).addScaledVector(camF, 1.5).addScaledVector(UP, -0.55);
  } else {
    A.copy(who.p).addScaledVector(UP, 1.3 * (who.scale || 1));
  }
  o.p.lerpVectors(o.from, A, e);
  o.p.y += Math.sin(e * Math.PI) * 1.1;
  o.s = 0.34 - 0.2 * e;
  if (e < 1) {
    return true;
  }
  if (own) {
    SOUND('coin', { own: true });
  }
  return false;
}

// see-through cartoon puffs, drawn by the shared FX shader
class Soft extends Slots {
  group: THREE.Object3D;
  geo: THREE.InstancedBufferGeometry;
  /** the four instance attributes of the soft sprites */
  at4: THREE.InstancedBufferAttribute[];
  list: any[];
  constructor(n) {
    super(n, () => ({ p: V(), v: V(), c: null, c2: null, d: 0 }));
    const f = FX(n);
    this.group = f.m;
    this.geo = (f.m.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    this.at4 = ['iA', 'iB', 'iC', 'iD'].map((k) => this.geo.attributes[k] as THREE.InstancedBufferAttribute);
    this.list = [];
    f.m.visible = false;
    G.scene.add(f.m);
  }
  add(x, y, z, vx, vy, vz, s, life, c, c2) {
    const o = this.take(life);
    o.p.set(x, y, z);
    o.v.set(vx, vy, vz);
    o.s = s;
    o.c = col(c || '#fff');
    o.c2 = col(c2 || '#8d8296');
    o.rot = rr(-0.6, 0.6);
    o.w = rr(-0.5, 0.5);
    o.seed = rr(0, 3.999);
    o.g = 0;
    o.drag = 0;
    o.grow = 0;
    o.heat = 0;
    o.op = 0.85;
    o.ink = 1;
    o.thin = 0;
    o.swell = 0.45;
    o.fl = -99;
    o.tick = null;
    o.age = 0;
    o.sz = 0;
    return o;
  }
  step(dt) {
    if (!this.live) {
      return;
    }
    let n = 0;
    for (const o of this.a) {
      if (o.t >= o.life) {
        continue;
      }
      if ((o.t += dt) >= o.life) {
        continue;
      }
      n++;
      if (o.tick) {
        o.tick(o, dt);
      } else {
        o.v.y -= o.g * G.air * dt;
        if (o.drag) {
          o.v.multiplyScalar(Math.exp(-o.drag * dt));
        }
        o.p.addScaledVector(o.v, dt);
        if (o.p.y < o.fl) {
          o.p.y = o.fl;
          o.v.y = Math.abs(o.v.y) * 0.2;
        }
      }
      o.rot += o.w * dt;
      o.age = o.t / o.life;
      o.sz = o.s * 1.9 * (o.grow ? Math.sqrt(clamp(o.t / o.grow, 0.15, 1)) : 1) * (1 + o.swell * o.age);
    }
    this.live = n;
  }
  // back to front, skipping whatever is behind the camera or too small to see
  write(warm) {
    const L = this.list;
    let k = 0,
      hot = warm,
      ink = warm;
    if (this.live) {
      for (const o of this.a) {
        if (o.t >= o.life) {
          continue;
        }
        const x = o.p.x - camP.x,
          y = o.p.y - camP.y,
          z = o.p.z - camP.z;
        if (x * camF.x + y * camF.y + z * camF.z < -o.sz * 0.5) {
          continue;
        }
        o.d = x * x + y * y + z * z;
        if (o.sz * o.sz < o.d * 6e-6) {
          continue;
        }
        L[k++] = o;
      }
    }
    L.length = k;
    L.sort((a, b) => b.d - a.d);
    const [a, b, c, d] = this.at4.map((t) => t.array);
    for (let i = 0; i < k; i++) {
      const o = L[i],
        j = i * 4,
        l = o.c.s,
        e = o.c2.s,
        fade = 1 - o.thin * o.age;
      a[j] = o.p.x;
      a[j + 1] = o.p.y;
      a[j + 2] = o.p.z;
      a[j + 3] = o.sz;
      b[j] = o.rot;
      b[j + 1] = o.age;
      b[j + 2] = o.seed;
      b[j + 3] = o.heat;
      c[j] = l.r;
      c[j + 1] = l.g;
      c[j + 2] = l.b;
      c[j + 3] = o.ink * fade;
      d[j] = e.r;
      d[j + 1] = e.g;
      d[j + 2] = e.b;
      d[j + 3] = o.op * fade;
      if (o.heat > 0 && o.age < 0.75) {
        hot = true;
      }
      if (o.ink > 0) {
        ink = true;
      }
    }
    if (!k && warm) {
      a[3] = 0;
      k = 1;
    }
    this.geo.instanceCount = k;
    this.group.visible = k > 0;
    const pass = this.group.children;
    pass[0].visible = ink;
    pass[2].visible = pass[3].visible = hot;
    if (k) {
      for (const t of this.at4) {
        upload(t, k);
      }
    }
  }
}

// flat shapes with their own opacity: shock rings and floor splats
class Flat extends Slots {
  m: THREE.InstancedMesh;
  tint: THREE.InstancedBufferAttribute;
  constructor(geo, n, order, map?) {
    super(n, () => ({ p: V(), q: new THREE.Quaternion(), c: null, a: 0, s: 1 }));
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('tint', this.tint);
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
      defines: map ? { MAP: 1 } : {},
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
      vertexShader: `attribute vec4 tint;varying vec4 T;varying vec2 U;
        #include <fog_pars_vertex>
        void main(){T=tint;U=uv;vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map;varying vec4 T;varying vec2 U;
        #include <fog_pars_fragment>
        void main(){vec4 c=T;
        #ifdef MAP
        c.a*=texture2D(map,U).a;
        #endif
        if(c.a<.01)discard;gl_FragColor=c;
        #include <colorspace_fragment>
        #include <fog_fragment>
        }`,
    });
    mat.uniforms.map.value = map || null;
    const m = (this.m = new THREE.InstancedMesh(geo, mat, n));
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    G.scene.add(m);
  }
  step(dt, shape) {
    if (!this.live) {
      this.m.count = 0;
      return;
    }
    let q = 0;
    for (const o of this.a) {
      if (o.t >= o.life || (o.t += dt) >= o.life) {
        continue;
      }
      shape(o, dt);
      M.compose(o.p, o.q, A.setScalar(Math.max(0.001, o.s))).toArray(this.m.instanceMatrix.array, q * 16);
      const c = o.c.l;
      this.tint.setXYZW(q++, c.r, c.g, c.b, o.a);
    }
    this.live = this.m.count = q;
    if (q) {
      upload(this.m.instanceMatrix, q);
      upload(this.tint, q);
    }
  }
}
const ringShape = (o) => {
  const k = o.t / o.life;
  o.s = o.R * (1 - (1 - k) ** 3);
  o.a = (1 - k) * 0.9;
};
const splatShape = (o) => {
  o.s = o.R * Math.min(1, 0.4 + o.t * 9);
  o.a = 0.85 * clamp((o.life - o.t) / 2, 0, 1);
  // the floor under it may have been blown away
  if (o.t > o.check) {
    o.check = o.t + 0.4;
    if (floorAt(o.p.x, o.p.z, o.p.y + 0.3) < o.p.y - 0.6) {
      o.life = o.t;
    }
  }
};

function splatTexture() {
  const k = document.createElement('canvas'),
    x = k.getContext('2d');
  k.width = k.height = 256;
  x.fillStyle = '#fff';
  x.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * TAU,
      r = 62 + (i % 4 == 0 ? rr(20, 58) : rr(0, 10));
    x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
  }
  x.fill();
  for (let i = 0; i < 16; i++) {
    const a = rr(0, TAU),
      r = rr(85, 118);
    x.beginPath();
    x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rr(3, 9), 0, 7);
    x.fill();
  }
  return new THREE.CanvasTexture(k);
}
// muzzle star: five cones around and one forward, merged
export function starGeometry(light = '#fff3a0', dark = '#ff9a1f') {
  const pos = [],
    colr = [],
    a = new THREE.Color(light),
    b = new THREE.Color(dark);
  const put = (c, m, k) => {
    const g = c.toNonIndexed().applyMatrix4(m),
      p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]);
      colr.push(k.r, k.g, k.b);
    }
    c.dispose();
    g.dispose();
  };
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * TAU;
    M.makeRotationZ(q - Math.PI / 2).setPosition(Math.cos(q) * 0.3, Math.sin(q) * 0.3, 0.15);
    put(new THREE.ConeGeometry(0.13, 1, 5), M, i % 2 ? b : a);
  }
  put(new THREE.ConeGeometry(0.2, 1.3, 6), M.makeRotationX(Math.PI / 2).setPosition(0, 0, 0.6), a);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  return g;
}

// ---------- what the skins of guns fire, and what bursts out of a hit
// how a piece moves: g falls, b bounces, drag, w turns, face = flat to the camera on one spot
const MOVE = {
  fall: { g: 22, b: 0.42, life: 0.8, w: 9 },
  float: { g: -4, drag: 2.6, life: 0.8, w: 1.5 },
  sway: { g: 6, drag: 3, life: 1.2, w: 3, sway: 1 },
  out: { drag: 3, life: 0.22, w: 12 },
  rain: { g: 30, life: 0.4, w: 6 },
  still: { drag: 6, life: 0.35, w: 2 },
  jump: { life: 0.25, w: 0, jump: 1 },
  in: { life: 0.28, w: 8, in: 1 },
  wild: { life: 0.6, w: 2, wild: 1 },
  pop: { life: 0.2, face: 1 },
  drop: { life: 0.16, face: 2 },
};
// how a bullet strays from its straight line, s metres from the gun: sideways in W[0], up in W[1]. It always starts and ends on the line
const W = [0, 0];
const jitter = (s) => {
  const v = Math.sin(s * 127.1) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const PATH = {
  wave: (s) => {
    W[0] = Math.sin(s * 1.1) * 0.17;
  },
  spiral: (s) => {
    W[0] = Math.cos(s * 1.5) * 0.2;
    W[1] = Math.sin(s * 1.5) * 0.2;
  },
  stairs: (s) => {
    W[1] = Math.round(Math.sin(s * 0.8) * 2) * 0.15;
    W[0] = Math.round(Math.cos(s * 0.5)) * 0.12;
  },
  jump: (s) => {
    W[0] = jitter(Math.floor(s / 2.2)) * 0.3;
    W[1] = jitter(Math.floor(s / 2.2) + 9) * 0.25;
  },
  hop: (s) => {
    W[1] = Math.abs(Math.sin(s * 0.55)) * 0.42;
  },
  wild: (s, z) => {
    W[0] = Math.sin(s * 0.9 + z) * 0.32;
    W[1] = Math.cos(s * 1.3 + z) * 0.28;
  },
  glide: (s, z) => {
    W[0] = Math.sin(s * 0.3 + z) * 0.25;
    W[1] = Math.sin(s * 0.45) * 0.25;
  },
  arch: () => {
    W[1] = 0.5;
  },
};
// the streak behind it, strand i of o.n, at s metres, k = 0 at the gun to 1 at the end
const LINE = {
  dash: () => {},
  ribbon: (o, i, s, k) => {
    const x = (i - (o.n - 1) / 2) * o.gap * (o.slash ? 0.4 + k : 1);
    W[o.tall ? 1 : 0] = x;
  },
  wave: (o, i, s) => {
    const a = Math.sin(s * 1.5 + (i * TAU) / o.n) * o.amp;
    W[0] = o.tall ? a * 0.4 : a;
    W[1] = o.tall ? a + i * 0.1 : a * 0.3;
  },
  helix: (o, i, s, k) => {
    const a = (i * TAU) / o.n + (o.turns ? k * o.turns * TAU : s * 1.5),
      r = o.amp * (o.in ? 2 - 2 * k : 1);
    W[0] = Math.cos(a) * r;
    W[1] = Math.sin(a) * r;
  },
  bolt: (o) => {
    W[0] = rr(-1, 1) * o.amp;
    W[1] = rr(-1, 1) * o.amp;
  },
  tear: (o) => {
    W[0] = rr(-1, 1) * o.amp;
    W[1] = rr(-1, 1) * o.amp;
  },
  grid: (o, i, s, k, n) => {
    W[0] = (((n + 1) >> 1) & 1) * o.amp;
    W[1] = ((n >> 1) & 1) * o.amp;
  },
};
// which way a mesh flies. Meshes look along +z, the others are turned so that they do
const HALF = Math.PI / 2,
  turned = (x, y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0));
const AHEAD = {
  y: turned(HALF, 0),
  '-y': turned(-HALF, 0),
  x: turned(0, -HALF),
  w: turned(0, HALF),
  d: turned(-HALF, 0),
};
const QS = new THREE.Quaternion(),
  EY = new THREE.Euler(0, 0, 0, 'YXZ'),
  SIDE = V(),
  LIFT = V(),
  CUT = V(),
  A2 = V();
let pieceMat, pieceInk;
// Small meshes of any kind in a fixed number of draw calls: each of the sets shows one mesh at a time, whichever is needed.
// When all are busy with other meshes, or the mesh is still on its way, add gives null
export class Pieces extends Slots {
  cam: () => THREE.Camera;
  /** pieces that arrived this frame */
  done: any[];
  sets: any[];
  stamp: number;
  was: number;
  arrive?: (o: any, k: number) => void;
  constructor(scene, n, sets, cam) {
    super(n, () => ({ p: V(), v: V(), r: V(), w: V(), from: V(), to: V(), set: null, c: null }));
    this.cam = cam;
    this.done = [];
    pieceMat ||= toon();
    pieceInk ||= inkMat(0.016);
    const A = G.assets;
    this.sets = Array.from({ length: sets }, () => {
      const m = new THREE.InstancedMesh(A.geo.banana, pieceMat, 64),
        i = new THREE.InstancedMesh(A.ink.banana, pieceInk, 64);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3).setUsage(
        THREE.DynamicDrawUsage,
      );
      i.instanceMatrix = m.instanceMatrix;
      m.frustumCulled = i.frustumCulled = m.visible = i.visible = false;
      m.count = i.count = 0;
      scene.add(m, i);
      return { m, i, k: '', n: 0, busy: 0, used: 0, r: 1, c: null };
    });
  }
  find(k) {
    const A = G.assets;
    if (!A.has(k)) {
      A.want(k);
      return null;
    }
    let free = null;
    for (const q of this.sets) {
      if (q.k === k) {
        return q;
      }
      if (!q.busy && (!free || q.used < free.used)) {
        free = q;
      }
    }
    if (!free) {
      return null;
    }
    const g = A.geo[k];
    free.k = k;
    free.m.geometry = g;
    free.i.geometry = A.ink[k];
    free.r = g.boundingSphere.radius;
    free.c = g.boundingSphere.center;
    return free;
  }
  // r = how big in metres from the middle
  add(k, x, y, z, vx, vy, vz, r, life, c) {
    const set = this.find(k);
    if (!set) {
      return null;
    }
    const o = this.take(life);
    if (o.set && o.counted) {
      o.set.busy--;
    }
    o.set = set;
    o.counted = true;
    set.busy++;
    set.used = ++this.stamp || (this.stamp = 1);
    o.p.set(x, y, z);
    o.v.set(vx, vy, vz);
    o.s = r;
    o.c = c ? col(c) : null;
    o.r.set(rr(0, 6), rr(0, 6), rr(0, 6));
    o.w.set(rr(-1, 1), rr(-1, 1), rr(-1, 1));
    o.g = o.b = o.drag = 0;
    o.fl = -99;
    o.T = MOVE.fall;
    o.e = null;
    o.land = 0;
    o.z = rr(0, 9);
    return o;
  }
  // from a to b in a straight line, strays and turns the way e says
  fly(e, a, b, r, hit) {
    const L = CUT.copy(b).sub(a).length();
    const o = this.add(
      Array.isArray(e.m) ? pick(e.m) : e.m,
      a.x,
      a.y,
      a.z,
      0,
      0,
      0,
      r,
      clamp(L / 62, 0.07, 0.36),
      e.tint ? pick(e.mix) : null,
    );
    if (!o) {
      return null;
    }
    o.e = e;
    o.from.copy(a);
    o.to.copy(b);
    o.v.copy(CUT).divideScalar(L);
    o.L = L;
    o.land = hit;
    o.n = dyeing();
    return o;
  }
  step(dt) {
    if (!this.live && !this.was) {
      return;
    }
    this.was = this.live;
    for (const q of this.sets) {
      q.n = 0;
    }
    let live = 0;
    for (const o of this.a) {
      if (o.t >= o.life) {
        if (o.counted) {
          o.counted = false;
          o.set.busy--;
        }
        continue;
      }
      if ((o.t += dt) >= o.life) {
        if (o.land) {
          o.t = o.life - 1e-6;
          this.done.push(o);
          live++;
        } else {
          o.counted = false;
          o.set.busy--;
        }
        continue;
      }
      live++;
      const q = o.set;
      if (q.n >= 64) {
        continue;
      }
      const k = o.t / o.life;
      let s = o.s;
      if (o.e) {
        s *= this.along(o, k);
      } else {
        s *= this.loose(o, k, dt);
      }
      s = Math.max(0.0001, s / q.r);
      // turns around its middle. A strike from above stands on the spot instead
      A.copy(o.p).sub(B.copy(q.c).multiplyScalar(s).applyQuaternion(Q));
      if (!o.e && o.T.face == 2) {
        A.y += o.s;
      }
      M.compose(A, Q, B.setScalar(s)).toArray(q.m.instanceMatrix.array, q.n * 16);
      const c = o.c?.l,
        t = q.m.instanceColor.array,
        j = q.n * 3;
      t[j] = c ? c.r : 1;
      t[j + 1] = c ? c.g : 1;
      t[j + 2] = c ? c.b : 1;
      q.n++;
    }
    for (const q of this.sets) {
      q.m.count = q.i.count = q.n;
      q.m.visible = q.n > 0;
      q.i.visible = q.n > 0 && fx.q > 0.2;
      if (q.n) {
        upload(q.m.instanceMatrix, q.n);
        upload(q.m.instanceColor, q.n);
      }
    }
    this.live = live;
    // bullets that have arrived burst once the loop is over, or they would take places it has yet to visit
    for (const o of this.done) {
      const k = o.land;
      o.land = 0;
      o.t = o.life;
      this.live--;
      this.arrive?.(o, k);
    }
    this.done.length = 0;
  }
  // a bullet. Leaves its turn in Q and gives back how much of its size to show
  along(o, k) {
    const { e, v } = o,
      s = k * o.L,
      a = o.t * (e.spin || 0),
      turn = e.step ? Math.floor(a / HALF) * HALF : a;
    o.p.lerpVectors(o.from, o.to, k);
    if (e.path) {
      const f = Math.sin(k * Math.PI) * Math.min(1, o.L / 10);
      W[0] = W[1] = 0;
      PATH[e.path](s, o.z);
      sides(v);
      o.p.addScaledVector(SIDE, W[0] * f).addScaledVector(LIFT, W[1] * f);
    }
    const yaw = Math.atan2(v.x, v.z),
      f = e.f;
    if (f == 'up') {
      Q.setFromEuler(EY.set(0, yaw + turn, 0));
    } else {
      Q.setFromEuler(EY.set(-Math.asin(clamp(v.y, -1, 1)), yaw, 0));
      if (f == 't') {
        EY.set(turn, turn * 0.7, 0);
      } else if (f == 'w' || f == 'e') {
        EY.set(turn, 0, 0);
      } else if (f == 'd') {
        EY.set(0, turn, 0);
      } else {
        EY.set(0, 0, turn);
      }
      Q.multiply(QS.setFromEuler(EY));
      if (AHEAD[f]) {
        Q.multiply(AHEAD[f]);
      }
    }
    // small at first, so it never hides what I aim at
    return Math.min(1, 0.3 + s * 0.2);
  }
  loose(o, k, dt) {
    const T = o.T;
    if (T.face) {
      Q.copy(this.cam().quaternion);
      if (T.face == 1) {
        Q.multiply(QS.setFromAxisAngle(Z, o.w.z * 0.5));
      }
      return k < 0.25 ? 0.4 + 2.8 * k : 1.1 - Math.max(0, k - 0.7) * 3;
    }
    if (T.jump) {
      if (Math.random() < 0.3) {
        o.p.addScaledVector(o.v, dt * 4);
      }
    } else {
      o.v.y -= o.g * G.air * dt;
      if (o.drag) {
        o.v.multiplyScalar(Math.exp(-o.drag * dt));
      }
      if (T.wild) {
        o.v.x += Math.sin(o.t * 31 + o.z) * 60 * dt;
        o.v.y += Math.cos(o.t * 23 + o.z) * 60 * dt;
      }
      o.p.addScaledVector(o.v, dt);
      if (T.sway) {
        o.p.x += Math.sin(o.t * 5 + o.z) * 0.9 * dt;
        o.p.z += Math.cos(o.t * 4 + o.z) * 0.9 * dt;
      }
      if (o.p.y < o.fl && o.v.y < 0) {
        o.p.y = o.fl;
        o.v.y *= -o.b;
        o.v.x *= 0.7;
        o.v.z *= 0.7;
        o.w.multiplyScalar(0.6);
      }
      o.r.addScaledVector(o.w, dt * T.w);
    }
    Q.setFromEuler(E.set(o.r.x, o.r.y, o.r.z));
    return k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
  }
  clear() {
    super.clear();
    for (const o of this.a) {
      o.counted = false;
    }
    for (const q of this.sets) {
      q.busy = 0;
    }
    this.done.length = 0;
    this.was = 1;
  }
}
// the two directions across a flight, in SIDE and LIFT
function sides(d) {
  SIDE.set(-d.z, 0, d.x);
  if (SIDE.lengthSq() < 1e-4) {
    SIDE.set(1, 0, 0);
  }
  LIFT.crossVectors(SIDE.normalize(), d);
}
// Throws the rows of a skin out of a point. out = where they are drawn, k how many, big how large, sp how fast, d = which way they fly off
export function shower(e, rows, at, out, k = 1, big = 1, sp = 1, d = null) {
  for (const [what, n, s, speed, move, tint] of rows) {
    const T = MOVE[move];
    if (what == 'ring') {
      if (Math.random() < k) {
        out.ring?.(at, s * big * 1.8, 0.25, e.pal[1], 0);
      }
      continue;
    }
    if (what == 'splat') {
      if (Math.random() < n * k) {
        out.splat?.(at, e.pal[1], s * big);
      }
      continue;
    }
    let c = n * k;
    c = Math.floor(c) + (Math.random() < c % 1 ? 1 : 0);
    if (T.face) {
      c = Math.min(c, Math.ceil(n));
    }
    while (c-- > 0) {
      const v = speed * sp,
        r = s * big * rr(0.8, 1.2),
        life = T.life * rr(0.75, 1.25) * (big > 1.2 ? 1.3 : 1);
      rndDir(D, T.g > 9 ? -0.2 : -1).multiplyScalar(v * rr(0.5, 1));
      if (T.g > 9) {
        D.y += v * 0.6;
      }
      if (d) {
        D.addScaledVector(d, v * 0.5);
      }
      let { x, y, z } = at;
      // comes from outside and ends in the middle
      if (T.in) {
        x += D.x * life;
        y += D.y * life;
        z += D.z * life;
        D.negate();
      } else if (T.face == 1 && c) {
        x += D.x * 0.08;
        y += D.y * 0.08;
        z += D.z * 0.08;
      }
      const q = out[what]
        ? out[what](x, y, z, D.x, D.y, D.z, r, life, e)
        : out.piece(what, x, y, z, D.x, D.y, D.z, r, life, tint ? pick(e.mix) : null);
      if (!q) {
        continue;
      }
      q.g = T.g || 0;
      q.drag = T.drag || 0;
      q.b = T.b || 0;
      if (q.T) {
        q.T = T;
      }
      q.fl = out.floor?.(at, r) ?? -99;
    }
  }
}
const tone = (e) => pick(e.mix || e.pal);
// the pools of the match
const OUT = {
  piece(k, x, y, z, vx, vy, vz, r, life, c) {
    return (
      pieces.add(k, x, y, z, vx, vy, vz, r, life, c) ||
      cubes.add(x, y, z, vx, vy, vz, r * 0.9, life, c || tone(ammo(1) || NOSKIN))
    );
  },
  cube: (x, y, z, vx, vy, vz, r, life, e) => cubes.add(x, y, z, vx, vy, vz, r, life, tone(e)),
  spark(x, y, z, vx, vy, vz, r, life, e) {
    const q = sparks.add(x, y, z, vx || 0.01, vy, vz, r, life, tone(e));
    q.line = 0.8;
    return q;
  },
  puff(x, y, z, vx, vy, vz, r, life, e) {
    const q = soft.add(x, y, z, vx, vy, vz, r, life, e.mix ? pick(e.mix) : e.pal[0], e.mix ? e.pal[0] : e.pal[1]);
    q.grow = 0.06;
    q.op = 0.8;
    q.ink = 0.6;
    q.thin = 0.6;
    return q;
  },
  hot(x, y, z, vx, vy, vz, r, life) {
    const q = soft.add(x, y, z, vx, vy, vz, r, life * 0.7);
    q.grow = 0.05;
    q.heat = 1.5;
    return q;
  },
  ring: (p, R, d, c) => fx.ring(p, R, d, c, 0),
  splat: (p, c, s) => fx.splat(p, c, s),
  // the same point is asked for once per piece
  floor(p, r) {
    const l = (this.last ||= V(1e9));
    if (!l.equals(p)) {
      l.copy(p);
      this.y = floorAt(p.x, p.z, p.y + 0.5);
    }
    return this.y + r * 0.7;
  },
};
/** nuke: the big one. quiet: no sound. c, c2: colours of what flies. */
type Blast = { nuke?: boolean; quiet?: boolean; c?: string; c2?: string; [more: string]: any };
const NOSKIN = { pal: ['#fff', '#fff', '#fff'] };
// the streak of a bullet: one moving dash, or a few strands that stay for a blink
function streaks(e, a, b, w, f) {
  const [kind, o = {}] = e.line;
  if (kind == 'none') {
    return;
  }
  const n = f > 0.5 ? o.n || 1 : 1,
    L = CUT.copy(b).sub(a).length(),
    from = Math.min(1.5, L * 0.12);
  CUT.divideScalar(L);
  sides(CUT);
  const straight = kind == 'dash' || kind == 'ribbon',
    N = straight ? 1 : clamp(Math.round(L / 1.7), 3, w < 1 ? 6 : 12);
  for (let i = 0; i < n; i++) {
    let c;
    if (o.ink && i % 2) {
      c = INK;
    } else if (o.slash && i == 1) {
      c = INK;
    } else if (n > 1 && e.mix) {
      c = e.mix[i % e.mix.length];
    } else {
      c = e.pal[i % 2];
    }
    const thick = (o.w || 0.7) * (w < 1 ? 1 : 1.5);

    if (straight && !o.full) {
      W[0] = W[1] = 0;
      LINE[kind](o, i, 0, 0.5);
      const len = Math.min(4, L * 0.45),
        v = Math.max(105, L / 0.1),
        s = from + len / 2;
      const q = sparks.add(
        a.x + CUT.x * s + SIDE.x * W[0] + LIFT.x * W[1],
        a.y + CUT.y * s + SIDE.y * W[0] + LIFT.y * W[1],
        a.z + CUT.z * s + SIDE.z * W[0] + LIFT.z * W[1],
        CUT.x * v,
        CUT.y * v,
        CUT.z * v,
        thick,
        Math.max(0.03, (L - len) / v),
        c,
      );
      q.line = len / thick;
      q.hold = 1;
      continue;
    }
    for (let j = 0; j <= N; j++) {
      const k = j / N,
        s = from + (L - from) * k;
      W[0] = W[1] = 0;
      LINE[kind](o, i, s, k, j);
      // tied to the gun and to what it hit
      const t = kind == 'tear' || straight ? 1 : Math.min(1, j, N - j + (o.in ? 1 : 0));
      A.copy(a)
        .addScaledVector(CUT, s)
        .addScaledVector(SIDE, W[0] * t)
        .addScaledVector(LIFT, W[1] * t);
      if (j) {
        D.copy(A).sub(B);
        const l = D.length();
        if (l > 0.01) {
          // torn lines are level pieces that do not meet
          if (kind == 'tear') {
            D.copy(CUT);
          }
          const q = sparks.add(
            (A.x + B.x) / 2,
            (A.y + B.y) / 2,
            (A.z + B.z) / 2,
            (D.x / l) * 0.01,
            (D.y / l) * 0.01,
            (D.z / l) * 0.01,
            thick,
            w < 1 ? 0.075 : 0.15,
            c,
          );
          q.line = (l / thick) * (kind == 'tear' ? 0.8 : 1.04);
          q.hold = w < 1 ? 1 : 0;
        }
      }
      B.copy(A);
    }
  }
}

// ---------- state
let soft, cubes, sparks, bans, rings, splats, stars, flares, pieces, light;
let cv,
  c2,
  gradRed = null;
let trauma = 0,
  punch = 0,
  warm = 4,
  stopAt = 0,
  shookAt = 0,
  glowAt = -9,
  late = false,
  now = 0;
let hm = 0,
  hmc = '#fff',
  hmK = 1,
  dirty = true,
  lastKey = '';
// the system asks for less motion, or the Calm switch of the settings does
const still = () => calm.matches || G.save.data.set.calm;
let flashA = 0,
  flashC = '#fff',
  flashAt = -9,
  hurtA = 0,
  speedK = 0;
let kills = 0,
  killT = -9,
  streak = null,
  golden = null;
const pops = [],
  arcs = [],
  later = [];

// how many particles an effect at p deserves: fewer when slow, far, behind you or crowded
function budget(p) {
  const d = camP.distanceTo(p);
  let f = d < 22 ? 1 : lerp(1, 0.4, Math.min(1, (d - 22) / 45));
  if (d > 9 && A.copy(p).sub(camP).dot(camF) < -2) {
    f *= 0.5;
  }
  if (soft.live > CAP.soft * 0.6) {
    f *= 0.65;
  }
  return f * (0.4 + 0.6 * fx.q);
}
const some = (n, f, least = 1) => Math.max(least, Math.round(n * f));
const after = (t, f) => {
  if (later.length < 60) {
    later.push({ t, f, d: dyeing() });
  }
};

// Only with the switch in the settings, and only on this screen: round red drops that fly off and a flat splat on the floor.
// k: 0 to 1 for a hit, 2 for a knock out. Quick guns leave some now and then, not with every bullet
const bled = new Map(),
  RED = ['#ff2d4a', '#e0193a', '#b80f30'];
// and it sticks: to whoever was hit, and to whoever did it from close by, with all they wear and hold. It wears off, and water washes it away
const stained = new Map(),
  smear = (id, n) => {
    if (G.players.has(id)) {
      stained.set(id, Math.min(0.8, (stained.get(id) || 0) + n));
    }
  };
function dry(dt) {
  for (const [id, n] of stained) {
    const p = G.players.get(id),
      left = n - dt * (p?.p.y < surface() - 0.6 ? 0.5 : 0.022);
    if (p && left > 0 && G.save.data.set.blood) {
      stained.set(id, left);
    } else {
      stained.delete(id);
    }
  }
}
// the six nearest, seen from the camera that is about to draw the world
function showBlood(cam) {
  const l = [];
  for (const [id, n] of stained) {
    const p = G.players.get(id);
    if (p?.alive && id !== G.me) {
      l.push([
        A.copy(p.p)
          .setY(p.p.y + 0.9 * p.scale)
          .applyMatrix4(cam.matrixWorldInverse)
          .toArray(),
        n,
      ]);
    }
  }
  l.sort((a, b) => b[0][2] - a[0][2]);
  l.slice(0, 6).forEach(([v, n], i) => GORE.at.value[i].set(...(v as [number, number, number]), n));
  GORE.mine.value = stained.get(G.me) || 0;
  GORE.n.value = Math.min(6, Math.max(l.length, GORE.mine.value ? 1 : 0));
  if (!l.length) {
    GORE.at.value[0].w = 0;
  }
}
function blood(d, k) {
  const p = G.players.get(d.id),
    old = bled.get(d.id);
  if (!G.save.data.set.blood || !p || p.dummy || (k < 2 && now - old < 0.12)) {
    return;
  }
  bled.set(d.id, now);
  // only from close by: a shot across the street leaves both clean
  const near = G.players.get(d.by),
    more = k > 1 ? 0.45 : 0.1 + k * 0.25;
  if (near && near !== p && near.p.distanceTo(p.p) < 5) {
    smear(d.id, more);
    smear(d.by, more * 0.6);
  }
  const at = A2.copy(p.p);
  at.y += 1.5 * p.scale;
  const by = G.players.get(d.by),
    x = by ? clamp(at.x - by.p.x, -4, 4) : 0,
    z = by ? clamp(at.z - by.p.z, -4, 4) : 0,
    f = budget(at);
  // right before my own eyes drops would only be in the way
  if (d.id !== G.me) {
    for (let i = some(2 + k * 7, f); i--;) {
      const q = soft.add(
        at.x,
        at.y,
        at.z,
        rr(-4, 4) * (0.6 + k * 0.5) + x,
        rr(2, 6 + k * 3),
        rr(-4, 4) * (0.6 + k * 0.5) + z,
        rr(0.1, 0.17 + k * 0.06),
        rr(0.4, 0.75),
        pick(RED),
        RED[2],
      );
      q.g = 24;
      q.op = 1;
      q.fl = floorAt(at.x, at.z, at.y) + 0.08;
    }
  }
  for (let i = k > 1 ? 4 : 1; i--;) {
    fx.splat(
      A.set(p.p.x + x * 0.25 + rr(-1, 1) * k, p.p.y + 0.4, p.p.z + z * 0.25 + rr(-1, 1) * k),
      pick(RED),
      i || k < 2 ? 0.6 + k * 0.9 : 3.4,
    );
  }
}

function gore(d, k) {
  const z = G.zombies?.get(d.id),
    p = G.players.get(d.by),
    at = z?.p || (d.p && A2.fromArray(d.p));
  if (!G.save.data.set.blood || !at || !p || (k < 2 && now - (bled.get(d.by) || -9) < 0.12)) {
    return;
  }
  bled.set(d.by, now);
  const far = Math.hypot(at.x - p.p.x, at.z - p.p.z);
  if (far < 6) {
    smear(d.by, k > 1 ? 0.22 : 0.06 + k * 0.16);
  }
  if (k > 1) {
    return;
  } // the splash is its own, see zombies/look.js
  const x = at.x,
    y = at.y + 1.3,
    w = at.z;
  for (let i = some(2 + k * 5, budget(A2.set(x, y, w))); i--;) {
    const q = soft.add(x, y, w, rr(-4, 4), rr(2, 6), rr(-4, 4), rr(0.1, 0.18), rr(0.4, 0.75), pick(RED), RED[2]);
    q.g = 24;
    q.op = 1;
    q.fl = floorAt(x, w, y) + 0.08;
  }
}

// ---------- effects
const fx: Record<string, any> = {
  q: 1,
  lockQ: null,
  spread: 0,
  CAP,
  scope,

  // ---- raw particles, same fields as the feel test: p v s life c c2 grow drag g heat op b fl line snd hold
  puff(o) {
    return soften(o, 1, 0.85);
  },
  smoke(o) {
    return soften(o, 0.45, 0.6, 0.6);
  },
  cube(o) {
    // every other crumb of a weapon is one of its skin. Things that hang in the air or are pulled along stay cubes
    const e = ammo(1);
    if (e && o.g && Math.random() < 0.5) {
      const r = (e.crumb ??= e.hit.find((r) => MOVE[r[4]]?.g && !DRAWN.has(r[0])) || 0);
      const q =
        r &&
        pieces.add(
          r[0],
          o.p.x,
          o.p.y,
          o.p.z,
          o.v?.x || 0,
          o.v?.y || 0,
          o.v?.z || 0,
          Math.min(r[2] * 1.3, Math.max(0.05, o.s)),
          o.life || 1,
          r[5] ? pick(e.mix) : null,
        );
      if (q) {
        q.T = MOVE[r[4]];
        q.g = Math.min(o.g, q.T.g > 0 ? q.T.g : 4);
        q.drag = q.T.drag || 0;
        q.b = o.b || 0;
        q.fl = o.fl ?? 0.3;
        return q;
      }
    }
    return bit(cubes, o);
  },
  spark(o) {
    const b = bit(sparks, o);
    if (!o.line) {
      b.line = 0.6;
    }
    return b;
  },

  ring(p, R, d = 0.35, c = '#fff', flat = 1) {
    const o = rings.take(d);
    o.p.copy(p);
    o.R = R;
    o.c = col(dyed(c));
    if (flat) {
      o.q.setFromAxisAngle(A.set(1, 0, 0), -Math.PI / 2);
    } else {
      o.q.copy(G.cam.quaternion);
    }
  },
  splat(p, c, s = 3) {
    const y = floorAt(p.x, p.z, p.y + 0.5);
    if (p.y - y > 4) {
      return;
    }
    const o = splats.take(7);
    o.p.set(p.x, y + 0.05 + rr(0, 0.03), p.z);
    o.q.setFromEuler(E.set(-Math.PI / 2, 0, rr(0, 6)));
    o.R = s;
    o.c = col(dyed(c));
    o.check = 0.4;
  },
  // thin dash for bullets, full beam when w is 1 or more
  tracer(a, b, c = '#fff3a0', w = 0.7) {
    D.copy(b).sub(a);
    const L = D.length();
    if (L < 0.5) {
      return;
    }
    c = dyed(c);
    D.multiplyScalar(1 / L);
    if (w >= 1) {
      const m = sparks.add(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2,
        (a.z + b.z) / 2,
        D.x * 0.01,
        D.y * 0.01,
        D.z * 0.01,
        1.1 * w,
        0.16,
        c,
      );
      m.line = L / (1.1 * w);
      return m;
    }
    const len = Math.min(5, L * 0.5),
      v = Math.max(120, L / 0.09),
      from = len * 0.5 + Math.min(1.5, L * 0.1);
    const s = sparks.add(
      a.x + D.x * from,
      a.y + D.y * from,
      a.z + D.z * from,
      D.x * v,
      D.y * v,
      D.z * v,
      w,
      Math.max(0.03, (L - len) / v),
      c,
    );
    s.line = len / w;
    s.hold = 1;
    return s;
  },
  // A bullet that hits at once. With a skin it is drawn as a thing that flies there very fast and bursts when it lands.
  // dmg sets its size, hit = it ends at something and not in the sky
  bullet(a, b, c, w = 0.7, dmg = 10, hit = true) {
    const e = ammo(1),
      L = a.distanceTo(b);
    if (!e || L < 1) {
      return fx.tracer(a, b, c, w);
    }
    const f = budget(b),
      size = clamp(0.75 + dmg / 55, 0.85, 1.5),
      k = hit ? clamp(0.25 + dmg / 30, 0.35, 1.3) * f : 0;
    if (w >= 1) {
      fx.tracer(a, b, c, w * 0.7);
    }
    if (!pieces.fly(e, a, b, (e.r || 0.19) * size * 1.45, k)) {
      if (w < 1) {
        fx.tracer(a, b, e.pal[0], w);
      }
      return;
    }
    streaks(e, a, b, w, f);
    // what it loses on the way
    shed(e, a, b, Math.min(1.5, L / 14) * f * (w < 1 ? 0.35 : 1.3));
  },
  // crumbs of the skin where something of it landed. k = how many
  crumbs(p, k = 1, d) {
    const e = ammo(1);
    if (e) {
      shower(e, e.hit, p, OUT, k * budget(p), 1, 1, d);
    }
  },
  // the same for an explosion, on top of it
  blast(p, r) {
    const e = ammo(1);
    if (e) {
      shower(e, e.hit, p, OUT, clamp(r * 0.9, 1.5, 8) * budget(p), clamp(r / 2.6, 1.1, 2.6), clamp(r / 2.4, 1.2, 3));
    }
  },
  // behind something of the skin that flies, every frame
  shed(p, v, dt) {
    const e = ammo(1);
    if (e && dt) {
      shower(e, [e.shed], p, OUT, 6 * dt * budget(p), 1.35);
    }
  },
  // out of the barrel, next to the flash
  spit(p, dir, s = 1, mine = false) {
    const e = ammo(1);
    if (!e) {
      return;
    }
    const k = mine ? 0.55 : 1,
      x = p.x + dir.x * 0.25 * s,
      y = p.y + dir.y * 0.25 * s,
      z = p.z + dir.z * 0.25 * s;
    if (e.flash == 'puff') {
      for (let i = 2; i--;) {
        OUT.puff(x, y, z, dir.x * 4 + rr(-1, 1), dir.y * 4 + rr(-1, 1), dir.z * 4 + rr(-1, 1), 0.17 * s * k, 0.25, e);
      }
      return;
    }
    const o = pieces.add(e.flash, x, y, z, 0, 0, 0, 0.24 * s * k, 0.09, e.tint ? pick(e.mix) : null);
    if (o) {
      o.T = MOVE.pop;
    }
  },
  muzzle(p, dir, s = 1) {
    const e = ammo(),
      o = (e ? flares : stars).add(
        p.x,
        p.y,
        p.z,
        dir.x * 0.01,
        dir.y * 0.01,
        dir.z * 0.01,
        s * 0.5 * rr(0.8, 1.2),
        0.05,
        e ? tone(e) : '#fff',
      );
    if (e) {
      fx.spit(p, dir, s);
    }
    o.line = 1;
    o.fat = 2;
    o.hold = 1;
    if (camP.distanceToSquared(p) > 9) {
      const q = soft.add(
        p.x + dir.x * 0.4 * s,
        p.y + dir.y * 0.4 * s,
        p.z + dir.z * 0.4 * s,
        dir.x * 3,
        dir.y * 3,
        dir.z * 3,
        0.22 * s,
        0.1,
      );
      if (e && !e.fire) {
        q.c = col(e.pal[0]);
        q.c2 = col(e.pal[1]);
      } else {
        q.heat = 1.4;
      }
    }
  },

  // ---- camera feel
  shake(v) {
    trauma = Math.min(1, trauma + v);
  },
  // for what goes on and on: it trembles this much and no more, however often it is said
  hum(v) {
    trauma = Math.max(trauma, Math.min(0.45, v));
  },
  punch(v) {
    punch = Math.max(punch, Math.min(1.2, v));
  },
  // called by the player after it has placed the camera
  camera(cam) {
    shakeCamera(cam);
    finish(cam);
  },

  // ---- explosions. o: {quiet, nuke, c: puff tint}
  explode(p, r = 3.5, o: Blast = {}) {
    if (o.nuke || r >= 12) {
      return nuke(p, r, o);
    }
    const d = camP.distanceTo(p),
      near = clamp(1 - (d - r) / (r * 5 + 12), 0, 1),
      f = budget(p);
    const big = 1 + (1 - f) * 0.35,
      y0 = floorAt(p.x, p.z, p.y + 0.5),
      low = p.y - y0 < r;
    // with a skin the heart of it stays fire, so it reads as a blast, and the cloud around it takes the colours
    const e = ammo(),
      tint = e && !e.fire;
    if (!o.quiet) {
      SOUND('boom', { p, vol: clamp(0.5 + r * 0.13, 0.5, 1.3), pitch: clamp(1.3 - r * 0.07, 0.75, 1.2) });
    }
    kick(0.75 * near * Math.min(1, r / 3), near > 0.45 ? 0.05 : 0, near * 0.9);
    if (d < 50 && light.power0 < 500 * near + 60) {
      glow(p, 420 * clamp(r / 3.5, 0.5, 2), r * 7);
    }

    const flash = soft.add(p.x, p.y, p.z, 0, 0, 0, r * 0.6, 0.13);
    flash.grow = 0.03;
    flash.heat = 2;
    for (let i = some(30, f, 9); i--;) {
      rndDir(D, -0.3);
      // one in three is plain smoke thrown a bit wider, so the fire sits inside a purple cloud
      const shell = i % 3 == 0,
        a = rr(0.2, r * 0.35),
        v = ((shell ? rr(10, 17) : rr(3, 11)) * r) / 3;
      let main;
      if (tint) {
        if (e.mix) {
          main = pick(e.mix);
        } else {
          main = e.pal[i % 2];
        }
      } else {
        main = o.c || '#8f8296';
      }
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v,
        D.y * v,
        D.z * v,
        ((rr(0.35, 1) * r) / 2.8) * big,
        rr(0.5, 1),
        main,
        tint ? e.pal[(i % 2) + 1] : o.c2 || '#3a2d44',
      );
      q.drag = 6.5;
      q.grow = 0.06;
      q.heat = shell || (tint && i % 4) ? 0 : rr(1.3, 1.9);
      q.thin = shell ? 0.6 : 0.35;
      q.fl = y0 + r * 0.12;
    }
    for (let i = some(14, f, 4); i--;) {
      rndDir(D, 0);
      const a = rr(0.4, 1.4),
        v = rr(2, 6);
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v,
        D.y * v + 2.4,
        D.z * v,
        ((rr(0.55, 1) * r) / 3.5) * big,
        rr(0.9, 1.6),
        tint ? e.pal[i % 2] : o.c || '#85779a',
        tint ? e.pal[1 + (i % 2)] : o.c2 || '#4a3c5e',
      );
      q.drag = 2.4;
      q.grow = 0.25;
      q.op = 0.6;
      q.ink = 0.6;
      q.thin = 0.75;
    }
    for (let i = some(24, f, 8); i--;) {
      rndDir(D, -0.1);
      const v = rr(16, 36) * clamp(r / 3.5, 0.7, 1.6);
      const q = sparks.add(
        p.x,
        p.y,
        p.z,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(1.2, 2.4),
        rr(0.2, 0.5),
        dyed(pick(['#fff', YEL, '#ff9a1f'])),
      );
      q.drag = 2;
      q.line = 1.4;
      q.g = 12;
    }
    if (low) {
      fx.ring(A.set(p.x, y0 + 0.14, p.z), r * 2.1, 0.45);
      fx.splat(p, '#3c3048', r * 1.5);
    }
    fx.ring(p, r * 1.7, 0.25, '#fff3c0', 0);
  },

  // a monke bursting. k = how many in a row, dir = the way it was knocked
  monkepop(p, colour = '#ee2f78', dir, k = 1) {
    const lit = lighter(colour),
      f = budget(p),
      d = camP.distanceTo(p),
      near = clamp(1 - d / 40, 0, 1);
    const dx = (dir?.x || 0) * 3,
      dz = (dir?.z || 0) * 3,
      y0 = floorAt(p.x, p.z, p.y);
    kick((0.34 + 0.1 * Math.min(k, 5)) * near, 0, 0.5 * near);
    for (let i = some(18, f, 7); i--;) {
      rndDir(D, -0.6);
      const a = rr(0.1, 0.6),
        v = rr(3, 9),
        tint = i % 3;
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v + dx,
        D.y * v,
        D.z * v + dz,
        rr(0.35, 0.75),
        rr(0.35, 0.75),
        tint ? lit : '#fff3c0',
        tint ? colour : '#f2a51a',
      );
      q.drag = 6;
      q.grow = 0.05;
      q.heat = i < 5 ? 1.1 : 0;
      q.thin = 0.4;
    }
    for (let i = some(26, f, 8); i--;) {
      const q = cubes.add(
        p.x,
        p.y,
        p.z,
        rr(-8, 8) + dx,
        rr(3, 13),
        rr(-7, 7) + dz,
        rr(0.08, 0.24),
        rr(0.8, 1.7),
        pick([colour, YEL, '#fff6e6']),
      );
      q.g = 24;
      q.b = 0.4;
      q.fl = y0 + 0.1;
    }
    for (let i = some(14, f, 5); i--;) {
      rndDir(D, -0.5);
      const v = rr(14, 26);
      const q = sparks.add(
        p.x + D.x * 0.6,
        p.y + D.y * 0.6,
        p.z + D.z * 0.6,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(1, 2),
        rr(0.15, 0.3),
        i % 2 ? '#fff' : YEL,
      );
      q.drag = 3;
      q.line = 1.1;
    }
    fx.ring(p, 3.6, 0.28, '#fff', 0);
    if (p.y - y0 < 5) {
      fx.ring(A.set(p.x, y0 + 0.12, p.z), 4, 0.4, YEL);
      fx.splat(p, colour, rr(3, 4.4));
    }
  },

  // bananas burst out of p and fly to a player
  banana(p, n = 5, toId = G.me) {
    const y0 = floorAt(p.x, p.z, p.y + 0.5);
    n = Math.min(16, n);
    for (let i = 0; i < n; i++) {
      const q = bans.add(p.x, p.y, p.z, rr(-5, 5), rr(5, 11), rr(-4, 4), 0.34, 6, '#fff');
      q.grow = 0.1;
      q.hold = 1;
      q.g = 24;
      q.b = 0.5;
      q.fl = y0 + 0.25;
      q.snd = tap;
      q.to = toId;
      q.wait = 0.55 + i * 0.045;
      q.rush = 2.2 + i * 0.04;
    }
  },
  confetti(p, n = 60) {
    for (let i = some(n, 0.5 + 0.5 * fx.q); i--;) {
      const q = cubes.add(
        p.x + rr(-2, 2),
        p.y + rr(0, 2),
        p.z + rr(-2, 2),
        rr(-6, 6),
        rr(4, 12),
        rr(-6, 6),
        rr(0.1, 0.2),
        rr(2, 3.6),
        pick([YEL, PAL.pink, PAL.orange, PAL.purple, PAL.green, PAL.cyan, '#fff']),
      );
      q.g = 7;
      q.drag = 0.9;
      q.b = 0.2;
      q.fl = floorAt(p.x, p.z, p.y + 0.5) + 0.1;
    }
  },
  ice(p, k = 1) {
    const f = budget(p),
      y0 = floorAt(p.x, p.z, p.y + 0.5);
    for (let i = some(12 * k, f, 5); i--;) {
      rndDir(D, -0.2);
      const v = rr(2, 6);
      const q = soft.add(
        p.x + D.x * 0.4,
        p.y + D.y * 0.4,
        p.z + D.z * 0.4,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(0.3, 0.6),
        rr(0.4, 0.8),
        '#f2fdff',
        '#8fdcf5',
      );
      q.drag = 5;
      q.grow = 0.06;
      q.op = 0.7;
      q.ink = 0.5;
      q.thin = 0.6;
    }
    for (let i = some(16 * k, f, 6); i--;) {
      const q = cubes.add(
        p.x,
        p.y,
        p.z,
        rr(-7, 7),
        rr(2, 10),
        rr(-7, 7),
        rr(0.1, 0.28),
        rr(0.6, 1.2),
        pick(['#bff4ff', '#7fdcf7', '#fff']),
      );
      q.g = 24;
      q.b = 0.35;
      q.fl = y0 + 0.1;
    }
    fx.ring(p, 2.4, 0.3, '#bff4ff', 0);
  },
  bubblepop(p, s = 1) {
    for (let i = some(12, budget(p), 6); i--;) {
      rndDir(D);
      const v = rr(5, 10) * s;
      const q = sparks.add(
        p.x + D.x * s * 0.8,
        p.y + D.y * s * 0.8,
        p.z + D.z * s * 0.8,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(0.5, 0.9),
        rr(0.15, 0.3),
        pick(['#a8ecff', '#fff', '#ffb8e4']),
      );
      q.line = 0.5;
      q.drag = 5;
    }
    for (let i = 0; i < 4; i++) {
      rndDir(D);
      const q = soft.add(p.x, p.y, p.z, D.x * 4, D.y * 4, D.z * 4, 0.25 * s, 0.3, '#eafaff', '#a8ecff');
      q.drag = 5;
      q.op = 0.5;
      q.ink = 0.3;
      q.thin = 0.8;
    }
    fx.ring(p, 1.6 * s, 0.22, '#d8f7ff', 0);
  },
  // boom box thump
  beat(p, r = 5, c) {
    const y = floorAt(p.x, p.z, p.y + 0.5) + 0.15;
    c ||= pick(ammo()?.pal || [PAL.pink, PAL.cyan, YEL, PAL.purple]);
    fx.ring(A.set(p.x, y, p.z), r, 0.4, c);
    fx.ring(p, r * 0.45, 0.25, '#fff', 0);
    for (let i = some(10, budget(p), 4), n = i; i--;) {
      const a = (i / n) * TAU;
      const q = soft.add(
        p.x + Math.cos(a),
        y,
        p.z + Math.sin(a),
        Math.cos(a) * r * 2.4,
        1,
        Math.sin(a) * r * 2.4,
        0.28,
        0.4,
        dyed('#fff6e8'),
        dyed('#c9b199'),
      );
      q.drag = 4;
      q.op = 0.6;
      q.ink = 0.4;
      q.thin = 0.7;
    }
  },
  // one gout of hot sauce along d
  flame(p, d) {
    const k = 1 / (d.length() || 1),
      near = camP.distanceToSquared(p) < 9,
      e = ammo(1);
    // it stays fire, but tongues of the colour run through it and bits of the skin ride along
    if (e && Math.random() < 0.5 * fx.q) {
      shower(
        e,
        [e.hit.find((r) => !DRAWN.has(r[0]))],
        A.copy(p).addScaledVector(d, k * 1.2),
        OUT,
        0.5,
        0.8,
        2.2,
        B.copy(d).multiplyScalar(k * 5),
      );
    }
    for (let i = fx.q > 0.5 ? 2 : 1; i--;) {
      const v = rr(15, 21);
      const q = soft.add(
        p.x,
        p.y,
        p.z,
        d.x * k * v + rr(-1.4, 1.4),
        d.y * k * v + rr(-1.2, 1.4),
        d.z * k * v + rr(-1.4, 1.4),
        rr(0.35, 0.6),
        rr(0.35, 0.6),
        e ? tone(e) : '#8f8296',
        e ? e.pal[2] : '#5a3344',
      );
      q.drag = 1.4;
      q.grow = near ? 0.3 : 0.2;
      q.heat = e && !e.fire && Math.random() < 0.45 ? 0 : rr(1.3, 1.8);
      q.g = -3;
      q.thin = 0.6;
      q.ink = 0.7;
      q.swell = 1.1;
    }
  },
  // call every frame behind something that flies. d = its velocity or direction
  trail(kind, p, d) {
    const e = ammo(),
      T = TRAIL[kind] || TRAIL.smoke,
      make = e && !e.fire ? skinned : T.make,
      dt = G.dt || 0;
    if (!dt) {
      return;
    }
    const far = camP.distanceTo(p),
      f = (far < 30 ? 1 : 0.5) * (0.5 + 0.5 * fx.q);
    let n = T.rate * dt * f;
    n = Math.min(4, Math.floor(n) + (Math.random() < n % 1 ? 1 : 0));
    const L = d ? d.length() : 0,
      back = L > 2 ? L * dt : 0;
    for (let i = 0; i < n; i++) {
      const u = L ? (-Math.random() * back) / L : 0;
      make(p.x + (d?.x || 0) * u, p.y + (d?.y || 0) * u, p.z + (d?.z || 0) * u);
    }
  },

  // ---- drawn on #fx
  pop(txt, p, size = 24, colour = '#fff', big = false) {
    if (!p) {
      return;
    }
    if (pops.length >= CAP.pops) {
      pops.shift();
    }
    pops.push({
      txt: '' + txt,
      p: V(p.x, p.y, p.z),
      s: size,
      c: colour,
      big: !!big,
      t: 0,
      x: rr(-26, 26),
      r: big ? rr(-0.1, 0.1) : 0,
    });
  },
  // head: true for a headshot, 'kill' for a splat
  hitmark(head) {
    const k = head === 'kill';
    if (!k && hmK > 1 && hm > 0.5) {
      return;
    }
    hm = hmK = k ? 1.6 : 1;
    if (k) {
      hmc = '#ff4d5e';
    } else if (head) {
      hmc = YEL;
    } else {
      hmc = '#fff';
    }
  },
  // whole screen tint. Never more than 2.5 a second, always gentle
  flash(c = '#fff', a = 0.4) {
    const t = performance.now() / 1000;
    if (t - flashAt < 0.4) {
      return;
    }
    flashAt = t;
    flashC = c;
    flashA = Math.min(a, still() ? 0.1 : 0.5);
  },
  streak(txt, size = 46) {
    streak = { txt, s: size, t: 0, r: rr(-0.05, 0.05) };
  },
  // wipe the 2D layer, used when another screen takes over
  clear() {
    pops.length = arcs.length = 0;
    streak = null;
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, cv.width, cv.height);
    dirty = true;
  },
  stats() {
    return {
      soft: soft.live,
      drawn: soft.geo.instanceCount,
      cubes: cubes.live,
      sparks: sparks.live,
      bans: bans.live,
      pieces: pieces.live,
      rings: rings.live,
      splats: splats.live,
      later: later.length,
      q: fx.q,
    };
  },
};

const tap = (o) => SOUND('tap', { p: o.p });
// things a bullet loses between a and b
function shed(e, a, b, k) {
  for (; k > 0; k--) {
    if (Math.random() < k) {
      CUT.lerpVectors(a, b, rr(0.15, 0.9));
      shower(e, [e.shed], CUT, OUT, 0.8, 1.1);
    }
  }
}
function soften(o, ink, op, thin = 0) {
  const { p, v } = o;
  // hot puffs of a skin glow in its colour, not in that of fire
  const e = ammo(),
    cool = o.heat && e && !e.fire;
  const q = soft.add(
    p.x,
    p.y,
    p.z,
    v?.x || 0,
    v?.y || 0,
    v?.z || 0,
    o.s || 0.4,
    o.life || 0.6,
    cool ? e.pal[0] : dyed(o.c),
    cool ? e.pal[1] : dyed(o.c2),
  );
  q.g = o.g || 0;
  q.drag = o.drag || 0;
  q.grow = o.grow || 0;
  q.heat = cool ? 0 : o.heat || 0;
  q.op = Math.min(o.op ?? op, 1);
  q.ink = o.ink ?? ink;
  q.thin = o.thin ?? thin;
  q.fl = o.fl ?? -99;
  return q;
}
function bit(pool, o) {
  const { p, v } = o;
  const q = pool.add(p.x, p.y, p.z, v?.x || 0, v?.y || 0, v?.z || 0, o.s || 0.3, o.life || 1, dyed(o.c));
  if (o.c2) {
    q.c2 = col(dyed(o.c2));
  }
  if (o.r) {
    q.r.set(o.r.x, o.r.y, o.r.z);
  }
  if (o.w) {
    q.w.set(o.w.x, o.w.y, o.w.z);
  }
  q.g = o.g || 0;
  q.b = o.b || 0;
  q.fl = o.fl ?? 0.3;
  q.drag = o.drag || 0;
  q.grow = o.grow || 0;
  q.line = o.line || 0;
  q.hold = o.hold || 0;
  q.snd = o.snd || null;
  return q;
}
function kick(s, stop, p) {
  if (s > 0.01) {
    const k = now - shookAt < 0.12 ? 0.4 : 1;
    fx.shake(s * k);
    shookAt = now;
  }
  if (p > 0.05) {
    fx.punch(p);
  }
  // freeze only for blasts close by, and not again and again in a big fight
  if (stop && now - stopAt > 0.35) {
    stopAt = now;
    G.hitstop?.(stop);
  }
}
function glow(p, power, reach) {
  if (G.save.data.set.calm) {
    power *= 0.35;
  }
  // at most two fresh lights a second and a half, or a row of blasts would strobe
  if (now - glowAt < 0.38) {
    power = Math.min(power, light.power0);
  } else {
    glowAt = now;
  }
  light.position.set(p.x, p.y + 1, p.z);
  light.power0 = power;
  light.distance = reach;
}

// trail recipes: rate is particles a second
const wisp = (c, c2, s, life, op, ink) => (x, y, z) => {
  const q = soft.add(
    x,
    y,
    z,
    rr(-0.4, 0.4),
    rr(0, 0.8),
    rr(-0.4, 0.4),
    rr(s * 0.75, s * 1.25),
    rr(life * 0.7, life * 1.3),
    c,
    c2,
  );
  q.grow = 0.1;
  q.op = op;
  q.ink = ink;
  q.thin = 0.7;
};
const hot = (x, y, z, s, life) => {
  const q = soft.add(x, y, z, 0, 0, 0, s, life);
  q.heat = 1.3;
};
const glint = (cs, s, g) => (x, y, z) => {
  const q = cubes.add(
    x + rr(-0.2, 0.2),
    y + rr(-0.2, 0.2),
    z + rr(-0.2, 0.2),
    rr(-1, 1),
    rr(0, 2),
    rr(-1, 1),
    s,
    rr(0.35, 0.7),
    pick(cs),
  );
  q.g = g;
  q.fl = 0.1;
};
const rocket = wisp('#ffffff', '#aaa2b6', 0.17, 0.7, 0.55, 0.6),
  dust = wisp('#fff6e8', '#c9b199', 0.3, 0.4, 0.6, 0.5);
const meteor = wisp('#8f8296', '#3a2d44', 0.9, 1.2, 0.55, 0.6);
const TRAIL: Record<string, any> = {
  smoke: { rate: 50, make: wisp('#ffffff', '#aaa2b6', 0.2, 0.7, 0.5, 0.5) },
  rocket: {
    rate: 110,
    make(x, y, z) {
      if (Math.random() < 0.5) {
        rocket(x, y, z);
      } else {
        hot(x, y, z, 0.24, 0.14);
      }
    },
  },
  meteor: {
    rate: 90,
    make(x, y, z) {
      if (Math.random() < 0.4) {
        meteor(x, y, z);
      } else {
        hot(x + rr(-0.5, 0.5), y + rr(-0.5, 0.5), z + rr(-0.5, 0.5), rr(0.6, 1.1), 0.35);
      }
    },
  },
  jet: {
    rate: 40,
    make(x, y, z) {
      const q = soft.add(x, y, z, rr(-1, 1), -6, rr(-1, 1), rr(0.15, 0.28), 0.3);
      q.heat = 1.1;
    },
  },
  slide: { rate: 40, make: dust },
  dust: { rate: 30, make: dust },
  flame: {
    rate: 60,
    make(x, y, z) {
      hot(x + rr(-0.2, 0.2), y + rr(-0.2, 0.2), z + rr(-0.2, 0.2), rr(0.2, 0.4), 0.28);
    },
  },
  ice: { rate: 45, make: wisp('#f2fdff', '#8fdcf5', 0.2, 0.5, 0.6, 0.3) },
  bubble: { rate: 16, make: wisp('#eafaff', '#a8ecff', 0.12, 0.5, 0.5, 0.3) },
  golden: { rate: 26, make: glint([YEL, '#fff3a0', '#fff'], 0.11, 3) },
  spark: { rate: 40, make: glint([YEL, '#fff'], 0.08, 10) },
  jam: { rate: 24, make: glint(['#d4145a', '#ee2f78', '#7c1040'], 0.13, 18) },
  toast: { rate: 26, make: glint(['#c98a4a', '#f0c987'], 0.08, 12) },
  disco: { rate: 40, make: glint([PAL.pink, PAL.cyan, YEL, PAL.purple], 0.1, 4) },
};
// the same for a gun with a skin: a cloud in its colours, with a little fire left in it
const skinned = (x, y, z) => {
  const e = ammo();
  if (Math.random() < 0.2) {
    hot(x, y, z, 0.2, 0.12);
    return;
  }
  const q = soft.add(
    x,
    y,
    z,
    rr(-0.5, 0.5),
    rr(0, 0.8),
    rr(-0.5, 0.5),
    rr(0.13, 0.25),
    rr(0.4, 0.8),
    e.mix ? pick(e.mix) : e.pal[(Math.random() * 2) | 0],
    e.pal[1],
  );
  q.grow = 0.1;
  q.op = 0.65;
  q.ink = 0.6;
  q.thin = 0.7;
};
TRAIL.rpg = TRAIL.rocket;
TRAIL.freeze = TRAIL.ice;
TRAIL.boomerang = TRAIL.golden;
TRAIL.bees = TRAIL.spark;
TRAIL.toaster = TRAIL.toast;

// ---------- the big one: fireball, rising stem, rolling cap, collar rings and a wall of dust
function capTick(o) {
  // a doughnut that climbs, widens and rolls over itself
  const n = o.n,
    k = Math.min(1, o.t / 2.2),
    rise = 1 - (1 - k) ** 2.6,
    roll = o.a2 + o.t * 2.1;
  const R = n.r * (0.2 + 0.46 * rise) * o.k,
    T = n.r * 0.2 * (0.55 + 0.45 * rise),
    out = R + Math.cos(roll) * T;
  o.p.set(n.x + Math.cos(o.a1) * out, n.y + n.r * (0.25 + 1.2 * rise) + Math.sin(roll) * T, n.z + Math.sin(o.a1) * out);
}
function stemTick(o) {
  const n = o.n,
    k = Math.min(1, o.t / 2.2),
    rise = 1 - (1 - k) ** 2.6,
    h = o.k * n.r * (0.2 + 1.15 * rise);
  const R = n.r * (0.11 + 0.16 * (1 - o.k) ** 3);
  o.p.set(n.x + Math.cos(o.a1 + o.t) * R, n.y + h, n.z + Math.sin(o.a1 + o.t) * R);
}
function collarTick(o) {
  const n = o.n,
    k = 1 - Math.exp(-o.t * 2.2),
    R = n.r * (0.2 + 0.42 * k);
  o.p.set(n.x + Math.cos(o.a1) * R, n.y + n.r * (0.62 + 0.2 * k), n.z + Math.sin(o.a1) * R);
}
function nuke(p, r, o) {
  r = clamp(r, 6, 34);
  const size = Math.min(1, r / 10); // a small nuke shakes less
  const f = 0.55 + 0.45 * fx.q,
    d = camP.distanceTo(p),
    near = clamp(1.25 - d / 110, 0.35, 1) * size;
  const n = { x: p.x, y: floorAt(p.x, p.z, p.y + 0.5), z: p.z, r };
  if (!o.quiet) {
    SOUND('bigboom', { p, vol: 1.3 });
  }
  fx.flash('#fff3c0', 0.45 * near);
  kick(near, 0.09, 1);
  for (let i = 1; i < 6; i++) {
    after(i * 0.16, () => fx.shake(0.28 * near * (1 - i / 7)));
  }
  glow(p, 2600, r * 5);

  const puff = (tick, s, life, heat, c, c2) => {
    const q = soft.add(n.x, n.y, n.z, 0, 0, 0, s, life, c, c2);
    q.n = n;
    q.tick = tick;
    q.heat = heat;
    q.grow = 0.25;
    q.thin = 0.5;
    return q;
  };
  for (let i = some(46, f), N = i; i--;) {
    const q = puff(capTick, r * rr(0.1, 0.17), rr(2.7, 3.6), rr(1.25, 1.75), dyed('#b9a3ae'), dyed('#5a4358'));
    q.a1 = i * 2.39996;
    q.a2 = rr(0, TAU);
    q.k = i < N * 0.3 ? 0.35 : 1;
  }
  for (let i = some(26, f), N = i; i--;) {
    const q = puff(stemTick, r * rr(0.075, 0.12), rr(2.4, 3.2), rr(0.9, 1.35), dyed('#b9a3ae'), dyed('#5a4358'));
    q.a1 = i * 2.39996;
    q.k = (i + 0.5) / N;
  }
  after(0.45, () => {
    for (let i = some(20, f), N = i; i--;) {
      const q = puff(collarTick, r * 0.06, 1.7, 0, dyed('#fff6e8'), dyed('#d8b8a0'));
      q.a1 = (i / N) * TAU;
      q.op = 0.75;
      q.ink = 0.7;
    }
  });
  // dust rolling out along the ground
  for (let i = some(44, f), N = i; i--;) {
    const a = (i / N) * TAU + rr(-0.06, 0.06),
      v = r * rr(1.9, 2.7),
      s = r * rr(0.06, 0.1);
    const q = soft.add(
      n.x + Math.cos(a) * r * 0.15,
      n.y + s * 1.7,
      n.z + Math.sin(a) * r * 0.15,
      Math.cos(a) * v,
      rr(0.2, 1.2),
      Math.sin(a) * v,
      s,
      rr(1.4, 2.3),
      dyed('#fff0e0'),
      dyed('#d8b8a0'),
    );
    q.drag = 2.1;
    q.grow = 0.5;
    q.op = 0.75;
    q.ink = 0.7;
    q.thin = 0.6;
    q.swell = 0.6;
  }
  for (let i = some(40, f); i--;) {
    rndDir(D, 0);
    const v = rr(25, 60);
    const q = sparks.add(
      p.x,
      n.y + 1,
      p.z,
      D.x * v,
      D.y * v,
      D.z * v,
      rr(3, 6),
      rr(0.4, 0.9),
      dyed(pick(['#fff', YEL, '#ff9a1f'])),
    );
    q.drag = 1.6;
    q.line = 1.4;
    q.g = 14;
  }
  for (let i = some(70, f); i--;) {
    rndDir(D, 0.1);
    const v = rr(10, 30);
    const q = cubes.add(
      p.x + D.x * 2,
      n.y + 1,
      p.z + D.z * 2,
      D.x * v,
      D.y * v + 8,
      D.z * v,
      rr(0.4, 1),
      rr(2, 3.4),
      dyed(pick(['#f5547f', '#ffb52e', '#fff6e6', '#8c5cf0', '#4d4463'])),
    );
    q.g = 20;
    q.b = 0.35;
  }
  const floor = V(n.x, n.y + 0.2, n.z);
  fx.ring(floor, r * 2.6, 0.9, '#fff3c0');
  after(0.14, () => fx.ring(floor, r * 2, 0.8));
  after(0.5, () => fx.ring(floor.setY(n.y + r * 0.95), r * 1.1, 0.8, '#ffd9a0'));
  fx.splat(floor, '#3c3048', r * 1.3);
}

// ---------- camera: shake and punch on top of wherever the player put it
const keep = { fov: 0, outFov: -1, p: V(), outP: V(1e9), x: 0, y: 0, z: 0, ox: 1e9, oy: 0, oz: 0 };
function shakeCamera(cam) {
  // nobody moved the camera since last frame: take the old shake off first
  if (cam.fov === keep.outFov) {
    cam.fov = keep.fov;
  }
  if (cam.position.equals(keep.outP)) {
    cam.position.copy(keep.p);
  }
  if (cam.rotation.x === keep.ox && cam.rotation.y === keep.oy && cam.rotation.z === keep.oz) {
    cam.rotation.set(keep.x, keep.y, keep.z, cam.rotation.order);
  }
  keep.fov = cam.fov;
  keep.p.copy(cam.position);
  keep.x = cam.rotation.x;
  keep.y = cam.rotation.y;
  keep.z = cam.rotation.z;
  const amt = calm.matches ? 0 : (G.save.data.set.shake ?? 1) * (G.save.data.set.calm ? 0.3 : 1),
    sh = trauma * trauma * amt,
    t = performance.now();
  const n = (s) => Math.sin(t * 0.05 * s + s * 7) * 0.6 + Math.sin(t * 0.083 * s + s) * 0.4;
  if (sh > 0.0005) {
    cam.rotation.x += sh * 0.07 * n(1.1);
    cam.rotation.y += sh * 0.07 * n(1.3);
    cam.rotation.z += sh * 0.09 * n(0.9);
    cam.position.x += sh * 0.3 * n(1.7);
    cam.position.y += sh * 0.3 * n(1.5);
  }
  if (amt && !G.save.data.set.calm && punch > 0.002) {
    cam.fov += punch * 6 * Math.min(1, cam.fov / 85);
  }
  if (Math.abs(cam.fov - keep.outFov) > 0.0005) {
    cam.updateProjectionMatrix();
  }
  keep.outFov = cam.fov;
  keep.outP.copy(cam.position);
  keep.ox = cam.rotation.x;
  keep.oy = cam.rotation.y;
  keep.oz = cam.rotation.z;
}
// last step of the frame, once the camera is final
function finish(cam) {
  late = true;
  cam.updateMatrixWorld();
  camP.setFromMatrixPosition(cam.matrixWorld);
  camF.set(0, 0, -1).transformDirection(cam.matrixWorld);
  soft.write(warm > 0);
  draw(cam, G.raw || 0);
}

// ---------- the 2D layer
function badge(x, y, a, kind) {
  c2.save();
  c2.translate(x, y);
  c2.fillStyle = kind == 'gold' ? YEL : '#fff';
  c2.strokeStyle = INK;
  c2.lineWidth = 5;
  c2.lineJoin = 'round';
  c2.save();
  c2.rotate(a);
  c2.beginPath();
  c2.moveTo(36, 0);
  c2.lineTo(22, -11);
  c2.lineTo(22, 11);
  c2.closePath();
  c2.stroke();
  c2.fill();
  c2.restore();
  c2.beginPath();
  c2.arc(0, 0, 21, 0, 7);
  c2.fillStyle = INK;
  c2.fill();
  c2.fillStyle = YEL;
  c2.strokeStyle = '#8a5a00';
  c2.lineWidth = 1.5;
  c2.beginPath();
  if (kind == 'gold') {
    c2.moveTo(-11, -7);
    c2.quadraticCurveTo(-9, 11, 12, 6);
    c2.lineTo(13, 2);
    c2.quadraticCurveTo(-1, 4, -6, -9);
  } else {
    c2.moveTo(-11, 8);
    c2.lineTo(-13, -6);
    c2.lineTo(-5, 0);
    c2.lineTo(0, -10);
    c2.lineTo(5, 0);
    c2.lineTo(13, -6);
    c2.lineTo(11, 8);
  }
  c2.closePath();
  c2.fill();
  c2.stroke();
  c2.restore();
}
function pointer(pos, y, kind) {
  A.set(pos.x, pos.y + y, pos.z).applyMatrix4(G.cam.matrixWorldInverse);
  const back = A.z > -0.1,
    { W, H } = G;
  B.copy(A).applyMatrix4(G.cam.projectionMatrix);
  if (!back && Math.abs(B.x) < 0.94 && Math.abs(B.y) < 0.9) {
    return false;
  }
  const a = Math.atan2(-A.y, A.x || 0.001),
    x = W / 2 + Math.cos(a) * (W / 2 - 62);
  // the corners belong to the scores and the chaos box
  const side = Math.abs(x - W / 2) > W / 2 - 290,
    top = Math.min(side ? 222 : 150, H * 0.5);
  badge(x, Math.max(top, H / 2 + Math.sin(a) * H * 0.29), a, kind);
  return true;
}
function text(txt, x, y, s, c, r, a) {
  c2.save();
  c2.translate(x, y);
  c2.rotate(r);
  c2.globalAlpha = a;
  c2.font = `${s}px Bungee,Impact,sans-serif`;
  c2.lineWidth = s * 0.26;
  c2.strokeStyle = INK;
  c2.strokeText(txt, 0, 0);
  c2.fillStyle = c;
  c2.fillText(txt, 0, 0);
  c2.restore();
}
const springy = (t) => (t < 0.07 ? 0.5 + (t / 0.07) * 0.9 : 1 + 0.4 * Math.exp(-(t - 0.07) * 14));
function strokes(pts, w, c, a = 1) {
  c2.globalAlpha = a;
  c2.strokeStyle = c;
  c2.lineWidth = w;
  c2.lineCap = 'round';
  c2.beginPath();
  for (let i = 0; i < pts.length; i += 4) {
    c2.moveTo(pts[i], pts[i + 1]);
    c2.lineTo(pts[i + 2], pts[i + 3]);
  }
  c2.stroke();
  c2.globalAlpha = 1;
}
function redEdge() {
  if (gradRed) {
    return gradRed;
  }
  gradRed = document.createElement('canvas');
  gradRed.width = 160;
  gradRed.height = 90;
  const x = gradRed.getContext('2d');
  x.scale(160, 90);
  const g = x.createRadialGradient(0.5, 0.5, 0.32, 0.5, 0.5, 0.74);
  g.addColorStop(0, 'rgba(226,24,60,0)');
  g.addColorStop(1, 'rgba(226,24,60,1)');
  x.fillStyle = g;
  x.fillRect(0, 0, 1, 1);
  return gradRed;
}
function speedLines(W, H, k) {
  const seed = Math.floor(performance.now() / 70),
    R = Math.hypot(W, H) / 2,
    pts = [];
  for (let i = 0; i < 22; i++) {
    const h = Math.abs(Math.sin((seed + i * 17) * 12.9898) * 43758.5) % 1,
      a = ((i + h) / 22) * TAU;
    const from = R * (0.62 + 0.25 * ((h * 7) % 1)),
      to = R * 1.05;
    pts.push(
      W / 2 + Math.cos(a) * from,
      H / 2 + Math.sin(a) * from,
      W / 2 + Math.cos(a) * to,
      H / 2 + Math.sin(a) * to,
    );
  }
  strokes(pts, 2.5, '#fff', 0.38 * k);
}
function draw(cam, raw) {
  const { W, H } = G,
    me = G.self(),
    playing = G.canPlay() && me?.alive,
    show = G.mode != 'menu' && !G.screen;
  hm = Math.max(0, hm - raw * 6);
  flashA *= Math.exp(-raw * 7);
  if (flashA < 0.01) {
    flashA = 0;
  }
  hurtA = Math.max(0, hurtA - raw * 1.8);
  const fast = playing && !still() ? clamp((me.v.length() - 20) / 14, 0, 1) : 0;
  speedK += (fast - speedK) * Math.min(1, raw * 8);
  if (speedK < 0.03) {
    speedK = 0;
  }
  for (let i = pops.length; i--;) {
    if ((pops[i].t += raw) > (pops[i].big ? 1 : 0.6)) {
      pops.splice(i, 1);
    }
  }
  for (let i = arcs.length; i--;) {
    if ((arcs[i].t += raw) > 1.1) {
      arcs.splice(i, 1);
    }
  }
  if (streak && (streak.t += raw) > 1.5) {
    streak = null;
  }
  const spread = clamp(fx.spread || 0, 0, 60);
  fx.spread *= Math.exp(-raw * 8);

  const lowHp = playing ? clamp((38 - me.hp) / 38, 0, 1) : 0;
  let gold = null,
    crown = null;
  if (show && G.phase == 'play') {
    for (const p of G.players.values()) {
      if (p !== me && p.alive) {
        if (p.golden) {
          gold = p;
        }
        if (p.crown) {
          crown = p;
        }
      }
    }
    if (!gold && golden && !me?.golden) {
      gold = golden;
    }
  }
  // a still crosshair needs no redraw at all
  if (fx.early > 0) {
    fx.early -= raw;
  }
  const moving =
    show &&
    (fx.early > 0 || hm || flashA || hurtA || speedK || lowHp || pops.length || arcs.length || streak || gold || crown);
  // closes up with zoom, and the scope has its own
  const zoom = clamp(G.player?.zoom || 0, 0, 1);
  aim += (zoom - aim) * Math.min(1, raw * 16);
  const key = playing
    ? 'x' +
      Math.round(spread * 2) +
      ' ' +
      Math.round(aim * 14) +
      (lens > 0.4) +
      Math.round((fx.charge || 0) * 24) +
      (fx.early > 0)
    : '';
  if (!moving && !dirty && key == lastKey) {
    return;
  }
  lastKey = key;
  c2.setTransform(1, 0, 0, 1, 0, 0);
  c2.clearRect(0, 0, cv.width, cv.height);
  dirty = !!moving;
  if (!show) {
    return;
  }
  const s = cv.width / W;
  c2.setTransform(s, 0, 0, s, 0, 0);
  c2.lineJoin = 'round';
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';

  if (flashA) {
    c2.globalAlpha = flashA;
    c2.fillStyle = flashC;
    c2.fillRect(0, 0, W, H);
    c2.globalAlpha = 1;
  }
  const pulse = still() ? 0.8 : 0.75 + 0.25 * Math.sin(performance.now() * 0.006);
  const red = Math.max(hurtA * 0.45, lowHp * 0.7 * pulse) * (G.save.data.set.calm ? 0.6 : 1);
  if (red > 0.01) {
    c2.globalAlpha = red;
    c2.drawImage(redEdge(), 0, 0, W, H);
    c2.globalAlpha = 1;
  }
  if (speedK) {
    speedLines(W, H, speedK);
  }

  for (const p of pops) {
    const q = B.copy(p.p).project(cam);
    if (q.z > 1 || (!p.big && (Math.abs(q.x) > 1.05 || Math.abs(q.y) > 1.05))) {
      continue;
    }
    const k = p.t / (p.big ? 1 : 0.6),
      m = p.big ? Math.min(170, W * 0.4) : 20;
    const size = p.s * springy(p.t) * (p.big ? Math.min(1, W / 700) : 1);
    const x = clamp(((q.x + 1) / 2) * W + (p.big ? 0 : p.x), m, W - m);
    const y = clamp(((1 - q.y) / 2) * H - k * (p.big ? 30 : 56), 120, H - 120);
    text(p.txt, x, y, size, p.c, p.r, k > 0.7 ? (1 - k) / 0.3 : 1);
  }
  if (crown && crown !== gold) {
    pointer(crown.p, 2, 'crown');
  }
  if (gold) {
    pointer(gold.p, 2, 'gold');
  }
  for (const a of arcs) {
    hurtArc(a, W / 2, H / 2, cam);
  }
  if (streak) {
    const k = streak.t / 1.5;
    text(
      streak.txt,
      W / 2,
      H * 0.3,
      Math.min(streak.s, W / (streak.txt.length * 0.78)) * springy(streak.t),
      YEL,
      streak.r,
      k > 0.75 ? (1 - k) * 4 : 1,
    );
  }
  if (playing && !G.variant?.locked) {
    crosshair(W / 2, H / 2, spread * (1 - aim * 0.45));
  }
}
function hurtArc(a, x, y, cam) {
  A.copy(a.p).sub(camP);
  E.setFromQuaternion(cam.quaternion, 'YXZ');
  // angle of the attacker around you, 0 straight ahead
  const ang = Math.atan2(A.x, -A.z) + E.y - Math.PI / 2,
    R = Math.min(G.H * 0.2, 120),
    k = 1 - a.t / 1.1;
  c2.lineCap = 'round';
  for (const [w, c] of [
    [14, INK],
    [8, '#ff4d5e'],
  ]) {
    c2.globalAlpha = Math.min(1, k * 1.6);
    c2.strokeStyle = c;
    c2.lineWidth = w;
    c2.beginPath();
    c2.arc(x, y, R, ang - 0.32, ang + 0.32);
    c2.stroke();
  }
  c2.globalAlpha = 1;
}
const plus = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  ex = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ],
  seg = new Array(16);
function rays(dirs, x, y, from, len) {
  dirs.forEach(([a, b], i) => {
    seg[i * 4] = x + a * from;
    seg[i * 4 + 1] = y + b * from;
    seg[i * 4 + 2] = x + a * (from + len);
    seg[i * 4 + 3] = y + b * (from + len);
  });
  return seg;
}
// the sniper scope, 0 off to 1 on. Drawn as a picture in the page, so it is sharp at any size
let lens = 0,
  glass = null,
  aim = 0;
function scope(k) {
  k = Math.round(clamp(k || 0, 0, 1) * 25) / 25;
  if (k == lens) {
    return;
  }
  lens = k;
  if (!glass) {
    glass = document.createElement('div');
    glass.id = 'lens';
    glass.setAttribute('aria-hidden', 'true');
    // fine lines, thick ends and a few steps below the middle
    const thin = 'M-31 0H-4M4 0H31M0 -31V-4M0 4V31M-2.600 9H2.600M-2 15H2M-1.500 21H1.500',
      thick = 'M-37 0H-25M25 0H37M0 -37V-25M0 25V37';
    glass.innerHTML =
      '<svg viewBox="-50 -50 100 100"><defs><radialGradient id="lensin"><stop offset=".8" stop-color="#1c1230" stop-opacity="0"/><stop offset="1" stop-color="#1c1230" stop-opacity=".6"/></radialGradient></defs>' +
      '<circle r="38" fill="url(#lensin)"/><g fill="none" stroke-linecap="round">' +
      `<path d="${thin}" stroke="#fff" stroke-opacity=".75" stroke-width="1.100"/><path d="${thin}" stroke="#1c1230" stroke-width=".5"/><path d="${thick}" stroke="#1c1230" stroke-width="1.800" stroke-linecap="butt"/>` +
      '<path d="M-31 -12A33.200 33.200 0 0 1 -12 -31" stroke="#fff" stroke-opacity=".55" stroke-width="2.200"/>' +
      '<circle r="41" stroke="#1c1230" stroke-width="7"/><circle r="41" stroke="#7c3df0" stroke-width="4.600"/><path d="M-36 -19.600A41 41 0 0 1 -19.600 -36" stroke="#b58cff" stroke-width="2"/></g>' +
      '<circle r="1.300" fill="#ff3d6e" stroke="#1c1230" stroke-width=".4"/></svg>';
    cv.before(glass);
  }
  glass.hidden = !k;
  // the HUD makes room for the round window
  document.getElementById('hud')?.classList.toggle('scoped', k > 0.2);
  glass.style.opacity = Math.min(1, k * 1.6);
  glass.firstChild.style.transform = calm.matches ? '' : `scale(${1.35 - 0.35 * k})`;
  dirty = true;
}
function crosshair(x, y, spread) {
  if (lens <= 0.4) {
    rays(plus, x, y, 13 - aim * 7 + spread, 9);
    strokes(seg, 7, INK);
    strokes(seg, 3.4, '#fff');
    c2.fillStyle = YEL;
    c2.beginPath();
    c2.arc(x, y, 3, 0, 7);
    c2.fill();
  }
  // how far a charged weapon is pulled: the ring goes round and turns yellow
  const q = fx.charge || 0,
    R = 27 + spread;
  if (q > 0) {
    c2.lineCap = 'round';
    for (const [w, col] of [
      [q >= 1 ? 12 : 10, INK],
      [q >= 1 ? 7 : 5, q >= 1 ? YEL : '#fff'],
    ]) {
      c2.strokeStyle = col;
      c2.lineWidth = w;
      c2.beginPath();
      c2.arc(x, y, R, -Math.PI / 2, Math.PI * (2 * q - 0.5));
      c2.stroke();
    }
  }
  if (fx.early > 0) {
    text('Hold', x, y + R + 14, 18, YEL, 0, Math.min(1, fx.early * 3));
  }
  if (hm) {
    rays(ex, x, y, 8 + hm * 9, 11);
    strokes(seg, 8, INK, Math.min(1, hm * 2));
    strokes(seg, 4.5, hmc, Math.min(1, hm * 2));
  }
}

// ---------- module
function resize() {
  const w = Math.max(1, Math.round(G.W * G.dpr)),
    h = Math.max(1, Math.round(G.H * G.dpr));
  if (cv.width != w || cv.height != h) {
    cv.width = w;
    cv.height = h;
  }
  dirty = true;
}
function quality() {
  if (fx.lockQ != null) {
    fx.q = fx.lockQ;
    return;
  }
  const want = clamp(((G.fps || 60) - 26) / 28, 0, 1);
  // drop fast, recover slowly
  fx.q += (want - fx.q) * Math.min(1, (G.raw || 0) * (want < fx.q ? 1.5 : 0.35));
}
const STREAK = ['', '', 'Double kill', 'Triple kill', 'Monke mayhem', 'Banana apocalypse'];

export function init() {
  G.fx = fx;
  cv = document.getElementById('fx');
  c2 = cv.getContext('2d');
  soft = new Soft(CAP.soft);
  cubes = new Bits(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CAP.cubes, true);
  sparks = new Bits(new THREE.BoxGeometry(0.1, 0.1, 1), new THREE.MeshBasicMaterial(), CAP.sparks);
  const ban = G.assets?.geo?.banana;
  bans = new Bits(
    ban || new THREE.BoxGeometry(0.4, 0.4, 1.4),
    ban ? toon() : new THREE.MeshLambertMaterial({ color: YEL }),
    CAP.bans,
    true,
  );
  stars = new Bits(starGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), CAP.stars);
  // the star of a skin, white so that it takes any colour
  flares = new Bits(starGeometry('#ffffff', '#c9c9c9'), new THREE.MeshBasicMaterial({ vertexColors: true }), CAP.stars);
  pieces = new Pieces(G.scene, CAP.pieces, 16, () => G.cam);
  pieces.arrive = (o, k) => {
    const was = dye(o.n);
    shower(o.e, o.e.hit, o.to, OUT, k, 1, 1, A2.copy(o.v).negate());
    dye(was);
  };
  rings = new Flat(new THREE.RingGeometry(0.86, 1, 48), CAP.rings, 4);
  splats = new Flat(new THREE.PlaneGeometry(1, 1), CAP.splats, 1, splatTexture());
  light = new THREE.PointLight('#ffb050', 0, 26, 1.6);
  light.power0 = 0;
  G.scene.add(light);

  G.on('resize', resize);
  G.on('screen', () => {
    dirty = true;
  });
  G.on('hurt', (d) => {
    if (d.dmg > 0) {
      blood(d, clamp(d.dmg / 45, 0.15, 1));
    }
  });
  G.on('die', (d) => blood(d, 2));
  // zombies have some too. They come back by the dozen, so a little less sticks each time
  G.on('zhurt', (d) => gore(d, clamp(d.dmg / 45, 0.15, 1)));
  G.on('zdie', (d) => gore(d, 2));
  G.on('spawn', (d) => stained.delete(d.id));
  G.scene.onBeforeRender = (_, __, cam) => showBlood(cam);
  G.scene.onAfterRender = () => {
    GORE.n.value = 0;
  };
  G.on('hurt', (d) => {
    if (d.id !== G.me) {
      return;
    }
    if (d.dmg) {
      hurtA = Math.min(1, hurtA + 0.25 + d.dmg / 90);
    }
    const from = G.players.get(d.by);
    if (!from || from === G.self()) {
      return;
    }
    const old = arcs.find((a) => a.by == d.by);
    if (old) {
      old.t = Math.min(old.t, 0.15);
      old.p.copy(from.p);
    } else if (arcs.length < 5) {
      arcs.push({ by: d.by, p: from.p.clone(), t: 0 });
    }
  });
  G.on('die', (d) => {
    if (d.id === G.me) {
      kills = 0;
      return;
    }
    if (d.by !== G.me) {
      return;
    }
    kills = now - killT < 4 ? kills + 1 : 1;
    killT = now;
    fx.hitmark('kill');
    if (kills > 1) {
      fx.streak(STREAK[Math.min(kills, 5)], 40 + Math.min(kills, 6) * 5);
      SOUND('streak', { own: true, pitch: 1 + (Math.min(kills, 6) - 2) * 0.12 });
    }
  });
  G.on('zdie', (d) => {
    if (d.by === G.me) {
      fx.hitmark('kill');
    }
  });
  G.on('golden', (d) => {
    golden = !d.id && d.p ? { p: V(d.p[0], d.p[1], d.p[2]) } : null;
  });
  resize();
}

export function update(_, dt) {
  const raw = G.raw || 0;
  // no player module moved the camera last frame (menus), so finish that frame here
  if (!late) {
    finish(G.cam);
  }
  late = false;
  now += dt;
  quality();
  trauma = Math.max(0, trauma - raw * 1.9);
  punch *= Math.exp(-raw * 9);
  light.power0 *= Math.exp(-raw * 11);
  light.intensity = light.power0 < 1 ? 0 : light.power0;
  HEAT.value += (clamp(G.audio?.intensity || 0, 0, 1) - HEAT.value) * Math.min(1, raw * 4);
  for (let i = later.length; i--;) {
    if ((later[i].t -= dt) <= 0) {
      const q = later.splice(i, 1)[0],
        was = dye(q.d);
      q.f();
      dye(was);
    }
  }
  dry(dt);
  soft.step(dt);
  cubes.m.castShadow = fx.q > 0.5;
  for (const b of [cubes, sparks, bans, stars, flares]) {
    b.step(dt);
  }
  pieces.step(dt);
  rings.step(dt, ringShape);
  splats.step(dt, splatShape);
  // for a few frames after a reset every pool draws one invisible speck, so its shader is ready before the first bang
  if (warm > 0) {
    warm--;
  }
  const first = pieces.sets[0];
  if (warm > 0 && !first.n) {
    M.makeScale(0, 0, 0).toArray(first.m.instanceMatrix.array, 0);
    first.m.instanceMatrix.needsUpdate = true;
    first.m.count = first.i.count = 1;
    first.m.visible = first.i.visible = true;
    pieces.was = 1;
  }
  for (const b of [cubes, sparks, bans, stars, flares, rings, splats]) {
    if (!b.m.count && warm > 0) {
      M.makeScale(0, 0, 0).toArray(b.m.instanceMatrix.array, 0);
      b.m.instanceMatrix.needsUpdate = true;
      b.m.count = 1;
    }
    b.m.visible = b.m.count > 0;
  }
}

export function reset() {
  for (const b of [soft, cubes, sparks, bans, stars, flares, pieces, rings, splats]) {
    b.clear();
  }
  pops.length = arcs.length = later.length = 0;
  bled.clear();
  stained.clear();
  trauma = punch = hm = flashA = hurtA = speedK = kills = fx.spread = light.power0 = light.intensity = 0;
  stopAt = shookAt = 0;
  glowAt = killT = -9;
  now = 0;
  streak = golden = null;
  aim = 0;
  scope(0);
  warm = 4;
  dirty = true;
}

// ---------- the locker borrows the pools for its own small scene. Empty on the way there and on the way back
export function borrow(scene) {
  if (!soft) {
    return;
  }
  const pools = [soft, cubes, sparks, bans, stars, flares, pieces, rings, splats];
  for (const b of pools) {
    b.clear();
  }
  later.length = 0;
  trauma = punch = light.power0 = light.intensity = 0;
  const meshes = [
    soft.group,
    light,
    ...pieces.sets.flatMap((q) => [q.m, q.i]),
    ...[cubes, sparks, bans, stars, flares, rings, splats].map((b) => b.m),
  ];
  for (const m of meshes) {
    scene.add(m);
    if (m !== light) {
      m.visible = false;
    }
  }
}
// one step of the particles alone, seen from cam
export function stageStep(dt, cam) {
  if (!soft) {
    return;
  }
  for (let i = later.length; i--;) {
    if ((later[i].t -= dt) <= 0) {
      const q = later.splice(i, 1)[0],
        was = dye(q.d);
      q.f();
      dye(was);
    }
  }
  light.power0 *= Math.exp(-dt * 11);
  light.intensity = light.power0 < 1 ? 0 : light.power0;
  camP.setFromMatrixPosition(cam.matrixWorld);
  camF.set(0, 0, -1).transformDirection(cam.matrixWorld);
  soft.step(dt);
  for (const b of [cubes, sparks, bans, stars, flares]) {
    b.step(dt);
  }
  pieces.step(dt);
  rings.step(dt, ringShape);
  splats.step(dt, splatShape);
  soft.write(false);
  for (const b of [cubes, sparks, bans, stars, flares, rings, splats]) {
    b.m.visible = b.m.count > 0;
  }
}
