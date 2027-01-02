// The weather of a match: sky, light and fog over any map, things in the air around the camera, a quiet sound under it all
// and a little of it in the play. Only matches: Horror and Zombies have their own night. The host draws it, net.js tells
// the others. Everything that counts for play comes from G.time, which all pages share.
import * as THREE from 'three';
import { G, V, rng } from './core.ts';
import { TIME, toon, inkMat } from './toon.ts';
import { U } from './world/build.ts';
import { below } from './world/water.ts';
import { paint } from './rules.ts';
import { DRAWN, allowed, draw } from './weather.list.ts';

// top, horizon, sun colour and strength, light from above, from below and strength, fog, clouds
const LOOK = {
  night: {
    top: '#0a1238',
    low: '#2b3b78',
    sun: ['#a9c0ff', 1.15],
    hemi: ['#93a8f4', '#46346c', 0.95],
    fog: [35, 180],
    cloud: '#2e3c74',
    lit: 1,
    glow: 1,
  },
  rain: {
    top: '#46597a',
    low: '#93a5bd',
    sun: ['#cfdcf0', 1.3],
    hemi: ['#d2e0f4', '#6a6282', 1.3],
    fog: [28, 150],
    cloud: '#77869f',
    lit: 0.6,
    glow: 0.5,
  },
  sand: {
    top: '#b26c35',
    low: '#eab772',
    sun: ['#ffd59a', 1.9],
    hemi: ['#ffe8c2', '#a87048', 1.25],
    fog: [14, 95],
    lit: 0,
    glow: 0,
  },
  fog: {
    top: '#9db0c4',
    low: '#d5dde6',
    sun: ['#eef2ff', 1.3],
    hemi: ['#f0f5ff', '#948aa4', 1.4],
    fog: [9, 72],
    lit: 0.5,
    glow: 0.6,
  },
};
const tint = (k, dead) => {
  const c = (s) => new THREE.Color(s),
    L = (dead ? GRIM : LOOK)[k];
  return [c(L.top), c(L.low), c(L.sun[0]), L.sun[1]];
};
// Zombies and Horror have a light and a fog of their own, the weather only leans on them
const HAZE = { day: [5, 54], night: [5, 44], rain: [5, 46], sand: [3, 42], fog: [2, 32] };
const GRIM = {
  night: { top: '#080d24', low: '#27325c', sun: ['#9db2ff', 0.95], hemi: ['#7f92dc', '#3a3058', 0.8] },
  rain: { top: '#1f2c38', low: '#566a72', sun: ['#b9cbd6', 1.05], hemi: ['#b4c8d2', '#4e4a5e', 1.05] },
  sand: { top: '#6e3a1a', low: '#c27c3c', sun: ['#ffc582', 1.7], hemi: ['#f2cf9c', '#7c4c30', 1.15] },
  fog: { top: '#5f7268', low: '#93a58f', sun: ['#dfeccf', 1.1], hemi: ['#cfe0c4', '#5e5a66', 1.15] },
};
const SIGHT = { night: 45, rain: 70, sand: 55, fog: 36 };
const BED = { night: 'night', rain: 'rain', sand: 'sand', fog: 'wind' };
const N = 192,
  HALF = N / 2,
  MOST = 24,
  STRIKE = 17; // one lightning every STRIKE seconds of rain

let now = 'day',
  dirty = false,
  root,
  rain,
  sand,
  splashes,
  cards,
  stars,
  moon,
  glows,
  lanterns,
  ink,
  pools;
let spots = [],
  row = 0,
  mapRef = null,
  bedT = 0,
  gustK = 0,
  wx = 1,
  wz = 0,
  flashed = -1,
  rolled = -1;
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  ONE = V(1, 1, 1),
  P = V(),
  S = V(),
  E = new THREE.Euler(),
  _C = new THREE.Color();

// ---------- how high the roof is over every square metre, so that nothing falls indoors ----------
const high = new Uint8Array(N * N);
const heights = new THREE.DataTexture(high, N, N, THREE.RedFormat);
// true when something in that row changed
function measure(k) {
  const W = G.world;
  let changed = false;
  for (let i = 0; i < N; i++) {
    const h = Math.min(255, Math.ceil(W.ground(i - HALF + 0.5, k - HALF + 0.5) * 4));
    if (high[k * N + i] != h) {
      high[k * N + i] = h;
      changed = true;
    }
  }
  return changed;
}
function topAt(x, z) {
  const i = Math.floor(x) + HALF,
    k = Math.floor(z) + HALF;
  return i < 0 || k < 0 || i >= N || k >= N ? 0 : high[k * N + i] / 4;
}
// under the open sky
const open = (p) => p.y + 1.3 >= topAt(p.x, p.z);

