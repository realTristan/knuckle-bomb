import * as THREE from 'three';
import { G, V, clamp, lerp, rr, rng } from './core.ts';
import { TIME } from './toon.ts';
import { bite, tick as tickBite, clear as noBite } from './world/bite.ts';
import * as water from './world/water.ts';
import * as props from './world/props.ts';
import { weld, shown } from './world/still.ts';
import { under, tick as tickSoft } from './world/soft.ts';
import {
  N,
  HALF,
  TALL,
  STATIC,
  cellAt,
  hash,
  cube,
  mats,
  U,
  makeMaterials,
  blockAt,
  crowd,
  INK,
  YEL,
  CREAM,
  PINK,
} from './world/build.ts';

// Breaks, mends and draws the map in use, and moves bodies through it. Every block is a 1 m voxel in a flat grid, so collision,
// rays and destruction all read the same numbers and every client gets the same result from the same seed.
const STEP = 1.02; // ledges up to this height are walked up
const SKIN = 0.001;
const WAIT_NUKE = 20,
  REGROW = 4,
  POP = 0.28;
const HP = 30,
  HP_GLASS = 10;

const col = new THREE.Color(),
  tmpM = new THREE.Matrix4(),
  tmpQ = new THREE.Quaternion();
const tmpS = V(),
  tmpP = V(),
  tmpE = new THREE.Euler();

let M = null; // the map in use
let env = null; // sky, sea, sun, overlays shared by all maps
let now = 0,
  shadowDirty = true,
  shadowT = 0,
  checkT = 0,
  popSound = 0,
  menuA = 0.6;

// ------------------------------------------------------------------ shared surroundings

function gradientSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { a: U.top, b: U.low },
    vertexShader:
      'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p;}',
    fragmentShader: `uniform vec3 a,b;varying vec3 vD;void main(){float h=normalize(vD).y;
      gl_FragColor=vec4(mix(b,a,smoothstep(.0,.55,h)),1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  o.scale.setScalar(20); // past any near edge
  return o;
}
function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME, uL: U.land, low: U.low, hot: U.hot, dark: U.dark },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,hot,dark;uniform vec4 uL;uniform vec3 low;varying vec3 vW;
      float box(vec2 p){vec2 q=abs(p)-uL.xy+uL.z;return length(max(q,0.))+min(max(q.x,q.y),0.)-uL.z;}
      void main(){vec2 p=vW.xz;float d=box(p);float wob=sin(p.x*.35+uT*.7)*.5+sin(p.y*.42-uT*.6)*.5;
      vec3 c=mix(vec3(.02,.42,.78),vec3(.03,.62,.86),step(d+wob*1.6,22.));c=mix(c,vec3(.1,.8,.92),step(d+wob,11.));
      float f=d-4.-.45*sin(uT*.9)-wob*.35;float foam=step(abs(f),.38)+step(abs(f-2.6-.4*sin(uT*.6)),.14);
      float gl=step(.978,sin(p.x*.21+sin(p.y*.13+uT*.3)*2.)*sin(p.y*.5+uT*.5))*step(14.,d);
      c=mix(c,vec3(.95,1.,1.),clamp(foam+gl*.6,0.,1.));c=mix(c,vec3(.9,.16,.03),hot*.55);
      c=mix(c,low,smoothstep(70.,300.,length(p)));c=mix(c,mix(c*.14,low,smoothstep(4.,30.,length(vW-cameraPosition))),dark);
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(390, 48), m);
  o.rotation.x = -Math.PI / 2;
  o.position.y = -0.78;
  return o;
}
function clouds() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d'),
    r = rng(11);
  for (let q = 0; q < 2; q++) {
    const L = [];
    for (let i = 0; i < 15; i++) {
      const t = (i / 14) * 2 - 1,
        s = 30 + (1 - t * t) * 42 * (0.6 + r() * 0.6);
      L.push([q * 512 + 256 + t * 180, 168 - (1 - t * t) * 48 * r(), s]);
    }
    for (const [dy, k, fill] of [
      [0, 1, '#d3e0f5'],
      [-9, 0.93, '#ffffff'],
    ]) {
      x.fillStyle = fill;
      for (const [a, b, s] of L) {
        x.beginPath();
        x.arc(a, b + dy, s * k, 0, 7);
        x.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const p = [],
    uv = [],
    ix = [],
    n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.3,
      d = 250,
      y = 22 + r() * 85,
      w = 34 + r() * 26,
      h = w * 0.5,
      s = p.length / 3,
      o = (i % 2) * 0.5;
    const tx = -Math.sin(a),
      tz = Math.cos(a),
      cx = Math.cos(a) * d,
      cz = Math.sin(a) * d;
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(cx + tx * w * u, y + h * 2 * v, cz + tz * w * u);
      uv.push(o + (u + 1) / 4, v);
    }
    ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  m.renderOrder = -5;
  m.frustumCulled = false;
  return m;
}
function lavaPlane() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME },
    vertexShader:
      'varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;varying vec2 vW;
      vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      void main(){vec2 p=vW*.2+vec2(sin(uT*.25+vW.y*.08),cos(uT*.2+vW.x*.07))*.35;vec2 n=floor(p),f=fract(p);float a=8.,b=8.;vec2 id=n;
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=.5+.42*sin(uT*.55+6.283*h2(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}
      float e=b-a,r=h2(id).x;vec3 c=vec3(1.,.14,.015);c=mix(c,vec3(.72,.05,.02),step(.34+.05*sin(uT*2.+r*6.),e)*step(.45,r));
      c=mix(c,vec3(1.,.36,.02),step(e,.17));c=mix(c,vec3(1.,.78,.1),step(e,.075));
      float q=fract(uT*.35+r);c=mix(c,vec3(1.,.72,.1),step(abs(a-q*.34),.03)*step(r,.4)*step(q,.9));
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.rotation.x = -Math.PI / 2;
  o.visible = false;
  return o;
}
// the edge of the arena only shows itself when you get close
function fence() {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: TIME, eye: { value: V() }, all: { value: 0 } },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,all;uniform vec3 eye;varying vec3 vW;void main(){float d=distance(vW,eye);float s=fract((vW.x+vW.z+vW.y)*.55-uT*.5);
      float a=smoothstep(5.5,.8,d)*(.1+.5*step(s,.4));a=max(a,all*smoothstep(24.,2.,vW.y)*(.1+.16*step(s,.4)));if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.3,.88,1.),vec3(1.),step(s,.08)),a);}`,
  });
  // no floor: the stripes would lie on the ground. Group 3 is the underside
  const g = new THREE.BoxGeometry(1, 1, 1),
    ix = [...g.index.array];
  ix.splice(g.groups[3].start, g.groups[3].count);
  g.setIndex(ix);
  g.clearGroups();
  const o = new THREE.Mesh(g, m);
  o.visible = false;
  o.renderOrder = 4;
  return o;
}
function makeEnv() {
  env = { root: new THREE.Group() };
  env.sky = gradientSky();
  env.sea = sea();
  env.clouds = clouds();
  env.lava = lavaPlane();
  env.fence = fence();
  env.hemi = new THREE.HemisphereLight();
  const s = (env.sun = new THREE.DirectionalLight('#fff0d0', 3));
  s.position.set(40, 70, 35);
  s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048);
  Object.assign(s.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 170 });
  s.shadow.bias = -0.0008;
  s.shadow.normalBias = 0.06;
  s.shadow.autoUpdate = false; // baked by bake(), the city casts no moving shadows
  // soft round shadows under everyone who moves
  const disc = new THREE.CircleGeometry(1, 20);
  disc.rotateX(-Math.PI / 2);
  env.blobs = new THREE.InstancedMesh(
    disc,
    new THREE.MeshBasicMaterial({
      color: INK,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    32,
  );
  env.blobs.frustumCulled = false;
  env.blobs.count = 0;
  const ring = new THREE.RingGeometry(0.84, 1, 28);
  ring.rotateX(-Math.PI / 2);
  env.rings = new THREE.InstancedMesh(
    ring,
    new THREE.MeshBasicMaterial({ color: '#c8f8ff', side: THREE.DoubleSide }),
    16,
  );
  env.rings.frustumCulled = false;
  env.root.add(env.hemi, s, s.target);
  water.init(U.low);
  G.scene.add(env.root, env.sky, env.sea, env.clouds, env.lava, env.fence, env.blobs, env.rings);
  G.scene.fog = new THREE.Fog('#ffd9b0', 90, 330);
  env.tiny = new THREE.WebGLRenderTarget(1, 1);
  env.tinyCam = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02);
  env.tinyCam.position.set(0, -500, 0);
  env.tinyCam.layers.enableAll(); // the shadow picture has also the squares that are out of sight, see world/still.js
  const before = G.scene.onBeforeRender;
  G.scene.onBeforeRender = (r, s, cam) => {
    before.call(s, r, s, cam);
    cull(cam);
  };
}
// just before the scene is drawn: leave out what this camera cannot see or the fog hides
const VIEW = new THREE.Frustum(),
  PV = new THREE.Matrix4(),
  EYE = new THREE.Vector3();
function cull(cam) {
  const far = G.scene.fog ? G.scene.fog.far + 2 : cam.far;
  VIEW.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  EYE.setFromMatrixPosition(cam.matrixWorld);
  shown(M, EYE, far);
  for (const s of M?.many || []) {
    s.cull(VIEW, EYE, far);
  }
  props.cull(VIEW, EYE, far);
}
// Draw the shadow map with only the city in it. Rendering the env group on its own keeps players out of it.
function bake() {
  const s = env.sun.shadow,
    gl = G.gl,
    old = gl.getRenderTarget();
  s.needsUpdate = true;
  gl.setRenderTarget(env.tiny);
  gl.render(env.root, env.tinyCam);
  gl.setRenderTarget(old);
  shadowDirty = false;
  shadowT = 0;
}

// ------------------------------------------------------------------ building a map

