import * as THREE from 'three';
import { G, V, clamp, lerp, rr, rng } from './core.js';
import { TIME } from './toon.js';
import { duel } from './world/duel.js';

// The city and the training yard. Every block is a 1 m voxel in a flat grid, so collision, rays and
// destruction all read the same numbers and every client gets the same result from the same seed.
const N = 72, HALF = 36, TALL = 44, CELLS = N * N * TALL;
const STATIC = 65535;              // grid value of a cell that is solid and never breaks
const STEP = 1.02;                 // ledges up to this height are walked up
const SKIN = .001;
const WAIT = 12, WAIT_NUKE = 20, REGROW = 4, POP = .28;
const INK = '#1c1230', YEL = '#ffcb1f', CREAM = '#fff6e6', PINK = '#ee2f78', CYAN = '#4be1ff';
const HP = 30, HP_GLASS = 10;

const cellAt = (i, j, k) => i + N * (k + N * j);
const col = new THREE.Color(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
const tmpS = V(), tmpP = V(), tmpE = new THREE.Euler();

let M = null;                      // the map in use
const maps = {};                   // built on first use: city, yard, duel
let env = null;                    // sky, sea, sun, overlays shared by both maps
let now = 0, shadowDirty = true, shadowT = 0, checkT = 0, popSound = 0, menuA = .6;

// one number in 0..1 from a seed and a block id, the same as rng(seed mixed with id)()
function hash(seed, id) {
  let s = (Math.imul(seed | 0, 0x9E3779B1) ^ Math.imul(id + 1, 0x85EBCA6B)) + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ planning blocks

// A Plan collects the blocks of one building before they become typed arrays and one InstancedMesh.
class Plan {
  constructor(name, o = {}) { this.name = name; this.o = o; this.cells = new Map(); }
  set(x, y, z, c, o = {}) {
    if (x < -HALF || x >= HALF || z < -HALF || z >= HALF || y < 0 || y >= TALL) return;
    this.cells.set(x + ',' + y + ',' + z, { x, y, z, c, glass: 0, a: 1, bx: 0, bz: 0, ...o });
  }
  del(x, y, z) { this.cells.delete(x + ',' + y + ',' + z); }
  fill(x, y, z, w, h, d, c, o) {
    for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
      this.set(x + i, y + j, z + k, typeof c == 'function' ? c(i, j, k) : c, o);
    }
  }
  // a smooth ramp going up towards dir ('e','w','s','n'), one block up for every `run` blocks
  ramp(x, z, len, wide, dir, run, c) {
    const alongX = dir == 'e' || dir == 'w', up = dir == 'e' || dir == 's';
    for (let i = 0; i < len; i++) for (let q = 0; q < wide; q++) {
      const at = up ? i : len - 1 - i, h0 = i / run, y = Math.floor(h0 + 1e-6), slope = 1 / run;
      const a = h0 - y + slope / 2, b = up ? slope : -slope;
      const px = x + (alongX ? at : q), pz = z + (alongX ? q : at);
      for (let j = 0; j < y; j++) this.set(px, j, pz, c(i, q));
      this.set(px, y, pz, c(i, q), { a, bx: alongX ? b : 0, bz: alongX ? 0 : b });
    }
  }
}

// A building with walls, windows, a floor every 5 blocks, stairs to every floor and a parapet on the roof.
// Openings: [side, offset, width, floor]. flip puts the first stairs at the south wall.
function building(name, x0, z0, w, d, h, paint, glass, o = {}) {
  const p = new Plan(name, { x0, z0, w, d, h });
  const open = new Set();
  for (const [side, off, wide, fl = 0] of o.open || []) {
    for (let i = 0; i < wide; i++) for (let y = 0; y < (fl ? 3 : 4); y++) {
      const x = side == 'w' ? 0 : side == 'e' ? w - 1 : off + i, z = side == 'n' ? 0 : side == 's' ? d - 1 : off + i;
      open.add(x + ',' + (fl * 5 + y) + ',' + z);
    }
  }
  for (let y = 0; y <= h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const ex = x == 0 || x == w - 1, ez = z == 0 || z == d - 1, edge = ex || ez, corner = ex && ez;
    const slab = y % 5 == 4 && y < h;
    if (!edge && !slab) continue;
    if (open.has(x + ',' + y + ',' + z)) continue;
    const c = ex ? z : x, n = ex ? d : w;
    if (o.frame && edge && !slab && !corner && c % 3) { if (y > 4 || y % 5) continue; }
    const isGlass = edge && !corner && y < h && (y % 5 == 1 || y % 5 == 2) && c % 3 && c < n - 1 && !o.frame;
    const band = edge && (slab || y == 0 || y == h);
    p.set(x0 + x, y, z0 + z, !edge ? (o.floor || '#b9aec2') : isGlass ? glass : band ? (o.band || CREAM) : paint, { glass: isGlass ? 1 : 0 });
  }
  for (let f = 0; f < h / 5; f++) {
    const south = (f % 2 == 1) != !!o.flip, up = f % 2 == 0, base = f * 5;
    for (let i = 0; i < 5; i++) for (const r of [1, 2]) {
      const ix = up ? 2 + i : w - 3 - i, iz = south ? d - 1 - r : r;
      for (let j = Math.max(0, i - 1); j < i; j++) p.set(x0 + ix, base + j, z0 + iz, '#8d7f99');
      p.del(x0 + ix, base + 4, z0 + iz);
      p.set(x0 + ix, base + i, z0 + iz, i % 2 ? '#ffd968' : YEL, { a: .5, bx: up ? 1 : -1 });
    }
  }
  return p;
}

// ------------------------------------------------------------------ static scenery

// merges simple shapes into one vertex coloured mesh, plus one inverted hull for the ink outline
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.q = []; this.k = []; }
  add(g, color, m, ink = 0) {
    const P = g.attributes.position, Q = g.attributes.normal, base = this.p.length / 3, kb = this.q.length / 3;
    const nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(color), a = V(), b = V(), sm = new Map(), pts = [];
    for (let v = 0; v < P.count; v++) {
      a.fromBufferAttribute(P, v).applyMatrix4(m); b.fromBufferAttribute(Q, v).applyMatrix3(nm).normalize();
      this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.c.push(c.r, c.g, c.b);
      if (ink) {
        const key = a.toArray().map(t => t.toFixed(3)).join();
        if (!sm.has(key)) sm.set(key, V());
        const s = sm.get(key), same = s._l || (s._l = []);
        if (!same.some(o => o.dot(b) > .99)) { same.push(b.clone()); s.add(b); }
        pts.push([a.clone(), key]);
      }
    }
    const ix = g.index ? g.index.array : [...Array(P.count).keys()];
    for (const v of ix) this.i.push(base + v);
    if (ink) {
      for (const [q, key] of pts) { const s = sm.get(key); q.addScaledVector(tmpP.copy(s).clampLength(0, 1.7), ink); this.q.push(q.x, q.y, q.z); }
      for (const v of ix) this.k.push(kb + v);
    }
    g.dispose();
    return this;
  }
  at(x, y, z, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(tmpE.set(rx, ry, rz)), V(1, 1, 1)); }
  box(c, w, h, d, x, y, z, ink = .05, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, this.at(x, y, z, 0, ry), ink); }
  cyl(c, top, bot, h, x, y, z, ink = .05, seg = 20) { return this.add(new THREE.CylinderGeometry(top, bot, h, seg), c, this.at(x, y, z), ink); }
  mesh(mat, cast) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const o = new THREE.Mesh(g, mat);
    o.castShadow = !!cast; o.receiveShadow = true;
    if (this.k.length) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(this.q, 3)); q.setIndex(this.k);
      o.add(new THREE.Mesh(q, mats.ink));
    }
    return o;
  }
}

function palm(b, map, x, z, h, lean = 0) {
  const tx = Math.sin(lean) * .5, tz = Math.cos(lean) * .5;
  for (let i = 0; i < 4; i++) {
    const t = (i + .5) / 4;
    b.cyl(i % 2 ? '#a8663c' : '#8f5230', .24 - t * .06, .29 - t * .06, h / 4 + .02, x + tx * t * t, h * t, z + tz * t * t, .05, 8);
  }
  const cx = x + tx, cz = z + tz;
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + lean, p = [], ix = [];
    for (let j = 0; j < 6; j++) {
      const t = j / 5, r = t * 3, y = Math.sin(t * 2.2) * .7 - t * t * 1.3, w = .5 * Math.sin(Math.PI * (t * .85 + .12));
      for (const e of [-1, 0, 1]) p.push(Math.cos(a) * r - Math.sin(a) * w * e, y - (e ? .16 : 0), Math.sin(a) * r + Math.cos(a) * w * e);
      if (j) for (const q of [0, 1]) { const k = (j - 1) * 3 + q; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    b.add(g, i % 2 ? '#20a878' : '#178a62', b.at(cx, h, cz));
  }
  for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(.24, 8, 6), YEL, b.at(cx + Math.cos(i * 2.1) * .36, h - .25, cz + Math.sin(i * 2.1) * .36), .04);
  map.posts.push({ x: x + tx * .3, z: z + tz * .3, r: .3, h });
}

function umbrella(b, map, x, z, c) {
  b.cyl(CREAM, .07, .07, 3.6, x, 1.8, z, .03, 8);
  for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(2, .8, 2, 1, true, i / 8 * 6.283, .7854), i % 2 ? c : CREAM, b.at(x, 3.7, z));
  b.add(new THREE.SphereGeometry(.14, 8, 6), c, b.at(x, 4.15, z), .03);
  b.box(c, 1.1, .16, 2.4, x + 1.7, .28, z, .04); b.box(c, 1.1, .9, .16, x + 1.7, .7, z - 1.15, .04);
  map.posts.push({ x, z, r: .1, h: 3.4 });
}

function pad(b, map, x, y, z, up = 27) {
  b.cyl(INK, 1.7, 1.95, .34, x, y + .17, z, 0, 28);
  b.cyl('#8df0ff', 1.38, 1.38, .06, x, y + .36, z, 0, 28);
  b.cyl(CYAN, .8, .8, .05, x, y + .385, z, 0, 24);
  map.pads.push({ p: V(x, y, z), r: 1.7, up });
}

// rounded rectangle outline, size hx,hz
function rim(hx, hz, R, seg = 8) {
  const o = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= seg; i++) {
    const a = (a0 + i / seg) * Math.PI / 2;
    o.push([sx * (hx - R) + Math.cos(a) * R, sz * (hz - R) + Math.sin(a) * R]);
  }
  return o;
}
// flat land, then a beach that runs into the sea
function land(b, hx, hz) {
  const R = 12, rings = [[0, 0, '#f2dcc0'], [3, -.55, '#f7e3c4'], [4.6, -1, '#e3bd92'], [9, -2.4, '#d9ae82']];
  const pts = rings.map(r => rim(hx + r[0], hz + r[0], R + r[0])), n = pts[0].length, c = new THREE.Color();
  const tri = (a, e, f, color) => {
    const s = b.p.length / 3, u = V().subVectors(e, a), w = V().subVectors(f, a).cross(u).negate().normalize(); c.set(color);
    for (const q of [a, e, f]) { b.p.push(q.x, q.y, q.z); b.n.push(w.x, w.y, w.z); b.c.push(c.r, c.g, c.b); }
    b.i.push(s, s + 1, s + 2);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = (r, t) => V(pts[r][t][0], rings[r][1], pts[r][t][1]);
    tri(V(0, 0, 0), q(0, j), q(0, i), rings[0][2]);
    for (let r = 1; r < rings.length; r++) { tri(q(r - 1, i), q(r - 1, j), q(r, j), rings[r][2]); tri(q(r - 1, i), q(r, j), q(r, i), rings[r][2]); }
  }
}