// ---------- things in the air. The graphics card moves them all ----------
function cloudOf(n, mat, order = 3) {
  const g = new THREE.InstancedBufferGeometry(),
    r = rng(7 + n),
    a = new Float32Array(n * 3);
  for (let i = 0; i < a.length; i++) {
    a[i] = r();
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 3));
  g.instanceCount = n;
  const o = new THREE.Mesh(g, mat);
  o.frustumCulled = false;
  o.renderOrder = order;
  o.visible = false;
  (o as typeof o & { most?: number }).most = n;
  return o;
}
const air = (uniforms, vertex, fragment) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: 'attribute vec3 aR;varying vec2 vU;varying float vA;' + vertex,
    fragmentShader:
      'uniform vec3 uC;uniform float uOp;varying vec2 vU;varying float vA;void main(){' +
      fragment +
      '\n#include <colorspace_fragment>\n}',
  });
// streaks: rain falls, sand flies
const streaks = (n, box, vel, len, wide, color, op) => {
  const o = cloudOf(
    n,
    air(
      {
        uBox: { value: V(...box) },
        uOff: { value: V() },
        uVel: { value: V(...vel) },
        uH: { value: heights },
        uLen: { value: len },
        uWide: { value: wide },
        uC: { value: new THREE.Color(color) },
        uOp: { value: op },
      },
      `uniform vec3 uBox,uOff,uVel;uniform float uLen,uWide;uniform sampler2D uH;
    void main(){vec3 p=mod(aR*uBox+uOff-cameraPosition,uBox)-uBox*.5+cameraPosition;vec3 d=normalize(uVel),s=normalize(cross(d,p-cameraPosition));
    vec3 w=p+s*position.x*uWide+d*position.y*uLen*(.7+aR.x*.6);vU=vec2(position.x,position.y);vA=smoothstep(.7,3.,distance(p,cameraPosition));
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(p.y<texture2D(uH,(p.xz+96.)/192.).r*63.75)gl_Position=vec4(2.,2.,2.,1.);}`,
      'float a=uOp*vA*sin(vU.y*3.14159)*(1.-abs(vU.x)*1.2);gl_FragColor=vec4(uC,a);',
    ),
  );
  return o;
};
// rings where drops land
const rings = (n) =>
  cloudOf(
    n,
    air(
      { uT: TIME, uH: { value: heights }, uC: { value: new THREE.Color('#e8f6ff') }, uOp: { value: 0.7 } },
      `uniform float uT;uniform sampler2D uH;
  void main(){float k=uT*(1.8+aR.x)+aR.z,c=floor(k),f=fract(k);vec2 h=fract(aR.xy+c*vec2(.7548,.5698)),q=mod(h*30.-cameraPosition.xz,30.)-15.+cameraPosition.xz;
  float y=texture2D(uH,(q+96.)/192.).r*63.75;float s=.12+f*.5;vec3 w=vec3(q.x+position.x*s,y+.05,q.y+(position.y-.5)*s);vU=vec2(position.x*2.,position.y*2.-1.);vA=1.-f;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(y>cameraPosition.y+6.)gl_Position=vec4(2.,2.,2.,1.);}`,
      'float d=length(vU),a=uOp*vA*step(abs(d-.78),.17);if(a<.01)discard;gl_FragColor=vec4(uC,a);',
    ),
    2,
  );
// big soft lumps that drift by
const drift = (n) =>
  cloudOf(
    n,
    air(
      { uOff: { value: V() }, uC: { value: new THREE.Color() }, uOp: { value: 0.16 } },
      `uniform vec3 uOff;
  void main(){vec2 q=mod(aR.xz*56.+uOff.xz-cameraPosition.xz,56.)-28.+cameraPosition.xz;vec3 p=vec3(q.x,max(.4,cameraPosition.y-4.)+aR.y*5.,q.y);
  float s=7.+aR.y*7.;vec4 m=viewMatrix*vec4(p,1.);m.xy+=vec2(position.x,(position.y-.5)*.45)*s;vU=vec2(position.x*2.,position.y*2.-1.);
  float far=length(q-cameraPosition.xz);vA=smoothstep(4.,13.,far)*(1.-smoothstep(20.,28.,far));gl_Position=projectionMatrix*m;}`,
      'float d=length(vU+vec2(0.,.12*sin(vU.x*7.)));float a=uOp*vA*(1.-smoothstep(.35,1.,d));if(a<.004)discard;gl_FragColor=vec4(uC,a);',
    ),
    4,
  );