function finish(map, plans) {
  let n = 0;
  // two plans in one place: the later one wins, or the faces would flicker
  const taken = new Set();
  for (const p of [...plans].reverse()) {
    for (const k of [...p.cells.keys()]) {
      taken.has(k) ? p.cells.delete(k) : taken.add(k);
    }
  }
  for (const p of plans) {
    n += p.cells.size;
  }
  Object.assign(map, {
    n,
    X: new Int8Array(n),
    Y: new Uint8Array(n),
    Z: new Int8Array(n),
    B: new Uint8Array(n),
    on: new Uint8Array(n).fill(1),
    due: new Uint8Array(n),
    hp: new Uint8Array(n),
    A: new Float32Array(n).fill(1),
    SX: new Float32Array(n),
    SZ: new Float32Array(n),
    C: new Float32Array(n * 3),
    glass: new Uint8Array(n),
    sc: new Uint8Array(n),
    slope: new Uint8Array(n),
    doom: new Float32Array(n),
    seen: new Uint8Array(n),
    stack: new Int32Array(n),
    base: new Uint8Array(n),
    rest: new Uint16Array(n),
    popT: new Float32Array(n),
    pops: [],
    flat: null,
  });
  let id = 0;
  plans.forEach((p, b) => {
    // bottom row first and shuffled inside a row, which is also the order it grows back in
    const L = [...p.cells.values()]
      .map((c) => ({ ...c, k: hash(c.x * 73 + c.y * 31, c.z + 99) }))
      .sort((a, c) => a.y - c.y || a.k - c.k || a.x - c.x || a.z - c.z);
    const s = id;
    for (const c of L) {
      map.X[id] = c.x;
      map.Y[id] = c.y;
      map.Z[id] = c.z;
      map.B[id] = b;
      map.A[id] = c.a;
      map.SX[id] = c.bx;
      map.SZ[id] = c.bz;
      map.slope[id] = c.a != 1 || c.bx || c.bz ? 1 : 0;
      map.glass[id] = c.glass;
      map.hp[id] = c.glass ? HP_GLASS : HP;
      col
        .set(c.c)
        .offsetHSL(0, 0, (c.k - 0.5) * 0.036)
        .toArray(map.C, id * 3);
      map.grid[cellAt(c.x + HALF, c.y, c.z + HALF)] = id + 1;
      id++;
    }
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      g.setAttribute(k, cube.attributes[k]);
    }
    g.setIndex(cube.index);
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4);
    g.setAttribute('aS', aS);
    const mesh = new THREE.InstancedMesh(g, mats.block, L.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3), 3);
    for (const a of [mesh.instanceMatrix, mesh.instanceColor, aS]) {
      a.setUsage(THREE.DynamicDrawUsage);
    }
    mesh.customDepthMaterial = mats.depth;
    // only there to be stood on: something sculpted is drawn in its place
    mesh.visible = !p.o.unseen;
    mesh.castShadow = mesh.receiveShadow = true;
    const box = new THREE.Box3();
    for (const c of L) {
      box.expandByPoint(tmpP.set(c.x, c.y, c.z));
      box.expandByPoint(tmpP.set(c.x + 1, c.y + 1, c.z + 1));
    }
    mesh.boundingBox = box;
    mesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    map.root.add(mesh);
    const q = {
      name: p.name,
      i: b,
      s,
      e: id,
      mesh,
      aS,
      box,
      hard: !!p.o.hard,
      carries: 0,
      lost: 0,
      due: 0,
      burnt: 0,
      hitAt: -99,
      wait: map.wait,
      grow: null,
      lo: 1e9,
      hi: -1,
      ulo: 1e9,
      uhi: -1,
    };
    mesh.onBeforeRender = () => {
      q.ulo = 1e9;
      q.uhi = -1;
    };
    map.builds.push(q);
  });
  // what stands on the ground or holds on to something that never breaks
  for (let i = 0; i < n; i++) {
    if (!map.Y[i]) {
      map.base[i] = 1;
      continue;
    }
    for (const d of NEAR) {
      const v = gridAt(map, map.X[i] + d[0], map.Y[i] + d[1], map.Z[i] + d[2]);
      if (v == STATIC || (v && map.builds[map.B[v - 1]].hard)) {
        map.base[i] = 1;
      }
    }
  }
  // a container stands on the ship, a bridge ends at a tree house: if that goes, this falls too
  for (let i = 0; i < n; i++) {
    if (!map.base[i]) {
      for (const [a, b, c] of UNDER) {
        const v = gridAt(map, map.X[i] + a, map.Y[i] + b, map.Z[i] + c);
        if (v && map.B[v - 1] != map.B[i]) {
          map.rest[i] = v;
          map.builds[map.B[v - 1]].carries |= 1 << map.B[i];
          break;
        }
      }
    }
  }
  for (let i = 0; i < n; i++) {
    writeBlock(map, i, 1);
  }
  flush(map);
}
function openSides(m, id) {
  const i = m.X[id] + HALF,
    j = m.Y[id],
    k = m.Z[id] + HALF;
  const gone = (a, b, c) => {
    if (b < 0) {
      return 0;
    }
    if (a < 0 || c < 0 || a >= N || c >= N || b >= TALL) {
      return 1;
    }
    const v = m.grid[cellAt(a, b, c)];
    return !v || (v != STATIC && (v >= PUT || !m.on[v - 1])) ? 1 : 0;
  };
  return (
    gone(i + 1, j, k) +
    2 * gone(i - 1, j, k) +
    4 * gone(i, j + 1, k) +
    8 * gone(i, j - 1, k) +
    16 * gone(i, j, k + 1) +
    32 * gone(i, j, k - 1) +
    64 * m.glass[id]
  );
}
function touch(q, id) {
  if (id < q.lo) {
    q.lo = id;
  }
  if (id > q.hi) {
    q.hi = id;
  }
}
function writeSides(m, id) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 4,
    a = q.aS.array;
  a[o] = m.A[id];
  a[o + 1] = m.SX[id];
  a[o + 2] = m.SZ[id];
  a[o + 3] = openSides(m, id);
  touch(q, id);
}
function writeScale(m, id, s) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 16,
    a = q.mesh.instanceMatrix.array;
  a[o] = a[o + 5] = a[o + 10] = s;
  a[o + 15] = 1;
  a[o + 12] = m.X[id] + 0.5;
  a[o + 13] = m.Y[id] + 0.5;
  a[o + 14] = m.Z[id] + 0.5;
  touch(q, id);
}
function writeColor(m, id) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 3,
    a = q.mesh.instanceColor.array,
    k = m.sc[id],
    c = m.C;
  a[o] = k ? c[id * 3] * 0.25 + 0.04 : c[id * 3];
  a[o + 1] = k ? c[id * 3 + 1] * 0.25 + 0.022 : c[id * 3 + 1];
  a[o + 2] = k ? c[id * 3 + 2] * 0.25 + 0.06 : c[id * 3 + 2];
  touch(q, id);
}
function writeBlock(m, id, s) {
  writeScale(m, id, s);
  writeSides(m, id);
  writeColor(m, id);
}
const UNDER = [
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const NEAR = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const gridAt = (m, x, y, z) => {
  const i = x + HALF,
    k = z + HALF;
  return i < 0 || k < 0 || y < 0 || i >= N || k >= N || y >= TALL ? 0 : m.grid[cellAt(i, y, k)];
};
function neighbour(m, id, d) {
  const i = m.X[id] + HALF + d[0],
    j = m.Y[id] + d[1],
    k = m.Z[id] + HALF + d[2];
  if (i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= TALL) {
    return -1;
  }
  const v = m.grid[cellAt(i, j, k)];
  return !v || v >= PUT ? -1 : v - 1;
}
function refreshAround(m, id) {
  for (const d of NEAR) {
    const o = neighbour(m, id, d);
    if (o >= 0) {
      writeSides(m, o);
    }
  }
}
// hand only the changed part of each buffer to the GPU
function flush(m) {
  let any = false;
  for (const q of m.builds) {
    if (q.hi < 0) {
      continue;
    }
    any = true;
    q.ulo = Math.min(q.ulo, q.lo);
    q.uhi = Math.max(q.uhi, q.hi);
    q.lo = 1e9;
    q.hi = -1;
    const n = q.uhi - q.ulo + 1,
      o = q.ulo - q.s;
    for (const a of [q.mesh.instanceMatrix, q.mesh.instanceColor, q.aS]) {
      a.updateRanges.length = 0;
      a.addUpdateRange(o * a.itemSize, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
  if (any) {
    shadowDirty = true;
    checkSigns(m);
  }
}

// ------------------------------------------------------------------ signs

// The words of the map in use on one picture, redrawn when the map changes
const board = document.createElement('canvas');
function drawSigns(map) {
  const x = board.getContext('2d'),
    w = map.words;
  x.clearRect(0, 0, 1024, 2048);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  w.forEach((s, i) => {
    const ox = (i % 2) * 512,
      oy = (i >> 1) * 128,
      num = +s > 0;
    x.font = (num ? 118 : 90) + 'px Bungee, Impact, sans-serif';
    x.fillStyle = num ? CREAM : map.labels.find((l) => l.t == s).c || YEL;
    x.lineWidth = 16;
    x.lineJoin = 'round';
    x.strokeStyle = INK;
    x.strokeText(s, ox + 256, oy + 70, 450);
    x.fillText(s, ox + 256, oy + 70, 450);
  });
  mats.sign.map.needsUpdate = true;
}
function signTexture() {
  board.width = 1024;
  board.height = 2048;
  const t = new THREE.CanvasTexture(board);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  document.fonts?.load?.('80px Bungee').then(
    () => M && drawSigns(M),
    () => {},
  );
  return t;
}
// what the board behind the words is made of, by map: wood, tin or neon tubes
const BOARDS = {
  sea: 'plank',
  island: 'plank',
  temple: 'plank',
  forest: 'plank',
  mansion: 'plank',
  sky: 'plank',
  city: 'neon',
  mall: 'neon',
  park: 'neon',
  studio: 'neon',
  stop: 'neon',
  subway: 'neon',
};
// one mesh for all signs, and their boards drawn at once. A sign on a wall goes away when the wall behind it does.
function addSigns(map) {
  map.words = [...new Set(map.labels.map((l) => l.t))].slice(0, 32);
  const L = map.labels,
    p = new Float32Array(L.length * 12),
    uv = [],
    ix = [];
  const boards = [];
  L.forEach((s, i) => {
    const k = map.words.indexOf(s.t),
      u = (k % 2) * 0.5,
      v = 1 - (k >> 1) / 16,
      w = s.w / 2,
      h = s.w / 8,
      c = Math.cos(s.ry || 0),
      q = Math.sin(s.ry || 0);
    // the words stand just in front of their board
    const off = (s.w / 8) * 0.09,
      X = s.x + q * off,
      Z = s.z + c * off,
      board = s.flat || s.bare ? -1 : boards.push([s.x, s.y, s.z, s.ry || 0, s.w / 8]) - 1;
    [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ].forEach(([a, b], j) => p.set(s.flat ? [s.x + a, s.y, s.z - b] : [X + c * a, s.y + b, Z - q * a], i * 12 + j * 3));
    uv.push(u, v - 0.0625, u + 0.5, v - 0.0625, u + 0.5, v, u, v);
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    const hold = [];
    if (!s.flat) {
      for (const a of [-w * 0.7, 0, w * 0.7]) {
        const id = blockAt(map, s.x + c * a - q * 0.5, s.y, s.z - q * a - c * 0.5);
        if (id >= 0) {
          hold.push(id);
        }
      }
    }
    map.signs.push({ hold, on: true, board, o: i * 12, keep: p.slice(i * 12, i * 12 + 12) });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  map.signMesh = new THREE.Mesh(g, mats.sign);
  map.signMesh.frustumCulled = false;
  map.root.add(map.signMesh);
  if (boards.length) {
    map.root.add((map.boards = crowd('common_sign_' + (BOARDS[map.kind.replace('1v1', '')] || 'tin'), boards)));
  }
}
function checkSigns(m) {
  for (const s of m.signs) {
    if (!s.hold.length) {
      continue;
    }
    let ok = true;
    for (const id of s.hold) {
      if (!m.on[id]) {
        ok = false;
        break;
      }
    }
    if (ok == s.on) {
      continue;
    }
    s.on = ok;
    if (s.obj) {
      s.want = ok;
      continue;
    }
    const a = m.signMesh.geometry.attributes.position;
    for (let i = 0; i < 12; i++) {
      a.array[s.o + i] = ok ? s.keep[i] : 0;
    }
    a.needsUpdate = true;
    if (s.board >= 0) {
      for (const o of [m.boards, m.boards.children[0]]) {
        if (ok) {
          o.setMatrixAt(s.board, s.stood);
        } else {
          o.getMatrixAt(s.board, (s.stood ||= new THREE.Matrix4()));
          o.setMatrixAt(s.board, new THREE.Matrix4().makeScale(0, 0, 0));
        }
        o.instanceMatrix.needsUpdate = true;
      }
    }
  }
}

// ------------------------------------------------------------------ breaking

const cubeV = V(),
  BUDGET = { cubes: 0, smoke: 0 };
function chunk(m, id, vx, vy, vz) {
  if (BUDGET.cubes <= 0 || !G.fx?.cube) {
    return;
  }
  BUDGET.cubes--;
  const o = id * 3;
  col.setRGB(m.C[o], m.C[o + 1], m.C[o + 2]);
  G.fx.cube({
    p: V(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5),
    v: V(vx, vy, vz),
    s: rr(0.5, 0.92),
    c: '#' + col.getHexString(),
    life: rr(1.5, 2.6),
    g: 22,
    b: 0.38,
  });
}
function dust(x, y, z, s) {
  if (BUDGET.smoke <= 0 || !G.fx?.smoke) {
    return;
  }
  BUDGET.smoke--;
  G.fx.smoke({
    p: V(x, y, z),
    v: V(rr(-1.5, 1.5), rr(0.5, 2.5), rr(-1.5, 1.5)),
    s,
    grow: 0.2,
    c: '#fff1dc',
    c2: '#c9b199',
    heat: 0,
    op: 0.8,
    life: rr(0.7, 1.3),
    drag: 1.5,
  });
}
// A block that is due to grow back counts as being there. Clients grow at slightly different moments, so this
// is what keeps them in agreement when a building is hit in the middle of it.
function kill(m, id) {
  if (!m.on[id] && !m.due[id]) {
    return false;
  }
  const q = m.builds[m.B[id]];
  if (q.hard) {
    return false;
  }
  if (m.due[id]) {
    m.due[id] = 0;
    q.due--;
    return true;
  }
  m.on[id] = 0;
  m.doom[id] = 0;
  q.lost++;
  if (m.sc[id]) {
    m.sc[id] = 0;
    q.burnt--;
  }
  writeScale(m, id, 0);
  refreshAround(m, id);
  return true;
}
function scorch(m, id) {
  const q = m.builds[m.B[id]];
  if (!m.on[id] || m.sc[id] || q.hard) {
    return;
  }
  m.sc[id] = 1;
  q.burnt++;
  writeColor(m, id);
}
function wake(m, q, wait) {
  q.hitAt = now;
  q.wait = wait || m.wait;
  if (q.due) {
    q.stop = true;
  }
}
// everything that no longer reaches the ground falls
function drop(m, q) {
  if (q.hard) {
    return 0;
  }
  const { seen, stack, on, due, base, rest } = m,
    held = (id) => base[id] || (rest[id] && (on[rest[id] - 1] || due[rest[id] - 1]));
  let top = 0,
    n = 0;
  for (let id = q.s; id < q.e; id++) {
    seen[id] = 0;
    if ((on[id] || due[id]) && held(id)) {
      seen[id] = 1;
      stack[top++] = id;
    }
  }
  while (top) {
    const id = stack[--top];
    for (const d of NEAR) {
      const o = neighbour(m, id, d);
      if (o >= q.s && o < q.e && (on[o] || due[o]) && !seen[o]) {
        seen[o] = 1;
        stack[top++] = o;
      }
    }
  }
  for (let id = q.s; id < q.e; id++) {
    if ((on[id] || due[id]) && !seen[id]) {
      kill(m, id);
      n++;
      m.fell?.(m.X[id], m.Y[id], m.Z[id]);
      chunk(m, id, rr(-1.5, 1.5), rr(-2, 1), rr(-1.5, 1.5));
      if (n % 14 == 1) {
        dust(m.X[id] + 0.5, m.Y[id] * 0.5, m.Z[id] + 0.5, rr(1, 2));
      }
    }
  }
  if (n > 60) {
    G.fx?.shake?.(Math.min(0.5, n / 400));
    G.audio?.play?.('land', { p: q.mesh.boundingSphere.center, vol: 1, pitch: 0.5 });
  }
  return n;
}
// hit: a bit for every build that lost something. Then what stood on those
function settle(m, hit, wait) {
  let n = 0;
  for (let round = 0; hit && round < 8; round++) {
    let more = 0;
    for (const q of m.builds) {
      if (!(hit & (1 << q.i)) || q.hard) {
        continue;
      }
      const k = drop(m, q);
      if (k) {
        wake(m, q, wait);
      }
      n += k;
      if (!round || k) {
        more |= q.carries;
      }
    }
    hit = more;
  }
  return n;
}
function blast(p, r, seed = 1) {
  const m = M;
  if (!m || !p || !(r > 0) || !isFinite(p.x + p.y + p.z + r)) {
    return 0;
  }
  r = Math.min(r, 30);
  seed = seed | 0;
  BUDGET.cubes = 90;
  BUDGET.smoke = 10;
  const R = r + 1.7,
    lo = (v) => Math.max(0, Math.floor(v - R + HALF)),
    hi = (v) => Math.min(N - 1, Math.floor(v + R + HALF));
  const j1 = Math.min(TALL - 1, Math.floor(p.y + R));
  let n = 0,
    hit = 0,
    chunks = 0;
  for (let j = Math.max(0, Math.floor(p.y - R)); j <= j1; j++) {
    for (let k = lo(p.z); k <= hi(p.z); k++) {
      for (let i = lo(p.x); i <= hi(p.x); i++) {
        const g = m.grid[cellAt(i, j, k)];
        if (g >= PUT && g < STATIC) {
          if (Math.hypot(i - HALF + 0.5 - p.x, j + 0.5 - p.y, k - HALF + 0.5 - p.z) < r) {
            unput(cellAt(i, j, k));
          }
          continue;
        }
        if (!g || g == STATIC) {
          continue;
        }
        const id = g - 1,
          dx = i - HALF + 0.5 - p.x,
          dy = j + 0.5 - p.y,
          dz = k - HALF + 0.5 - p.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz),
          e = r + hash(seed, id) - 0.5;
        if (d < e) {
          hit |= 1 << m.B[id];
          if (kill(m, id)) {
            n++;
            if (chunks++ < 50) {
              const s = rr(7, 14) / Math.max(0.5, d);
              chunk(m, id, dx * s, dy * s + rr(2, 7), dz * s);
            }
          }
        } else if (d < e + 1.1) {
          scorch(m, id);
        }
      }
    }
  }
  for (const q of m.builds) {
    if (hit & (1 << q.i) && !q.hard) {
      wake(m, q);
    }
  }
  return n ? n + settle(m, hit) : 0;
}
// a bullet hit. n is its damage. Only the shooter decides, then everyone hears about it.
function chip(hit, n = 10, own = true) {
  const id = hit?.b,
    m = M;
  if (hit?.post?.prop != null) {
    if (own) {
      props.struck(hit, n);
    }
    return false;
  }
  // a put block: the shooter counts the damage and tells everyone when it breaks
  if (m && id < -1) {
    const c = -2 - id,
      q = m.put?.get(c);
    if (own && q && (q.hp -= n) <= 0) {
      G.send('hbrk', { id: G.me, c });
      return true;
    }
    return false;
  }
  if (!m || !(id >= 0) || id >= m.n || !m.on[id]) {
    return false;
  }
  const q = m.builds[m.B[id]];
  BUDGET.cubes = 1;
  BUDGET.smoke = 0;
  if (Math.random() < 0.5) {
    chunk(m, id, (hit.n?.x || 0) * 4 + rr(-2, 2), rr(2, 6), (hit.n?.z || 0) * 4 + rr(-2, 2));
  }
  if (q.hard || !own) {
    return false;
  }
  if (m.hp[id] > n) {
    m.hp[id] -= n;
    q.hitAt = now;
    return false;
  }
  G.send('brk', { i: [id], e: epoch });
  return true;
}
function onBreak(d) {
  const m = M;
  if (!m || !Array.isArray(d?.i) || (d.e != null && d.e != epoch)) {
    return;
  }
  BUDGET.cubes = 24;
  BUDGET.smoke = 4;
  let hit = 0;
  for (const id of d.i.slice(0, 64)) {
    if (!Number.isInteger(id) || id < 0 || id >= m.n) {
      continue;
    }
    const q = m.builds[m.B[id]];
    if (!kill(m, id)) {
      continue;
    }
    chunk(m, id, rr(-3, 3), rr(3, 7), rr(-3, 3));
    wake(m, q);
    hit |= 1 << q.i;
  }
  settle(m, hit);
}
// The nuke. Which blocks go is fixed by the seed, they vanish from the middle outwards over a second.
function flatten(seed = 1) {
  const m = M;
  if (!m) {
    return;
  }
  for (let id = 0; id < m.n; id++) {
    const q = m.builds[m.B[id]];
    if (q.hard) {
      continue;
    }
    const d = Math.hypot(m.X[id] + 0.5, m.Z[id] + 0.5),
      e = 18 + hash(seed, id) * 6;
    if (d < e && (m.Y[id] > 1 || hash(seed + 7, id) < 0.8)) {
      m.doom[id] = 0.02 + d / 24;
    } else if (d < e + 4) {
      scorch(m, id);
    }
  }
  m.flat = { t: 0, n: 0 };
}
function stepFlatten(m, dt) {
  m.flat.t += dt;
  BUDGET.cubes = 8;
  BUDGET.smoke = 2;
  for (let id = 0; id < m.n; id++) {
    if (m.doom[id] && m.doom[id] <= m.flat.t) {
      const x = m.X[id] + 0.5,
        z = m.Z[id] + 0.5,
        s = 14 / Math.max(3, Math.hypot(x, z));
      if (kill(m, id)) {
        if (Math.random() < 0.08) {
          chunk(m, id, x * s, rr(8, 18), z * s);
        }
        if (Math.random() < 0.01) {
          dust(x, m.Y[id], z, 2);
        }
      }
      m.doom[id] = 0;
    }
  }
  if (m.flat.t < 1.1) {
    return;
  }
  m.flat = null;
  m.doom.fill(0);
  BUDGET.cubes = 90;
  BUDGET.smoke = 12;
  let hit = 0;
  for (const q of m.builds) {
    if (q.lost) {
      wake(m, q, WAIT_NUKE);
      hit |= 1 << q.i;
    }
  }
  settle(m, hit, WAIT_NUKE);
}

// ------------------------------------------------------------------ growing back

function occupied(m, id) {
  const x = m.X[id],
    y = m.Y[id],
    z = m.Z[id];
  const inside = (p, r, h) =>
    p && p.x + r > x && p.x - r < x + 1 && p.z + r > z && p.z - r < z + 1 && p.y < y + 1.05 && p.y + h > y - 0.05;
  for (const p of G.players.values()) {
    if (p.alive && inside(p.p, p.r * p.scale + 0.2, p.h * p.scale + 0.1)) {
      return true;
    }
  }
  // nor on a zombie: one that is walled in can hold up the whole wave
  if (G.mode == 'zombie') {
    for (const z of G.zombies.list) {
      if (z.alive && inside(z.p, 0.62 * z.scale + 0.2, 2.9 * z.scale + 0.1)) {
        return true;
      }
    }
  }
  const L = G.vehicles?.list;
  if (L) {
    for (const v of L) {
      if (inside(v.p, (v.r || 2) + 0.5, v.h || 2.6)) {
        return true;
      }
    }
  }
  return false;
}
// Somebody hit a building while it was growing. It waits for quiet again, and the host names the blocks that are
// not back yet, so they are gone for everybody no matter how far the growing had come there.
function pause(m, q) {
  q.stop = false;
  if (!G.isHost) {
    return;
  }
  const L = [];
  for (let id = q.s; id < q.e; id++) {
    if (m.due[id]) {
      L.push(id);
    }
  }
  for (let i = 0; i < L.length; i += 399) {
    G.send('rebuild', { b: [q.i, ...L.slice(i, i + 399)] });
  }
}
function onPause(m, L) {
  const q = m.builds[L[0]];
  if (!q || q.hard) {
    return;
  }
  q.hitAt = now;
  for (let i = 1; i < L.length; i++) {
    const id = L[i];
    if (!(id >= q.s && id < q.e)) {
      continue;
    }
    if (m.due[id]) {
      m.due[id] = 0;
      q.due--;
    } else if (m.on[id]) {
      kill(m, id);
    }
  }
  if (!q.due) {
    q.grow = null;
  }
  drop(m, q);
}
function onRebuild(d) {
  if (M && Array.isArray(d?.b)) {
    return onPause(M, d.b);
  }
  const m = M,
    q = Number.isInteger(d?.b) ? m?.builds[d.b] : null;
  if (!q || q.hard || m.flat || q.wait == Infinity) {
    return;
  }
  const L = new Int32Array(q.lost + q.burnt);
  let n = 0;
  for (let id = q.s; id < q.e && n < L.length; id++) {
    if ((!m.on[id] || m.sc[id]) && !m.open?.[id]) {
      L[n++] = id;
    }
  }
  if (!n) {
    return;
  }
  for (let i = 0; i < n; i++) {
    if (!m.on[L[i]] && !m.due[L[i]]) {
      m.due[L[i]] = 1;
      q.due++;
    }
  }
  q.grow = { L, n, i: 0, acc: 0, rate: n / REGROW, later: 0, hold: 0 };
}
function stepGrow(m, q, dt) {
  const w = q.grow;
  if (w.hold > 0) {
    w.hold -= dt;
    return;
  }
  w.acc += dt * w.rate;
  while (w.acc >= 1 && w.i < w.n) {
    w.acc--;
    const id = w.L[w.i++];
    if (m.on[id]) {
      if (m.sc[id]) {
        m.sc[id] = 0;
        q.burnt--;
        writeColor(m, id);
      }
      continue;
    }
    if (!m.due[id]) {
      continue;
    } // broken again before it was back
    if (occupied(m, id)) {
      w.L[w.later++] = id;
      continue;
    } // someone stands there, try again at the end
    m.due[id] = 0;
    q.due--;
    m.on[id] = 2;
    m.popT[id] = 0;
    m.hp[id] = m.glass[id] ? HP_GLASS : HP;
    q.lost--;
    m.pops.push(id);
    writeBlock(m, id, 0.01);
    refreshAround(m, id);
    if (now - popSound > 0.11) {
      popSound = now;
      G.audio?.play?.('rebuild', {
        p: tmpP.set(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5),
        vol: 0.35,
        pitch: 0.8 + (w.i / w.n) * 0.7,
      });
    }
  }
  if (w.i >= w.n) {
    if (w.later) {
      w.n = w.later;
      w.later = 0;
      w.i = 0;
      w.hold = 0.4;
    } else {
      q.grow = null;
    }
  }
}
function stepPops(m, dt) {
  const L = m.pops;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 2) {
      continue;
    } // shot while growing
    const t = (m.popT[id] += dt) / POP;
    if (t < 1) {
      const u = t - 1;
      writeScale(m, id, Math.max(0.01, 1 + 2.7 * u * u * u + 1.7 * u * u));
      L[k++] = id;
      continue;
    }
    if (occupied(m, id)) {
      m.popT[id] = POP;
      writeScale(m, id, 0.5);
      L[k++] = id;
      continue;
    }
    m.on[id] = 1;
    writeScale(m, id, 1);
  }
  L.length = k;
}
// Blocks that players put into empty cells. Solid for everybody like any block, whoever put them takes them away again
const PUT = 64000;
function put(c) {
  const m = M;
  if (!m || !(c >= 0) || c >= m.grid.length || m.put?.has(c)) {
    return false;
  }
  const v = m.grid[c];
  if (v && (v >= PUT || m.on[v - 1] || m.due[v - 1])) {
    return false;
  } // taken, or a block that is about to grow back
  (m.put ||= new Map()).set(c, { was: v, hp: 45 });
  m.grid[c] = PUT;
  return true;
}
function unput(c) {
  const q = M?.put?.get(c);
  if (!q) {
    return;
  }
  M.put.delete(c);
  M.grid[c] = q.was;
}
// the cell of a point, -1 outside the arena, and back
const cellOf = (p) => {
  const i = Math.floor(p.x) + HALF,
    j = Math.floor(p.y),
    k = Math.floor(p.z) + HALF;
  return !M ||
    Math.abs(p.x) >= M.bx ||
    Math.abs(p.z) >= M.bz ||
    j < 0 ||
    j >= TALL ||
    i < 0 ||
    k < 0 ||
    i >= N ||
    k >= N
    ? -1
    : cellAt(i, j, k);
};
const cellPos = (c, out) =>
  out.set((c % N) - HALF + 0.5, Math.floor(c / (N * N)) + 0.5, (Math.floor(c / N) % N) - HALF + 0.5);
function restore(m) {
  if (m.put) {
    for (const [c, q] of m.put) {
      m.grid[c] = q.was;
    }
    m.put.clear();
  }
  for (const q of m.builds) {
    q.lost = q.burnt = q.due = 0;
    q.hitAt = -99;
    q.grow = null;
    q.stop = false;
    q.wait = m.wait;
  }
  for (let id = 0; id < m.n; id++) {
    const fresh = m.on[id] == 1 && !m.sc[id];
    m.on[id] = 1;
    m.due[id] = 0;
    m.sc[id] = 0;
    m.doom[id] = 0;
    m.hp[id] = m.glass[id] ? HP_GLASS : HP;
    m.popT[id] = 0;
    if (!fresh) {
      m.seen[id] = 2;
    } else {
      m.seen[id] = 0;
    }
  }
  for (let id = 0; id < m.n; id++) {
    if (m.seen[id] == 2) {
      writeBlock(m, id, 1);
      refreshAround(m, id);
    }
  }
  m.pops.length = 0;
  m.flat = null;
  if (m.rip) {
    m.rip.length = 0;
  }
  if (m.open) {
    for (let id = 0; id < m.n; id++) {
      if (m.open[id]) {
        m.open[id] = 0;
        empty(m, id);
      }
    }
  }
}
// a block that stays away: it is not counted as lost, so nothing grows it back
function empty(m, id) {
  const q = m.builds[m.B[id]];
  if (q.hard || m.open[id]) {
    return;
  }
  kill(m, id);
  m.open[id] = 1;
  q.lost--;
}
// A mode keeps a place free, for a goal: no block stands where inside(x, y, z) says so until the next game.
// What loses its hold by that goes too. Hard walls stay
function keepFree(inside) {
  const m = M;
  if (!m) {
    return;
  }
  m.open ||= new Uint8Array(m.n);
  const hit = new Set(),
    cubes = BUDGET.cubes,
    smoke = BUDGET.smoke;
  BUDGET.cubes = BUDGET.smoke = 0;
  for (let id = 0; id < m.n; id++) {
    if (!m.open[id] && inside(m.X[id] + 0.5, m.Y[id] + 0.5, m.Z[id] + 0.5)) {
      empty(m, id);
      hit.add(m.builds[m.B[id]]);
    }
  }
  for (const q of hit) {
    drop(m, q);
    for (let id = q.s; id < q.e; id++) {
      if (!m.on[id] && !m.due[id]) {
        empty(m, id);
      }
    }
  }
  BUDGET.cubes = cubes;
  BUDGET.smoke = smoke;
  shadowDirty = true;
}
// A new round: everything stands again at once, for walking and shooting, and only the look ripples outwards.
// n is the round. A late message about a block broken in another round is ignored.
let epoch = 0;
function rebuild(n = 0) {
  const m = M;
  if (!m) {
    return;
  }
  epoch = n & 1023;
  restore(m);
  m.rip = [];
  for (let id = 0; id < m.n; id++) {
    if (m.seen[id] == 2) {
      m.popT[id] = -Math.hypot(m.X[id] + 0.5, m.Y[id], m.Z[id] + 0.5) / 45;
      writeScale(m, id, 0.01);
      m.rip.push(id);
    }
  }
  if (m.rip.length) {
    G.audio?.play?.('rebuild', { vol: 0.6, own: true });
  }
  shadowDirty = true;
}
function stepRipple(m, dt) {
  const L = m.rip;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 1) {
      continue;
    }
    const t = (m.popT[id] += dt) / POP,
      u = t - 1;
    writeScale(m, id, t >= 1 ? 1 : t <= 0 ? 0.01 : Math.max(0.01, 1 + 2.7 * u * u * u + 1.7 * u * u));
    if (t < 1) {
      L[k++] = id;
    }
  }
  L.length = k;
}
// late joiners: one bit per block, 1 = gone
function state() {
  const m = M;
  if (!m) {
    return '';
  }
  let any = false,
    s = '';
  const u = new Uint8Array(Math.ceil(m.n / 8));
  for (let id = 0; id < m.n; id++) {
    if ((!m.on[id] && !m.due[id]) || m.doom[id]) {
      u[id >> 3] |= 1 << (id & 7);
      any = true;
    }
  }
  if (!any) {
    return m.kind;
  }
  for (const c of u) {
    s += String.fromCharCode(c);
  }
  return m.kind + ':' + btoa(s);
}
function setState(s) {
  const m = M;
  if (!m || typeof s !== 'string') {
    return false;
  }
  const [kind, bits] = s.split(':');
  if (kind != m.kind) {
    return false;
  }
  let u = '';
  try {
    u = bits ? atob(bits) : '';
  } catch {
    return false;
  }
  if (bits && u.length != Math.ceil(m.n / 8)) {
    return false;
  }
  restore(m);
  BUDGET.cubes = BUDGET.smoke = 0;
  if (bits) {
    for (let id = 0; id < m.n; id++) {
      if ((u.charCodeAt(id >> 3) >> (id & 7)) & 1) {
        kill(m, id);
      }
    }
    let hit = 0;
    for (const q of m.builds) {
      if (q.lost) {
        wake(m, q);
        hit |= 1 << q.i;
      }
    }
    settle(m, hit);
  }
  return true;
}

// ------------------------------------------------------------------ collision

// Bodies are upright cylinders with a cone shaped foot: a ledge at the rim lifts the body a little, a ledge
// under the middle lifts it fully. That is what makes one block steps and stairs smooth.
let lift = 0,
  liftD = 0,
  lnx = 0,
  lnz = 0,
  deep = 0,
  pnx = 0,
  pnz = 0;
const filled = (v) => v >= PUT || (v > 0 && M.on[v - 1] == 1);
function topOf(v, j, x, z) {
  if (v >= PUT || !M.slope[v - 1]) {
    return j + 1;
  }
  const id = v - 1;
  return j + clamp(M.A[id] + M.SX[id] * (x - M.X[id] - 0.5) + M.SZ[id] * (z - M.Z[id] - 0.5), 0, 1);
}
function scan(x, y, z, r, h, step) {
  lift = 0;
  deep = 0;
  const g = M.grid,
    rr2 = (r - SKIN * 0.5) ** 2;
  const i0 = Math.max(0, Math.floor(x - r + HALF)),
    i1 = Math.min(N - 1, Math.floor(x + r + HALF));
  const k0 = Math.max(0, Math.floor(z - r + HALF)),
    k1 = Math.min(N - 1, Math.floor(z + r + HALF));
  const j0 = Math.max(0, Math.floor(y)),
    j1 = Math.min(TALL - 1, Math.ceil(y + h - SKIN) - 1);
  for (let k = k0; k <= k1; k++) {
    for (let i = i0; i <= i1; i++) {
      const cx = clamp(x, i - HALF, i - HALF + 1),
        cz = clamp(z, k - HALF, k - HALF + 1),
        dx = x - cx,
        dz = z - cz,
        d2 = dx * dx + dz * dz;
      if (d2 >= rr2) {
        continue;
      }
      for (let j = j0; j <= j1; j++) {
        const v = g[cellAt(i, j, k)];
        if (!v || !filled(v)) {
          continue;
        }
        touchCell(topOf(v, j, cx, cz), y, r, Math.sqrt(d2), dx, dz, step, x, z, i, j, k);
      }
    }
  }
  for (const p of M.posts) {
    const dx = x - p.x,
      dz = z - p.z,
      R = r + p.r;
    if (dx > R || dx < -R || dz > R || dz < -R || y >= p.h || (p.y && y + h <= p.y)) {
      continue;
    }
    const q = Math.sqrt(dx * dx + dz * dz),
      d = Math.max(0, q - p.r);
    if (d >= r - SKIN * 0.5) {
      continue;
    }
    touchCell(p.h, y, r, d, dx, dz, step, x, z, -1, 0, 0, q, p.r);
  }
}
function touchCell(top, y, r, d, dx, dz, step, x, z, i, j, k, post, wide) {
  if (top - y <= step) {
    const need = top - y - (d / r) * STEP;
    if (need > lift) {
      lift = need;
      liftD = d;
      lnx = d > 0 ? dx / d : 0;
      lnz = d > 0 ? dz / d : 0;
    }
    return;
  }
  let push = r - d + SKIN,
    nx = 0,
    nz = 0;
  const q = post ?? d;
  if (q > 1e-5) {
    nx = dx / q;
    nz = dz / q;
    if (post != null && d == 0) {
      push = r + wide - q + SKIN;
    }
  } else if (i >= 0) {
    // the middle is inside the block: leave by the nearest open side
    const fx = x + HALF - i,
      fz = z + HALF - k;
    let best = 9;
    for (const [a, b, t] of [
      [1, 0, 1 - fx],
      [-1, 0, fx],
      [0, 1, 1 - fz],
      [0, -1, fz],
    ]) {
      const ii = i + a,
        kk = k + b,
        free = ii >= 0 && kk >= 0 && ii < N && kk < N && !filled(M.grid[cellAt(ii, j, kk)]);
      if (t + (free ? 0 : 3) < best) {
        best = t + (free ? 0 : 3);
        nx = a;
        nz = b;
        push = t + r + SKIN;
      }
    }
  } else {
    nx = 1;
  }
  if (push > deep) {
    deep = push;
    pnx = nx;
    pnz = nz;
  }
}
const B = { x: 0, y: 0, z: 0 };
const fits = (x, y, z, r, h) => {
  scan(x, y, z, r, h, STEP);
  return deep < 0.004 && lift < 0.004 && y >= -0.001;
};
function slideOut(r, h) {
  for (let t = 0; t < 7; t++) {
    scan(B.x, B.y, B.z, r, h, STEP);
    if (deep < 0.0015) {
      break;
    }
    if (t == 6) {
      return false;
    }
    B.x += pnx * deep;
    B.z += pnz * deep;
    hitWall(pnx, pnz);
  }
  for (let t = 0; t < 3 && lift > 1e-4; t++) {
    const y = B.y + lift;
    scan(B.x, y, B.z, r, h, STEP);
    if (deep > 0.0015) {
      return false;
    }
    B.y = y;
  }
  return lift < 0.004;
}
let wx = 0,
  wz = 0,
  wn = 0,
  bound = false;
function hitWall(nx, nz) {
  wx += nx;
  wz += nz;
  wn++;
}
function keepIn(r) {
  const ex = Math.max(0, M.bx - r),
    ez = Math.max(0, M.bz - r);
  if (B.x > ex) {
    B.x = ex;
    bound = true;
  } else if (B.x < -ex) {
    B.x = -ex;
    bound = true;
  }
  if (B.z > ez) {
    B.z = ez;
    bound = true;
  } else if (B.z < -ez) {
    B.z = -ez;
    bound = true;
  }
}
// one small sideways move. Never ends in a worse place than it started.
function moveFlat(dx, dz, r, h) {
  const x = B.x,
    y = B.y,
    z = B.z;
  for (let t = 0; t < 3; t++) {
    B.x = x + (t == 2 ? 0 : dx);
    B.y = y;
    B.z = z + (t == 1 ? 0 : dz);
    keepIn(r);
    if (
      slideOut(r, h) &&
      Math.abs(B.x) <= M.bx - r + 0.002 &&
      Math.abs(B.z) <= M.bz - r + 0.002 &&
      (!M.shut || !M.shut(B.x, B.z) || M.shut(x, z))
    ) {
      return;
    }
    if (t == 0) {
      if (Math.abs(dx) > Math.abs(dz)) {
        hitWall(-Math.sign(dx), 0);
      } else if (dz) {
        hitWall(0, -Math.sign(dz));
      }
    }
  }
  B.x = x;
  B.y = y;
  B.z = z;
}
// push a body that is inside something to the nearest free place, upwards when it is equally far
function unstick(r, h) {
  B.y = clamp(B.y, 0, M.roof || 90);
  keepIn(r);
  if (fits(B.x, B.y, B.z, r, h)) {
    return;
  }
  const x = B.x,
    y = B.y,
    z = B.z,
    mx = M.bx - r,
    mz = M.bz - r;
  scan(x, y, z, r, h, STEP);
  const on = y + lift;
  if (deep < 0.004 && lift > 0 && fits(x, on, z, r, h)) {
    B.y = on;
    return;
  }
  for (let s = 0.2; s < TALL + 2; s += s < 3 ? 0.2 : 0.5) {
    if (fits(x, y + s, z, r, h)) {
      B.y = y + s;
      return;
    }
    if (s < 12) {
      for (let a = 0; a < 8; a++) {
        const nx = x + Math.cos(a * 0.7854) * s,
          nz = z + Math.sin(a * 0.7854) * s;
        if (Math.abs(nx) > mx || Math.abs(nz) > mz || M.shut?.(nx, nz)) {
          continue;
        }
        for (const up of [0, 0.5, 1]) {
          if (fits(nx, y + up, nz, r, h)) {
            B.x = nx;
            B.y = y + up;
            B.z = nz;
            return;
          }
        }
      }
    }
  }
  B.y = M.roof || TALL + 0.01;
}
const memory = new WeakMap();
// p has already been moved by the caller. Walks it there from where it last was, in small steps.
function collide(p, r = 0.62, h = 2.9, v) {
  let L = memory.get(p);
  if (!L) {
    memory.set(
      p,
      (L = { m: 0, x: 0, y: 0, z: 0, ground: false, wallN: null, ceil: false, bound: false, n: V(), floor: 0 }),
    );
  }
  if (!M) {
    return L;
  }
  if (!isFinite(p.x + p.y + p.z)) {
    if (L.m == M.no) {
      p.set(L.x, L.y, L.z);
    } else {
      p.copy(M.spawns[0]);
    }
    v.set(0, 0, 0);
  }
  if (!isFinite(v.x + v.y + v.z)) {
    v.set(0, 0, 0);
  }
  const was = L.ground;
  const lid = M.roof || (M.closed?.() ? TALL - 8 : 70); // below the top of the walls round a closed area
  let ground = false,
    ceil = false;
  wx = wz = wn = 0;
  bound = false;
  let dx = p.x - L.x,
    dy = p.y - L.y,
    dz = p.z - L.z;
  const far = Math.hypot(dx, dy, dz);
  if (L.m != M.no || far > v.length() * 0.08 + 1 || !fits(L.x, L.y, L.z, r, h)) {
    B.x = p.x;
    B.y = p.y;
    B.z = p.z;
    unstick(r, h);
  } else {
    B.x = L.x;
    B.y = L.y;
    B.z = L.z;
    const n = Math.max(1, Math.ceil(far / Math.min(0.3, r * 0.5)));
    dx /= n;
    dy /= n;
    dz /= n;
    for (let s = 0; s < n; s++) {
      if (dx || dz) {
        moveFlat(dx, dz, r, h);
      }
      if (dy > 0 && !ceil) {
        const top = Math.ceil(B.y + h - SKIN * 2),
          y = B.y + dy;
        scan(B.x, y, B.z, r, h, STEP);
        if (deep > 0.0015 || lift > 0.004) {
          B.y = Math.max(B.y, top - h);
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = Math.min(y, top - h - SKIN);
          }
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = y - dy;
          }
          ceil = true;
        } else {
          B.y = y;
        }
        if (B.y > lid) {
          B.y = lid;
          ceil = true;
        }
      } else if (dy < 0) {
        const y = B.y;
        B.y = Math.max(0, y + dy);
        if (B.y == 0) {
          ground = true;
        }
        scan(B.x, B.y, B.z, r, h, STEP - dy + 0.01);
        if (lift > 0) {
          B.y += lift;
          ground = true;
          if (!fits(B.x, B.y, B.z, r, h)) {
            B.y = y;
          }
        } else if (!fits(B.x, B.y, B.z, r, h)) {
          B.y = y;
          ground = true;
        }
      }
    }
  }
  // standing test, and glue to stairs on the way down
  if (!ground && v.y <= 0.01) {
    const d = was ? 0.5 : 0.03;
    if (B.y <= d) {
      if (fits(B.x, 0, B.z, r, h)) {
        B.y = 0;
        ground = true;
      }
    }
    if (!ground) {
      const y = B.y - d;
      scan(B.x, y, B.z, r, h, STEP + d + 0.01);
      const at = y + lift;
      if (lift > 0 && lift <= d + 0.004 && fits(B.x, at, B.z, r, h)) {
        B.y = at;
        ground = true;
      }
    }
  }
  // hanging on a ledge by the toes: slip off it
  if (ground && B.y > 0.05) {
    scan(B.x, B.y - 0.02, B.z, r, h, STEP + 0.03);
    if (lift > 0 && liftD > 0.02 && floorAt(B.x, B.z, B.y + 0.05) < B.y - 0.06) {
      const s = Math.min(0.05, (G.dt || 0.016) * 3);
      moveFlat(lnx * s, lnz * s, r, h);
    }
  }
  const wall = wn > 0 && Math.hypot(wx, wz) > 0.01;
  if (wall) {
    const q = Math.hypot(wx, wz);
    wx /= q;
    wz /= q;
    const into = v.x * wx + v.z * wz;
    if (into < 0) {
      v.x -= wx * into;
      v.z -= wz * into;
    }
  }
  if (bound) {
    if (Math.abs(B.x) >= M.bx - r - 0.002 && v.x * B.x > 0) {
      v.x = 0;
    }
    if (Math.abs(B.z) >= M.bz - r - 0.002 && v.z * B.z > 0) {
      v.z = 0;
    }
  }
  if (ceil && v.y > 0) {
    v.y = 0;
  }
  if (M.roof && v.y > 0) {
    v.y = Math.min(v.y, Math.max(0, lid - B.y) * 5);
  } // a soft lid instead of a bump
  if (ground && v.y < 0) {
    v.y = 0;
  }
  L.wallN = null;
  if (wall) {
    L.wallN = L.n.set(wx, 0, wz);
  } else {
    scan(B.x, B.y, B.z, r + 0.09, h, STEP);
    if (deep > 0 && (pnx || pnz)) {
      L.wallN = L.n.set(pnx, 0, pnz);
    }
  }
  // nobody gets a grip on the wall of a closed area
  if (L.wallN && M.barred?.(B.x - L.n.x * (r + 0.5), B.z - L.n.z * (r + 0.5))) {
    L.wallN = null;
  }
  p.x = L.x = B.x;
  p.y = L.y = B.y;
  p.z = L.z = B.z;
  L.m = M.no;
  L.ground = ground;
  L.ceil = ceil;
  L.bound = bound;
  return L;
}
// highest floor at or below y
function floorAt(x, z, y = 99) {
  if (!M) {
    return 0;
  }
  const i = Math.floor(x) + HALF,
    k = Math.floor(z) + HALF;
  if (i < 0 || k < 0 || i >= N || k >= N) {
    return 0;
  }
  for (let j = Math.min(TALL - 1, Math.floor(y + 0.05)); j >= 0; j--) {
    const v = M.grid[cellAt(i, j, k)];
    if (v && filled(v)) {
      const t = topOf(v, j, x, z);
      if (t <= y + 0.05) {
        return t;
      }
    }
  }
  return 0;
}
function solid(x, y, z) {
  if (y < 0) {
    return true;
  }
  if (!M || Math.abs(x) >= M.bx || Math.abs(z) >= M.bz) {
    return true;
  }
  if (y >= TALL) {
    return false;
  }
  const j = Math.floor(y),
    v = M.grid[cellAt(Math.floor(x) + HALF, j, Math.floor(z) + HALF)];
  return !!v && filled(v) && y < topOf(v, j, x, z);
}
// d must be a unit vector
function ray(o, d, max = 200) {
  if (!M || !isFinite(o.x + o.y + o.z + d.x + d.y + d.z)) {
    return null;
  }
  let t = 0,
    end = max,
    kind = null,
    nx = 0,
    ny = 0,
    nz = 0,
    post = null;
  // the box of the arena: start at its edge when outside, stop at its edge when inside
  let t0 = 0,
    t1 = max,
    inside = Math.abs(o.x) <= M.bx && Math.abs(o.z) <= M.bz,
    bx = 0,
    bz = 0;
  for (const a of [0, 2]) {
    const p = a ? o.z : o.x,
      q = a ? d.z : d.x,
      e = a ? M.bz : M.bx;
    if (Math.abs(q) < 1e-9) {
      if (Math.abs(p) > e) {
        t1 = -1;
      }
      continue;
    }
    const u = (-Math.sign(q) * e - p) / q,
      w = (Math.sign(q) * e - p) / q;
    if (u > t0) {
      t0 = u;
    }
    if (w < t1) {
      t1 = w;
      bx = a ? 0 : -Math.sign(q);
      bz = a ? -Math.sign(q) : 0;
    }
  }
  if (inside && t1 < end) {
    end = Math.max(0, t1);
    kind = 'bound';
    nx = bx;
    nz = bz;
  }
  if (d.y < -1e-6 && !M.stars) {
    const f = -o.y / d.y;
    if (f >= 0 && f < end) {
      end = f;
      kind = 'floor';
      nx = nz = 0;
      ny = 1;
    }
  }
  if (t0 <= Math.min(t1, end)) {
    for (const p of M.posts) {
      const x = o.x - p.x,
        z = o.z - p.z,
        a = d.x * d.x + d.z * d.z,
        b = x * d.x + z * d.z,
        c = x * x + z * z - p.r * p.r,
        D = b * b - a * c;
      // a prop can be hit from above too
      if (p.prop != null && d.y < -1e-6) {
        const s = (p.h - o.y) / d.y;
        if (s >= 0 && s < end && (x + d.x * s) ** 2 + (z + d.z * s) ** 2 < p.r * p.r) {
          end = s;
          kind = 'block';
          nx = nz = 0;
          ny = 1;
          post = p;
        }
      }
      if (a < 1e-9 || D < 0) {
        continue;
      }
      const s = (-b - Math.sqrt(D)) / a,
        y = o.y + d.y * s;
      if (s >= 0 && s < end && y > (p.y || 0) && y < p.h) {
        end = s;
        kind = 'block';
        nx = (x + d.x * s) / p.r;
        ny = 0;
        nz = (z + d.z * s) / p.r;
        post = p;
      }
    }
    const stop = Math.min(end, t1);
    t = t0;
    const e = 1e-6;
    let i = Math.floor(o.x + d.x * (t + e)) + HALF,
      j = Math.floor(o.y + d.y * (t + e)),
      k = Math.floor(o.z + d.z * (t + e)) + HALF;
    const si = d.x > 0 ? 1 : -1,
      sj = d.y > 0 ? 1 : -1,
      sk = d.z > 0 ? 1 : -1;
    const di = Math.abs(1 / d.x),
      dj = Math.abs(1 / d.y),
      dk = Math.abs(1 / d.z);
    let ti = d.x ? (i - HALF + (d.x > 0 ? 1 : 0) - o.x) / d.x : Infinity,
      tj = d.y ? (j + (d.y > 0 ? 1 : 0) - o.y) / d.y : Infinity,
      tk = d.z ? (k - HALF + (d.z > 0 ? 1 : 0) - o.z) / d.z : Infinity;
    let fx = 0,
      fy = 0,
      fz = 0;
    for (let guard = 0; guard < 400 && t <= stop; guard++) {
      if (j >= TALL && d.y >= 0) {
        break;
      }
      const next = Math.min(ti, tj, tk);
      if (i >= 0 && k >= 0 && i < N && k < N && j >= 0 && j < TALL) {
        const v = M.grid[cellAt(i, j, k)];
        if (v && filled(v)) {
          const id = v == STATIC ? -1 : v >= PUT ? -2 - cellAt(i, j, k) : v - 1; // below -1: a put block
          if (id < 0 || !M.slope[id]) {
            return {
              t,
              p: V(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t),
              n: fx || fy || fz ? V(fx, fy, fz) : V(-d.x, -d.y, -d.z),
              kind: 'block',
              b: id,
            };
          }
          const a = o.y + d.y * t - topOf(v, j, o.x + d.x * t, o.z + d.z * t),
            b = o.y + d.y * next - topOf(v, j, o.x + d.x * next, o.z + d.z * next);
          if (a <= 1e-5 || b < 0) {
            const s = a <= 1e-5 ? t : t + (a / (a - b)) * (next - t);
            if (s <= stop) {
              return {
                t: s,
                p: V(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s),
                n: a <= 1e-5 && (fx || fy || fz) ? V(fx, fy, fz) : V(-M.SX[id], 1, -M.SZ[id]).normalize(),
                kind: 'block',
                b: id,
              };
            }
          }
        }
      }
      t = next;
      fx = fy = fz = 0;
      if (ti <= tj && ti <= tk) {
        i += si;
        ti += di;
        fx = -si;
      } else if (tj <= tk) {
        j += sj;
        tj += dj;
        fy = -sj;
      } else {
        k += sk;
        tk += dk;
        fz = -sk;
      }
    }
  }
  if (!kind) {
    return null;
  }
  return {
    t: end,
    p: V(o.x + d.x * end, o.y + d.y * end, o.z + d.z * end),
    n: V(nx, ny, nz),
    kind,
    b: -1,
    ...(post?.prop != null && { post, o: o.clone() }),
  };
}

