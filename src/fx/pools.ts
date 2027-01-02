// The particle pools, one draw call each: Bits (solid cubes, sparks, bananas), Soft (cartoon puffs), Flat (rings and
// splats). take() hands out a free slot or reuses the oldest. Moved once a frame from fx.update.

import * as THREE from 'three';
import { G, V, clamp, lerp, rr } from '../core.ts';
import { FX } from '../toon.ts';
import { A, D, E, M, Q, SOUND, UP, Z, camF, camP, col, floorAt, upload } from './base.ts';
import { TAU } from './sizes.ts';

// ---------- pools
export class Slots {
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
export class Bits extends Slots {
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
export class Soft extends Slots {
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
export class Flat extends Slots {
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
/** Size and opacity of a ring over its life. */
export const ringShape = (o) => {
  const k = o.t / o.life;
  o.s = o.R * (1 - (1 - k) ** 3);
  o.a = (1 - k) * 0.9;
};
/** The same for a splat. */
export const splatShape = (o) => {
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

/** The drawn splat, made once. */
export function splatTexture() {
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