// ---------- night: stars, a moon, and lamps that come on ----------
function makeStars() {
  const r = rng(5),
    p = [];
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.283,
      h = 0.1 + r() * 0.9,
      w = Math.sqrt(1 - h * h);
    p.push(Math.cos(a) * w * 300, h * 300, Math.sin(a) * w * 300);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const o = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color: '#dfe8ff',
      size: 2.4,
      sizeAttenuation: false,
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = -8;
  o.visible = false;
  return o;
}
function makeGlows() {
  const g = new THREE.BufferGeometry(),
    a = new THREE.BufferAttribute(new Float32Array(MOST * 3), 3);
  a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', a);
  g.setDrawRange(0, 0);
  const o = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uH: { value: 500 }, uK: { value: 1 } },
      vertexShader:
        'uniform float uH;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(2.6*uH/max(.1,-m.z),3.,220.);}',
      fragmentShader:
        'uniform float uK;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=(pow(1.-d,2.2)*.7+step(d,.2)*.4)*uK;gl_FragColor=vec4(vec3(1.,.6,.2)*a,1.);\n#include <colorspace_fragment>\n}',
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = 5;
  return o;
}
// a paper lantern that floats, for maps without lamps of their own
function lanternShape() {
  const list = [
    [new THREE.SphereGeometry(0.34, 14, 10).scale(1, 1.15, 1), '#ffd36b'],
    [new THREE.CylinderGeometry(0.17, 0.22, 0.12, 12), '#ee2f78', 0, 0.4, 0],
    [new THREE.CylinderGeometry(0.22, 0.17, 0.12, 12), '#ee2f78', 0, -0.4, 0],
    [new THREE.TorusGeometry(0.345, 0.022, 5, 20).rotateX(Math.PI / 2), '#ff9a3c'],
    [new THREE.TorusGeometry(0.09, 0.025, 5, 12), '#3a2a66', 0, 0.54, 0],
    [new THREE.CylinderGeometry(0.02, 0.02, 0.2, 5), '#3a2a66', 0, -0.55, 0],
    [new THREE.SphereGeometry(0.07, 8, 6), '#ffcb1f', 0, -0.68, 0],
  ];
  const o = paint(list),
    a = o.geo.attributes.aM;
  // unlit: the lantern is its own light
  for (let i = 0; i < a.count; i++) {
    a.setZ(i, 1);
  }
  return o;
}
function findSpots(m) {
  const W = G.world,
    own = m.glow || m.lamps;
  if (own?.length) {
    return own.slice(0, MOST).map((p) => ({ p: Array.isArray(p) ? V(...p) : V(p.x, p.y, p.z), own: true }));
  }
  const r = rng(11),
    l = [];
  for (const s of [...(W.crates || []), ...(W.spawns || [])]
    .map((s) => [r(), s])
    .sort((a, b) => a[0] - b[0])
    .map((q) => q[1])) {
    const y = W.ground(s.x, s.z, s.y + 1);
    if (l.length < 12 && !W.hazard(s.x, y, s.z) && l.every((q) => q.p.distanceTo(s) > 13)) {
      l.push({ p: V(s.x + 1.2, y + 3.8, s.z), own: false });
    }
  }
  return l;
}
function lamps() {
  spots = findSpots(G.world.map);
  const a = glows.geometry.attributes.position;
  let n = 0;
  spots.forEach((s, i) => {
    a.setXYZ(i, s.p.x, s.p.y, s.p.z);
    const y = G.world.ground(s.p.x, s.p.z, s.p.y) + 0.08 + i * 0.002;
    pools.setMatrixAt(i, M4.compose(P.set(s.p.x, y, s.p.z), Q.identity(), S.set(4.5, 1, 4.5)));
    if (!s.own) {
      n++;
    }
  });
  a.needsUpdate = true;
  glows.geometry.setDrawRange(0, spots.length);
  pools.count = spots.length;
  pools.instanceMatrix.needsUpdate = true;
  lanterns.count = ink.count = n;
}