// ------------------------------------------------------------------ floor and sky moods

// top of the sky, horizon, sun, and how strong the sun is
const tint = (l) => l.map((c, i) => (i < 3 ? new THREE.Color(c) : c));
const MOODS = {
  lava: tint(['#4a1550', '#ff8a5c', '#ffb070', 2.3]),
  nuke: tint(['#5b1f6e', '#ff9a4d', '#ffc080', 2.6]),
  moon: tint(['#3a2a8c', '#9fd8ff', '#e8f0ff', 2.7]),
  ice: tint(['#2f7fd0', '#dff4ff', '#f2fbff', 3]),
};
const DAY = ['#1596d6', '#ffd9b0', '#fff0d0', 3],
  HEMI = ['#dff3ff', '#c98a6a', 1.35];
let mood = 'day',
  floor = null,
  lavaY = -0.3,
  icy = false,
  warn = 0;
function setFloor(k) {
  floor = k == 'lava' ? 'lava' : null;
  world.floor = floor;
  warn = 0;
  if (floor) {
    lavaY = -0.3;
    G.audio?.play?.('flame', { own: true, vol: 0.8, pitch: 0.5 });
  }
}
function stepMood(raw) {
  const k = mood != 'day' ? mood : floor == 'lava' || warn > 0 ? 'lava' : icy ? 'ice' : 'day',
    T = MOODS[k] || (k == 'day' && world.wx) || M.day,
    a = 1 - Math.exp(-raw * (warn > 0 ? 0.6 : 2));
  if (warn > 0) {
    warn -= raw;
  }
  U.top.value.lerp(T[0], a);
  U.low.value.lerp(T[1], a);
  env.sun.color.lerp(T[2], a);
  env.sun.intensity = lerp(env.sun.intensity, T[3], a);
  G.scene.fog?.color.copy(U.low.value);
  U.ice.value = lerp(U.ice.value, icy ? 1 : 0, a);
  if (!icy && U.ice.value < 0.01) {
    U.ice.value = 0;
  }
  U.hot.value = lerp(U.hot.value, floor == 'lava' ? 1 : 0, a);
  lavaY = floor == 'lava' ? Math.min(0.25, lavaY + raw * 0.4) : Math.max(-0.3, lavaY - raw * 0.4);
  env.lava.visible = lavaY > 0;
  env.lava.position.y = lavaY + (lavaY >= 0.25 ? Math.sin(TIME.value * 1.3) * 0.03 : 0);
  env.sea.visible = M.sea !== null && !M.deep && !(M.sea > 0 && lavaY > 0.2);
  if (M.sea > 0) {
    env.sea.position.y = M.sea + Math.sin(TIME.value * 0.9) * 0.06;
  }
  world.lavaY = lavaY;
}