// ------------------------------------------------------------------ materials

const mats = {}, U = { ice: { value: 0 }, land: { value: new THREE.Vector4(41, 41, 12, 0) }, hot: { value: 0 }, top: { value: new THREE.Color('#1596d6') }, low: { value: new THREE.Color('#ffd9b0') } };
const cube = new THREE.BoxGeometry(1, 1, 1);

function makeMaterials() {
  mats.ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  mats.decor = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mats.ground = new THREE.MeshLambertMaterial({ vertexColors: true });
  mats.ground.onBeforeCompile = s => {
    s.uniforms.uIce = U.ice; s.uniforms.uT = TIME;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = 'varying vec3 vW;uniform float uIce,uT;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(uIce>0.){float a=sin(vW.x*.9+vW.z*.5)+sin(vW.z*.7-vW.x*.35);float k=step(1.25,a)*.6+step(.985,sin(vW.x*1.3+vW.z*1.3));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.25+vec3(.3,.6,.85),vec3(.95,1.,1.),min(1.,k)),uIce);}`);
  };
  // aS = height in the middle, slope x, slope z, and a bit for every side that is open to the air
  mats.block = new THREE.MeshLambertMaterial();
  mats.block.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aS;varying vec3 vL,vF;varying float vK;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal;if(normal.y>.5)objectNormal=normalize(vec3(-aS.y,1.,-aS.z));')
      .replace('#include <begin_vertex>', 'vec3 transformed=position;if(position.y>0.)transformed.y=aS.x-.5+aS.y*position.x+aS.z*position.z;vL=position;vF=normal;vK=aS.w+.5;');
    s.fragmentShader = `varying vec3 vL,vF;varying float vK;
      float open_(float s,float a,float b){return s>0.?mod(floor(vK/a),2.):mod(floor(vK/b),2.);}
      float edge_(float q,float w){float f=fwidth(q)*.75+.002;return smoothstep(.5-w-f,.5-w+f,abs(q))*min(1.,w*2.2/f);}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 fn=abs(vF);float ink=0.,seam=0.;
      if(fn.x<.5){float e=edge_(vL.x,.055);ink=max(ink,e*open_(vL.x,1.,2.));seam=max(seam,edge_(vL.x,.012));}
      if(fn.y<.5){float e=edge_(vL.y,.055);ink=max(ink,e*open_(vL.y,4.,8.));seam=max(seam,edge_(vL.y,.012));}
      if(fn.z<.5){float e=edge_(vL.z,.055);ink=max(ink,e*open_(vL.z,16.,32.));seam=max(seam,edge_(vL.z,.012));}
      if(vK>63.5&&fn.y<.5){float g=vL.y+(fn.x>.5?vL.z:vL.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.28*(step(abs(g-.12),.1)+step(abs(g+.14),.045)));}
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*seam),vec3(.012,.006,.03),ink);`);
  };
  // shadows need the sloped tops too
  mats.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mats.depth.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aS;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;if(position.y>0.)transformed.y=aS.x-.5+aS.y*position.x+aS.z*position.z;');
  };
  mats.sign = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4 });
}

// ------------------------------------------------------------------ shared surroundings

function gradientSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { a: U.top, b: U.low },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p;}',
    fragmentShader: `uniform vec3 a,b;varying vec3 vD;void main(){float h=normalize(vD).y;
      gl_FragColor=vec4(mix(b,a,smoothstep(.0,.55,h)),1.);\n#include <colorspace_fragment>\n}`
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m);
  o.frustumCulled = false; o.renderOrder = -10;
  return o;
}
function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME, uL: U.land, low: U.low, hot: U.hot },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,hot;uniform vec4 uL;uniform vec3 low;varying vec3 vW;
      float box(vec2 p){vec2 q=abs(p)-uL.xy+uL.z;return length(max(q,0.))+min(max(q.x,q.y),0.)-uL.z;}
      void main(){vec2 p=vW.xz;float d=box(p);float wob=sin(p.x*.35+uT*.7)*.5+sin(p.y*.42-uT*.6)*.5;
      vec3 c=mix(vec3(.02,.42,.78),vec3(.03,.62,.86),step(d+wob*1.6,22.));c=mix(c,vec3(.1,.8,.92),step(d+wob,11.));
      float f=d-4.-.45*sin(uT*.9)-wob*.35;float foam=step(abs(f),.38)+step(abs(f-2.6-.4*sin(uT*.6)),.14);
      float gl=step(.978,sin(p.x*.21+sin(p.y*.13+uT*.3)*2.)*sin(p.y*.5+uT*.5))*step(14.,d);
      c=mix(c,vec3(.95,1.,1.),clamp(foam+gl*.6,0.,1.));c=mix(c,vec3(.9,.16,.03),hot*.55);
      c=mix(c,low,smoothstep(70.,300.,length(p)));
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(390, 48), m);
  o.rotation.x = -Math.PI / 2; o.position.y = -.78;
  return o;
}
function clouds() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d'), r = rng(11);
  for (let q = 0; q < 2; q++) {
    const L = [];
    for (let i = 0; i < 15; i++) { const t = i / 14 * 2 - 1, s = 30 + (1 - t * t) * 42 * (.6 + r() * .6); L.push([q * 512 + 256 + t * 180, 168 - (1 - t * t) * 48 * r(), s]); }
    for (const [dy, k, fill] of [[0, 1, '#d3e0f5'], [-9, .93, '#ffffff']]) { x.fillStyle = fill; for (const [a, b, s] of L) { x.beginPath(); x.arc(a, b + dy, s * k, 0, 7); x.fill(); } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const p = [], uv = [], ix = [], n = 13;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r() * .3, d = 250, y = 22 + r() * 85, w = 34 + r() * 26, h = w * .5, s = p.length / 3, o = i % 2 * .5;
    const tx = -Math.sin(a), tz = Math.cos(a), cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(cx + tx * w * u, y + h * 2 * v, cz + tz * w * u); uv.push(o + (u + 1) / 4, v); }
    ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = -5; m.frustumCulled = false;
  return m;
}
function lavaPlane() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME },
    vertexShader: 'varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;varying vec2 vW;
      vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      void main(){vec2 p=vW*.2+vec2(sin(uT*.25+vW.y*.08),cos(uT*.2+vW.x*.07))*.35;vec2 n=floor(p),f=fract(p);float a=8.,b=8.;vec2 id=n;
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=.5+.42*sin(uT*.55+6.283*h2(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}
      float e=b-a,r=h2(id).x;vec3 c=vec3(1.,.14,.015);c=mix(c,vec3(.72,.05,.02),step(.34+.05*sin(uT*2.+r*6.),e)*step(.45,r));
      c=mix(c,vec3(1.,.36,.02),step(e,.17));c=mix(c,vec3(1.,.78,.1),step(e,.075));
      float q=fract(uT*.35+r);c=mix(c,vec3(1.,.72,.1),step(abs(a-q*.34),.03)*step(r,.4)*step(q,.9));
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.rotation.x = -Math.PI / 2; o.visible = false;
  return o;
}
// the edge of the arena only shows itself when you get close
function fence() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: TIME, eye: { value: V() } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;uniform vec3 eye;varying vec3 vW;void main(){float d=distance(vW,eye);float s=fract((vW.x+vW.z+vW.y)*.55-uT*.5);
      float a=smoothstep(5.5,.8,d)*(.1+.5*step(s,.4));if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.3,.88,1.),vec3(1.),step(s,.08)),a);}`
  });
  const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
  o.visible = false; o.renderOrder = 4;
  return o;
}
function makeEnv() {
  env = { root: new THREE.Group() };
  env.sky = gradientSky(); env.sea = sea(); env.clouds = clouds(); env.lava = lavaPlane(); env.fence = fence();
  env.hemi = new THREE.HemisphereLight('#dff3ff', '#c98a6a', 1.35);
  const s = env.sun = new THREE.DirectionalLight('#fff0d0', 3);
  s.position.set(40, 70, 35); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
  Object.assign(s.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 170 });
  s.shadow.bias = -.0008; s.shadow.normalBias = .06;
  s.shadow.autoUpdate = false;       // baked by bake(), the city casts no moving shadows
  // soft round shadows under everyone who moves
  const disc = new THREE.CircleGeometry(1, 20); disc.rotateX(-Math.PI / 2);
  env.blobs = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 32);
  env.blobs.frustumCulled = false; env.blobs.count = 0;
  const ring = new THREE.RingGeometry(.84, 1, 28); ring.rotateX(-Math.PI / 2);
  env.rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: '#c8f8ff', side: THREE.DoubleSide }), 16);
  env.rings.frustumCulled = false;
  env.root.add(env.hemi, s, s.target);
  G.scene.add(env.root, env.sky, env.sea, env.clouds, env.lava, env.fence, env.blobs, env.rings);
  G.scene.fog = new THREE.Fog('#ffd9b0', 90, 330);
  env.tiny = new THREE.WebGLRenderTarget(1, 1);
  env.tinyCam = new THREE.PerspectiveCamera(1, 1, .01, .02); env.tinyCam.position.set(0, -500, 0);
}
// Draw the shadow map with only the city in it. Rendering the env group on its own keeps players out of it.
function bake() {
  const s = env.sun.shadow, gl = G.gl, old = gl.getRenderTarget();
  s.needsUpdate = true;
  gl.setRenderTarget(env.tiny); gl.render(env.root, env.tinyCam); gl.setRenderTarget(old);
  shadowDirty = false; shadowT = 0;
}

// ------------------------------------------------------------------ building a map

function newMap(kind, bx, bz, wait) {
  return { kind, bx, bz, wait, root: new THREE.Group(), grid: new Uint16Array(CELLS), builds: [], posts: [], pads: [], spawns: [], crates: [], spots: {}, labels: [], signs: [] };
}
function finish(map, plans) {
  let n = 0;
  for (const p of plans) n += p.cells.size;
  Object.assign(map, {
    n, X: new Int8Array(n), Y: new Uint8Array(n), Z: new Int8Array(n), B: new Uint8Array(n), on: new Uint8Array(n).fill(1), due: new Uint8Array(n), hp: new Uint8Array(n),
    A: new Float32Array(n).fill(1), SX: new Float32Array(n), SZ: new Float32Array(n), C: new Float32Array(n * 3), glass: new Uint8Array(n),
    sc: new Uint8Array(n), slope: new Uint8Array(n), doom: new Float32Array(n), seen: new Uint8Array(n), stack: new Int32Array(n), popT: new Float32Array(n), pops: [], flat: null
  });
  let id = 0;
  plans.forEach((p, b) => {
    // bottom row first and shuffled inside a row, which is also the order it grows back in
    const L = [...p.cells.values()].map(c => ({ ...c, k: hash(c.x * 73 + c.y * 31, c.z + 99) })).sort((a, c) => a.y - c.y || a.k - c.k || a.x - c.x || a.z - c.z);
    const s = id;
    for (const c of L) {
      map.X[id] = c.x; map.Y[id] = c.y; map.Z[id] = c.z; map.B[id] = b; map.A[id] = c.a; map.SX[id] = c.bx; map.SZ[id] = c.bz;
      map.slope[id] = c.a != 1 || c.bx || c.bz ? 1 : 0; map.glass[id] = c.glass; map.hp[id] = c.glass ? HP_GLASS : HP;
      col.set(c.c).offsetHSL(0, 0, (c.k - .5) * .036).toArray(map.C, id * 3);
      map.grid[cellAt(c.x + HALF, c.y, c.z + HALF)] = id + 1;
      id++;
    }
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, cube.attributes[k]);
    g.setIndex(cube.index);
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); g.setAttribute('aS', aS);
    const mesh = new THREE.InstancedMesh(g, mats.block, L.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3), 3);
    for (const a of [mesh.instanceMatrix, mesh.instanceColor, aS]) a.setUsage(THREE.DynamicDrawUsage);
    mesh.customDepthMaterial = mats.depth;
    mesh.castShadow = mesh.receiveShadow = true;
    const box = new THREE.Box3();
    for (const c of L) { box.expandByPoint(tmpP.set(c.x, c.y, c.z)); box.expandByPoint(tmpP.set(c.x + 1, c.y + 1, c.z + 1)); }
    mesh.boundingBox = box; mesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    map.root.add(mesh);
    const q = { name: p.name, i: b, s, e: id, mesh, aS, box, hard: !!p.o.hard, lost: 0, due: 0, burnt: 0, hitAt: -99, wait: map.wait, grow: null, lo: 1e9, hi: -1, ulo: 1e9, uhi: -1 };
    mesh.onBeforeRender = () => { q.ulo = 1e9; q.uhi = -1; };
    map.builds.push(q);
  });
  for (let i = 0; i < n; i++) writeBlock(map, i, 1);
  flush(map);
}
function openSides(m, id) {
  const i = m.X[id] + HALF, j = m.Y[id], k = m.Z[id] + HALF;
  const gone = (a, b, c) => { if (b < 0) return 0; if (a < 0 || c < 0 || a >= N || c >= N || b >= TALL) return 1; const v = m.grid[cellAt(a, b, c)]; return !v || (v != STATIC && !m.on[v - 1]) ? 1 : 0; };
  return gone(i + 1, j, k) + 2 * gone(i - 1, j, k) + 4 * gone(i, j + 1, k) + 8 * gone(i, j - 1, k) + 16 * gone(i, j, k + 1) + 32 * gone(i, j, k - 1) + 64 * m.glass[id];
}
function touch(q, id) { if (id < q.lo) q.lo = id; if (id > q.hi) q.hi = id; }
function writeSides(m, id) {
  const q = m.builds[m.B[id]], o = (id - q.s) * 4, a = q.aS.array;
  a[o] = m.A[id]; a[o + 1] = m.SX[id]; a[o + 2] = m.SZ[id]; a[o + 3] = openSides(m, id);
  touch(q, id);
}
function writeScale(m, id, s) {
  const q = m.builds[m.B[id]], o = (id - q.s) * 16, a = q.mesh.instanceMatrix.array;
  a[o] = a[o + 5] = a[o + 10] = s; a[o + 15] = 1;
  a[o + 12] = m.X[id] + .5; a[o + 13] = m.Y[id] + .5; a[o + 14] = m.Z[id] + .5;
  touch(q, id);
}
function writeColor(m, id) {
  const q = m.builds[m.B[id]], o = (id - q.s) * 3, a = q.mesh.instanceColor.array, k = m.sc[id], c = m.C;
  a[o] = k ? c[id * 3] * .25 + .04 : c[id * 3]; a[o + 1] = k ? c[id * 3 + 1] * .25 + .022 : c[id * 3 + 1]; a[o + 2] = k ? c[id * 3 + 2] * .25 + .06 : c[id * 3 + 2];
  touch(q, id);
}
function writeBlock(m, id, s) { writeScale(m, id, s); writeSides(m, id); writeColor(m, id); }
const NEAR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function neighbour(m, id, d) {
  const i = m.X[id] + HALF + d[0], j = m.Y[id] + d[1], k = m.Z[id] + HALF + d[2];
  if (i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= TALL) return -1;
  const v = m.grid[cellAt(i, j, k)];
  return !v || v == STATIC ? -1 : v - 1;
}
function refreshAround(m, id) { for (const d of NEAR) { const o = neighbour(m, id, d); if (o >= 0) writeSides(m, o); } }
// hand only the changed part of each buffer to the GPU
function flush(m) {
  let any = false;
  for (const q of m.builds) {
    if (q.hi < 0) continue;
    any = true; q.ulo = Math.min(q.ulo, q.lo); q.uhi = Math.max(q.uhi, q.hi); q.lo = 1e9; q.hi = -1;
    const n = q.uhi - q.ulo + 1, o = q.ulo - q.s;
    for (const a of [q.mesh.instanceMatrix, q.mesh.instanceColor, q.aS]) {
      a.updateRanges.length = 0; a.addUpdateRange(o * a.itemSize, n * a.itemSize); a.needsUpdate = true;
    }
  }
  if (any) { shadowDirty = true; checkSigns(m); }
}

// ------------------------------------------------------------------ signs

const LABELS = ['ARCADE', 'HOTEL', 'BANK', 'GARAGE', '10', '20', '30', '40', '50', 'CLIMB', 'BREAK', 'DRIVE', 'RANGE'];
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const draw = () => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 1024); x.textAlign = 'center'; x.textBaseline = 'middle';
    LABELS.forEach((s, i) => {
      const ox = i % 2 * 512, oy = (i >> 1) * 128, num = +s > 0;
      x.font = (num ? 118 : 82) + 'px Bungee, Impact, sans-serif';
      if (!num) { x.fillStyle = INK; x.beginPath(); x.roundRect(ox + 6, oy + 6, 500, 116, 26); x.fill(); }
      x.fillStyle = num ? CREAM : [PINK, '#7deaff', YEL, '#ff9a3c'][i] || YEL;
      if (num) { x.lineWidth = 16; x.lineJoin = 'round'; x.strokeStyle = INK; x.strokeText(s, ox + 256, oy + 70); }
      x.fillText(s, ox + 256, oy + 70, 450);
    });
    t.needsUpdate = true;
  };
  draw(); document.fonts?.load?.('80px Bungee').then(draw, () => { });
  return t;
}
// one mesh for all signs. A sign on a wall goes away when the wall behind it does.
function addSigns(map) {
  const L = map.labels, p = new Float32Array(L.length * 12), uv = [], ix = [];
  L.forEach((s, i) => {
    const k = LABELS.indexOf(s.t), u = k % 2 * .5, v = 1 - (k >> 1) / 8, w = s.w / 2, h = s.w / 8, c = Math.cos(s.ry || 0), q = Math.sin(s.ry || 0);
    [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([a, b], j) => p.set(s.flat ? [s.x + a, s.y, s.z - b] : [s.x + c * a, s.y + b, s.z - q * a], i * 12 + j * 3));
    uv.push(u, v - .125, u + .5, v - .125, u + .5, v, u, v); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    const hold = [];
    if (!s.flat) for (const a of [-w * .7, 0, w * .7]) { const id = blockAt(map, s.x + c * a - q * .5, s.y, s.z - q * a - c * .5); if (id >= 0) hold.push(id); }
    map.signs.push({ hold, on: true, o: i * 12, keep: p.slice(i * 12, i * 12 + 12) });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  map.signMesh = new THREE.Mesh(g, mats.sign); map.signMesh.frustumCulled = false;
  map.root.add(map.signMesh);
}
function checkSigns(m) {
  for (const s of m.signs) {
    if (!s.hold.length) continue;
    let ok = true;
    for (const id of s.hold) if (!m.on[id]) { ok = false; break; }
    if (ok == s.on) continue;
    s.on = ok;
    if (s.obj) { s.want = ok; continue; }
    const a = m.signMesh.geometry.attributes.position;
    for (let i = 0; i < 12; i++) a.array[s.o + i] = ok ? s.keep[i] : 0;
    a.needsUpdate = true;
  }
}
const blockAt = (m, x, y, z) => { const i = Math.floor(x) + HALF, j = Math.floor(y), k = Math.floor(z) + HALF; if (i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= TALL) return -1; const v = m.grid[cellAt(i, j, k)]; return v && v != STATIC ? v - 1 : -1; };
const fix = (m, x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) m.grid[cellAt(x + i + HALF, y + j, z + k + HALF)] = STATIC; };
const spot = (x, y, z, yaw) => { const v = V(x, y, z); v.yaw = yaw ?? Math.atan2(x, z); return v; };

// ------------------------------------------------------------------ the city

function planter(s, x, z, w, d) {
  s.fill(x, 0, z, w, 1, d, CREAM);
  s.fill(x, 1, z, w, 1, d, (i, j, k) => (i * 3 + k * 5) % 4 == 1 ? '#ff6fa8' : (i + k) % 2 ? '#2fb56b' : '#35c46a');
}
function crateStack(s, x, z) {
  const c = (i, j, k) => (i + j + k) % 2 ? '#d99a52' : '#c6823c';
  s.fill(x, 0, z, 2, 2, 2, c); s.fill(x + 2, 0, z, 1, 1, 2, c); s.set(x, 2, z, '#e3aa62');
}
function container(s, x, z, c, c2) { s.fill(x, 0, z, 3, 3, 6, (i, j, k) => k % 2 ? c : c2); }
const stripe = i => i % 2 ? INK : YEL;

function city() {
  const m = newMap('city', HALF, HALF, WAIT), P = [];
  const bank = building('bank', -5, -5, 10, 10, 25, '#ffb52e', '#3b2b66', { open: [['s', 3, 4], ['e', 3, 4], ['w', 3, 4], ['e', 4, 2, 1], ['w', 4, 2, 1], ['w', 4, 2, 2], ['e', 4, 2, 3], ['w', 4, 2, 4], ['e', 4, 2, 4]] });
  bank.fill(-3, 25, 0, 1, 2, 1, '#8d93a8');
  const arcade = building('arcade', -27, -27, 13, 10, 15, '#f5547f', CYAN, { open: [['s', 5, 3], ['e', 4, 3], ['w', 4, 2], ['w', 4, 2, 1], ['e', 4, 2, 1], ['w', 4, 2, 2]] });
  for (const i of [0, 2, 4, 7]) for (const k of [3, 5]) { arcade.fill(-25 + i, 0, -27 + k, 1, 1, 1, '#7c3df0'); arcade.set(-25 + i, 1, -27 + k, CYAN, { glass: 1 }); }
  // space invader on the roof
  ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'].forEach((r, j) => {
    for (let i = 0; i < 11; i++) if (r[i] == '1') arcade.set(-26 + i, 16 + 7 - j, -26, j % 2 ? '#35e07a' : '#4cf08c');
  });
  arcade.fill(-25, 15, -26, 1, 2, 1, '#8d93a8'); arcade.fill(-17, 15, -26, 1, 2, 1, '#8d93a8'); arcade.fill(-23, 15, -26, 1, 1, 1, '#8d93a8'); arcade.fill(-22, 15, -26, 5, 1, 1, '#8d93a8');
  for (let k = -23; k < -20; k++) arcade.del(-15, 15, k);
  const hotel = building('hotel', 14, -27, 13, 13, 20, '#ffe9c9', '#2f9fd0', { open: [['s', 5, 3], ['w', 5, 3], ['e', 5, 3, 1], ['w', 5, 2, 1], ['e', 5, 2, 2], ['s', 1, 0, 2], ['w', 4, 3, 3], ['e', 5, 3, 3]] });
  hotel.fill(18, 19, -23, 5, 1, 5, '#37d3f5', { glass: 1 });
  for (const [i, k] of [[17, -24], [23, -24], [17, -18], [23, -18]]) hotel.set(i, 20, k, PINK);
  const garage = building('garage', -27, 14, 13, 10, 10, '#ff7f3d', '#3b2b66', { flip: 1, open: [['n', 4, 5], ['e', 3, 4], ['w', 4, 2], ['e', 4, 2, 1], ['w', 4, 2, 1]] });
  for (let i = 0; i < 5; i++) for (const q of [0, 4]) garage.set(-23 + q, 9, 17 + Math.min(i, 3), CREAM);
  const site = building('site', 14, 14, 10, 10, 20, '#23a99b', CYAN, { frame: 1, floor: '#d9a866', band: '#23a99b', open: [['n', 1, 8], ['s', 1, 8], ['w', 1, 8], ['e', 1, 8]] });
  for (const [x, z] of [[20, 17], [21, 17], [21, 18], [20, 18], [22, 18]]) site.del(x, 19, z);
  for (let i = 15; i < 23; i++) { if (i % 4) site.del(i, 20, 14); if (i % 3) site.del(i, 20, 23); site.del(14, 20, i); }
  const arch = building('arch', -27, -5, 10, 10, 15, '#8c5cf0', '#ffe27a', { open: [['w', 3, 5], ['e', 3, 5], ['e', 4, 2, 1], ['w', 4, 2, 1], ['e', 4, 2, 2], ['w', 4, 2, 2]] });
  const bridge = new Plan('bridge');
  bridge.fill(-14, 14, -23, 28, 1, 3, i => i % 2 ? '#a86d46' : '#c08050');
  for (const x of [-8, 7]) bridge.fill(x, 0, -22, 1, 14, 1, (i, j) => j % 3 ? '#8d5a3a' : YEL);
  const street = new Plan('street');
  street.ramp(20, -2, 4, 4, 'w', 2, i => stripe(i)); street.ramp(-2, -30, 4, 4, 's', 2, i => stripe(i));
  for (const [x, z, w, d] of [[6, 12, 3, 1], [-9, -13, 3, 1], [6, -13, 3, 1], [12, 6, 1, 3], [12, -9, 1, 3], [-13, 7, 1, 3], [-13, -10, 1, 3], [-34, -24, 1, 4], [33, 14, 1, 4]]) planter(street, x, z, w, d);
  for (const [x, z] of [[9, -24], [-11, 27], [28, -11], [-32, -12], [10, 24], [24, 29], [-9, -31]]) crateStack(street, x, z);
  container(street, 30, -23, '#2f6df6', '#4a82f8'); container(street, -33, 9, '#ff8a1e', '#ffa047'); container(street, 9, 27, '#7c3df0', '#9160f5');
  for (let i = 0; i < 4; i++) { street.set(8 + i, 0, 18, stripe(i)); street.set(26 + i, 0, 20, stripe(i)); street.set(29, 0, 2 + i, stripe(i)); }
  // the bus
  street.fill(-12, 0, 14, 3, 3, 8, (i, j, k) => j == 2 ? CREAM : PINK);
  for (let k = 0; k < 8; k++) for (let i = 0; i < 3; i++) if ((i != 1 || k == 0 || k == 7) && (k % 7 == 0 || k % 2)) street.set(-12 + i, 1, 14 + k, '#3b2b66', { glass: 1 });
  P.push(bank, arcade, hotel, garage, site, arch, bridge, street);

  // crane, standing on its own feet so it survives everything
  const MX = 27, MZ = 9, JY = 32;
  fix(m, MX, 0, MZ, 2, JY, 2); fix(m, -4, JY, MZ, 38, 1, 1);
  fix(m, 0 - 3, 0, 21, 6, 1, 6); fix(m, -4, 0, 22, 8, 1, 4); fix(m, -2, 0, 20, 4, 1, 8); fix(m, -1, 1, 23, 2, 3, 2);
  finish(m, P);

  const b = new Batch(), g = new Batch();
  land(g, 41, 41);
  const flat = (c, w, d, x, z, y) => g.box(c, w, .04, d, x, y - .02, z, 0);
  const road = '#4d4463';
  flat(road, 69.5, 7, -4.3, 0, .03); flat(road, 7, 78, 0, 0, .035);
  for (const [x, z, w, d] of [[-20.5, -22, 16, 13], [20.5, -20.5, 16, 16], [-20.5, 19, 16, 13], [19, 19, 13, 13]]) flat('#f8e8d2', w, d, x, z, .045);
  flat('#e6c7a4', 7, 76, 33.5, 0, .04);
  for (let i = -9; i < 10; i++) { if (Math.abs(i) < 4) continue; if (i < 8) flat(CREAM, 1.9, .32, i * 4, 0, .05); if (i < 3 || i > 8) flat(CREAM, .32, 1.9, 0, i * 4, .05); }
  for (let i = 0; i < 6; i++) { flat(CREAM, .65, 2.4, -2.9 + i * 1.16, 14.6, .055); flat(CREAM, .65, 2.4, -2.9 + i * 1.16, -14.6, .055); flat(CREAM, 2.4, .65, 14.6, -2.9 + i * 1.16, .055); flat(CREAM, 2.4, .65, -14.6, -2.9 + i * 1.16, .055); }
  g.cyl('#e9cfae', 12.5, 12.5, .04, 0, .045, 0, 0, 56); g.cyl(CREAM, 12, 12, .04, 0, .06, 0, 0, 56); g.cyl('#ffe7b8', 9.4, 9.4, .04, 0, .075, 0, 0, 56);
  g.cyl('#e9cfae', 8.5, 8.5, .04, 0, .05, 24, 0, 48); g.cyl(CREAM, 8, 8, .04, 0, .065, 24, 0, 48);

  for (const [x, z, h, l] of [[-33, -17, 6.5, 1], [-34, 27, 7, 2], [-12, -33, 6, 3], [14, -33.5, 7, 5], [33, -28, 6, 4], [34, -4, 6.5, 2], [34, 11, 7.2, 1], [33, 22, 6, 3], [30, 31, 7, 0], [4, 34, 6, 4], [-20, 30, 6.6, 5], [-9.5, 9, 6, 2], [9.5, -9, 6.5, 0], [12, -12.2, 5.6, 3], [-30, -5, 5.8, 4], [-5, 31, 5.5, 1]]) palm(b, m, x, z, h, l);
  for (const [x, z, c] of [[31.5, -13, PINK], [32, 7.6, '#2f6df6'], [31.5, 26, '#ff8a1e']]) umbrella(b, m, x, z, c);
  for (const [x, z] of [[9, 9], [-9, -9], [30.5, -6.7], [-31, 20], [-31, -29], [14, 30]]) pad(b, m, x, 0, z);
  pad(b, m, -10.5, 0, 24.5, 30); pad(b, m, 11, 0, -19, 30);
  // fountain
  b.cyl('#fff0d8', 3.9, 4.1, 1, 0, .5, 24, .07, 28); b.cyl('#4be1ff', 3.5, 3.5, .04, 0, 1.01, 24, 0, 28);
  b.cyl('#fff0d8', .6, .9, 2.2, 0, 2, 24, .06, 14); b.cyl('#fff0d8', 1.7, .7, .6, 0, 3, 24, .06, 20); b.cyl('#7deaff', 1.5, 1.5, .05, 0, 3.3, 24, 0, 20);
  b.add(new THREE.SphereGeometry(.55, 12, 8), YEL, b.at(0, 3.9, 24), .05);
  // crane
  for (let y = 0; y < JY; y += 2) b.box(stripe(y / 2), 1.5, 2, 1.5, MX + 1, y + 1, MZ + 1, .06);
  for (let x = 0; x < 19; x++) b.box(stripe(x), 2, .9, .9, -3 + x * 2, JY + .5, MZ + .5, .05);
  b.box(PINK, 3, 2.2, 2.2, 32.4, JY - .5, MZ + .5, .07); b.box(CYAN, 1.9, 2, 1.9, MX + 1, JY - 1.4, MZ + 1, .07);
  b.cyl('#7b7390', 2.2, 2.5, .5, MX + 1, .25, MZ + 1, .05, 8);
  // helipad lights and lamp posts
  for (const [x, z] of [[-5, 13], [13, 4.6], [-15, 5.4], [5, -15], [26, -5]]) { b.cyl(INK, .09, .12, 4.4, x, 2.2, z, 0, 7); b.add(new THREE.SphereGeometry(.34, 10, 8), '#fff3b0', b.at(x, 4.6, z), .05); m.posts.push({ x, z, r: .12, h: 4.4 }); }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  const wb = new Batch(); wb.cyl(INK, .07, .07, 9, 0, -4.5, 0, 0, 6).add(new THREE.SphereGeometry(1.7, 18, 14), '#3a2f5c', wb.at(0, -10.4, 0), .07);
  m.ball = wb.mesh(mats.decor); m.ball.position.set(3.5, JY, MZ + .5); m.root.add(m.ball);

  m.labels.push({ t: 'BANK', x: 0, y: 4.5, z: 5.04, w: 5 }, { t: 'ARCADE', x: -20.5, y: 4.5, z: -16.96, w: 6.4 }, { t: 'HOTEL', x: 20.5, y: 4.5, z: -13.96, w: 6 },
    { t: 'GARAGE', x: -20.5, y: 4.5, z: 13.96, w: 7, ry: Math.PI }, { t: 'BANK', x: 5.04, y: 4.5, z: 0, w: 5, ry: Math.PI / 2 }, { t: 'BANK', x: -5.04, y: 4.5, z: 0, w: 5, ry: -Math.PI / 2 });
  addSigns(m);
  if (G.assets?.geo?.banana) {
    const o = G.assets.mesh('banana'), s = new THREE.Box3().setFromBufferAttribute(G.assets.geo.banana.attributes.position), z = s.getSize(V());
    o.scale.setScalar(6.5 / Math.max(z.x, z.y, z.z)); s.getCenter(tmpP);
    const q = new THREE.Group(); o.position.copy(tmpP).multiplyScalar(-o.scale.x); q.add(o); q.position.set(-2.5, 28.6, .5);
    o.castShadow = true; m.root.add(q); m.signs.push({ hold: [blockAt(m, -2.5, 26.5, .5)], on: true, want: true, obj: q });
  }
  m.spawns = [[-32, -33], [-4, -33.5], [9.5, -34], [33, -33], [33, -9], [32.5, 1], [26, 33], [5, 31], [-15, 33], [-33, 32], [-34, 17], [-33.5, 2], [-33, -9]].map(p => spot(p[0], 0, p[1]));
  m.crates = [[3, 25, .5], [24.5, 20, -20.5], [-16, 0, -19], [-20, 15, 1], [-20.5, 5, 19], [18, 20, 20], [0, 15, -21.5], [33, 0, 5], [0, 0, 30.5], [11, 0, 11.5]].map(p => V(...p));
  m.spots = { buggy: spot(-20.5, 0, 18, 0), buggy2: spot(28, 0, -2.2, Math.PI / 2), tank: spot(20, 0, -32, Math.PI), chopper: spot(-20.5, 10, 19, -Math.PI / 2), banana: V(0, 0, 0) };
  return m;
}

// ------------------------------------------------------------------ the training yard

function yard() {
  const m = newMap('yard', 24, 34, 4);
  const tower = building('tower', -19, -4, 10, 10, 15, '#ffb52e', '#3b2b66', { open: [['s', 3, 4], ['e', 3, 4], ['e', 4, 2, 1], ['w', 4, 2, 1], ['e', 4, 2, 2]] });
  const wall = new Plan('wall', { hard: 1 });
  const C = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  wall.fill(-20, 0, -26, 12, 14, 3, (i, j) => hash(i, j * 7) < .16 ? CREAM : C[Math.floor(j / 2.4) % 6]);
  wall.fill(-20, 0, -29, 4, 6, 3, '#8d7f99'); wall.fill(-16, 0, -29, 4, 10, 3, '#a497b0');
  const track = new Plan('track', { hard: 1 });
  track.ramp(13, 8, 6, 5, 'n', 3, i => stripe(i)); track.fill(13, 0, 4, 5, 2, 4, (i, j, k) => (i + k) % 2 ? CREAM : CYAN);
  track.ramp(13, -12, 4, 5, 's', 2, i => stripe(i));
  track.ramp(13, -25, 6, 5, 'n', 2, i => stripe(i)); track.fill(13, 0, -28, 5, 3, 3, CYAN);
  const props = new Plan('props');
  crateStack(props, -7, 20); crateStack(props, 7, 19); crateStack(props, -22, 14); planter(props, 9, -4, 1, 4); planter(props, 9, 12, 1, 4); container(props, -23, -14, '#2f6df6', '#4a82f8');
  for (let i = 0; i < 4; i++) { props.set(-6 + i, 0, 2, stripe(i)); props.set(3 + i, 0, -9, stripe(i)); }
  finish(m, [tower, wall, track, props]);

  const b = new Batch(), g = new Batch();
  land(g, 30, 40);
  const flat = (c, w, d, x, z, y) => g.box(c, w, .04, d, x, y - .02, z, 0);
  flat(CREAM, 48, 68, 0, 0, .03); flat('#7fd8f0', 14, 66, 0, 0, .045); flat('#4d4463', 9, 62, 15.5, 0, .045);
  flat('#ffd968', 14, 14, -14, 1, .045); flat('#ffb3d0', 14, 12, -14, -25, .045);
  for (let i = -7; i < 8; i++) flat(CREAM, .3, 1.8, 20.8 - 1, i * 4, .06);
  for (let i = 1; i < 6; i++) { flat(CREAM, 14, .35, 0, 26 - i * 10, .06); m.labels.push({ t: i + '0', x: -4.6, y: .075, z: 26 - i * 10 + 1.5, w: 7, flat: 1 }); }
  flat(YEL, 14, .6, 0, 23.5, .06);
  // low fence all round
  for (let i = -24; i < 24; i += 2) for (const z of [-34.6, 34.6]) b.box((i / 2) & 1 ? PINK : CREAM, 2, 1, .5, i + 1, .5, z, .05);
  for (let i = -34; i < 34; i += 2) for (const x of [-24.6, 24.6]) b.box((i / 2) & 1 ? PINK : CREAM, .5, 1, 2, x, .5, i + 1, .05);
  for (const [x, z, h, l] of [[-22.5, 31, 6, 1], [22.5, 31.5, 7, 3], [-22.5, -8, 6.4, 2], [22.6, -31, 6, 4], [-6.5, -32, 7, 5], [8, -32, 6, 0], [-22.5, 20, 5.6, 2]]) palm(b, m, x, z, h, l);
  for (const [x, z] of [[-9.5, 12], [-6, -22], [10.3, 7]]) pad(b, m, x, 0, z);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  m.labels.push({ t: 'BREAK', x: -14, y: 4.5, z: 6.04, w: 5 }, { t: 'CLIMB', x: -14, y: 12.4, z: -22.96, w: 6 });
  addSigns(m);
  m.spawns = [spot(0, 0, 28, 0), spot(-4, 0, 30, 0), spot(4, 0, 30, 0), spot(-12, 0, 18, 0)];
  m.crates = [V(-9, 0, 24), V(9, 0, 24), V(-14, 15, 1), V(-14, 14, -24.5), V(15.5, 2, 6), V(0, 0, -30)];
  m.spots = {
    buggy: spot(13, 0, 24, 0), buggy2: spot(13, 0, 30, 0), tank: spot(18.5, 0, 24.5, 0), chopper: spot(-15, 0, 26, 0), banana: V(0, 0, 20),
    dummies: [V(-3, 0, 16), V(3, 0, 6), V(-4, 0, -14), V(4.5, 0, -24), V(-14, 5, 1)],
    rails: [{ a: V(-5.5, 0, -4), b: V(5.5, 0, -4) }, { a: V(-5.5, 0, -19), b: V(5.5, 0, -19) }]
  };
  return m;
}

// ------------------------------------------------------------------ breaking

const cubeV = V(), BUDGET = { cubes: 0, smoke: 0 };
function chunk(m, id, vx, vy, vz) {
  if (BUDGET.cubes <= 0 || !G.fx?.cube) return;
  BUDGET.cubes--;
  const o = id * 3;
  col.setRGB(m.C[o], m.C[o + 1], m.C[o + 2]);
  G.fx.cube({ p: V(m.X[id] + .5, m.Y[id] + .5, m.Z[id] + .5), v: V(vx, vy, vz), s: rr(.5, .92), c: '#' + col.getHexString(), life: rr(1.5, 2.6), g: 22, b: .38 });
}
function dust(x, y, z, s) {
  if (BUDGET.smoke <= 0 || !G.fx?.smoke) return;
  BUDGET.smoke--;
  G.fx.smoke({ p: V(x, y, z), v: V(rr(-1.5, 1.5), rr(.5, 2.5), rr(-1.5, 1.5)), s, grow: .2, c: '#fff1dc', c2: '#c9b199', heat: 0, op: .8, life: rr(.7, 1.3), drag: 1.5 });
}
// A block that is due to grow back counts as being there. Clients grow at slightly different moments, so this
// is what keeps them in agreement when a building is hit in the middle of it.
function kill(m, id) {
  if (!m.on[id] && !m.due[id]) return false;
  const q = m.builds[m.B[id]];
  if (q.hard) return false;
  if (m.due[id]) { m.due[id] = 0; q.due--; return true; }
  m.on[id] = 0; m.doom[id] = 0; q.lost++;
  if (m.sc[id]) { m.sc[id] = 0; q.burnt--; }
  writeScale(m, id, 0); refreshAround(m, id);
  return true;
}
function scorch(m, id) {
  const q = m.builds[m.B[id]];
  if (!m.on[id] || m.sc[id] || q.hard) return;
  m.sc[id] = 1; q.burnt++; writeColor(m, id);
}
function wake(m, q, wait) { q.hitAt = now; q.wait = wait || m.wait; if (q.due) q.stop = true; }
// everything that no longer reaches the ground falls
function drop(m, q) {
  if (q.hard) return 0;
  const { seen, stack, on, due, Y } = m;
  let top = 0, n = 0;
  for (let id = q.s; id < q.e; id++) { seen[id] = 0; if ((on[id] || due[id]) && Y[id] == 0) { seen[id] = 1; stack[top++] = id; } }
  while (top) {
    const id = stack[--top];
    for (const d of NEAR) { const o = neighbour(m, id, d); if (o >= q.s && o < q.e && (on[o] || due[o]) && !seen[o]) { seen[o] = 1; stack[top++] = o; } }
  }
  for (let id = q.s; id < q.e; id++) if ((on[id] || due[id]) && !seen[id]) {
    kill(m, id); n++;
    chunk(m, id, rr(-1.5, 1.5), rr(-2, 1), rr(-1.5, 1.5));
    if (n % 14 == 1) dust(m.X[id] + .5, m.Y[id] * .5, m.Z[id] + .5, rr(1, 2));
  }
  if (n > 60) { G.fx?.shake?.(Math.min(.5, n / 400)); G.audio?.play?.('land', { p: q.mesh.boundingSphere.center, vol: 1, pitch: .5 }); }
  return n;
}
function blast(p, r, seed = 1) {
  const m = M;
  if (!m || !p || !(r > 0) || !isFinite(p.x + p.y + p.z + r)) return 0;
  r = Math.min(r, 30); seed = seed | 0;
  BUDGET.cubes = 90; BUDGET.smoke = 10;
  const R = r + 1.7, lo = v => Math.max(0, Math.floor(v - R + HALF)), hi = v => Math.min(N - 1, Math.floor(v + R + HALF));
  const j1 = Math.min(TALL - 1, Math.floor(p.y + R));
  let n = 0, hit = 0, chunks = 0;
  for (let j = Math.max(0, Math.floor(p.y - R)); j <= j1; j++) for (let k = lo(p.z); k <= hi(p.z); k++) for (let i = lo(p.x); i <= hi(p.x); i++) {
    const g = m.grid[cellAt(i, j, k)];
    if (!g || g == STATIC) continue;
    const id = g - 1, dx = i - HALF + .5 - p.x, dy = j + .5 - p.y, dz = k - HALF + .5 - p.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz), e = r + hash(seed, id) - .5;
    if (d < e) {
      hit |= 1 << m.B[id];
      if (kill(m, id)) { n++; if (chunks++ < 50) { const s = rr(7, 14) / Math.max(.5, d); chunk(m, id, dx * s, dy * s + rr(2, 7), dz * s); } }
    } else if (d < e + 1.1) scorch(m, id);
  }
  for (const q of m.builds) if (hit & 1 << q.i && !q.hard) { wake(m, q); if (n) n += drop(m, q); }
  return n;
}
// a bullet hit. n is its damage. Only the shooter decides, then everyone hears about it.
function chip(hit, n = 10, own = true) {
  const id = hit?.b, m = M;
  if (!m || !(id >= 0) || id >= m.n || !m.on[id]) return false;
  const q = m.builds[m.B[id]];
  BUDGET.cubes = 1; BUDGET.smoke = 0;
  if (Math.random() < .5) chunk(m, id, (hit.n?.x || 0) * 4 + rr(-2, 2), rr(2, 6), (hit.n?.z || 0) * 4 + rr(-2, 2));
  if (q.hard || !own) return false;
  if (m.hp[id] > n) { m.hp[id] -= n; q.hitAt = now; return false; }
  G.send('brk', { i: [id], e: epoch });
  return true;
}
function onBreak(d) {
  const m = M;
  if (!m || !Array.isArray(d?.i) || d.e != null && d.e != epoch) return;
  BUDGET.cubes = 24; BUDGET.smoke = 4;
  let hit = 0;
  for (const id of d.i.slice(0, 64)) {
    if (!Number.isInteger(id) || id < 0 || id >= m.n) continue;
    const q = m.builds[m.B[id]];
    if (!kill(m, id)) continue;
    chunk(m, id, rr(-3, 3), rr(3, 7), rr(-3, 3)); wake(m, q); hit |= 1 << q.i;
  }
  for (const q of m.builds) if (hit & 1 << q.i) drop(m, q);
}
// The nuke. Which blocks go is fixed by the seed, they vanish from the middle outwards over a second.
function flatten(seed = 1) {
  const m = M;
  if (!m) return;
  for (let id = 0; id < m.n; id++) {
    const q = m.builds[m.B[id]];
    if (q.hard) continue;
    const d = Math.hypot(m.X[id] + .5, m.Z[id] + .5), e = 18 + hash(seed, id) * 6;
    if (d < e && (m.Y[id] > 1 || hash(seed + 7, id) < .8)) m.doom[id] = .02 + d / 24;
    else if (d < e + 4) scorch(m, id);
  }
  m.flat = { t: 0, n: 0 };
}
function stepFlatten(m, dt) {
  m.flat.t += dt;
  BUDGET.cubes = 8; BUDGET.smoke = 2;
  for (let id = 0; id < m.n; id++) if (m.doom[id] && m.doom[id] <= m.flat.t) {
    const x = m.X[id] + .5, z = m.Z[id] + .5, s = 14 / Math.max(3, Math.hypot(x, z));
    if (kill(m, id)) { if (Math.random() < .08) chunk(m, id, x * s, rr(8, 18), z * s); if (Math.random() < .01) dust(x, m.Y[id], z, 2); }
    m.doom[id] = 0;
  }
  if (m.flat.t < 1.1) return;
  m.flat = null; m.doom.fill(0); BUDGET.cubes = 90; BUDGET.smoke = 12;
  for (const q of m.builds) if (q.lost) { wake(m, q, WAIT_NUKE); drop(m, q); }
}

// ------------------------------------------------------------------ growing back

function occupied(m, id) {
  const x = m.X[id], y = m.Y[id], z = m.Z[id];
  const inside = (p, r, h) => p && p.x + r > x && p.x - r < x + 1 && p.z + r > z && p.z - r < z + 1 && p.y < y + 1.05 && p.y + h > y - .05;
  for (const p of G.players.values()) if (p.alive && inside(p.p, p.r * p.scale + .2, p.h * p.scale + .1)) return true;
  const L = G.vehicles?.list;
  if (L) for (const v of L) if (inside(v.p, (v.r || 2) + .5, v.h || 2.6)) return true;
  return false;
}
// Somebody hit a building while it was growing. It waits for quiet again, and the host names the blocks that are
// not back yet, so they are gone for everybody no matter how far the growing had come there.
function pause(m, q) {
  q.stop = false;
  if (!G.isHost) return;
  const L = [];
  for (let id = q.s; id < q.e; id++) if (m.due[id]) L.push(id);
  for (let i = 0; i < L.length; i += 399) G.send('rebuild', { b: [q.i, ...L.slice(i, i + 399)] });
}
function onPause(m, L) {
  const q = m.builds[L[0]];
  if (!q || q.hard) return;
  q.hitAt = now;
  for (let i = 1; i < L.length; i++) {
    const id = L[i];
    if (!(id >= q.s && id < q.e)) continue;
    if (m.due[id]) { m.due[id] = 0; q.due--; } else if (m.on[id]) kill(m, id);
  }
  if (!q.due) q.grow = null;
  drop(m, q);
}
function onRebuild(d) {
  if (M && Array.isArray(d?.b)) return onPause(M, d.b);
  const m = M, q = Number.isInteger(d?.b) ? m?.builds[d.b] : null;
  if (!q || q.hard || m.flat || q.wait == Infinity) return;
  const L = new Int32Array(q.lost + q.burnt);
  let n = 0;
  for (let id = q.s; id < q.e && n < L.length; id++) if (!m.on[id] || m.sc[id]) L[n++] = id;
  if (!n) return;
  for (let i = 0; i < n; i++) if (!m.on[L[i]] && !m.due[L[i]]) { m.due[L[i]] = 1; q.due++; }
  q.grow = { L, n, i: 0, acc: 0, rate: n / REGROW, later: 0, hold: 0 };
}
function stepGrow(m, q, dt) {
  const w = q.grow;
  if (w.hold > 0) { w.hold -= dt; return; }
  w.acc += dt * w.rate;
  while (w.acc >= 1 && w.i < w.n) {
    w.acc--;
    const id = w.L[w.i++];
    if (m.on[id]) { if (m.sc[id]) { m.sc[id] = 0; q.burnt--; writeColor(m, id); } continue; }
    if (!m.due[id]) continue;                                 // broken again before it was back
    if (occupied(m, id)) { w.L[w.later++] = id; continue; }   // someone stands there, try again at the end
    m.due[id] = 0; q.due--;
    m.on[id] = 2; m.popT[id] = 0; m.hp[id] = m.glass[id] ? HP_GLASS : HP; q.lost--; m.pops.push(id);
    writeBlock(m, id, .01); refreshAround(m, id);
    if (now - popSound > .11) { popSound = now; G.audio?.play?.('rebuild', { p: tmpP.set(m.X[id] + .5, m.Y[id] + .5, m.Z[id] + .5), vol: .35, pitch: .8 + w.i / w.n * .7 }); }
  }
  if (w.i >= w.n) {
    if (w.later) { w.n = w.later; w.later = 0; w.i = 0; w.hold = .4; }
    else q.grow = null;
  }
}
function stepPops(m, dt) {
  const L = m.pops;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 2) continue;                      // shot while growing
    const t = (m.popT[id] += dt) / POP;
    if (t < 1) { const u = t - 1; writeScale(m, id, Math.max(.01, 1 + 2.7 * u * u * u + 1.7 * u * u)); L[k++] = id; continue; }
    if (occupied(m, id)) { m.popT[id] = POP; writeScale(m, id, .5); L[k++] = id; continue; }
    m.on[id] = 1; writeScale(m, id, 1);
  }
  L.length = k;
}
function restore(m) {
  for (const q of m.builds) { q.lost = q.burnt = q.due = 0; q.hitAt = -99; q.grow = null; q.stop = false; q.wait = m.wait; }
  for (let id = 0; id < m.n; id++) {
    const fresh = m.on[id] == 1 && !m.sc[id];
    m.on[id] = 1; m.due[id] = 0; m.sc[id] = 0; m.doom[id] = 0; m.hp[id] = m.glass[id] ? HP_GLASS : HP; m.popT[id] = 0;
    if (!fresh) m.seen[id] = 2; else m.seen[id] = 0;
  }
  for (let id = 0; id < m.n; id++) if (m.seen[id] == 2) { writeBlock(m, id, 1); refreshAround(m, id); }
  m.pops.length = 0; m.flat = null; if (m.rip) m.rip.length = 0;
}
// A new round: everything stands again at once, for walking and shooting, and only the look ripples outwards.
// n is the round. A late message about a block broken in another round is ignored.
let epoch = 0;
function rebuild(n = 0) {
  const m = M;
  if (!m) return;
  epoch = n & 1023; restore(m); m.rip = [];
  for (let id = 0; id < m.n; id++) if (m.seen[id] == 2) { m.popT[id] = -Math.hypot(m.X[id] + .5, m.Y[id], m.Z[id] + .5) / 45; writeScale(m, id, .01); m.rip.push(id); }
  if (m.rip.length) G.audio?.play?.('rebuild', { vol: .6, own: true });
  shadowDirty = true;
}
function stepRipple(m, dt) {
  const L = m.rip;
  let k = 0;
  for (let a = 0; a < L.length; a++) {
    const id = L[a];
    if (m.on[id] != 1) continue;
    const t = (m.popT[id] += dt) / POP, u = t - 1;
    writeScale(m, id, t >= 1 ? 1 : t <= 0 ? .01 : Math.max(.01, 1 + 2.7 * u * u * u + 1.7 * u * u));
    if (t < 1) L[k++] = id;
  }
  L.length = k;
}
// late joiners: one bit per block, 1 = gone
function state() {
  const m = M;
  if (!m) return '';
  let any = false, s = '';
  const u = new Uint8Array(Math.ceil(m.n / 8));
  for (let id = 0; id < m.n; id++) if (!m.on[id] && !m.due[id] || m.doom[id]) { u[id >> 3] |= 1 << (id & 7); any = true; }
  if (!any) return m.kind;
  for (const c of u) s += String.fromCharCode(c);
  return m.kind + ':' + btoa(s);
}
function setState(s) {
  const m = M;
  if (!m || typeof s != 'string') return false;
  const [kind, bits] = s.split(':');
  if (kind != m.kind) return false;
  let u = '';
  try { u = bits ? atob(bits) : ''; } catch { return false; }
  if (bits && u.length != Math.ceil(m.n / 8)) return false;
  restore(m); BUDGET.cubes = BUDGET.smoke = 0;
  if (bits) {
    for (let id = 0; id < m.n; id++) if (u.charCodeAt(id >> 3) >> (id & 7) & 1) kill(m, id);
    for (const q of m.builds) if (q.lost) { wake(m, q); drop(m, q); }
  }
  return true;
}

// ------------------------------------------------------------------ collision

// Bodies are upright cylinders with a cone shaped foot: a ledge at the rim lifts the body a little, a ledge
// under the middle lifts it fully. That is what makes one block steps and stairs smooth.
let lift = 0, liftD = 0, lnx = 0, lnz = 0, deep = 0, pnx = 0, pnz = 0;
const filled = v => v == STATIC || (v > 0 && M.on[v - 1] == 1);
function topOf(v, j, x, z) {
  if (v == STATIC || !M.slope[v - 1]) return j + 1;
  const id = v - 1;
  return j + clamp(M.A[id] + M.SX[id] * (x - M.X[id] - .5) + M.SZ[id] * (z - M.Z[id] - .5), 0, 1);
}
function scan(x, y, z, r, h, step) {
  lift = 0; deep = 0;
  const g = M.grid, rr2 = (r - SKIN * .5) ** 2;
  const i0 = Math.max(0, Math.floor(x - r + HALF)), i1 = Math.min(N - 1, Math.floor(x + r + HALF));
  const k0 = Math.max(0, Math.floor(z - r + HALF)), k1 = Math.min(N - 1, Math.floor(z + r + HALF));
  const j0 = Math.max(0, Math.floor(y)), j1 = Math.min(TALL - 1, Math.ceil(y + h - SKIN) - 1);
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
    const cx = clamp(x, i - HALF, i - HALF + 1), cz = clamp(z, k - HALF, k - HALF + 1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= rr2) continue;
    for (let j = j0; j <= j1; j++) {
      const v = g[cellAt(i, j, k)];
      if (!v || !filled(v)) continue;
      touchCell(topOf(v, j, cx, cz), y, r, Math.sqrt(d2), dx, dz, step, x, z, i, j, k);
    }
  }
  for (const p of M.posts) {
    const dx = x - p.x, dz = z - p.z, R = r + p.r;
    if (dx > R || dx < -R || dz > R || dz < -R || y >= p.h) continue;
    const q = Math.sqrt(dx * dx + dz * dz), d = Math.max(0, q - p.r);
    if (d >= r - SKIN * .5) continue;
    touchCell(p.h, y, r, d, dx, dz, step, x, z, -1, 0, 0, q, p.r);
  }
}
function touchCell(top, y, r, d, dx, dz, step, x, z, i, j, k, post, wide) {
  if (top - y <= step) {
    const need = top - y - d / r * STEP;
    if (need > lift) { lift = need; liftD = d; lnx = d > 0 ? dx / d : 0; lnz = d > 0 ? dz / d : 0; }
    return;
  }
  let push = r - d + SKIN, nx = 0, nz = 0;
  const q = post ?? d;
  if (q > 1e-5) { nx = dx / q; nz = dz / q; if (post != null && d == 0) push = r + wide - q + SKIN; }
  else if (i >= 0) {
    // the middle is inside the block: leave by the nearest open side
    const fx = x + HALF - i, fz = z + HALF - k;
    let best = 9;
    for (const [a, b, t] of [[1, 0, 1 - fx], [-1, 0, fx], [0, 1, 1 - fz], [0, -1, fz]]) {
      const ii = i + a, kk = k + b, free = ii >= 0 && kk >= 0 && ii < N && kk < N && !filled(M.grid[cellAt(ii, j, kk)]);
      if (t + (free ? 0 : 3) < best) { best = t + (free ? 0 : 3); nx = a; nz = b; push = t + r + SKIN; }
    }
  } else nx = 1;
  if (push > deep) { deep = push; pnx = nx; pnz = nz; }
}
const B = { x: 0, y: 0, z: 0 };
const fits = (x, y, z, r, h) => { scan(x, y, z, r, h, STEP); return deep < .004 && lift < .004 && y >= -.001; };
function slideOut(r, h) {
  for (let t = 0; t < 7; t++) {
    scan(B.x, B.y, B.z, r, h, STEP);
    if (deep < .0015) break;
    if (t == 6) return false;
    B.x += pnx * deep; B.z += pnz * deep; hitWall(pnx, pnz);
  }
  for (let t = 0; t < 3 && lift > 1e-4; t++) {
    const y = B.y + lift;
    scan(B.x, y, B.z, r, h, STEP);
    if (deep > .0015) return false;
    B.y = y;
  }
  return lift < .004;
}
let wx = 0, wz = 0, wn = 0, bound = false;
function hitWall(nx, nz) { wx += nx; wz += nz; wn++; }
function keepIn(r) {
  const ex = Math.max(0, M.bx - r), ez = Math.max(0, M.bz - r);
  if (B.x > ex) { B.x = ex; bound = true; } else if (B.x < -ex) { B.x = -ex; bound = true; }
  if (B.z > ez) { B.z = ez; bound = true; } else if (B.z < -ez) { B.z = -ez; bound = true; }
}
// one small sideways move. Never ends in a worse place than it started.
function moveFlat(dx, dz, r, h) {
  const x = B.x, y = B.y, z = B.z;
  for (let t = 0; t < 3; t++) {
    B.x = x + (t == 2 ? 0 : dx); B.y = y; B.z = z + (t == 1 ? 0 : dz);
    keepIn(r);
    if (slideOut(r, h) && Math.abs(B.x) <= M.bx - r + .002 && Math.abs(B.z) <= M.bz - r + .002) return;
    if (t == 0) { if (Math.abs(dx) > Math.abs(dz)) hitWall(-Math.sign(dx), 0); else if (dz) hitWall(0, -Math.sign(dz)); }
  }
  B.x = x; B.y = y; B.z = z;
}
// push a body that is inside something to the nearest free place, upwards when it is equally far
function unstick(r, h) {
  B.y = clamp(B.y, 0, M.roof || 90); keepIn(r);
  if (fits(B.x, B.y, B.z, r, h)) return;
  const x = B.x, y = B.y, z = B.z, mx = M.bx - r, mz = M.bz - r;
  scan(x, y, z, r, h, STEP);
  const on = y + lift;
  if (deep < .004 && lift > 0 && fits(x, on, z, r, h)) { B.y = on; return; }
  for (let s = .2; s < TALL + 2; s += s < 3 ? .2 : .5) {
    if (fits(x, y + s, z, r, h)) { B.y = y + s; return; }
    if (s < 12) for (let a = 0; a < 8; a++) {
      const nx = x + Math.cos(a * .7854) * s, nz = z + Math.sin(a * .7854) * s;
      if (Math.abs(nx) > mx || Math.abs(nz) > mz) continue;
      for (const up of [0, .5, 1]) if (fits(nx, y + up, nz, r, h)) { B.x = nx; B.y = y + up; B.z = nz; return; }
    }
  }
  B.y = M.roof || TALL + .01;
}
const memory = new WeakMap();
// p has already been moved by the caller. Walks it there from where it last was, in small steps.
function collide(p, r = .62, h = 2.9, v) {
  let L = memory.get(p);
  if (!L) memory.set(p, L = { m: null, x: 0, y: 0, z: 0, ground: false, wallN: null, ceil: false, bound: false, n: V(), floor: 0 });
  if (!M) return L;
  if (!isFinite(p.x + p.y + p.z)) { if (L.m == M) p.set(L.x, L.y, L.z); else p.copy(M.spawns[0]); v.set(0, 0, 0); }
  if (!isFinite(v.x + v.y + v.z)) v.set(0, 0, 0);
  const was = L.ground;
  const lid = M.roof || 70;
  let ground = false, ceil = false;
  wx = wz = wn = 0; bound = false;
  let dx = p.x - L.x, dy = p.y - L.y, dz = p.z - L.z;
  const far = Math.hypot(dx, dy, dz);
  if (L.m != M || far > v.length() * .08 + 1 || !fits(L.x, L.y, L.z, r, h)) {
    B.x = p.x; B.y = p.y; B.z = p.z; unstick(r, h);
  } else {
    B.x = L.x; B.y = L.y; B.z = L.z;
    const n = Math.max(1, Math.ceil(far / Math.min(.3, r * .5)));
    dx /= n; dy /= n; dz /= n;
    for (let s = 0; s < n; s++) {
      if (dx || dz) moveFlat(dx, dz, r, h);
      if (dy > 0 && !ceil) {
        const top = Math.ceil(B.y + h - SKIN * 2), y = B.y + dy;
        scan(B.x, y, B.z, r, h, STEP);
        if (deep > .0015 || lift > .004) { B.y = Math.max(B.y, top - h); if (!fits(B.x, B.y, B.z, r, h)) B.y = Math.min(y, top - h - SKIN); if (!fits(B.x, B.y, B.z, r, h)) B.y = y - dy; ceil = true; }
        else B.y = y;
        if (B.y > lid) { B.y = lid; ceil = true; }
      } else if (dy < 0) {
        const y = B.y;
        B.y = Math.max(0, y + dy);
        if (B.y == 0) ground = true;
        scan(B.x, B.y, B.z, r, h, STEP - dy + .01);
        if (lift > 0) { B.y += lift; ground = true; if (!fits(B.x, B.y, B.z, r, h)) B.y = y; }
        else if (!fits(B.x, B.y, B.z, r, h)) { B.y = y; ground = true; }
      }
    }
  }
  // standing test, and glue to stairs on the way down
  if (!ground && v.y <= .01) {
    const d = was ? .5 : .03;
    if (B.y <= d) { if (fits(B.x, 0, B.z, r, h)) { B.y = 0; ground = true; } }
    if (!ground) { const y = B.y - d; scan(B.x, y, B.z, r, h, STEP + d + .01); const at = y + lift; if (lift > 0 && lift <= d + .004 && fits(B.x, at, B.z, r, h)) { B.y = at; ground = true; } }
  }
  // hanging on a ledge by the toes: slip off it
  if (ground && B.y > .05) {
    scan(B.x, B.y - .02, B.z, r, h, STEP + .03);
    if (lift > 0 && liftD > .02 && floorAt(B.x, B.z, B.y + .05) < B.y - .06) { const s = Math.min(.05, (G.dt || .016) * 3); moveFlat(lnx * s, lnz * s, r, h); }
  }
  const wall = wn > 0 && Math.hypot(wx, wz) > .01;
  if (wall) {
    const q = Math.hypot(wx, wz); wx /= q; wz /= q;
    const into = v.x * wx + v.z * wz;
    if (into < 0) { v.x -= wx * into; v.z -= wz * into; }
  }
  if (bound) { if (Math.abs(B.x) >= M.bx - r - .002 && v.x * B.x > 0) v.x = 0; if (Math.abs(B.z) >= M.bz - r - .002 && v.z * B.z > 0) v.z = 0; }
  if (ceil && v.y > 0) v.y = 0;
  if (M.roof && v.y > 0) v.y = Math.min(v.y, Math.max(0, lid - B.y) * 5);   // a soft lid instead of a bump
  if (ground && v.y < 0) v.y = 0;
  L.wallN = null;
  if (wall) L.wallN = L.n.set(wx, 0, wz);
  else { scan(B.x, B.y, B.z, r + .09, h, STEP); if (deep > 0 && (pnx || pnz)) L.wallN = L.n.set(pnx, 0, pnz); }
  p.x = L.x = B.x; p.y = L.y = B.y; p.z = L.z = B.z;
  L.m = M; L.ground = ground; L.ceil = ceil; L.bound = bound;
  return L;
}
// highest floor at or below y
function floorAt(x, z, y = 99) {
  if (!M) return 0;
  const i = Math.floor(x) + HALF, k = Math.floor(z) + HALF;
  if (i < 0 || k < 0 || i >= N || k >= N) return 0;
  for (let j = Math.min(TALL - 1, Math.floor(y + .05)); j >= 0; j--) {
    const v = M.grid[cellAt(i, j, k)];
    if (v && filled(v)) { const t = topOf(v, j, x, z); if (t <= y + .05) return t; }
  }
  return 0;
}
function solid(x, y, z) {
  if (y < 0) return true;
  if (!M || Math.abs(x) >= M.bx || Math.abs(z) >= M.bz) return true;
  if (y >= TALL) return false;
  const j = Math.floor(y), v = M.grid[cellAt(Math.floor(x) + HALF, j, Math.floor(z) + HALF)];
  return !!v && filled(v) && y < topOf(v, j, x, z);
}
// d must be a unit vector
function ray(o, d, max = 200) {
  if (!M || !isFinite(o.x + o.y + o.z + d.x + d.y + d.z)) return null;
  let t = 0, end = max, kind = null, nx = 0, ny = 0, nz = 0;
  // the box of the arena: start at its edge when outside, stop at its edge when inside
  let t0 = 0, t1 = max, inside = Math.abs(o.x) <= M.bx && Math.abs(o.z) <= M.bz, bx = 0, bz = 0;
  for (const a of [0, 2]) {
    const p = a ? o.z : o.x, q = a ? d.z : d.x, e = a ? M.bz : M.bx;
    if (Math.abs(q) < 1e-9) { if (Math.abs(p) > e) t1 = -1; continue; }
    const u = (-Math.sign(q) * e - p) / q, w = (Math.sign(q) * e - p) / q;
    if (u > t0) t0 = u;
    if (w < t1) { t1 = w; bx = a ? 0 : -Math.sign(q); bz = a ? -Math.sign(q) : 0; }
  }
  if (inside && t1 < end) { end = Math.max(0, t1); kind = 'bound'; nx = bx; nz = bz; }
  if (d.y < -1e-6) { const f = -o.y / d.y; if (f >= 0 && f < end) { end = f; kind = 'floor'; nx = nz = 0; ny = 1; } }
  if (t0 <= Math.min(t1, end)) {
    for (const p of M.posts) {
      const x = o.x - p.x, z = o.z - p.z, a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, c = x * x + z * z - p.r * p.r, D = b * b - a * c;
      if (a < 1e-9 || D < 0) continue;
      const s = (-b - Math.sqrt(D)) / a, y = o.y + d.y * s;
      if (s >= 0 && s < end && y > 0 && y < p.h) { end = s; kind = 'block'; nx = (x + d.x * s) / p.r; ny = 0; nz = (z + d.z * s) / p.r; }
    }
    const stop = Math.min(end, t1);
    t = t0;
    const e = 1e-6;
    let i = Math.floor(o.x + d.x * (t + e)) + HALF, j = Math.floor(o.y + d.y * (t + e)), k = Math.floor(o.z + d.z * (t + e)) + HALF;
    const si = d.x > 0 ? 1 : -1, sj = d.y > 0 ? 1 : -1, sk = d.z > 0 ? 1 : -1;
    const di = Math.abs(1 / d.x), dj = Math.abs(1 / d.y), dk = Math.abs(1 / d.z);
    let ti = d.x ? (i - HALF + (d.x > 0 ? 1 : 0) - o.x) / d.x : Infinity, tj = d.y ? (j + (d.y > 0 ? 1 : 0) - o.y) / d.y : Infinity, tk = d.z ? (k - HALF + (d.z > 0 ? 1 : 0) - o.z) / d.z : Infinity;
    let fx = 0, fy = 0, fz = 0;
    for (let guard = 0; guard < 400 && t <= stop; guard++) {
      if (j >= TALL && d.y >= 0) break;
      const next = Math.min(ti, tj, tk);
      if (i >= 0 && k >= 0 && i < N && k < N && j >= 0 && j < TALL) {
        const v = M.grid[cellAt(i, j, k)];
        if (v && filled(v)) {
          const id = v == STATIC ? -1 : v - 1;
          if (id < 0 || !M.slope[id]) return { t, p: V(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), n: fx || fy || fz ? V(fx, fy, fz) : V(-d.x, -d.y, -d.z), kind: 'block', b: id };
          const a = o.y + d.y * t - topOf(v, j, o.x + d.x * t, o.z + d.z * t), b = o.y + d.y * next - topOf(v, j, o.x + d.x * next, o.z + d.z * next);
          if (a <= 1e-5 || b < 0) {
            const s = a <= 1e-5 ? t : t + a / (a - b) * (next - t);
            if (s <= stop) return { t: s, p: V(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s), n: a <= 1e-5 && (fx || fy || fz) ? V(fx, fy, fz) : V(-M.SX[id], 1, -M.SZ[id]).normalize(), kind: 'block', b: id };
          }
        }
      }
      t = next; fx = fy = fz = 0;
      if (ti <= tj && ti <= tk) { i += si; ti += di; fx = -si; } else if (tj <= tk) { j += sj; tj += dj; fy = -sj; } else { k += sk; tk += dk; fz = -sk; }
    }
  }
  if (!kind) return null;
  return { t: end, p: V(o.x + d.x * end, o.y + d.y * end, o.z + d.z * end), n: V(nx, ny, nz), kind, b: -1 };
}

// ------------------------------------------------------------------ floor and sky moods

const MOODS = { day: ['#1596d6', '#ffd9b0', '#fff0d0', 3], lava: ['#4a1550', '#ff8a5c', '#ffb070', 2.3], nuke: ['#5b1f6e', '#ff9a4d', '#ffc080', 2.6], moon: ['#3a2a8c', '#9fd8ff', '#e8f0ff', 2.7], ice: ['#2f7fd0', '#dff4ff', '#f2fbff', 3] };
for (const k in MOODS) for (let i = 0; i < 3; i++) MOODS[k][i] = new THREE.Color(MOODS[k][i]);
let mood = 'day', floor = null, lavaY = -.3, icy = false, warn = 0;
function setFloor(k) { floor = k == 'lava' ? 'lava' : null; world.floor = floor; warn = 0; if (floor) { lavaY = -.3; G.audio?.play?.('splash', { vol: .7, pitch: .5 }); } }
function stepMood(raw) {
  const k = mood != 'day' ? mood : floor == 'lava' || warn > 0 ? 'lava' : icy ? 'ice' : 'day', T = MOODS[k], a = 1 - Math.exp(-raw * (warn > 0 ? .6 : 2));
  if (warn > 0) warn -= raw;
  U.top.value.lerp(T[0], a); U.low.value.lerp(T[1], a); env.sun.color.lerp(T[2], a); env.sun.intensity = lerp(env.sun.intensity, T[3], a);
  G.scene.fog?.color.copy(U.low.value);
  U.ice.value = lerp(U.ice.value, icy ? 1 : 0, a); if (!icy && U.ice.value < .01) U.ice.value = 0;
  U.hot.value = lerp(U.hot.value, floor == 'lava' ? 1 : 0, a);
  lavaY = floor == 'lava' ? Math.min(.25, lavaY + raw * .4) : Math.max(-.3, lavaY - raw * .4);
  env.lava.visible = lavaY > 0; env.lava.position.y = lavaY + (lavaY >= .25 ? Math.sin(TIME.value * 1.3) * .03 : 0);
  world.lavaY = lavaY;
}

// ------------------------------------------------------------------ module

const world = {
  collide, ray, solid, blast, chip, state, setState, flatten, setFloor, rebuild,
  ground: (x, z, y) => floorAt(x, z, y),
  ice(on) { icy = !!on; world.slippery = icy; },
  mood(k) { mood = MOODS[k] ? k : 'day'; },
  // draw the city's shadows again, at another size when one is given
  shadows(n) {
    const s = env.sun.shadow;
    if (n && n != s.mapSize.x) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
    shadowDirty = true; shadowT = 9;
  },
  // is there room for a body at this place
  free: (p, r = .62, h = 2.9) => !!M && Math.abs(p.x) <= M.bx - r + .005 && Math.abs(p.z) <= M.bz - r + .005 && fits(p.x, p.y, p.z, r, h),
  slippery: false, floor: null, lavaY: -.3, bounds: { x: HALF, z: HALF },
  spawns: [], crates: [], spots: {}, pads: [],
  get map() { return M; }
};
function use(kind) {
  const next = maps[kind] || (maps[kind] = kind == 'yard' ? yard() : kind == 'duel' ? duel({ Plan, Batch, newMap, finish, land, palm, spot, stripe, mats }) : city());
  if (M && M != next) env.root.remove(M.root);
  M = next; env.root.add(M.root); restore(M);
  for (const k of ['spawns', 'crates', 'spots', 'pads']) world[k] = M[k];
  world.bounds.x = M.bx; world.bounds.z = M.bz;
  const e = M.land || (kind == 'yard' ? [30, 40] : [41, 41]), high = M.roof ? M.roof + 3.4 : 40;
  U.land.value.set(e[0], e[1], 12, 0);
  env.lava.scale.set(e[0] * 2 - 1, e[1] * 2 - 1, 1);
  env.fence.scale.set(M.bx * 2 + .3, high, M.bz * 2 + .3); env.fence.position.y = high / 2;
  env.rings.count = Math.min(16, M.pads.length);
  flush(M); shadowDirty = true; shadowT = 9;
}
export function init() {
  makeMaterials(); mats.sign.map = signTexture(); makeEnv();
  G.world = world;
  G.on('rebuild', onRebuild); G.on('brk', onBreak);
  G.on('chaos', d => { if (d.k == 'lava') warn = 6; });
  reset(G, 'menu');
}
export function reset(_, mode) {
  use(mode == 'practice' ? 'yard' : mode == 'duel' ? 'duel' : 'city');
  floor = null; world.floor = null; icy = false; world.slippery = false; mood = 'day'; warn = 0; lavaY = -.3;
  now = 0; popSound = 0; checkT = 0; epoch = 0;
  const cam = G.cam;
  cam.fov = mode == 'menu' ? 46 : G.save.data.set.fov || 85; cam.updateProjectionMatrix();
}
function shadowsUnder() {
  let n = 0;
  const put = (p, r) => {
    if (n >= 32 || !p) return;
    const y = floorAt(p.x, p.z, p.y + .3), k = clamp(1 - (p.y - y) / 26, .25, 1);
    tmpM.compose(tmpP.set(p.x, y + .09 + n * .0012, p.z), tmpQ.identity(), tmpS.setScalar(r * k)); env.blobs.setMatrixAt(n++, tmpM);
  };
  for (const p of G.players.values()) if (p.alive) put(p.p, .95 * p.scale);
  const L = G.vehicles?.list;
  if (L) for (const v of L) if (!v.dead) put(v.p, 2);
  env.blobs.count = n; if (n) env.blobs.instanceMatrix.needsUpdate = true;
}
export function update(_, dt) {
  const m = M, raw = G.raw || dt, t = TIME.value, cam = G.cam;
  if (!m) return;
  now += dt;
  if (dt > 0) {
    if (m.flat) stepFlatten(m, dt);
    for (const q of m.builds) { if (q.stop) pause(m, q); if (q.grow) stepGrow(m, q, dt); }
    if (m.pops.length) stepPops(m, dt);
    if ((checkT += dt) > .5) {
      checkT = 0;
      if (G.isHost && !m.flat) for (const q of m.builds) if ((q.lost > q.due || q.burnt && !q.grow) && !q.hard && now - q.hitAt > q.wait) { q.hitAt = now; G.send('rebuild', { b: q.i, s: Math.random() * 1e9 | 0 }); }
    }
  }
  if (m.rip?.length) stepRipple(m, raw);
  flush(m);
  if (shadowDirty && (shadowT += raw) > (G.low ? .6 : .2)) bake();
  stepMood(raw);
  for (const s of m.signs) if (s.obj) {
    const a = s.obj.scale.x, b = lerp(a, s.want ? 1 : 0, 1 - Math.exp(-raw * 9));
    s.obj.scale.setScalar(Math.max(b, .001)); s.obj.visible = b > .02; s.obj.rotation.y = t * .5;
  }
  if (m.ball) m.ball.rotation.set(Math.sin(t * .8) * .09, 0, Math.cos(t * .63) * .14);
  for (let i = 0; i < env.rings.count; i++) {
    const p = m.pads[i], k = (t * .8 + i * .37) % 1, s = 1.35 * (1 - k * .75);
    env.rings.setMatrixAt(i, tmpM.compose(tmpP.set(p.p.x, p.p.y + .45 + k * 2.2, p.p.z), tmpQ.identity(), tmpS.set(s, 1, s)));
  }
  env.rings.instanceMatrix.needsUpdate = true;
  shadowsUnder();
  if (G.mode == 'menu') {
    menuA += raw * .045;
    cam.position.set(Math.sin(menuA) * 66, 33 + Math.sin(menuA * 1.7) * 5, Math.cos(menuA) * 66); cam.up.set(0, 1, 0); cam.lookAt(0, 9, 0);
  }
  const c = cam.position;
  env.clouds.rotation.y = t * .004;
  env.fence.visible = G.mode != 'menu' && (Math.abs(c.x) > m.bx - 5.5 || Math.abs(c.z) > m.bz - 5.5 || c.y > (m.roof || 99) - 3);
  env.fence.material.uniforms.eye.value.copy(c);
}