// ---------- putting it on and taking it off ----------
function clear() {
  for (const o of [rain, sand, splashes, cards, stars, moon, glows, lanterns, ink, pools]) {
    o.visible = false;
  }
  U.lit.value = 0;
  if (G.world) {
    G.world.wx = null;
  }
}
function apply() {
  const W = G.world,
    m = W?.map,
    L = LOOK[now];
  if (!m) {
    return;
  }
  clear();
  m.haze = G.mode == 'zombie' ? HAZE[now] : null;
  if (G.mode == 'horror') {
    return scary();
  }
  if ((!L && !dirty) || !G.scene.fog) {
    return;
  }
  strength(1);
  const env = W.env,
    f = G.scene.fog as THREE.Fog;
  W.day();
  env.clouds.visible = !m.stars && !m.night;
  env.clouds.material.color.set('#fff');
  f.near = 90;
  f.far = 330;
  dirty = !!L;
  if (!L) {
    return;
  }
  // a map that is a night of its own only gets darker weather
  const dead = G.mode == 'zombie',
    dim = m.night && !dead ? 0.45 : 1,
    T = tint(now, dead),
    H = (dead ? GRIM[now] : L).hemi;
  T[0].multiplyScalar(dim);
  T[1].multiplyScalar(dim);
  T[3] *= dim;
  W.wx = T;
  U.top.value.copy(T[0]);
  U.low.value.copy(T[1]);
  env.sun.color.copy(T[2]);
  env.sun.intensity = T[3];
  env.hemi.color.set(H[0]);
  env.hemi.groundColor.set(H[1]);
  env.hemi.intensity = H[2] * (m.night && !dead ? 0.75 : (now == 'night' && m.dusk) || 1);
  f.color.copy(T[1]);
  [f.near, f.far] = m.haze || L.fog;
  env.clouds.visible = !!L.cloud && !m.stars && !m.night;
  if (L.cloud) {
    env.clouds.material.color.set(L.cloud);
  }
  U.lit.value = L.lit;
  rain.visible = splashes.visible = now == 'rain';
  sand.visible = now == 'sand';
  cards.visible = now == 'fog' || now == 'sand';
  cards.material.uniforms.uC.value.copy(T[1]);
  cards.material.uniforms.uOp.value = now == 'fog' ? 0.24 : 0.17;
  if (now == 'rain' || now == 'sand') {
    for (let k = 0; k < N; k++) {
      measure(k);
    }
    heights.needsUpdate = true;
    row = 0;
  }
  stars.visible = now == 'night' && !m.stars;
  moon.visible = now == 'night' && !m.night && !m.stars;
  if (L.glow) {
    lamps();
    glows.material.uniforms.uK.value = L.glow;
    glows.visible = pools.visible = lanterns.visible = ink.visible = spots.length > 0;
    pools.material.opacity = L.glow * 0.4;
  }
}
// Horror keeps its own night (js/horror/look.js): here only what falls and drifts, and faint, so that it stays dark
function scary() {
  rain.visible = splashes.visible = now == 'rain';
  sand.visible = now == 'sand';
  cards.visible = now == 'fog' || now == 'sand';
  cards.material.uniforms.uC.value.set(now == 'sand' ? '#4a3420' : '#3a4560');
  cards.material.uniforms.uOp.value = 0.2;
  strength(0.3);
  if (now == 'rain' || now == 'sand') {
    for (let k = 0; k < N; k++) {
      measure(k);
    }
    heights.needsUpdate = true;
    row = 0;
  }
}
// how bright the streaks are
function strength(k) {
  for (const o of [rain, sand, splashes]) {
    const u = o.material.uniforms.uOp;
    u.full ??= u.value;
    u.value = u.full * k;
  }
}
const playing = () => G.mode != 'menu' && G.mode != 'den';
function set(k) {
  const m = G.world?.map;
  k = playing() && DRAWN.includes(k) && allowed(G.mapId, m, G.mode).includes(k) ? k : 'day';
  if (k == now && mapRef === m) {
    return;
  }
  now = k;
  mapRef = m;
  apply();
}