// ------------------------------------------------------------------ module

// the light the map was made with
function day() {
  const s = M.day,
    h = M.hemi || HEMI;
  U.top.value.copy(s[0]);
  U.low.value.copy(s[1]);
  env.sun.color.copy(s[2]);
  env.sun.intensity = s[3];
  env.hemi.color.set(h[0]);
  env.hemi.groundColor.set(h[1]);
  env.hemi.intensity = h[2];
}
const SKY = { top: U.top, low: U.low };
const world = {
  put,
  unput,
  cellOf,
  cellPos,
  isPut: (c) => !!M?.put?.has(c),
  collide,
  ray,
  solid,
  blast,
  chip,
  state,
  setState,
  flatten,
  keepFree,
  setFloor,
  rebuild,
  day,
  // sky, sun and the sky light, for Horror
  get env() {
    return env;
  },
  // Asked from the sky, deep water counts as floor: what falls down there floats
  ground: (x, z, y) => {
    const g = floorAt(x, z, y);
    return M?.deep && !(y < 90) ? Math.max(g, M.deep - 0.35) : g;
  },
  // the floor, or the surface of deep water when y is above it
  float: (x, z, y = 99) => {
    const g = floorAt(x, z, y);
    return M?.deep && y > M.deep - 1 ? Math.max(g, M.deep - 0.35) : g;
  },
  // the inflatable under these feet (js/world/soft.js)
  soft: (p) => under(M, p),
  // what bites there, or nothing. With a time (G.time, the same on every page) traps count only while they are out. Lava from the chaos event is another thing
  hazard: (x, y, z, t) => M?.hazard?.(x, y, z, t) || '',
  ice(on) {
    icy = !!on;
  },
  mood(k) {
    mood = MOODS[k] ? k : 'day';
  },
  // draw the city's shadows again, at another size when one is given
  shadows(n) {
    const s = env.sun.shadow;
    if (n && n != s.mapSize.x) {
      s.mapSize.set(n, n);
      s.map?.dispose();
      s.map = null;
    }
    shadowDirty = true;
    shadowT = 9;
  },
  // is there room for a body at this place
  // something solid that nothing breaks
  hard: (x, y, z) => {
    const id = M ? blockAt(M, x, y, z) : -1;
    return id < 0 || id >= M.n ? solid(x, y, z) : !!M.builds[M.B[id]].hard;
  },
  free: (p, r = 0.62, h = 2.9) =>
    !!M && Math.abs(p.x) <= M.bx - r + 0.005 && Math.abs(p.z) <= M.bz - r + 0.005 && fits(p.x, p.y, p.z, r, h),
  // ice under this place: the chaos event, or the map's own
  slick: (p) => icy || !!M?.slick?.(p.x, p.y, p.z) || !!under(M, p)?.flow,
  wx: null, // the sky of the weather, see js/weather.js
  floor: null,
  lavaY: -0.3,
  bounds: { x: HALF, z: HALF },
  spawns: [],
  crates: [],
  spots: {},
  pads: [],
  get map() {
    return M;
  },
};
let no = 0;
// out of memory with the old map. Shapes that came from the files are shared and stay
function free(m) {
  m.root.removeFromParent();
  const shared = new Set(G.assets ? [...Object.values(G.assets.geo), ...Object.values(G.assets.ink)] : []);
  m.root.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose();
    }
    if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.thing) {
      o.geometry.dispose();
    }
    if (m.own?.includes(o.material)) {
      o.material.dispose();
    }
  });
}
function make(id, part) {
  const def = G.maps.get(id) || G.maps.get('city'),
    m = (def[part] || def.match)();
  m.no = ++no;
  m.id = id;
  m.part = part;
  finish(m, m.plans);
  m.after?.(m);
  weld(m, mats.ink);
  addSigns(m);
  m.plans = null;
  m.day = tint(m.sky || DAY);
  return m;
}
// Small and Medium pull the border in. What lies outside stays as scenery, and nobody starts or finds anything there
const SIZES = { s: 0.56, m: 0.78 },
  KEPT = ['bx', 'bz', 'spawns', 'crates', 'spots', 'props', 'lairs', 'things', 'pads', 'hides', 'lanes'];