// ---------- what it does to the play ----------
// the gusts of a sandstorm, the same on every page
function gust() {
  const t = G.time,
    k = Math.max(0, Math.min(1, (Math.sin(t * 0.55) + Math.sin(t * 0.23 + 2) - 0.5) / 1.2)),
    a = Math.sin(t * 0.041) * 2.4 + 0.6;
  wx = Math.cos(a);
  wz = Math.sin(a);
  return k;
}
function push(dt) {
  if (!(dt > 0) || !(gustK > 0) || G.phase != 'play') {
    return;
  }
  const s = 2.4 * gustK * dt;
  for (const p of G.players.values()) {
    if (
      !p.alive ||
      p.dummy ||
      !G.mine(p) ||
      p.move == 'ride' ||
      G.vehicles?.of?.(p.id) ||
      G.variant?.still?.(p) ||
      !open(p.p)
    ) {
      continue;
    }
    p.p.x += wx * s;
    p.p.z += wz * s;
  }
}

// ---------- what is heard ----------
// what the place itself sounds like, while the sky has nothing to say
function placeSound() {
  if (G.mode == 'menu') {
    return '';
  }
  if (G.world?.floor == 'lava' || G.mapId == 'volcano') {
    return 'lava';
  }
  return G.world?.map?.deep != null ? 'sea' : '';
}
function loop() {
  // the match is over: the results have sounds of their own
  if (G.phase == 'results') {
    return G.audio?.bed?.('');
  }
  const p = G.cam.position,
    under = now == 'rain' && p.y + 0.5 < topAt(p.x, p.z);
  let loud;
  if (now == 'sand') {
    loud = 0.45 + gustK * 0.55;
  } else if (under) {
    loud = 0.55;
  } else {
    loud = 1;
  }

  G.audio?.bed?.(BED[now] || placeSound(), loud, under);
}
// far off lightning, at the same moment on every page: the flash, and the thunder a beat behind it
function storm() {
  const n = Math.floor(G.time / STRIKE),
    r = rng(n * 97 + 3),
    age = G.time - n * STRIKE - 2 - r() * (STRIKE - 6);
  if (n != flashed && age >= 0 && age < 0.4) {
    flashed = n;
    G.fx?.flash?.('#eaf2ff', 0.16);
  }
  if (n != rolled && age >= 1.1 && age < 1.6) {
    rolled = n;
    G.audio?.play?.('horror_thunder', { own: true, vol: 0.3 + r() * 0.3 });
  }
}

/** Called once by main.ts: builds rain, sand, fog, stars and hangs G.weather on the game. */
export function init() {
  heights.needsUpdate = true;
  root = new THREE.Group();
  rain = streaks(900, [34, 22, 34], [3, -24, 1.5], 0.9, 0.028, '#d6ecff', 0.6);
  sand = streaks(600, [34, 14, 34], [16, -0.6, 0], 1.1, 0.035, '#ffe0a8', 0.55);
  splashes = rings(220);
  cards = drift(26);
  stars = makeStars();
  moon = new THREE.Mesh(
    new THREE.CircleGeometry(11, 30),
    new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false, depthWrite: false }),
  );
  moon.renderOrder = -7;
  moon.frustumCulled = false;
  moon.visible = false;
  glows = makeGlows();
  const shape = lanternShape();
  lanterns = new THREE.InstancedMesh(shape.geo, toon(), MOST);
  ink = new THREE.InstancedMesh(shape.ink, inkMat(0.03), MOST);
  ink.instanceMatrix = lanterns.instanceMatrix;
  const disc = new THREE.RingGeometry(0, 1, 24, 4).rotateX(-Math.PI / 2),
    p = disc.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.fill(Math.max(0, 1 - Math.hypot(p.getX(i), p.getZ(i))) ** 1.3, i * 3, i * 3 + 3);
  }
  disc.setAttribute('color', new THREE.BufferAttribute(c, 3));
  pools = new THREE.InstancedMesh(
    disc,
    new THREE.MeshBasicMaterial({
      color: '#ffb452',
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    MOST,
  );
  for (const o of [lanterns, ink, pools]) {
    o.frustumCulled = false;
    o.visible = false;
    o.count = 0;
  }
  pools.renderOrder = 2;
  root.add(rain, sand, splashes, cards, stars, moon, glows, lanterns, ink, pools);
  G.scene.add(root);
  G.weather = {
    get now() {
      return now;
    },
    set,
    // another one for the next wave or round, only when it is left to chance
    next: () => roll(now),
    // how far a bot sees
    get sight() {
      return SIGHT[now] || 1e9;
    },
    // how well feet hold: wet ground under the open sky is a little slippery
    grip: (p) => (now == 'rain' && open(p) ? 0.55 : 1),
    open,
  };
}
// what the host's setting brings. A mission looks the same on every try
function roll(not?) {
  const want = G.variants?.id == 'adventure' ? 'day' : G.net?.opts.sky || 'mix';
  return want == 'mix' ? draw(G.mapId, G.world?.map, G.mode, not) : want;
}
/** Every new game: clear day, then the host draws the weather. */
export function reset() {
  now = 'day';
  mapRef = null;
  gustK = 0;
  flashed = rolled = -1;
  apply();
  if (!playing() || !G.isHost) {
    return;
  }
  // a mission looks the same on every try
  set(roll());
}
/** Every frame: falling things, fog, lightning and the sound bed. */
export function update() {
  const raw = G.raw || 0,
    t = TIME.value,
    cam = G.cam;
  if ((bedT -= raw) < 0) {
    bedT = 0.15;
    loop();
  }
  if (now == 'day' || !playing()) {
    return;
  }
  const f = G.scene.fog as THREE.Fog,
    L = LOOK[now];
  if (!f) {
    return;
  }
  // with the eyes under water the water says how far you see
  if (G.mode != 'horror' && !below()) {
    [f.near, f.far] = G.world.map.haze || L.fog;
  }
  if (now == 'rain' || now == 'sand') {
    // what breaks and grows back changes where it can fall: a few rows each frame
    for (let i = 0; i < 4; i++) {
      if (measure(row)) {
        heights.needsUpdate = true;
      }
      row = (row + 1) % N;
    }
  }
  if (now == 'rain') {
    if (G.mode != 'horror') {
      storm();
    }
    const u = rain.material.uniforms,
      o = u.uOff.value,
      v = u.uVel.value,
      b = u.uBox.value;
    o.set((o.x + v.x * raw) % b.x, (o.y + v.y * raw) % b.y, (o.z + v.z * raw) % b.z);
    rain.geometry.instanceCount = G.low ? 400 : rain.most;
    splashes.geometry.instanceCount = G.low ? 90 : splashes.most;
  }
  if (now == 'sand') {
    gustK = gust();
    const u = sand.material.uniforms,
      o = u.uOff.value,
      v = u.uVel.value,
      b = u.uBox.value,
      s = 9 + gustK * 17;
    v.set(wx * s, -0.6, wz * s);
    o.set((o.x + v.x * raw) % b.x, (o.y + v.y * raw + b.y) % b.y, (o.z + v.z * raw) % b.z);
    sand.geometry.instanceCount = Math.round((G.low ? 280 : sand.most) * (0.5 + gustK * 0.5));
    push(G.dt);
  }
  if (cards.visible) {
    const o = cards.material.uniforms.uOff.value,
      sx = now == 'sand' ? wx * (4 + gustK * 8) : 0.9,
      sz = now == 'sand' ? wz * (4 + gustK * 8) : 0.35;
    o.set((o.x + sx * raw) % 56, 0, (o.z + sz * raw) % 56);
    cards.geometry.instanceCount = G.low ? 12 : cards.most;
  }
  if (stars.visible) {
    stars.position.copy(cam.position);
    stars.material.opacity = 0.8 + Math.sin(t * 2.3) * 0.15;
    moon.position.set(cam.position.x + 150, cam.position.y + 140, cam.position.z - 190);
    moon.lookAt(cam.position);
  }
  if (glows.visible) {
    glows.material.uniforms.uH.value = (G.H * G.dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    glows.material.uniforms.uK.value = L.glow * (0.94 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.02);
    // lanterns bob and turn, their light with them
    const a = glows.geometry.attributes.position;
    let n = 0;
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      if (s.own) {
        continue;
      }
      const y = s.p.y + Math.sin(t * 1.4 + i * 1.7) * 0.18;
      lanterns.setMatrixAt(
        n++,
        M4.compose(
          P.set(s.p.x, y, s.p.z),
          Q.setFromEuler(E.set(Math.sin(t * 1.1 + i) * 0.08, t * 0.3 + i, Math.cos(t * 0.9 + i) * 0.08)),
          ONE,
        ),
      );
      a.setY(i, y);
    }
    if (n) {
      lanterns.instanceMatrix.needsUpdate = true;
      a.needsUpdate = true;
    }
  }
}