// the border goes where it cuts the fewest blocks, at most 4 m from where it would be
function clearLine(want, across, cell) {
  let best = want,
    least = Infinity;
  for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const at = want + step;
    let cut = 0;
    for (const side of [-at, at]) {
      for (let u = -across; u < across; u++) {
        for (let y = 0; y < 6; y++) {
          if (cell(side - 1, y, u) && cell(side, y, u)) {
            cut++;
          }
        }
      }
    }
    if (cut < least) {
      least = cut;
      best = at;
    }
  }
  return best;
}
// the nearest flat place inside the border with room for each of these vehicles
function moveIn(m, list, inside) {
  const out = {},
    taken = Object.entries(m.spots)
      .filter(([n, q]) => /^(buggy|tank|chopper)\d*$/.test(n) && inside(q))
      .map((e) => e[1]);
  for (const [n, q] of list) {
    let best = null,
      near = Infinity;
    for (let x = 4 - m.bx; x <= m.bx - 4; x += 2) {
      for (let z = 4 - m.bz; z <= m.bz - 4; z += 2) {
        const d = Math.hypot(x - q.x, z - q.z);
        if (
          d >= near ||
          taken.some((o) => Math.hypot(o.x - x, o.z - z) < 6) ||
          m.props?.some((o) => Math.hypot(o.x - x, o.z - z) < 3) ||
          m.spawns.some((o) => Math.hypot(o.x - x, o.z - z) < 3)
        ) {
          continue;
        }
        const y = floorAt(x, z, q.y + 1.5);
        if (
          y < (m.deep || 0) ||
          m.hazard?.(x, y, z) ||
          !world.free(V(x, y + 0.02, z), 2.4, 3.8) ||
          [
            [2, 0],
            [-2, 0],
            [0, 2],
            [0, -2],
          ].some(([a, b]) => Math.abs(floorAt(x + a, z + b, y + 1) - y) > 0.6)
        ) {
          continue;
        }
        near = d;
        best = V(x, y, z);
      }
    }
    if (best) {
      best.yaw = q.yaw;
      out[n] = best;
      taken.push(best);
    }
  }
  return out;
}
function shrink(k) {
  // a map with a machine far out says how small it may get: minX, minZ
  const m = M,
    line = (full, least, across, cell) =>
      Math.min(full, Math.max(least, clearLine(Math.max(Math.min(24, full), Math.round(full * k)), across, cell)));
  const bx = line(m.bx, m.minX || 0, m.bz, (a, y, u) => gridAt(m, a, y, u)),
    bz = line(m.bz, m.minZ || 0, m.bx, (a, y, u) => gridAt(m, u, y, a));
  m.bx = bx;
  m.bz = bz;
  const inside = (p) => Math.abs(p.x) < m.bx - 1.5 && Math.abs(p.z) < m.bz - 1.5,
    near = (q) => (q.a && q.b ? inside(q.a) && inside(q.b) : inside(q.p || q));
  const starts = m.spawns,
    high = Math.max(...starts.map((p) => p.y)) + 0.5;
  for (const n of ['spawns', 'crates', 'props', 'lairs', 'things', 'pads', 'hides']) {
    if (m[n]) {
      m[n] = m[n].filter(near);
    }
  }
  // boats keep to rounds inside the border
  if (m.lanes) {
    m.lanes =
      m.shortLanes?.(bx, bz) ||
      m.lanes.map((l) => l.map(([x, z]) => [clamp(x, 5 - bx, bx - 5), clamp(z, 5 - bz, bz - 5)]));
  }
  // a car left outside the border moves in instead of going away
  const cars = moveIn(
    m,
    Object.entries(m.spots).filter(([n, q]) => /^(buggy|tank|chopper)\d*$/.test(n) && !inside(q)),
    inside,
  );
  m.spots = Object.fromEntries(
    Object.entries(m.spots)
      .map(([n, q]) => [n, Array.isArray(q) ? q.filter(near) : near(q) ? q : null])
      .filter((e) => e[1]),
  );
  Object.assign(m.spots, cars);
  // open places under the sky, the same on every page
  const open = [];
  for (let x = 2.5 - m.bx; x < m.bx - 2; x += 2) {
    for (let z = 2.5 - m.bz; z < m.bz - 2; z += 2) {
      const y = floorAt(x, z, m.roof ? high : 90),
        p = V(x, y + 0.02, z);
      if (
        y <= high &&
        y >= (m.deep || 0) &&
        !m.hazard?.(x, y, z) &&
        world.free(p, 1.2, 3) &&
        [
          [1.5, 0],
          [-1.5, 0],
          [0, 1.5],
          [0, -1.5],
        ].every(([a, b]) => Math.abs(floorAt(x + a, z + b, y + 1) - y) < 0.6)
      ) {
        open.push(p);
      }
    }
  }
  const more = (l, n) => {
    l = l.slice();
    while (l.length < n && open.length) {
      let best = null,
        far = 3;
      for (const p of open) {
        const d = Math.min(99 - Math.hypot(p.x, p.z), ...l.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
        if (d > far) {
          far = d;
          best = p;
        }
      }
      if (!best) {
        break;
      }
      l.push(best.clone());
    }
    return l;
  };
  m.spawns = more(m.spawns, 10);
  if (!m.spawns.length) {
    m.spawns = [starts[0]];
  }
  m.crates = more(m.crates, 6);
}
function use(id, part, size) {
  if (!M || M.id != id || M.part != part) {
    if (M) {
      free(M);
    }
    M = null;
    M = make(id, part);
    drawSigns(M);
    day();
  }
  if (M.full) {
    Object.assign(M, M.full);
  } else {
    M.full = Object.fromEntries(KEPT.map((k) => [k, M[k]]));
  }
  env.root.add(M.root);
  M.open = null;
  restore(M);
  G.air = M.air || 1;
  const e = M.land || [M.bx + 5, M.bz + 5],
    high = M.roof ? M.roof + 3.4 : 40,
    far = M.bx > 64 ? 64 : Math.max(50, M.bx * 1.25, M.bz * 1.25),
    c = env.sun.shadow.camera;
  U.land.value.set(e[0], e[1], 12, 0);
  if (c.right != far) {
    Object.assign(c, { left: -far, right: far, top: far, bottom: -far });
    c.updateProjectionMatrix();
  }
  env.lava.scale.set(Math.max(e[0], M.bx + 4) * 2 - 1, Math.max(e[1], M.bz + 4) * 2 - 1, 1);
  env.sea.position.y = M.sea || -0.78;
  env.clouds.visible = !M.stars && !M.night;
  water.use(M);
  if (SIZES[size]) {
    shrink(SIZES[size]);
  }
  for (const k of ['spawns', 'crates', 'spots', 'pads']) {
    world[k] = M[k];
  }
  world.bounds.x = M.bx;
  world.bounds.z = M.bz;
  env.fence.material.uniforms.all.value = SIZES[size] ? 1 : 0;
  env.fence.scale.set(M.bx * 2 + 0.3, high, M.bz * 2 + 0.3);
  env.fence.position.y = high / 2;
  env.rings.count = Math.min(16, M.pads.length);
  props.use(M);
  M.cut = false;
  aim(0, 0);
  flush(M);
  shadowDirty = true;
  shadowT = 9;
}
export function init() {
  makeMaterials();
  mats.sign.map = signTexture();
  makeEnv();
  G.world = world;
  props.init();
  G.on('rebuild', onRebuild);
  G.on('brk', onBreak);
  G.on('hurt', bite);
  G.on('chaos', (d) => {
    if (d.k == 'lava') {
      warn = 6;
    }
  });
  reset(G, 'menu');
}
export function reset(_, mode) {
  use(
    mode == 'practice' ? 'yard' : mode == 'menu' ? G.maps.behind() : G.mapId,
    mode == 'practice' || mode == 'duel' || mode == 'zombie' ? mode : 'match',
    mode == 'match' || mode == 'horror' ? G.mapSize : 'l',
  );
  noBite();
  floor = null;
  world.floor = null;
  icy = false;
  mood = 'day';
  warn = 0;
  lavaY = -0.3;
  now = 0;
  popSound = 0;
  checkT = 0;
  epoch = 0;
  const cam = G.cam;
  cam.fov = mode == 'menu' ? 46 : G.save.data.set.fov || 85;
  cam.updateProjectionMatrix();
}
function shadowsUnder() {
  let n = 0;
  const put = (p, r) => {
    if (n >= 32 || !p) {
      return;
    }
    const y = floorAt(p.x, p.z, p.y + 0.3),
      k = clamp(1 - (p.y - y) / 26, 0.25, 1);
    if (M.stars && y <= 0) {
      return;
    }
    tmpM.compose(tmpP.set(p.x, y + 0.09 + n * 0.0012, p.z), tmpQ.identity(), tmpS.setScalar(r * k));
    env.blobs.setMatrixAt(n++, tmpM);
  };
  for (const p of G.players.values()) {
    if (p.alive) {
      put(p.p, 0.95 * p.scale);
    }
  }
  const L = G.vehicles?.list;
  if (L) {
    for (const v of L) {
      if (!v.dead) {
        put(v.p, 2);
      }
    }
  }
  env.blobs.count = n;
  if (n) {
    env.blobs.instanceMatrix.needsUpdate = true;
  }
}
// a map too wide for one shadow picture: the sun goes along, and what the fog hides is not drawn
function around(m, c) {
  const at = env.sun.target.position,
    x = Math.round(c.x / 20) * 20,
    z = Math.round(c.z / 20) * 20;
  if (at.x == x && at.z == z && m.cut) {
    return;
  }
  m.cut = true;
  aim(x, z);
  for (const q of m.builds) {
    q.mesh.visible =
      Math.hypot(Math.max(q.box.min.x - c.x, 0, c.x - q.box.max.x), Math.max(q.box.min.z - c.z, 0, c.z - q.box.max.z)) <
      (m.sight || 90) + 15;
  }
  shadowDirty = true;
  shadowT = 9;
}
function aim(x, z) {
  env.sun.target.position.set(x, 0, z);
  env.sun.position.set(x + 40, 70, z + 35);
  env.sun.target.updateMatrixWorld();
  env.sun.updateMatrixWorld();
}
export function update(_, dt) {
  const m = M,
    raw = G.raw || dt,
    t = TIME.value,
    cam = G.cam;
  if (!m) {
    return;
  }
  now += dt;
  if (dt > 0) {
    if (m.flat) {
      stepFlatten(m, dt);
    }
    for (const q of m.builds) {
      if (q.stop) {
        pause(m, q);
      }
      if (q.grow) {
        stepGrow(m, q, dt);
      }
    }
    if (m.pops.length) {
      stepPops(m, dt);
    }
    if ((checkT += dt) > 0.5) {
      checkT = 0;
      if (G.isHost && !m.flat) {
        for (const q of m.builds) {
          if ((q.lost > q.due || (q.burnt && !q.grow)) && !q.hard && now - q.hitAt > q.wait) {
            q.hitAt = now;
            G.send('rebuild', { b: q.i, s: (Math.random() * 1e9) | 0 });
          }
        }
      }
    }
  }
  if (m.rip?.length) {
    stepRipple(m, raw);
  }
  flush(m);
  if (m.bx > 64 && G.mode != 'menu') {
    around(m, cam.position);
  }
  if (shadowDirty && (shadowT += raw) > (G.low ? 0.6 : 0.2)) {
    bake();
  }
  stepMood(raw);
  water.tick(env.sky.material.uniforms, SKY, dt);
  tickSoft(m, raw);
  props.tick(dt);
  for (const s of m.signs) {
    if (s.obj) {
      const a = s.obj.scale.x,
        b = lerp(a, s.want ? 1 : 0, 1 - Math.exp(-raw * 9));
      s.obj.scale.setScalar(Math.max(b, 0.001));
      s.obj.visible = b > 0.02;
      if (!s.still) {
        s.obj.rotation.y = t * 0.5;
      }
    }
  }
  m.tick?.(t, raw, now);
  tickBite(dt);
  if (m.ball) {
    m.ball.rotation.set(Math.sin(t * 0.8) * 0.09, 0, Math.cos(t * 0.63) * 0.14);
  }
  for (let i = 0, n = Math.min(env.rings.count, m.pads.length); i < n; i++) {
    const p = m.pads[i],
      k = (t * 0.8 + i * 0.37) % 1,
      s = p.r > 0 ? 1.35 * (1 - k * 0.75) : 0.001;
    env.rings.setMatrixAt(
      i,
      tmpM.compose(tmpP.set(p.p.x, p.p.y + 0.45 + k * 2.2, p.p.z), tmpQ.identity(), tmpS.set(s, 1, s)),
    );
  }
  env.rings.instanceMatrix.needsUpdate = true;
  shadowsUnder();
  if (G.mode == 'menu') {
    menuA += raw * 0.045;
    const r = M.bx * 1.83;
    cam.position.set(Math.sin(menuA) * r, r / 2 + Math.sin(menuA * 1.7) * 5, Math.cos(menuA) * r);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 9, 0);
  }
  const c = cam.position;
  env.clouds.rotation.y = t * 0.004;
  env.fence.visible =
    G.mode != 'menu' &&
    (env.fence.material.uniforms.all.value > 0 ||
      Math.abs(c.x) > m.bx - 5.5 ||
      Math.abs(c.z) > m.bz - 5.5 ||
      c.y > (m.roof || 99) - 3);
  env.fence.material.uniforms.eye.value.copy(c);
}
