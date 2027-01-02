import * as THREE from 'three';
import type { Dict } from '../types/game.ts';
import { toon, inkMat } from '../toon.ts';
import { V, clamp, lerp, rr, pick, rng } from '../core.ts';

// How a monke goes. The skin on the weapon that knocked it out picks one of these little shows. Only looks and sounds: nothing in
// here is known to the rules, so a show may be skipped, cut short or look different on another screen. README.md says how to add one.
//
// endOf(skin) -> name of its show or null, play(monke, skin, {...}) -> a running show {step(dt), stop()} or null (then the classic pop)
// A show moves the real monke (feet `off`, turns `rot`, `size`), bends and paints it with uniforms every body has (shade, below),
// and puts up props from the gear of the skins, drawn in one go for everybody: prop(name, ...) each frame, nothing to clean up.

const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, max, min, abs, floor, exp } = Math;
const MOST = 4,
  FAR = 70; // shows at once, and how far away one is worth it
const ss = (x, a, b) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; // arrives a little too far and comes back
const UP = V(0, 1, 0);
const A = V(),
  B = V(),
  C = V(),
  D = V(),
  H = V(),
  R = V(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  Q3 = new THREE.Quaternion();
const E = new THREE.Euler(0, 0, 0, 'YXZ'),
  M = new THREE.Matrix4();

// ---------- what each skin does, by its number: [show, colours, more]
const WHO: any[] = [
  null,
  ['balloon', ['#ff6fb5', '#ffc2e2', '#ffffff'], { gum: 1 }], // Bubblegum drip
  ['disco', ['#ee2f78', '#4be1ff', '#ffcb1f', '#7c3df0']], // Disco
  ['melt', ['#ff5a1e', '#ffcf3a', '#3a0d18'], { hot: 1 }], // Lava
  ['bubble', ['#a8ecff', '#4fc4f5']], // Aquarium
  ['hole', ['#4be1ff', '#7c3df0', '#ffd9f5'], { rocks: ['planet', 'moon', 'moon'] }], // Galaxy
  ['zap', ['#ffe52e', '#fff9c8']], // Thunder
  ['statue', ['#ffc21f', '#fff0a0'], { bits: 'a_coin' }], // Liquid gold
  ['ice', ['#a9ecff', '#ffffff'], { bits: ['a_shard'] }], // Ice crystal
  ['glitch', ['#ff3fa4', '#3dffe0', '#ffe23a'], { neon: 1 }], // Neon
  ['pixel', ['#35c46a', '#ffcb1f', '#ee2f78']], // Pixel
  ['glitch', ['#8ffaff', '#c9a8ff', '#ffb8f0'], { holo: 1 }], // Hologram
  ['glitch', ['#1ff4ff', '#ff2fd0', '#ffffff']], // Glitch
  ['snack', ['#e8273f', '#fff6f0'], { bits: ['a_cane', 'a_mint'] }], // Candy cane
  ['snack', ['#6b3a1f', '#a5673a'], { bits: ['a_choc', 'a_berry'], solid: '#7a4526' }], // Chocolate
  ['snack', ['#ff6fb5', '#f2b867'], { bits: ['a_donut'] }], // Donut
  ['snack', ['#ff4d5e', '#35a84a', '#1c1230'], { bits: ['a_melon', 'a_seed'] }], // Watermelon
  ['snack', ['#ffc94a', '#e0452a'], { bits: ['a_pizza', 'a_cheese'] }], // Pizza
  ['melt', ['#7be83a', '#c9ff7a', '#2f9a2a'], { bits: ['a_goo', 'a_goo', 'a_eye'] }], // Slime
  ['petals', ['#3fae3a', '#9be05a'], { bits: ['a_leaf', 'a_leaf', 'a_bloom'], big: 1.5 }], // Jungle vines
  ['petals', ['#ff9cc6', '#ffd9ea'], { bits: ['a_petal'], big: 3 }], // Cherry blossom
  ['slash', ['#8fd44a', '#eaffc2'], { bits: 'a_shoot' }], // Bamboo
  ['bees', ['#ffb21a', '#ffe08a']], // Honeycomb
  ['plank', ['#4fc4f5', '#eafaff'], { mark: 'b_lamp' }], // Wood and rope
  ['flat', ['#c99a5e', '#e8c795'], { bits: 'b_flap' }], // Cardboard
  ['bricks', ['#e8273f', '#ffcb1f', '#2f6df6']], // Toy bricks
  ['balloon', ['#ff4d6d', '#ffffff'], { bits: 'b_loon' }], // Balloon animal
  ['plush', ['#ffffff', '#ffcf5a']], // Plush
  ['melt', ['#ff2f8a', '#2fd6ff', '#ffe02e', '#7c3df0'], { paint: 1, bits: ['b_can', 'b_can2'] }], // Graffiti
  ['flat', ['#fff6e6', '#ffe11f'], { pow: 1, bits: 'b_bang' }], // Comic book
  ['crane', ['#fffaf0', '#e5263b']], // Origami
  ['ice', ['#8f9bff', '#ffb31a', '#ff1f4d', '#14a4f0', '#0aa57a'], { bits: ['a_shard'], glass: 1 }], // Stained glass
  ['slash', ['#ff8a1e', '#fff0c8'], { claws: 1, bits: 'b_tooth' }], // Tiger stripe
  ['shark', ['#2f8fe6', '#dff6ff']], // Shark
  ['zap', ['#ff7a1e', '#ffd24a'], { fire: 1 }], // Dragon scales
  ['bones', ['#fff0d2', '#3dffa2']], // Skeleton
  ['ghost', ['#7dffd0', '#effffb']], // Haunted ghost
  ['plank', ['#2f8fe6', '#ffffff'], { mark: 'c_flag' }], // Pirate
  ['slash', ['#ffffff', '#ffdf7a'], { bits: 'star' }], // Samurai
  ['robot', ['#c3cede', '#3dffe0'], { bits: ['c_nut', 'c_claw'] }], // Robot
  ['robot', ['#d9a04a', '#fff3d8'], { bits: ['c_cog', 'c_cogb'], steam: 1 }], // Steampunk
  ['robot', ['#b0603a', '#ffb45a'], { bits: ['c_nut', 'c_tap'], steam: 1 }], // Rusty junk
  ['robot', ['#2fa86a', '#7dffb0'], { bits: ['c_led', 'c_cap', 'c_bit'] }], // Circuit board
  ['rainbow', ['#ff4d5e', '#ff9a1f', '#ffe02e', '#35c46a', '#2f8df6', '#8c5cf0']], // Rainbow
  ['rainbow', ['#ffe27a', '#ffb347', '#ff7a4d', '#f04a78', '#a03aa0', '#5a2a9a'], { sun: 1 }], // Sunset
  ['petals', ['#3dffb0', '#a06bff', '#4be1ff'], { bits: ['c_glint'], big: 2.4, rise: 1 }], // Aurora
  ['zap', ['#ffe52e', '#8fd4ff'], { cloud: 1 }], // Storm cloud
  ['hole', ['#ff8a22', '#c23fb8', '#fffbe0'], { rocks: ['c_rock', 'c_rock', 'c_rock'] }], // Black hole
  ['ice', ['#d9fbff', '#ffffff'], { bits: ['c_gem'], gem: 1 }], // Diamond
  ['statue', ['#cfd9ee', '#ffffff'], { bits: 'c_drop' }], // Chrome
  ['robot', ['#c07a2c', '#ffd58a'], { bits: ['h_scrap', 'h_plate'], steam: 1 }], // Scrapyard
  ['melt', ['#c3d0e4', '#ffffff', '#5f6d87'], { bits: ['h_drop', 'h_blob'] }], // Quicksilver
  ['statue', ['#ffc21f', '#fff0a8'], { bits: 'h_coin' }], // Royal flush
  ['ice', ['#cfeeff', '#ffffff'], { bits: ['h_ice'] }], // Frostforge
  ['prism', ['#ff4d5e', '#ff9a1f', '#ffe02e', '#35c46a', '#2f8df6', '#8c5cf0']], // Prism
  ['tempest', ['#fff04a', '#7fd8ff', '#6a4cff']], // Stormcaller
  ['kong', ['#ff4a0a', '#ffd23a', '#241a30']], // Kong
  ['melt', ['#ff6a0a', '#ffd23a', '#231a28'], { hot: 1 }], // Molten
  ['statue', ['#ffc21f', '#fff0a8'], { bits: 'i_cup' }], // Trophy case
  ['rainbow', ['#ff1440', '#ff8a1e', '#1fb4ff', '#27d977']], // Mood ring
  ['bubble', ['#d4f6ff', '#3ed0f2']], // Fish tank
  ['ghost', ['#6dffb8', '#eefcff']], // Haunted
  ['flat', ['#1c52c8', '#f4f8ff'], { bits: 'i_ruler' }], // Blueprint
  ['statue', ['#ffc91f', '#ffe884'], { bits: 'i_star' }], // Gold finish
  // prestige
  ['ooze', ['#6fe016', '#c6ff4a', '#1f6a10']], // Biohazard
  ['gulp', ['#17e070', '#ffd21a', '#04503a']], // Viper
  ['lights', ['#ff1f38', '#ffffff', '#0b0910']], // Blackout
  ['hellpit', ['#ff6a0a', '#ffd23a', '#2a1218']], // Hellfire
  ['kraken', ['#12e8d8', '#ff4fd0', '#0b0a3a']], // Kraken
];
// prestige VI to X, by their numbers
Object.assign(WHO, {
  69: ['rewind', ['#e0a436', '#fff0c0', '#8a4a22']], // Clockwork
  70: ['warband', ['#d8202c', '#f2e2b4', '#2a2433']], // Warlord
  71: ['nova', ['#ff8a14', '#fff8d0', '#ff3da5', '#8a5ac8']], // Supernova
  72: ['reap', ['#6affc0', '#e8fff4', '#1a1e3a']], // Reaper
  73: ['judged', ['#ffc21f', '#fff6dc', '#ff4fb0']], // Ape god
});
// only for Zombies and Horror
Object.assign(WHO, {
  74: ['turned', ['#86d81e', '#eaff8a', '#7a1c90']], // Infected
  75: ['boarded', ['#ff9a14', '#ffe27a', '#6a4428']], // Last stand
  76: ['dragged', ['#6a58aa', '#eef8ff', '#0c0818']], // Nightmare
  77: ['moonrise', ['#ff2038', '#ff9a7a', '#1a0c20']], // Blood moon
});
export const endOf = (skin) => WHO[skin]?.[0] || null;

// the short of it, for what has no monke to move (a zombie): the colours and the sound of the show, just as capped
const lit = [];
export function light(skin, p, size = 1) {
  const who = WHO[skin],
    now = performance.now();
  while (lit.length && now - lit[0] > 900) {
    lit.shift();
  }
  if (!who || lit.length >= (G.low ? 2 : MOST) || G.cam.position.distanceTo(p) > FAR) {
    return;
  }
  lit.push(now);
  const [name, cols] = who,
    at = V(p.x, p.y + 1.4 * size, p.z);
  G.audio?.play?.('end_' + name, { p: at, vol: 0.8 });
  G.fx?.ring?.(at, 3 * size, 0.4, cols[0]);
  for (let i = 14; i--;) {
    G.fx?.cube?.({
      p: V(at.x + rr(-0.4, 0.4), at.y + rr(-0.5, 0.5), at.z + rr(-0.4, 0.4)),
      v: V(rr(-6, 6), rr(3, 11), rr(-6, 6)),
      s: rr(0.12, 0.3) * size,
      c: pick(cols),
      life: rr(0.6, 1.2),
      g: 24,
    });
  }
  for (let i = 10; i--;) {
    const d = V(rr(-1, 1), rr(-0.3, 1), rr(-1, 1)).normalize();
    G.fx?.spark?.({
      p: at.clone(),
      v: d.multiplyScalar(rr(8, 15)),
      s: rr(1, 1.6),
      life: rr(0.2, 0.4),
      c: pick(cols),
      drag: 3,
      line: 1.1,
    });
  }
}

// ---------- bending and painting a monke, part of the shader of every body and idle unless eM says so
// eM: x how it bends (0 not, see bent), y 1 = painted or cut. eD: middle and how far. eE, eX: depends on the bend
// eS: colour and how much of it. eL: world plane, what lies under it is cut away. eV: colour of cut edges, and how wide that is
// eK: shine, rainbow, scan lines, size of the crumbs. eZ: how crumbled 0..1, glow, and from which height over how many metres. eN: bites
const VEC = { eD: 4, eE: 4, eX: 3, eS: 4, eL: 4, eV: 4, eK: 4, eZ: 4 },
  KEYS = ['eM', 'eN', ...Object.keys(VEC)];
export function uniforms(u) {
  u.eM = { value: new THREE.Vector2() };
  for (const k in VEC) {
    u[k] = { value: VEC[k] == 3 ? V() : new THREE.Vector4() };
  }
  u.eN = { value: [0, 1, 2].map(() => new THREE.Vector4()) };
  plain(u);
}
function plain(u) {
  u.eM.value.set(0, 0);
  for (const k in VEC) {
    u[k].value.set(0, 0, 0, 0);
  }
  u.eL.value.w = -1;
  u.eK.value.w = 0.2;
  u.eZ.value.w = 3;
  for (const v of u.eN.value) {
    v.set(0, 0, 0, 0);
  }
}
const VERT = `uniform vec2 eM;uniform vec4 eD,eE;uniform vec3 eX;varying vec3 vW;varying float vB;
vec3 bent(vec3 w){
  vec3 d=w-eD.xyz;float k=eD.w;
  // into a hole: what is nearest goes first, so the rest is drawn out long
  if(eM.x<1.5){float r=length(d),q=clamp(k*2.-r/eE.x,0.,1.);q*=q;float a=q*eE.y,c=cos(a),s=sin(a);d.xz=mat2(c,-s,s,c)*d.xz;return eD.xyz+d*(1.-q);}
  // slices that jump sideways
  if(eM.x<2.5){float h=fract(sin(floor(d.y*eE.x)*12.9898+eE.y*78.233)*43758.5453)-.5;vB=h;return w+eX*h*k;}
  // melts onto the floor
  if(eM.x<3.5){float h=max(d.y,0.),a=atan(d.z,d.x+.0001);d.xz*=1.+k*k*(eE.x*(1.-.6*h/eE.y)+.25*sin(a*5.+eE.z));d.y=.04+h*(1.-k)*(1.-.3*k*sin(a*3.+eE.z));return eD.xyz+d;}
  // blown up round
  if(eM.x<4.5)return eD.xyz+mix(d,d/(length(d)+.0001)*eE.x,k);
  // a stiff piece of it moves by eE and turns around eX
  float c=cos(eE.w),s=sin(eE.w);return eD.xyz+eE.xyz+d*c+cross(eX,d)*s+eX*dot(eX,d)*(1.-c);
}
`,
  FRAG = `uniform vec2 eM;uniform vec4 eS,eL,eV,eK,eZ,eN[3];varying vec3 vW;varying float vB;
`,
  CUT = `void main() {
float eg=0.;
if(eM.y>.5){
  float d=dot(vW,eL.xyz)-eL.w;if(d<0.||fwidth(vB)>.0005)discard;if(d<eV.w)eg=1.;
  for(int i=0;i<3;i++)if(eN[i].w>0.){vec3 q=vW-eN[i].xyz;if(length(q)+.09*eN[i].w*abs(sin(atan(q.y,q.x+q.z)*6.))<eN[i].w)discard;}
  if(eZ.x>0.){vec3 c=floor(vW/eK.w);float h=.5*fract(sin(dot(c,vec3(127.1,311.7,74.7)))*43758.5453)+.5*(1.-clamp((vW.y-eZ.z)/eZ.w,0.,1.));if(h<eZ.x)discard;if(h<eZ.x+.05)eg=1.;}
  if(eK.z>0.&&fract(vW.y*7.-eK.y*2.)<.45*eK.z)discard;
}
`,
  PAINT = `if(eM.y>.5){
  vec3 q=eK.y>0.?clamp(abs(fract(vW.y*.3+eK.y+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.):eS.rgb;
  diffuseColor.rgb=mix(diffuseColor.rgb,q*(.75+.45*dot(diffuseColor.rgb,vec3(.333))),eS.a);glo=max(glo,eK.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,eV.rgb,eg);sk.a=max(max(sk.a*(1.-eS.a),eZ.y),eg);
}
#include <normal_fragment_maps>`;
// s: the shader of a toon or an ink material, after its own changes
export function shade(s) {
  s.vertexShader =
    VERT +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
vB=0.;vW=(modelMatrix*vec4(transformed,1.)).xyz;
if(eM.x>.5){mvPosition=viewMatrix*vec4(bent(vW),1.);gl_Position=projectionMatrix*mvPosition;}`,
    );
  s.fragmentShader =
    FRAG + s.fragmentShader.replace('void main() {', CUT).replace('#include <normal_fragment_maps>', PAINT);
}

// ---------- props: every kind is one instanced mesh and its outline
let G, tools, root, MAT, INKS;
const kinds = new Map(),
  OWN: Record<string, any> = {},
  hues = new Map(),
  WHITE = new THREE.Color('#fff');
const hue = (c) => {
  if (!c) {
    return WHITE;
  }
  let k = hues.get(c);
  if (!k) {
    hues.set(c, (k = new THREE.Color(c)));
  }
  return k;
};
function many(geo, mat, n, tinted?) {
  const o = new THREE.InstancedMesh(geo, mat, n);
  o.frustumCulled = false;
  o.count = 0;
  o.visible = false;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (tinted) {
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
  }
  root.add(o);
  return o;
}
function kind(name) {
  let k = kinds.get(name);
  if (k) {
    return k;
  }
  const own = OWN[name],
    geo = own?.geo || G.assets.geo[name],
    n = name == 'bar' ? 360 : 64;
  if (!geo) {
    return null;
  }
  k = { m: many(geo, own?.mat || MAT, n, !own?.mat), i: null };
  if (own?.mat) {
    k.m.renderOrder = 6;
  }
  const line = own ? own.ink : G.assets.ink[name];
  if (line) {
    k.i = many(line, INKS, n);
    k.i.instanceMatrix = k.m.instanceMatrix;
  }
  kinds.set(name, k);
  return k;
}
function propM(name, m, c) {
  const k = kind(name),
    i = k ? k.m.count : 0;
  if (!k || i >= k.m.instanceMatrix.count) {
    return;
  }
  m.toArray(k.m.instanceMatrix.array, i * 16);
  if (k.m.instanceColor) {
    hue(c).toArray(k.m.instanceColor.array, i * 3);
  }
  k.m.count++;
}
const sizes = V();
// q: turned like this, sx sy sz: how big, c: colour it is multiplied with
const propQ = (name, p, q, sx, sy, sz, c?) =>
  propM(name, M.compose(p, q, sizes.set(max(sx, 0.0001), max(sy, 0.0001), max(sz, 0.0001))), c);
const prop = (name, x, y, z, rx, ry, rz, s, c?) =>
  propQ(name, R.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s, s, s, c);
// a glowing stick from a to b
function stick(a, b, w, h, c) {
  const l = B.subVectors(b, a).length();
  if (l < 0.001) {
    return;
  }
  Q.setFromEuler(E.set(-Math.asin(clamp(B.y / l, -1, 1)), Math.atan2(B.x, B.z), 0));
  propQ('bar', R.addVectors(a, b).multiplyScalar(0.5), Q, w, h, l, c);
}
// call begin before the shows of a frame take their step, and end after
export function begin() {
  for (const k of kinds.values()) {
    k.m.count = 0;
  }
}
export function end() {
  for (const k of kinds.values()) {
    const n = k.m.count;
    k.m.visible = n > 0;
    if (k.i) {
      k.i.count = n;
      k.i.visible = n > 0;
    }
    if (!n) {
      continue;
    }
    k.m.instanceMatrix.needsUpdate = true;
    if (k.m.instanceColor) {
      k.m.instanceColor.needsUpdate = true;
    }
  }
}
// the props move to another scene, for a preview. Not while a show is running
export const stage = (scene) => scene.add(root);

// ---------- materials for the outline of a monke in a show, and for a second copy of it
const slots = [];
function outline(u?) {
  const m = inkMat(0.024),
    own = m.userData.u;
  tools.fadeable(m, own, 'monkeink');
  if (u) {
    tie(own, u);
  }
  return m;
}
function tie(own, u) {
  for (const k of KEYS) {
    own[k].value = u[k].value;
  }
  own.uA.value = u.uA.value;
}
function copyMats(skin) {
  const a = toon({ skin }),
    b = toon({ skin }),
    u = a.userData.u;
  tools.fadeable(a, u);
  b.userData.u = u;
  b.onBeforeCompile = (s, r) => a.onBeforeCompile(s, r);
  b.customProgramCacheKey = () => a.customProgramCacheKey();
  return { u, a, b, inks: [outline(u), outline(u)] };
}

export function init(g, t) {
  G = g;
  tools = t;
  root = new THREE.Group();
  root.matrixAutoUpdate = false;
  G.scene.add(root);
  MAT = toon();
  INKS = inkMat(0.009);
  // baked meshes keep colours as square roots, with an alpha. Same here, so that they all share one program
  const own = (name, parts, glow?) => {
    const { geo, ink } = tools.paint(parts),
      c = geo.attributes.color,
      a = new Float32Array(c.count * 4).fill(1);
    for (let i = 0; i < c.count; i++) {
      for (let k = 0; k < 3; k++) {
        a[i * 4 + k] = c.array[i * 3 + k] ** 0.5;
      }
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(a, 4));
    if (glow) {
      const m = geo.attributes.aM;
      for (let i = 0; i < m.count; i++) {
        m.setZ(i, 1);
      }
    }
    OWN[name] = { geo, ink: glow ? null : ink };
  };
  own('bar', [[new THREE.BoxGeometry(1, 1, 1), '#ffffff']], 1);
  // one metre of old board, a third of its size because outlines grow with a prop
  const edge = new THREE.Shape(
    [
      [-0.06, -0.18],
      [0.04, -0.166],
      [0.06, -0.18],
      [0.066, 0.1],
      [0.05, 0.18],
      [-0.02, 0.172],
      [-0.06, 0.18],
      [-0.066, -0.05],
    ].map((q) => new THREE.Vector2(...q)),
  );
  const nail = (x, z) => [new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8), '#3b2a3a', x, 0.018, z],
    groove = (x, z, l) => [new THREE.BoxGeometry(0.004, 0.002, l), '#7a4420', x, 0.0165, z];
  own('plank', [
    [
      new THREE.ExtrudeGeometry(edge, { depth: 0.018, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 })
        .rotateX(PI / 2)
        .translate(0, 0.011, 0),
      '#b8763c',
    ],
    nail(-0.035, -0.15),
    nail(0.035, -0.155),
    nail(-0.035, 0.15),
    nail(0.03, 0.155),
    groove(-0.02, -0.04, 0.17),
    groove(0.022, 0.05, 0.15),
    groove(0.004, 0.1, 0.06),
  ]);
  OWN.ice = tools.ice;
  OWN.bubble = tools.bubble;
  for (let i = 0; i < MOST; i++) {
    slots.push({ busy: false, inks: [outline(), outline()], copies: [] });
  }
  // never drawn: they are only here so that the browser builds the few programs of their own before the first match
  const warmed = new THREE.Group();
  warmed.visible = false;
  const skin = G.assets.ink.m0_0;
  warmed.add(new THREE.SkinnedMesh(skin, slots[0].inks[0]), new THREE.Mesh(skin, slots[0].inks[1]));
  root.add(warmed);
}
export const running = () => slots.filter((s) => s.busy).length;

// ---------- one show
// a: {g, body, anim, u}, where g holds the body. Uniforms have to be there (fadeable in js/monkes.js)
// o: p feet, yaw, sc size of the monke, top height of its hat, dir {x,z} and force of the blow, colour of the monke. For a preview also
//    cam, fx (the pools of js/fx.js or something like them), play (sound), floor
export function play(a, skin, o) {
  const who = WHO[skin],
    slot = who && slots.find((s) => !s.busy),
    cam = o.cam || G.cam;
  if (!slot || running() >= (G.low ? 2 : MOST) || cam.position.distanceTo(o.p) > FAR) {
    return null;
  }
  return new Show(a, slot, who, o, cam);
}
class Show {
  // `declare` only names the fields for the type checker, they are all set in the constructor
  declare a: any;
  declare slot: any;
  declare name: string;
  declare cols: string[];
  declare more: Dict;
  declare cam: any;
  declare E: any;
  declare sc: number;
  declare yaw: number;
  declare top: number;
  declare mine: string;
  declare t: number;
  declare was: any;
  declare still: boolean;
  declare fade: number;
  declare pivot: number;
  declare down: number;
  declare copy: any;
  declare done: boolean;
  declare bits: any[];
  declare bones: Map<any, any>;
  declare p: THREE.Vector3;
  declare off: THREE.Vector3;
  declare rot: THREE.Vector3;
  declare size: THREE.Vector3;
  declare c: THREE.Vector3;
  declare f: THREE.Vector3;
  declare r: THREE.Vector3;
  declare push: THREE.Vector3;
  declare fx: any;
  declare say: (name: string, opt?: any) => any;
  declare rand: () => number;
  declare mem: Dict;
  declare floor: number;
  declare slid: number;
  declare sgn: number;
  declare st: any;
  declare solid: any[];
  declare lines: any[];
  declare culled: any[];
  declare hold: any[];

  constructor(a, slot, [name, cols, more = {} as Dict], o, cam) {
    Object.assign(this, {
      a,
      slot,
      name,
      cols,
      more,
      cam,
      E: ENDS[name],
      sc: o.sc || 1,
      yaw: o.yaw || 0,
      top: o.top || 3.2,
      mine: o.colour || cols[0],
    });
    Object.assign(this, {
      t: -1e-6,
      was: -1,
      still: false,
      fade: 1,
      pivot: 0,
      down: 0,
      copy: null,
      done: false,
      bits: [],
      bones: new Map(),
    });
    this.p = o.p.clone();
    this.off = V();
    this.rot = V();
    this.size = V(1, 1, 1);
    this.c = V();
    this.fx = o.fx || G.fx;
    this.say = o.play || ((n, q) => G.audio?.play?.(n, q));
    this.rand = rng((Math.random() * 1e9) | 0);
    this.mem = {};
    // what it stands on. Nothing for a long way down: it stays where it is, as cartoons do
    const y = o.floor ?? G.world?.ground?.(o.p.x, o.p.z, o.p.y + 0.5);
    this.floor = Number.isFinite(y) && o.p.y - y < 5 ? min(y, o.p.y) : o.p.y;
    this.push = V(o.dir?.x || 0, 0, o.dir?.z || 0).multiplyScalar(0.5 * (o.force || 0));
    this.slid = 0;
    this.f = V(-sin(this.yaw), 0, -cos(this.yaw));
    cam.updateMatrixWorld();
    this.r = V().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
    this.sgn = this.push.dot(this.f) < 0 ? -1 : 1;
    this.st = {
      v: V(),
      yaw: this.yaw,
      pitch: 0,
      move: 'ground',
      fire: false,
      gun: null,
      scale: this.sc,
      steer: 0,
      fx: null,
      play: null,
      dance: undefined,
    };
    slot.busy = true;
    const b = a.body,
      [i0, i1] = slot.inks;
    this.solid = [b.mesh, b.hat, b.jet].filter(Boolean);
    this.lines = [
      [b.line, i0],
      [b.hat?.children[0], i1],
      [b.jet?.children[0], i1],
    ]
      .filter((l) => l[0])
      .map(([m, i]) => {
        const was = m.material;
        m.material = i;
        return [m, was];
      });
    this.culled = [...this.solid, ...this.lines.map((l) => l[0])].map((m) => {
      const was = m.frustumCulled;
      m.frustumCulled = false;
      return [m, was];
    });
    for (const i of slot.inks) {
      i.color.set('#1c1230');
      tie(i.userData.u, a.u);
    }
    a.anim.stopEmote?.();
    a.anim.pop(6);
    // the gun flies out of its hands. Nobody else moves these while the hands are empty
    this.hold = [a.anim.hold, a.anim.hold2].map((h, i) => ({ h, v: V(i ? 2 : -2, 5, 1.5) }));
    for (const n of [more.bits, more.rocks, more.mark, this.E.props].flat()) {
      if (n && G.assets.geo[n]) {
        G.assets.want(n);
      }
    }
    this.say('end_' + name, { p: this.p });
  }
  // true once, when the clock passes t
  at(t) {
    return this.was < t && this.t >= t;
  }
  // how many to make this frame, n a second
  rate(n) {
    n *= max(0, this.t - this.was) * (0.4 + 0.6 * (this.fx?.q ?? 1));
    return floor(n) + (Math.random() < n % 1 ? 1 : 0);
  }
  // ---- the monke
  bend(k, x, y, z, much, e0 = 0, e1 = 0, e2 = 0, e3 = 0, u = this.a.u) {
    u.eM.value.x = k == 2 && !much ? 0 : k;
    u.eD.value.set(x, y, z, much);
    u.eE.value.set(e0, e1, e2, e3);
  }
  paint(c, much, shine = 0, glow = 0) {
    const u = this.a.u,
      k = hue(c);
    u.eM.value.y = 1;
    u.eS.value.set(k.r, k.g, k.b, much);
    u.eK.value.x = shine;
    u.eZ.value.y = glow;
  }
  edge(c, w = 0, u = this.a.u) {
    const k = hue(c);
    u.eM.value.y = 1;
    u.eV.value.set(k.r, k.g, k.b, w);
  }
  // falls into crumbs of that size from the top down
  crumble(k, size) {
    const u = this.a.u;
    u.eM.value.y = 1;
    u.eZ.value.x = k * 1.06;
    u.eZ.value.z = this.p.y + this.off.y;
    u.eZ.value.w = this.top * this.sc;
    u.eK.value.w = size * this.sc;
  }
  // only what is above y can be seen
  above(y) {
    const u = this.a.u;
    u.eM.value.y = 1;
    u.eL.value.set(0, 1, 0, y);
  }
  hide() {
    this.a.body.visible = false;
  }
  bone(n) {
    const b = this.a.body.bones[n];
    if (b && !this.bones.has(b)) {
      this.bones.set(b, [b.position.clone(), b.scale.clone()]);
    }
    return b;
  }
  // a second monke in the same pose, with uniforms of its own
  twin() {
    const b = this.a.body,
      skin = b.mat.defines?.SKIN || 0,
      m = (this.slot.copies[skin] ||= copyMats(skin)),
      list = [];
    plain(m.u);
    m.u.eM.value.y = 1;
    for (const [src, mat] of [
      [b.mesh, m.a],
      [b.line, m.inks[0]],
    ]) {
      const o = new THREE.SkinnedMesh(src.geometry, mat);
      b.add(o);
      o.bind(b.skeleton, src.bindMatrix);
      list.push(o);
    }
    for (const src of [b.hat, b.jet]) {
      if (src) {
        for (const [q, mat] of [
          [src, m.b],
          [src.children[0], m.inks[1]],
        ]) {
          const o = new THREE.Mesh(q.geometry, mat);
          o.position.copy(src.position);
          o.quaternion.copy(src.quaternion);
          o.scale.copy(src.scale);
          src.parent.add(o);
          list.push(o);
        }
      }
    }
    for (const o of list) {
      o.frustumCulled = false;
    }
    return (this.copy = { u: m.u, list, m });
  }
  // ---- things that fly about
  // o: p from, wide how far around it, out speed to the sides, up speed, s size, g how heavy, c colours, spin, drag, v extra speed, b bounce
  toss(name, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        w = (o.wide ?? 0.4) * this.sc,
        d = rr(0.3, 1) * (o.out ?? 4);
      this.bits.push({
        name: Array.isArray(name) ? pick(name) : name,
        x: o.p.x + cos(a) * w * Math.random(),
        y: o.p.y + rr(-1, 1) * (o.tall ?? 0.3) * this.sc,
        z: o.p.z + sin(a) * w * Math.random(),
        vx: cos(a) * d + (o.v?.x || 0),
        vy: rr(0.5, 1) * (o.up ?? 7) + (o.v?.y || 0),
        vz: sin(a) * d + (o.v?.z || 0),
        rx: rr(0, 6),
        ry: rr(0, 6),
        rz: rr(0, 6),
        w: rr(-1, 1) * (o.spin ?? 12),
        s: (o.s ?? 1.6) * this.sc * rr(0.8, 1.2),
        c: o.c ? pick(o.c) : null,
        g: o.g ?? 24,
        drag: o.drag || 0,
        b: o.b ?? 0.4,
        t: 0,
      });
    }
  }
  fly(dt) {
    const left = this.E.T - this.t;
    for (const q of this.bits) {
      q.t += dt;
      q.vy -= q.g * dt;
      if (q.drag) {
        const k = exp(-q.drag * dt);
        q.vx *= k;
        q.vy *= k;
        q.vz *= k;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.rx += q.w * dt;
      q.rz += q.w * 0.7 * dt;
      const low = this.floor + 0.09 * q.s;
      if (q.y < low && q.vy < 0) {
        q.y = low;
        q.vy *= -q.b;
        q.vx *= 0.6;
        q.vz *= 0.6;
        q.w *= 0.5;
      }
      prop(q.name, q.x, q.y, q.z, q.rx, q.ry, q.rz, q.s * min(1, q.t * 14, left * 6), q.c);
    }
  }
  puffs(p, n, c, c2, s = 0.5, v = 4, more) {
    for (let i = this.few(n); i--;) {
      const a = rr(0, TAU),
        y = rr(-0.3, 1);
      this.fx?.puff?.({
        p: A.set(p.x + cos(a) * 0.4, p.y + y * 0.4, p.z + sin(a) * 0.4),
        v: D.set(cos(a) * v, y * v, sin(a) * v),
        s: s * rr(0.7, 1.2) * this.sc,
        life: rr(0.35, 0.7),
        c,
        c2,
        grow: 0.06,
        drag: 5,
        thin: 0.5,
        ...more,
      });
    }
  }
  cubes(p, n, cols, s = 0.16, v = 6) {
    for (let i = this.few(n); i--;) {
      this.fx?.cube?.({
        p: A.set(p.x + rr(-0.5, 0.5), p.y + rr(-0.4, 0.4), p.z + rr(-0.5, 0.5)),
        v: D.set(rr(-v, v), rr(0.3, 1.2) * v, rr(-v, v)),
        s: s * rr(0.6, 1.3) * this.sc,
        life: rr(0.7, 1.3),
        c: pick(cols),
        g: 24,
        b: 0.4,
        fl: this.floor + 0.08,
        w: C.set(rr(-9, 9), rr(-9, 9), rr(-9, 9)),
      });
    }
  }
  sparks(p, n, cols, v = 14, s = 1.3) {
    for (let i = this.few(n); i--;) {
      D.set(rr(-1, 1), rr(-0.5, 1), rr(-1, 1)).normalize();
      this.fx?.spark?.({
        p: A.copy(p).addScaledVector(D, 0.5),
        v: D.multiplyScalar(v * rr(0.6, 1.2)),
        s: s * rr(0.7, 1.3),
        life: rr(0.15, 0.32),
        c: pick(cols),
        drag: 3,
        line: 1.1,
      });
    }
  }
  few(n) {
    return max(1, Math.round(n * (0.4 + 0.6 * (this.fx?.q ?? 1))));
  }
  ring(p, r, t, c, flat) {
    this.fx?.ring?.(H.copy(p).setY(p.y + (flat ? 0.1 : 0)), r * this.sc, t, c, flat);
  }
  spot(p, c, r) {
    this.fx?.splat?.(p, c, r * this.sc);
  }
  shake(v) {
    this.fx?.shake?.(v * clamp(1.1 - this.cam.position.distanceTo(this.p) / 30, 0, 1));
  }
  facing(p) {
    const e = this.cam.matrixWorld.elements;
    return Math.atan2(e[12] - p.x, e[14] - p.z);
  }
  // ---- every frame. false when it is over
  // near: how much of it there is when the camera comes close, 0 to 1
  step(dt, near = 1) {
    if (this.done) {
      return false;
    }
    const { a, E: K, p, off, size, rot, sc } = this,
      g = a.g;
    this.was = this.t;
    this.t += dt;
    const t = this.t;
    if (t >= K.T) {
      return false;
    }
    if (!K.air && p.y > this.floor) {
      this.down += 34 * dt;
      p.y = max(this.floor, p.y - this.down * dt);
    }
    const slide = 1 - exp(-7 * t);
    p.addScaledVector(this.push, slide - this.slid);
    this.slid = slide;
    this.c.copy(p).y += 1.45 * sc;
    off.set(0, 0, 0);
    rot.set(0, 0, 0);
    size.set(1, 1, 1);
    K.go.call(this, t, dt);
    E.set(rot.x, this.yaw + PI + rot.y, rot.z);
    const h = this.pivot * sc;
    g.rotation.copy(E);
    g.position.copy(p).add(off);
    if (h) {
      g.position.y += h;
      g.position.sub(A.set(0, h * size.y, 0).applyEuler(E));
    }
    g.scale.copy(size).multiplyScalar(sc);
    if (!this.still) {
      a.anim.update(dt, this.st);
    }
    for (const q of this.hold) {
      q.v.y -= 14 * dt;
      q.h.position.addScaledVector(q.v, dt);
      q.h.rotation.x -= 11 * dt;
      q.h.rotation.z += 7 * dt;
      q.h.scale.setScalar(max(0.001, 0.8 * (1 - t / 0.4)));
      q.h.visible = t < 0.4;
    }
    if (K.late) {
      g.updateWorldMatrix(true, true);
      K.late.call(this, t, dt);
    }
    this.fly(dt);
    const see = (a.u.uA.value = this.fade * near);
    for (const i of this.slot.inks) {
      i.userData.u.uA.value = see;
    }
    if (this.copy) {
      this.copy.u.uA.value = see;
      for (const i of this.copy.m.inks) {
        i.userData.u.uA.value = see;
      }
    }
    return true;
  }
  // the monke is whole again, whatever happened to it
  stop() {
    if (this.done) {
      return;
    }
    this.done = true;
    const { a } = this,
      b = a.body;
    for (const [m, was] of this.lines) {
      m.material = was;
    }
    for (const [m, was] of this.culled) {
      m.frustumCulled = was;
    }
    for (const m of this.solid) {
      m.visible = true;
    }
    for (const [q, [p, s]] of this.bones) {
      q.position.copy(p);
      q.scale.copy(s);
    }
    for (const q of this.hold) {
      q.h.visible = true;
      q.h.position.set(0, 0, 0);
      q.h.rotation.set(0, 0, 0);
      q.h.scale.setScalar(1);
    }
    if (this.copy) {
      for (const o of this.copy.list) {
        o.removeFromParent();
      }
    }
    plain(a.u);
    a.u.uA.value = 1;
    b.visible = true;
    a.g.rotation.set(0, this.yaw + PI, 0, 'XYZ');
    a.g.scale.setScalar(this.sc);
    this.slot.busy = false;
    this.bits.length = 0;
  }
}

// bones of a cartoon skeleton in the pose the monke is in. put(name, place, turn, width, length)
const LIMBS = [
  ['armL', 'foreL'],
  ['foreL', 'handL', 1],
  ['armR', 'foreR'],
  ['foreR', 'handR', 1],
  ['legL', 'shinL'],
  ['shinL', 'footL'],
  ['legR', 'shinR'],
  ['shinR', 'footR'],
];
function skeleton(s, put) {
  const b = s.a.body.bones,
    sc = s.sc,
    at = (n, o) => o.setFromMatrixPosition(b[n].matrixWorld);
  for (const [n, m, more] of LIMBS) {
    at(n, A);
    at(m, H);
    if (more) {
      H.addScaledVector(D.copy(H).sub(A).normalize(), 0.5 * sc);
    } // the hand is half a metre long
    B.subVectors(H, A);
    const l = B.length();
    put(
      'b_bone',
      R.addVectors(A, H).multiplyScalar(0.5),
      Q.setFromUnitVectors(UP, B.multiplyScalar(1 / max(l, 0.01))),
      2.3 * sc,
      l / 0.29,
    );
  }
  // spine, hips, and three ribs
  at('hips', A);
  b.chest.getWorldQuaternion(Q2);
  H.set(0, 0.42, 0).applyMatrix4(b.chest.matrixWorld);
  B.subVectors(H, A);
  const l = B.length();
  put(
    'b_bone',
    R.addVectors(A, H).multiplyScalar(0.5),
    Q.setFromUnitVectors(UP, B.multiplyScalar(1 / max(l, 0.01))),
    2.4 * sc,
    l / 0.29,
  );
  E.set(0, 0, PI / 2);
  const flat = Q3.setFromEuler(E).premultiply(Q2);
  for (let i = 0; i < 4; i++) {
    put(
      'b_bone',
      R.set(0, i ? 0.02 + i * 0.13 : -0.3, 0.06).applyMatrix4(b.chest.matrixWorld),
      flat,
      (i ? 1.5 : 2.4) * sc,
      [2, 1.9, 2.5, 2.9][i] * sc,
    );
  }
  b.head.getWorldQuaternion(Q2);
  put('b_skull', R.set(0, 0.02, 0).applyMatrix4(b.head.matrixWorld), Q2, 3.4 * sc, 3.4 * sc);
}
const bone = (n, p, q, w, l) => propQ(n, p, q, w, l, w);

// ---------- the shows. T seconds, air: does not drop to the floor first, props: to send for, go: every frame, before the monke is
// posed, late: after it. In both `this` is the show. sound: how it sounds, one painting for each, in step with the picture
const one =
  (name, seconds, f) =>
  ({ take }) =>
    take('*end ' + name, seconds, f, 1, { takes: 1, wild: 0.03 });
const ENDS = {
  // stretched like spaghetti, round and round, and gone with a pop
  hole: {
    T: 1.55,
    air: 1,
    props: ['c_hole', 'c_halo'],
    go(t) {
      const { sc, cols } = this,
        hx = this.c.x + this.r.x * 0.8 * sc,
        hy = this.p.y + 3.5 * sc,
        hz = this.c.z + this.r.z * 0.8 * sc;
      const big = back(ss(t, 0, 0.2)) * (1 - ss(t, 1.16, 1.28)),
        rocks = this.more.rocks;
      this.st.fx = 'bubble';
      this.off.y = 0.4 * ss(t, 0, 0.5);
      this.bend(1, hx, hy, hz, clamp((t - 0.1) / 1.12, 0, 1) ** 1.5, 5 * sc, 7);
      prop('c_hole', hx, hy, hz, 0.5, -t * 9, 0.25, 4.6 * sc * big);
      this.cam.getWorldQuaternion(Q2);
      propQ('c_halo', R.set(hx, hy, hz), Q2, 4.9 * sc * big, 4.9 * sc * big, 4.9 * sc * big);
      for (let i = 0; i < 7; i++) {
        const k = (t * 1.2 + i / 7) % 1,
          r = (0.5 + 2.6 * (1 - k) ** 0.7) * sc,
          a = i * 2.4 - 3.4 / (r + 0.5) - t * 2;
        prop(
          rocks[i % rocks.length],
          hx + cos(a) * r,
          hy + sin(a * 1.3) * r * 0.3,
          hz + sin(a) * r,
          t * 4 + i,
          a,
          0,
          (rocks[0] == 'planet' && i % 3 == 0 ? 0.9 : 2.2) * sc * big * min(1, k * 8, (1 - k) * 4),
        );
      }
      for (let i = this.rate(t < 1 ? 60 : 0); i--;) {
        D.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
        this.fx?.spark?.({
          p: A.set(hx, hy, hz).addScaledVector(D, 3.2 * sc),
          v: D.multiplyScalar(-11),
          s: rr(0.7, 1.4),
          life: 0.26,
          c: pick(cols),
          line: 1.5,
        });
      }
      if (this.at(1.2)) {
        this.hide();
      }
      if (this.at(1.28)) {
        B.set(hx, hy, hz);
        this.ring(B, 3.6, 0.3, '#ffffff', 0);
        this.sparks(B, 18, cols, 20, 1.6);
        this.puffs(B, 9, cols[1], '#1c0a3c', 0.4, 5);
        this.shake(0.25);
      }
    },
    loud: 1.37,
    sound: one('hole', 1.55, (p) => {
      p.noise('bandpass', 160, 2600, 1.05, 0.9, { a: 0.95, q: 1.2, flut: [9, 0.5] });
      p.tone('sine', 62, 41, 1.1, 0.8, { a: 0.3, stay: 0.6, flut: [7, 0.4] });
      p.say('uoau', [190, 260, 620, 1500], 0.95, 0.7, { dl: 0.12, rough: 0.2 });
      p.air(3200, 0.3, 0.7, { dl: 0.85, at: 0.9 });
      p.struck('glass', 1500, 0.5, { dl: 1.27, d: 0.5 });
      p.drop(46, 1.6, 0.24, { dl: 1.27, dirt: 2 });
      p.tone('sine', 300, 1600, 0.04, 1, { dl: 1.26 });
    }),
  },
  // frozen solid, tips over, shatters. Diamonds and church windows do the same without the ice
  ice: {
    T: 1.65,
    go(t) {
      const { sc, cols, more } = this,
        k = clamp((t - 0.5) / 0.42, 0, 1) ** 2,
        clear = more.gem || more.glass;
      this.st.fx = 'ice';
      this.still = t > 0.14;
      this.paint(cols[0], ss(t, 0, 0.12) * (clear ? 0.88 : 0.5), 1, more.glass ? 0.25 : 0);
      if (more.glass) {
        this.a.u.eK.value.y = ss(t, 0, 0.12) ? 1.2 : 0;
      }
      this.rot.x = (this.sgn * k * PI) / 2;
      this.rot.z = t < 0.5 ? 0.03 * sin(t * 60) * ss(t, 0.25, 0.5) : 0;
      this.off.y = sin((k * PI) / 2) * 0.9 * sc;
      if (this.at(0.92)) {
        this.hide();
        this.shake(0.35);
        for (let i = 0; i < 4; i++) {
          this.toss(more.bits, clear ? 4 : 3, {
            p: A.copy(this.p)
              .addScaledVector(this.f, this.sgn * (0.3 + i * 0.75) * sc)
              .setY(this.p.y + 0.7 * sc),
            out: 4.5,
            up: 9,
            s: more.gem ? 2.1 : 2.3,
            c: more.glass && cols,
          });
        }
        B.copy(this.p).addScaledVector(this.f, this.sgn * 1.4 * sc).y += 0.7 * sc;
        if (more.glass) {
          this.cubes(B, 26, cols, 0.15, 7);
        } else {
          this.fx?.ice?.(B, 1.1);
        }
        this.ring(this.p, 4, 0.35, cols[1], 1);
        this.sparks(B, 10, ['#ffffff', cols[0]], 16);
      }
      if (more.gem && t < 0.9) {
        for (let i = 0; i < 3; i++) {
          const w = ss((t * 1.7 + i / 3) % 1, 0, 0.5) * (1 - ss((t * 1.7 + i / 3) % 1, 0.5, 1));
          prop(
            'c_glint',
            this.c.x + this.r.x * (i - 1) * 0.7 * sc,
            this.c.y + sin(i * 2.4) * sc,
            this.c.z + this.r.z * (i - 1) * 0.7 * sc,
            0,
            this.facing(this.c),
            t * 3,
            5 * w * sc,
          );
        }
      }
    },
    late(t) {
      if (t > 0.92 || this.more.gem || this.more.glass) {
        return;
      }
      const g = this.a.g,
        s = this.sc * back(ss(t, 0, 0.16));
      propQ('ice', g.position, g.quaternion, s, s * max(1, this.top / 3.1), s);
    },
    loud: 1.43,
    sound: one('ice', 1.5, (p) => {
      p.noise('highpass', 5200, 7800, 0.2, 0.8, { a: 0.12, grain: 5000 });
      p.struck('glass', 940, 0.9, { dl: 0.1, d: 0.5 });
      p.struck('china', 620, 0.8, { dl: 0.13 });
      p.struck('log', 150, 0.5, { dl: 0.48, rub: 0.3, d: 0.5 });
      p.air(900, 0.3, 0.5, { dl: 0.62, at: 0.9 });
      p.drop(60, 1.4, 0.25, { dl: 0.91 });
      p.struck('glass', 1250, 1.3, { dl: 0.92, d: 0.6, hard: 2 });
      p.noise('highpass', 3800, 6000, 0.3, 1, { dl: 0.92, grain: 2600 });
      p.drops('glass', 2300, 9, 0.7, { dl: 0.99, gap: 0.09, d: 0.4 });
    }),
  },
  // blown up round, let go, off around the corner. Bubblegum only gets bigger until it bursts
  balloon: {
    T: 1.6,
    air: 1,
    go(t) {
      const { sc, cols, more, off, c } = this,
        gum = more.gum,
        let_ = gum ? 9 : 0.62,
        w = max(0, t - let_),
        left = 1 - ss(t, let_, 1.45);
      this.pivot = 1.45;
      this.st.fx = 'stun';
      this.still = t > 0.3;
      if (!gum) {
        off
          .copy(this.r)
          .multiplyScalar(sin(w * 11) * 1.5 * min(1, w * 4))
          .addScaledVector(this.f, (cos(w * 9) - 1) * 1.1);
        off.y = 0.25 * ss(t, 0.1, 0.5) + w * 3.6 + sin(w * 17) * 0.7 * min(1, w * 3);
        this.rot.set(w * 13, 0, w ? w * 21 : 0.12 * sin(t * 30) * ss(t, 0.2, 0.5));
        this.size.setScalar(0.25 + 0.75 * left);
      } else {
        off.y = 0.5 * ss(t, 0, 0.9);
        this.rot.z = 0.1 * sin(t * 26) * ss(t, 0.3, 0.9);
      }
      this.paint(cols[0], 0.62 * ss(t, 0, 0.2), 1);
      this.bend(
        4,
        c.x + off.x,
        c.y + off.y,
        c.z + off.z,
        gum ? 0.86 * ss(t, 0.05, 0.8) : 0.74 * back(ss(t, 0, 0.45)) * (0.15 + 0.85 * left),
        (gum ? 1.2 + 1.1 * ss(t, 0.2, 0.92) : 1.55 * (0.25 + 0.75 * left)) * sc,
      );
      H.copy(c).add(off);
      if (gum) {
        if (this.at(0.95)) {
          this.hide();
          B.copy(H);
          this.fx?.bubblepop?.(B, 2 * sc);
          this.ring(B, 4.5, 0.28, '#ffffff', 0);
          this.puffs(B, 12, cols[1], cols[0], 0.5, 8);
          this.cubes(B, 18, cols, 0.2, 8);
          this.spot(this.p, cols[0], 5);
          this.toss('a_gum', 4, { p: B, s: 1.8 });
          this.shake(0.3);
        }
        return;
      }
      if (w > 0) {
        for (let i = this.rate(45 * left); i--;) {
          this.fx?.puff?.({
            p: A.copy(H),
            v: D.set(rr(-2, 2), rr(-5, -1), rr(-2, 2)),
            s: 0.2 * sc,
            life: 0.35,
            c: '#ffffff',
            c2: cols[0],
            op: 0.6,
            ink: 0.4,
            drag: 4,
            thin: 0.7,
          });
        }
      }
      if (this.at(1.5)) {
        this.hide();
        B.copy(H);
        this.ring(B, 1.6, 0.2, '#ffffff', 0);
        this.sparks(B, 8, cols, 9, 1);
      }
      if (this.at(0.1)) {
        this.toss(more.bits, 3, { p: H, up: 9, s: 1.8, g: 9 });
      }
    },
    loud: 0.67,
    sound: one('balloon', 1.55, (p) => {
      for (const [t, f] of [
        [0, 1],
        [0.17, 1.3],
      ]) {
        p.noise('bandpass', 500 * f, 1500 * f, 0.15, 0.8, { dl: t, a: 0.05, q: 1.6 });
        p.struck('rubber', 210 * f, 0.6, { dl: t + 0.1, rub: 0.12 });
      }
      p.struck('rubber', 420, 0.7, { dl: 0.5, rub: 0.1 });
      // the mouth of a balloon: a raspberry that wanders all over the place
      for (let i = 0, t = 0.62; i < 9; i++) {
        const f = [520, 700, 430, 820, 560, 900, 480, 640, 300][i];
        p.tone('sawtooth', f, f * rr(0.8, 1.3), 0.105, 0.8 - i * 0.05, {
          dl: t,
          lp: 2600,
          flut: [34 + i * 3, 0.9],
          a: 0.01,
          stay: 0.7,
        });
        p.noise('bandpass', f * 3, f * 3.4, 0.1, 0.3, { dl: t, q: 1, a: 0.01, stay: 0.6 });
        t += 0.098;
      }
      p.tone('sine', 240, 620, 0.05, 1, { dl: 1.5 });
    }),
  },
  // blinks like in an old game, falls into cubes, one life less
  pixel: {
    T: 1.6,
    props: ['a_pnana', 'a_pstar'],
    go(t) {
      const { sc, cols, p } = this,
        k = ss(t, 0.32, 1.05),
        h = this.top * sc * (1 - k);
      this.still = t > 0.06;
      this.a.body.visible = t > 0.36 || ((t * 14) | 0) % 2 == 0;
      if (t > 0.3) {
        this.edge('#ffffff');
        this.crumble(k, 0.26);
      }
      for (let i = this.rate(t > 0.32 && t < 1.05 ? 70 : 0); i--;) {
        const g = 0.26 * sc,
          q = (v) => Math.round(v / g) * g;
        this.fx?.cube?.({
          p: A.set(p.x + q(rr(-0.8, 0.8)), p.y + q(h) + g / 2, p.z + q(rr(-0.8, 0.8))),
          v: D.set(rr(-2, 2), rr(1, 5), rr(-2, 2)),
          s: g,
          life: rr(0.5, 0.9),
          c: Math.random() < 0.5 ? this.mine : pick(cols),
          g: 22,
          b: 0.35,
          fl: this.floor + g / 2,
          r: C.set(0, 0, 0),
          w: C.set(0, 0, 0),
        });
      }
      if (t > 0.85 && (t > 1.45 ? ((t * 20) | 0) % 2 : 1)) {
        const u = t - 0.85,
          y = p.y + (Math.round((1 + u * 3.4) * 6) / 6) * sc,
          a = this.facing(p);
        prop('a_pnana', p.x, y, p.z, 0, a, 0, 4 * sc * min(1, u * 9));
        for (let i = 0; i < 4; i++) {
          const b = (i * PI) / 2 + PI / 4,
            r = (Math.round((0.4 + u * 2.6) * 5) / 5) * sc;
          prop(
            'a_pstar',
            p.x + this.r.x * cos(b) * r,
            y + sin(b) * r,
            p.z + this.r.z * cos(b) * r,
            0,
            a,
            0,
            1.8 * sc * (1 - ss(u, 0.3, 0.7)),
            cols[i % 3],
          );
        }
      }
    },
    loud: 0.45,
    sound: one('pixel', 1.5, (p) => {
      const q = (f, t, d, v = 0.6) => p.tone('square', f, f, d, v, { dl: t, lp: 5200, stay: 0.85 });
      q(988, 0, 0.05);
      q(988, 0.09, 0.05);
      q(988, 0.18, 0.05);
      [784, 740, 698, 659, 587, 523, 440, 349, 262, 196].forEach((f, i) => {
        q(f, 0.32 + i * 0.062, 0.055, 0.7);
        p.noise('bandpass', 2400 - i * 180, 900, 0.03, 0.5, { dl: 0.34 + i * 0.062 });
      });
      q(523, 1.0, 0.07, 0.5);
      q(659, 1.08, 0.07, 0.5);
      q(1047, 1.16, 0.2, 0.5);
    }),
  },
  // jumps about in slices, then somebody pulls the plug. Holograms are see-through, neon is a dark shape with a glowing line
  glitch: {
    T: 1.35,
    air: 1,
    props: ['a_bits', 'a_hring', 'a_nbolt', 'a_nstar', 'a_nheart'],
    go(t) {
      const { sc, cols, more, mem, p } = this,
        n = floor(t / 0.065),
        off1 = ss(t, 0.84, 1),
        off2 = ss(t, 1.04, 1.16);
      if (n != mem.n) {
        mem.n = n;
        mem.much = Math.random() < 0.6 ? rr(0.4, 1.5) : 0;
        mem.seed = Math.random();
        mem.c = pick(cols);
        mem.a = rr(0, 6);
      }
      this.still = true;
      let wild;
      if (more.neon) {
        wild = 0.35;
      } else if (more.holo) {
        wild = 0.6;
      } else {
        wild = 1;
      }
      const on = more.neon && (t < 0.5 ? 1 : (n * 7) % 3 > 0);
      this.a.u.eX.value.copy(this.r);
      this.bend(2, p.x, p.y, p.z, mem.much * wild * (1 - off1) * sc, 3 / sc, mem.seed);
      if (off1) {
        this.paint('#ffffff', 0.6 + 0.4 * off1, 0, 1);
      } else if (more.neon) {
        this.paint('#150a26', 0.96, 0, 0.6);
        this.slot.inks.forEach((i) => i.color.set(on ? cols[floor(t * 3) % 3] : '#2a1840'));
      } else if (more.holo) {
        this.paint(cols[0], 0.8, 0, 0.85);
        this.a.u.eK.value.set(0, 1 + t * 0.8, 0.8, 0.2);
      } else {
        this.paint(mem.c, mem.much ? 0.6 : 0, 0, mem.much ? 0.6 : 0);
      }
      if (off1) {
        this.a.u.eK.value.set(0, 0, 0, 0.2);
      }
      // an old television going dark: a line, a dot, nothing
      this.size.set((1 + off1 * 0.9) * (1 - off2 * 0.99), lerp(1, 0.02, off1), (1 + off1 * 0.9) * (1 - off2 * 0.99));
      this.off.y = 1.4 * sc * off1;
      const a = this.facing(p);
      if (!off1) {
        for (let i = 0; i < 5; i++) {
          const q = mem.a + i * 2.4,
            r = (0.7 + 0.6 * sin(q * 3)) * sc,
            y = p.y + (1.5 + 1.2 * sin(q * 5)) * sc;
          if (more.neon) {
            prop(
              ['a_nbolt', 'a_nstar', 'a_nheart'][i % 3],
              p.x + this.r.x * cos(i * 1.3 + t * 3) * 1.5 * sc,
              this.c.y + sin(i * 1.3 + t * 3) * 1.6 * sc,
              p.z + this.r.z * cos(i * 1.3 + t * 3) * 1.5 * sc,
              0,
              a,
              0,
              on ? 2.2 * sc : 0.001,
            );
          } else {
            prop(
              'a_bits',
              p.x + this.r.x * cos(q) * r,
              y,
              p.z + this.r.z * cos(q) * r,
              0,
              a,
              0,
              (mem.much ? 4 : 2) * sc,
            );
          }
        }
      }
      if (more.holo && !off1) {
        for (let i = 0; i < 2; i++) {
          prop('a_hring', p.x, p.y + (1.6 + 1.5 * sin(t * 7 + i * PI)) * sc, p.z, PI / 2, 0, 0, 2.7 * sc);
        }
      }
      if (this.at(1.14)) {
        this.hide();
        this.ring(this.c, 1.3, 0.2, '#ffffff', 0);
        this.sparks(this.c, 10, [...cols, '#ffffff'], 10, 1);
      }
    },
    loud: 0.6,
    sound: one('glitch', 1.3, (p) => {
      for (let i = 0, t = 0; t < 0.78; i++) {
        const d = pick([0.03, 0.045, 0.065]),
          f = pick([220, 330, 880, 1320, 147, 1760]);
        if (Math.random() < 0.35) {
          p.noise('bandpass', f * 4, f * 2, d, 0.9, { dl: t, q: 2, stay: 0.8 });
        } else {
          p.tone('square', f, f * pick([1, 1, 2, 0.5]), d, 0.65, {
            dl: t,
            lp: 5000,
            stay: 0.8,
            fm: [pick([0.5, 1.41, 3]), rr(0, 3), 1],
          });
        }
        t += d + pick([0, 0.015, 0.05]);
      }
      p.tone('sawtooth', 2400, 60, 0.2, 0.9, { dl: 0.84, lp: 4200 });
      p.struck('plastic', 240, 1, { dl: 0.84 });
      p.tone('sine', 9000, 3800, 0.24, 0.2, { dl: 1 });
      p.drop(50, 0.9, 0.16, { dl: 0.86, dirt: 1 });
    }),
  },
  // runs off its own bones into a puddle
  melt: {
    T: 1.55,
    go(t) {
      const { sc, cols, more, p } = this,
        k = ss(t, 0.1, 1.12),
        h = 3 * sc * (1 - k);
      this.st.fx = 'stun';
      this.fade = 1 - ss(t, 1.22, 1.5);
      let picked;
      if (more.paint) {
        picked = cols[floor(t * 7) % cols.length];
      } else if (more.hot && t < 0.4) {
        picked = cols[1];
      } else {
        picked = cols[0];
      }
      this.paint(picked, 0.88 * ss(t, 0, 0.25), 1, more.hot ? 0.7 : 0.1);
      this.bend(3, p.x, p.y, p.z, k * 0.985, 1.15, 3.2 * sc, t * 5);
      if (this.at(0.3)) {
        this.spot(p, cols[0], 4.4);
      }
      if (this.at(0.62)) {
        this.spot(A.copy(p).addScaledVector(this.r, 0.7), cols[1], 2.6);
      }
      if (this.at(0.9) && more.paint) {
        this.spot(A.copy(p).addScaledVector(this.r, -0.9), cols[2], 2.4);
      }
      if (more.hot) {
        for (let i = this.rate(38 * (1 - k * 0.6)); i--;) {
          this.fx?.puff?.({
            p: A.set(p.x + rr(-0.7, 0.7) * sc, p.y + rr(0, h + 0.3), p.z + rr(-0.7, 0.7) * sc),
            v: D.set(0, rr(1, 3), 0),
            s: rr(0.18, 0.34) * sc,
            life: 0.4,
            heat: 1.5,
            c2: '#3a2d44',
            grow: 0.08,
          });
        }
        if (this.at(0.25) || this.at(0.6)) {
          this.toss('a_magma', 4, { p: this.c, s: 2, up: 8 });
        }
      } else if (this.at(0.2) || this.at(0.55)) {
        this.toss(more.bits, 3, { p: A.set(p.x, p.y + h * 0.8, p.z), s: more.paint ? 2.6 : 2.2, up: 7 });
      }
      for (let i = this.rate(more.hot ? 0 : 26 * (1 - k)); i--;) {
        this.fx?.cube?.({
          p: A.set(p.x + rr(-0.8, 0.8) * sc, p.y + h * rr(0.3, 1), p.z + rr(-0.8, 0.8) * sc),
          v: D.set(rr(-2, 2), rr(0, 2), rr(-2, 2)),
          s: 0.13 * sc,
          life: 0.7,
          c: pick(cols),
          g: 20,
          fl: this.floor + 0.05,
          b: 0.1,
        });
      }
      // one last bubble
      if (this.at(1.2)) {
        B.copy(p).y += 0.2;
        this.ring(B, 1.2, 0.25, cols[1], 1);
        this.puffs(B, 5, cols[1], cols[2], 0.25, 2);
      }
    },
    loud: 0.84,
    sound: one('melt', 1.5, (p) => {
      p.noise('lowpass', 900, 260, 1.15, 0.7, { a: 0.1, q: 3, flut: [11, 0.7] });
      p.say('aou', [250, 190, 80], 0.9, 0.9, { rough: 0.5 });
      for (let i = 0; i < 9; i++) {
        const t = 0.15 + i * 0.12 + rr(0, 0.05),
          f = rr(150, 420) * (1 - i * 0.05);
        p.tone('sine', f, f * 2.4, 0.055, 0.9, { dl: t });
        p.noise('lowpass', 1400, 400, 0.04, 0.5, { dl: t + 0.04, q: 4 });
      }
      p.tone('sine', 110, 420, 0.1, 1.3, { dl: 1.2 });
      p.noise('bandpass', 1800, 700, 0.05, 0.7, { dl: 1.29, q: 3 });
    }),
  },
  // solid gold, in its best pose. Drops, rings, turns into small change
  statue: {
    T: 1.75,
    go(t) {
      const { sc, cols, more } = this,
        u = clamp((t - 0.28) / 0.42, 0, 1),
        w = max(0, t - 0.7);
      this.st.play = 'victory';
      this.still = t > 0.34;
      this.paint(cols[0], 0.97 * ss(t, 0.04, 0.22), 1, 0.12);
      this.off.y = 3.6 * u * (1 - u) * sc;
      this.rot.set(0.18 * exp(-4.5 * w) * sin(w * 21), 0.12 * w, 0.24 * exp(-4.5 * w) * sin(w * 25));
      if (!w) {
        this.rot.set(0, 0, 0);
      }
      if (this.at(0.7)) {
        this.shake(0.5);
        this.ring(this.p, 4.2, 0.4, cols[1], 1);
        this.puffs(this.p, 9, '#fff6e8', '#c9b199', 0.4, 6);
        this.sparks(this.p, 10, [cols[1], '#ffffff'], 14);
      }
      if (t > 0.25 && t < 1.34) {
        for (let i = 0; i < 3; i++) {
          const k = (t * 1.9 + i * 0.37) % 1,
            s = sin(k * PI) ** 2;
          prop(
            'c_glint',
            this.c.x + this.r.x * [0.6, -0.7, 0.1][i] * sc,
            this.c.y + this.off.y + [1, 0.3, -0.6][i] * sc,
            this.c.z + this.r.z * [0.6, -0.7, 0.1][i] * sc,
            0,
            this.facing(this.c),
            k * 2,
            6 * s * sc,
          );
        }
      }
      if (this.at(1.34)) {
        this.hide();
        for (const y of [-0.7, 0, 0.7, 1.2]) {
          this.toss(more.bits, 4, {
            p: A.copy(this.c).setY(this.c.y + y * sc),
            out: 4,
            up: 6,
            s: more.bits == 'a_coin' ? 2.2 : 2.6,
            b: 0.5,
          });
        }
        this.sparks(this.c, 16, [cols[0], cols[1], '#ffffff'], 18);
        this.ring(this.c, 3, 0.25, cols[1], 0);
      }
    },
    loud: 1.52,
    sound: one('statue', 1.75, (p) => {
      p.struck('bell', 1320, 0.5, { d: 0.3 });
      p.noise('bandpass', 2600, 6400, 0.2, 0.4, { a: 0.15, q: 2 });
      p.struck('bell', 1980, 0.35, { dl: 0.1, d: 0.25 });
      // a church bell that somebody dropped
      p.drop(52, 1.5, 0.22, { dl: 0.69 });
      p.struck('bell', 294, 1.7, { dl: 0.7, d: 0.5, hard: 1.5 });
      p.struck('brass', 205, 1, { dl: 0.7, d: 0.5 });
      for (let i = 0; i < 5; i++) {
        p.struck('brass', 420 + i * 12, 0.5 - i * 0.07, { dl: 0.86 + i * (0.1 - i * 0.008), d: 0.12 });
      }
      p.struck('steel', 1700, 0.6, { dl: 1.34, d: 0.2 });
      p.drops('brass', 2600, 11, 0.7, { dl: 1.36, gap: 0.05, d: 0.25 });
    }),
  },
  // lies down, and something small gets up, waves and leaves
  ghost: {
    T: 1.75,
    props: ['c_ghost', 'c_halo'],
    go(t) {
      const { sc, cols, p } = this,
        k = ss(t, 0.04, 0.4),
        u = t - 0.5;
      this.st.fx = 'stun';
      this.still = t > 0.25;
      this.rot.x = (-k * k * PI) / 2;
      this.off.y = 0.62 * k * sc;
      this.fade = 1 - ss(t, 0.95, 1.35);
      if (this.at(0.36)) {
        this.shake(0.15);
        this.puffs(A.copy(p).addScaledVector(this.f, -1.2).clone(), 8, '#fff6e8', '#c9b199', 0.35, 4);
      }
      if (u < 0) {
        return;
      }
      const s = back(ss(u, 0, 0.28)) * (1 - ss(u, 1, 1.22)) * sc,
        x = p.x - this.f.x * 1.2 + this.r.x * 0.35 * sin(u * 5),
        y = p.y + (0.9 + 2.9 * ss(u, 0, 1.3)) * sc,
        z = p.z - this.f.z * 1.2 + this.r.z * 0.35 * sin(u * 5),
        a = this.facing(p);
      prop('c_ghost', x, y, z, 0.12 * sin(u * 6), a + 0.3 * sin(u * 4), 0.34 * sin(u * 13), 4.6 * s);
      prop('c_halo', x, y + 1.25 * s, z, PI / 2 - 0.25, a, 0.1 * sin(u * 8), 2.6 * s);
      for (let i = this.rate(14); i--;) {
        this.fx?.puff?.({
          p: A.set(x + rr(-0.3, 0.3), y - 0.8 * s, z + rr(-0.3, 0.3)),
          v: D.set(0, -1, 0),
          s: 0.2 * sc,
          life: 0.5,
          c: cols[1],
          c2: cols[0],
          op: 0.45,
          ink: 0.2,
          thin: 0.8,
        });
      }
      if (this.at(1.66)) {
        this.sparks(A.set(x, y, z).clone(), 9, [cols[0], '#ffffff'], 8, 1);
      }
    },
    loud: 0.65,
    sound: one('ghost', 1.7, (p) => {
      p.struck('flesh', 110, 1.2, { dl: 0.34, d: 1.5 });
      p.struck('log', 160, 0.7, { dl: 0.35 });
      p.noise('lowpass', 1200, 300, 0.1, 0.6, { dl: 0.34 });
      p.say('uouu', [330, 560, 470, 760], 0.95, 0.8, { dl: 0.62, breath: 0.25, size: 1.2 });
      p.tone('sine', 660, 1180, 0.9, 0.3, { dl: 0.66, vib: [6, 34], a: 0.2, stay: 0.4 });
      p.struck('bell', 2100, 0.3, { dl: 1.56, d: 0.2 });
      p.room('hall', 0.6);
    }),
  },
  // lit up to the bones, burnt to ash. Dragons need no lightning for that
  zap: {
    T: 1.6,
    props: ['c_strike', 'c_cloud', 'b_bone', 'b_skull', 'b_fire'],
    go(t) {
      const { sc, cols, more, p, c } = this,
        ash = t > 0.74,
        k = ss(t, 1, 1.45);
      this.st.play = 'victory';
      this.still = ash;
      if (more.fire) {
        this.paint(ash ? '#2b2733' : cols[0], ash ? 1 : 0.8 * ss(t, 0, 0.25), 0, ash ? 0 : 0.7);
        for (let i = this.rate(t < 0.8 ? 95 : 0); i--;) {
          const a = rr(0, TAU),
            r = rr(0.5, 1.1) * sc;
          this.fx?.puff?.({
            p: A.set(p.x + cos(a) * r, p.y + rr(0, 2.6) * sc, p.z + sin(a) * r),
            v: D.set(-sin(a) * 4, rr(2, 6), cos(a) * 4),
            s: rr(0.25, 0.5) * sc,
            life: 0.38,
            heat: rr(1.3, 1.8),
            c2: '#5a3344',
            drag: 2,
            grow: 0.07,
          });
        }
        if (!ash) {
          for (let i = 0; i < 5; i++) {
            const a = (i * TAU) / 5 + t * 7;
            prop(
              'b_fire',
              p.x + cos(a) * 1.25 * sc,
              p.y + (0.5 + i * 0.5) * sc,
              p.z + sin(a) * 1.25 * sc,
              -1.2,
              -a,
              0,
              3.6 * sc * ss(t, 0, 0.15),
            );
          }
        }
      } else {
        const bare = !ash && ((t * 13) | 0) % 2 == 0;
        for (const m of this.solid) {
          m.visible = !bare;
        }
        this.paint(ash ? '#2b2733' : cols[1], ash ? 1 : 0.75, 0, ash ? 0 : 0.8);
        for (const [a, b, w] of [
          [0, 0.09, 1],
          [0.2, 0.31, -1],
          [0.46, 0.54, 1],
        ]) {
          if (t >= a && t < b) {
            propQ(
              'c_strike',
              R.set(c.x, p.y + 7.4 * sc, c.z),
              Q.setFromEuler(E.set(0, this.facing(p), 0.05 * w)),
              (w < 0 ? 7 : 9) * sc,
              11 * sc,
              6 * sc,
            );
          }
        }
        if (this.at(0) || this.at(0.2) || this.at(0.46)) {
          this.sparks(c, 12, [cols[0], '#ffffff'], 18, 1.6);
          this.ring(p, 3, 0.2, cols[0], 1);
          this.shake(0.25);
        }
      }
      if (more.cloud) {
        const y = p.y + 7.2 * sc,
          s = back(ss(t, 0, 0.12)) * (1 - ss(t, 1.3, 1.55)) * sc;
        for (let i = 0; i < 3; i++) {
          prop(
            'c_cloud',
            p.x + this.r.x * (i - 1) * 1.5 * sc,
            y + 0.3 * sin(i * 2 + t * 4),
            p.z + this.r.z * (i - 1) * 1.5 * sc,
            0,
            this.facing(p),
            0,
            [6, 8, 6.5][i] * s,
          );
        }
        for (let i = this.rate(60); i--;) {
          this.fx?.spark?.({
            p: A.set(p.x + rr(-1.8, 1.8) * sc, y - 0.6, p.z + rr(-1.8, 1.8) * sc),
            v: D.set(0, -20, 0),
            s: 0.7,
            life: 0.32,
            c: cols[1],
            line: 1.6,
          });
        }
      }
      if (this.at(0.74)) {
        this.puffs(c, 12, '#5a5266', '#231a3a', 0.5, 3);
      }
      for (let i = this.rate(ash ? 16 : 0); i--;) {
        this.fx?.smoke?.({
          p: A.set(p.x + rr(-0.4, 0.4), p.y + 2.7 * sc * (1 - k), p.z + rr(-0.4, 0.4)),
          v: D.set(0, rr(1.5, 3), 0),
          s: 0.3 * sc,
          life: 0.7,
          c: '#8f8296',
          c2: '#4a3f55',
        });
      }
      if (ash) {
        this.edge(more.fire ? cols[0] : '#6d6488');
        this.crumble(k, 0.14);
      }
      if (k > 0 && k < 1) {
        for (let i = this.rate(60); i--;) {
          this.fx?.cube?.({
            p: A.set(p.x + rr(-0.6, 0.6) * sc, p.y + this.top * sc * (1 - k), p.z + rr(-0.6, 0.6) * sc),
            v: D.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)),
            s: 0.12 * sc,
            life: 0.6,
            c: pick(['#2b2733', '#4a4458', '#1c1230']),
            g: 12,
            fl: this.floor + 0.05,
          });
        }
      }
    },
    late(t) {
      if (!this.more.fire && t < 0.74 && !this.solid[0].visible) {
        skeleton(this, bone);
      }
    },
    loud: 1.7,
    sound: one('zap', 1.55, (p) => {
      for (const [t, v] of [
        [0, 1.3],
        [0.2, 1],
        [0.46, 0.8],
      ]) {
        p.noise('highpass', 6000, 2200, 0.07, 1.3 * v, { dl: t, a: 0.0005 });
        p.blast(6000, 0.25, v, { dl: t, dirt: 5 });
        p.drop(48, v, 0.2, { dl: t, dirt: 5 });
      }
      p.tone('sawtooth', 118, 122, 0.7, 0.6, { dl: 0.03, lp: 3600, flut: [26, 0.95], stay: 0.8, fm: [7.1, 1.6, 1.6] });
      p.noise('bandpass', 3400, 4200, 0.66, 0.5, { dl: 0.04, grain: 900, stay: 0.8 });
      p.noise('lowpass', 2400, 500, 0.25, 0.6, { dl: 0.74, a: 0.02 });
      p.say('o', [160, 130], 0.14, 0.5, { dl: 0.84, breath: 0.5 });
      p.noise('bandpass', 2600, 1200, 0.45, 0.7, { dl: 1, grain: 3200, a: 0.05, stay: 0.5 });
    }),
  },
  // out of its fur with a pop. The bones have not noticed yet
  bones: {
    T: 1.75,
    props: ['b_bone', 'b_skull'],
    go(t) {
      this.st.fx = t < 0.74 ? 'stun' : null;
      if (this.at(0.1)) {
        this.hide();
        this.puffs(this.c, 14, this.mine, '#fff3c0', 0.55, 7);
        this.cubes(this.c, 14, [this.mine, this.cols[0]], 0.15, 7);
        this.ring(this.c, 2.6, 0.22, '#ffffff', 0);
      }
      if (this.at(0.74)) {
        this.puffs(this.p, 6, '#fff6e8', '#c9b199', 0.3, 4);
      }
    },
    late(t) {
      if (t < 0.1 || this.mem.fell) {
        return;
      }
      if (t < 0.74) {
        this.rot.z = 0.1 * sin(t * 50);
        skeleton(this, bone);
        return;
      }
      // every bone goes on from where it is
      this.mem.fell = true;
      skeleton(this, (name, p, q, w, l) => {
        E.setFromQuaternion(q);
        const head = name == 'b_skull';
        this.bits.push({
          name,
          x: p.x,
          y: p.y,
          z: p.z,
          vx: rr(-2.4, 2.4),
          vy: head ? 7 : rr(0, 4),
          vz: rr(-2.4, 2.4),
          rx: E.x,
          ry: E.y,
          rz: E.z,
          w: head ? 7 : rr(-9, 9),
          s: head ? w : (w + l) / 2,
          c: null,
          g: 26,
          drag: 0,
          b: head ? 0.55 : 0.35,
          t: 1,
        });
      });
    },
    loud: 1.39,
    sound: one('bones', 1.7, (p) => {
      p.tone('sine', 260, 900, 0.06, 1.2, { dl: 0.08 });
      p.noise('bandpass', 2200, 800, 0.06, 1, { dl: 0.1 });
      for (let i = 0; i < 9; i++) {
        p.struck('wood', pick([740, 880, 990, 1180, 660]), 0.7, { dl: 0.2 + i * 0.058, d: 0.9, hard: 1.5 });
      }
      // the whole xylophone down the stairs
      [1320, 1180, 990, 880, 784, 660, 587, 494, 440, 392].forEach((f, i) =>
        p.struck('wood', f, 1 - i * 0.03, { dl: 0.8 + i * 0.045, d: 1.3, hard: 1.5 }),
      );
      p.struck('log', 260, 1.2, { dl: 1.3, d: 1.2 });
      p.struck('log', 300, 0.6, { dl: 1.46 });
      p.struck('log', 340, 0.35, { dl: 1.56 });
    }),
  },
  // one last dance
  disco: {
    T: 1.7,
    props: ['ball', 'star'],
    go(t) {
      const { sc, cols, p } = this,
        drop_ = max(0, t - 1.34),
        y = p.y + lerp(8, 4.5, back(ss(t, 0, 0.26))) * sc - 14 * drop_ * drop_,
        beat = floor(t / 0.22);
      this.st.fx = 'dance';
      this.st.dance = 'disco';
      this.paint(cols[beat % 4], 0.38, 0, 0.25);
      if (y > this.floor + 0.3) {
        prop('ball', p.x, y, p.z, 0, t * 5, 0, 3.6 * sc);
        if (!drop_) {
          stick(A.set(p.x, y, p.z), H.set(p.x, y + 4, p.z), 0.05, 0.05, '#3a2d55');
        }
      } else if (!this.mem.fell) {
        this.mem.fell = true;
        B.set(p.x, this.floor + 0.3, p.z);
        this.cubes(B, 18, ['#ffffff', '#c9d3ea', ...cols], 0.13, 7);
        this.shake(0.15);
      }
      if (t > 0.16 && !drop_) {
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6 + t * 2.6,
            r = (2.2 + sin(t * 5 + i * 2)) * sc;
          stick(
            A.set(p.x, y, p.z),
            H.set(p.x + cos(a) * r, this.floor + 0.05, p.z + sin(a) * r),
            0.07 * sc,
            0.07 * sc,
            cols[(i + beat) % 4],
          );
        }
      }
      if (beat != this.mem.beat && t < 1.3) {
        this.mem.beat = beat;
        this.ring(p, 2.4 + (beat % 2), 0.24, cols[beat % 4], 1);
        this.toss('star', 1, { p: this.c, s: 1.8, c: cols });
      }
      if (this.at(1.34)) {
        this.hide();
        this.fx?.confetti?.(this.c, 50);
        this.puffs(this.c, 8, cols[0], cols[3], 0.45, 6);
        this.ring(this.c, 3.4, 0.28, '#ffffff', 0);
        this.toss('star', 6, { p: this.c, s: 2, c: cols });
      }
    },
    loud: 1.7,
    sound: one('disco', 1.7, (p) => {
      const bass = [110, 110, 220, 131, 147, 220];
      for (let i = 0; i < 6; i++) {
        const t = i * 0.22;
        p.drop(50, 1, 0.12, { dl: t, dirt: 1.5 });
        p.noise('highpass', 7600, 6500, 0.05, 0.5, { dl: t + 0.11 });
        p.tone('sawtooth', bass[i], bass[i], 0.09, 0.7, { dl: t + 0.11, lp: 900 });
        if (i % 2) {
          p.noise('bandpass', 1700, 1100, 0.09, 0.8, { dl: t, q: 0.8 });
        }
      }
      for (const t of [0, 0.33, 0.66, 1.1]) {
        for (const k of [440, 523, 659]) {
          p.tone('sawtooth', k, k, 0.08, 0.22, { dl: t, lp: 3200 });
        }
      }
      p.tone('sine', 500, 1400, 0.05, 0.8, { dl: 1.33 });
      p.struck('glass', 1400, 0.9, { dl: 1.66 - 0.02, d: 0.1 });
      p.drops('glass', 2500, 5, 0.5, { dl: 1.5, gap: 0.05, d: 0.2 });
    }),
  },
  // fold, fold, fold, and away
  crane: {
    T: 1.75,
    air: 1,
    props: ['b_crane', 'b_cwing', 'b_pstar'],
    go(t) {
      const { sc, cols, c, size } = this,
        f = [ss(t, 0.08, 0.18), ss(t, 0.26, 0.36), ss(t, 0.44, 0.54), ss(t, 0.6, 0.68)],
        u = max(0, t - 0.72);
      this.pivot = 1.45;
      this.still = t > 0.07;
      this.paint(cols[0], 0.92 * ss(t, 0, 0.12), 0, 0.1);
      size.set(lerp(1, 0.5, f[1]) * lerp(1, 0.3, f[3]), lerp(1, 0.5, f[2]) * lerp(1, 0.3, f[3]), lerp(1, 0.07, f[0]));
      this.rot.set(0, f[1] * PI, (f[2] * PI) / 2);
      if (this.at(0.13) || this.at(0.31) || this.at(0.49)) {
        this.sparks(c, 5, ['#ffffff', cols[1]], 8, 0.9);
      }
      if (this.at(0.68)) {
        this.hide();
        this.ring(c, 1.8, 0.2, '#ffffff', 0);
        this.toss('b_pstar', 3, { p: c, s: 1.5, g: 8, c: null });
      }
      if (t < 0.66) {
        return;
      }
      const s = 5.4 * sc * back(ss(t, 0.66, 0.8)) * (1 - ss(t, 1.5, 1.74)),
        yaw = Math.atan2(this.r.x, this.r.z),
        flap = sin(t * 30),
        x = c.x + this.r.x * u * u * 6.5,
        y = c.y + (u * 3.4 - 0.12 * flap) * sc,
        z = c.z + this.r.z * u * u * 6.5;
      prop('b_crane', x, y, z, -0.3, yaw, 0, s);
      prop('b_cwing', x, y, z, -0.3, yaw, 0.25 + 0.65 * flap, s);
      prop('b_cwing', x, y, z, -0.3, yaw, PI - 0.25 - 0.65 * flap, s);
    },
    loud: 1.02,
    sound: one('crane', 1.65, (p) => {
      const fold = (t, a, b) => {
        p.noise('bandpass', a, b, 0.08, 1, { dl: t, q: 1.5, a: 0.04, grain: 9000 });
        p.noise('highpass', 5200, 5200, 0.008, 1.2, { dl: t + 0.09 });
        p.struck('wood', 620, 0.25, { dl: t + 0.09, d: 0.4 });
      };
      fold(0.06, 2400, 6200);
      fold(0.24, 6000, 2600);
      fold(0.42, 2800, 6800);
      fold(0.58, 6400, 3200);
      for (let i = 0, t = 0.72; i < 9; i++) {
        p.noise('bandpass', 1500, 700, 0.06, 0.9 - i * 0.09, { dl: t, q: 1.6, a: 0.02 });
        t += 0.1;
      }
      p.pluck(880, 0.3, 0.4, { dl: 0.7 });
      p.pluck(1175, 0.3, 0.4, { dl: 0.8 });
      p.pluck(1760, 0.4, 0.35, { dl: 0.9 });
    }),
  },
  // never more than a cut-out. Wobbles, and falls flat like one
  flat: {
    T: 1.6,
    props: ['b_pow', 'b_pow2'],
    go(t) {
      const { sc, cols, more, p } = this,
        k = clamp((t - 0.56) / 0.4, 0, 1) ** 2,
        w = max(0, t - 0.96);
      this.still = t > 0.05;
      this.paint(cols[0], (more.pow ? 0.3 : 0.78) * ss(t, 0, 0.1), 0, more.pow ? 0.5 : 0);
      this.size.z = lerp(1, 0.045, ss(t, 0.05, 0.14));
      // turned so that you see it edge on for a moment
      this.rot.y = 0.9 * sin(t * 15) * exp(-3 * t);
      this.rot.x = (-PI / 2) * k + 0.12 * abs(sin(w * 16)) * exp(-7 * w) * (w ? 1 : 0);
      this.rot.z = 0.05 * sin(t * 21) * (1 - k);
      this.off.y = 0.07 * k * sc;
      if (more.pow && t < 0.62) {
        const s = back(ss(t, 0.02, 0.16)) * (1 - ss(t, 0.48, 0.6)) * sc,
          a = this.facing(p),
          q = A.copy(p).sub(this.cam.position).setY(0).normalize().multiplyScalar(0.9);
        prop('b_pow', p.x + q.x, this.c.y + 0.3 * sc, p.z + q.z, 0, a, 0.1 * sin(t * 30), 12 * s);
        prop('b_pow2', p.x + q.x * 1.3, this.c.y + 0.3 * sc, p.z + q.z * 1.3, 0, a, 0.4, 15 * s);
      }
      if (this.at(0.14)) {
        this.sparks(this.c, 8, ['#ffffff', cols[1]], 10, 1);
      }
      if (this.at(0.96)) {
        this.shake(0.2);
        for (let i = 1; i < 4; i++) {
          this.puffs(B.copy(p).addScaledVector(this.f, -i * 0.8 * sc), 4, '#fff6e8', '#c9b199', 0.3, 4);
        }
        this.toss(more.bits, more.pow ? 3 : 4, { p: B, s: 1.9, up: 6 });
      }
      this.fade = 1 - ss(t, 1.28, 1.55);
    },
    loud: 1.58,
    sound: one('flat', 1.3, (p) => {
      p.struck('skin', 210, 1, { dl: 0.05, d: 0.5 });
      p.noise('bandpass', 1900, 900, 0.05, 0.9, { dl: 0.05 });
      for (let i = 0; i < 7; i++) {
        p.tone('triangle', 190 + (i % 2) * 70, 150 + (i % 2) * 60, 0.06, 0.8 - i * 0.09, {
          dl: 0.12 + i * 0.06,
          lp: 1200,
        });
      } // a wobbling sheet
      p.air(600, 0.4, 0.6, { dl: 0.58, at: 0.95 });
      p.struck('log', 190, 1.3, { dl: 0.96, d: 0.6 });
      p.noise('lowpass', 2600, 300, 0.14, 1.2, { dl: 0.96 });
      p.noise('bandpass', 900, 500, 0.05, 0.5, { dl: 1.07 });
    }),
  },
  // it was bricks all along
  bricks: {
    T: 1.75,
    props: ['b_bka', 'b_bkb', 'b_bkc'],
    go(t) {
      const { sc, cols, p } = this,
        k = ss(t, 0.24, 0.95);
      this.still = t > 0.1;
      this.edge('#ffffff');
      this.paint(cols[0], 0, 0.8);
      this.crumble(k, 0.36);
      this.size.y = 1 - 0.08 * sin(t * 40) * (1 - k);
      for (let i = 0; i < 6; i++) {
        if (this.at(0.22 + i * 0.12)) {
          A.set(p.x, p.y + this.top * sc * (1 - i / 6), p.z);
          this.toss(['b_bka', 'b_bkb', 'b_bkc'], 3, { p: A, out: 4.5, up: 6, s: 2.5, b: 0.45 });
          this.cubes(B.copy(A), 5, [...cols, this.mine], 0.17, 4);
        }
      }
    },
    loud: 1.01,
    sound: one('bricks', 1.6, (p) => {
      p.struck('plastic', 300, 1.2, { hard: 1.5 });
      p.struck('log', 240, 0.7);
      for (let i = 0; i < 22; i++) {
        p.struck('plastic', rr(330, 1100), rr(0.5, 1) * (1 - i * 0.025), {
          dl: 0.2 + i * 0.042 + rr(0, 0.03),
          d: 1.6,
          hard: 1.6,
        });
      }
      p.drops('plastic', 620, 7, 0.6, { dl: 1.1, gap: 0.1, d: 1.5 });
    }),
  },
  // a seam goes, the stuffing comes out, an empty skin sits down
  plush: {
    T: 1.65,
    props: ['b_fluff', 'b_button', 'b_needle'],
    go(t) {
      const { sc, cols, p } = this,
        k = ss(t, 0.32, 0.95);
      this.st.fx = 'stun';
      this.still = t > 0.9;
      this.fade = 1 - ss(t, 1.3, 1.6);
      this.paint(cols[1], 0.18);
      const fat = back(ss(t, 0, 0.2)) * 0.18 * (1 - ss(t, 0.22, 0.4));
      this.size.set(
        1 + fat + 0.42 * k,
        lerp(1, 0.13, k) - 0.03 * sin(t * 30) * k * (1 - ss(t, 1, 1.3)),
        1 + fat + 0.34 * k,
      );
      this.rot.z = 0.25 * sin(t * 9) * k * (1 - k) * 2;
      if (this.at(0.24)) {
        this.toss('b_button', 3, { p: this.c, s: 2.4, up: 9 });
        this.puffs(this.c, 8, '#ffffff', '#d9def2', 0.5, 8);
        this.a.anim.pop(8);
      }
      for (let i = this.rate(t > 0.24 && t < 0.9 ? 26 : 0); i--;) {
        this.toss('b_fluff', 1, {
          p: A.set(p.x, p.y + 2 * this.size.y * sc, p.z),
          out: 5,
          up: 7,
          s: 3.4,
          g: 7,
          drag: 2,
          b: 0.1,
          spin: 4,
        });
      }
      for (let i = this.rate(t > 0.24 && t < 0.9 ? 22 : 0); i--;) {
        this.fx?.puff?.({
          p: A.set(p.x + rr(-0.4, 0.4), p.y + 2 * this.size.y * sc, p.z + rr(-0.4, 0.4)),
          v: D.set(rr(-3, 3), rr(2, 5), rr(-3, 3)),
          s: 0.3 * sc,
          life: 0.7,
          c: '#ffffff',
          c2: '#d9def2',
          drag: 3,
          g: 2,
        });
      }
    },
    loud: 0.74,
    sound: one('plush', 1.4, (p) => {
      p.noise('bandpass', 1500, 4200, 0.2, 1, { a: 0.1, q: 1.6, grain: 420 });
      p.struck('flesh', 190, 1, { dl: 0.22 }); // rrrip
      p.noise('lowpass', 900, 500, 0.6, 0.9, { dl: 0.24, a: 0.05, stay: 0.3 });
      for (let i = 0; i < 5; i++) {
        p.struck('flesh', 150 - i * 12, 0.6, { dl: 0.34 + i * 0.11 });
      }
      p.say('iue', [1500, 1100, 560], 0.5, 0.6, { dl: 0.42, size: 1.3 });
      p.noise('lowpass', 500, 160, 0.16, 1, { dl: 0.95 });
      p.drops('wood', 900, 3, 0.5, { dl: 0.75, gap: 0.12 });
    }),
  },
  // walk, said the captain
  plank: {
    T: 1.75,
    props: ['b_dorsal'],
    go(t) {
      const { sc, cols, more, p, f, off } = this,
        high = 1.35 * sc,
        w = max(0, t - 0.74),
        far = (1.55 * ss(t, 0.16, 0.74) + 1.9 * w) * sc,
        y = high * back(ss(t, 0, 0.16)) + (3.4 * w - 12 * w * w) * sc;
      const px = p.x + f.x * 2.6 * sc,
        pz = p.z + f.z * 2.6 * sc;
      off.copy(f).multiplyScalar(far);
      off.y = y;
      this.st.move = w ? 'air' : 'ground';
      this.st.v.copy(f).multiplyScalar(w ? 0 : 3.4 * sc);
      if (w) {
        this.st.v.y = -14;
        this.rot.x = w * w * 7;
        this.pivot = 1.45;
      }
      this.edge('#ffffff', w ? 0.08 * sc : 0);
      this.above(w ? this.floor : this.floor - 9);
      if (this.at(0)) {
        this.spot(A.set(px, this.floor + 0.1, pz), cols[0], 5.4);
      }
      // the plank: three boards behind each other, nodding after the jump
      const nod = w ? 0.1 * exp(-5 * w) * sin(w * 32) : -0.05 * ss(t, 0.3, 0.74),
        s = 3 * sc * ss(t, 0, 0.1) * (1 - ss(t, 1.45, 1.7)),
        yaw = this.yaw + PI;
      for (let i = 0; i < 3; i++) {
        prop(
          'plank',
          p.x + f.x * (i * 1.02 - 0.7) * sc,
          p.y + high - 0.08 * sc - i * i * 0.12 * nod * sc * 4,
          p.z + f.z * (i * 1.02 - 0.7) * sc,
          nod * i,
          yaw,
          0,
          s,
        );
      }
      prop(
        more.mark,
        p.x - f.x * 1.1 * sc,
        p.y + high,
        p.z - f.z * 1.1 * sc,
        0,
        yaw + 1.2,
        0.08 * sin(t * 7),
        (more.mark == 'c_flag' ? 1.13 : 1) * s,
      );
      if (t < 1.2) {
        const a = t * 7;
        prop(
          'b_dorsal',
          px + cos(a) * 1.3 * sc,
          this.floor - 0.05,
          pz + sin(a) * 1.3 * sc,
          0,
          -a,
          0.1,
          2.6 * sc * ss(t, 0.05, 0.25) * (1 - ss(t, 1.05, 1.2)),
        );
      }
      if (this.at(1.24)) {
        B.set(p.x + off.x, this.floor + 0.15, p.z + off.z);
        this.ring(B, 3.6, 0.4, cols[1], 1);
        this.cubes(B, 26, [cols[0], cols[1], '#a8ecff'], 0.17, 8);
        this.puffs(B, 9, cols[1], cols[0], 0.45, 7);
        this.shake(0.2);
      }
      if (this.at(1.5)) {
        this.hide();
        this.fx?.bubblepop?.(A.set(p.x + off.x, this.floor + 0.2, p.z + off.z).clone(), 0.5);
      }
    },
    loud: 0.88,
    sound: one('plank', 1.7, (p) => {
      for (let i = 0; i < 4; i++) {
        p.struck('log', 210 + (i % 2) * 30, 0.9, { dl: 0.1 + i * 0.15, d: 0.7 });
      }
      p.struck('wood', 320, 0.5, { dl: 0.3, rub: 0.3 });
      p.spring(95, 0.3, 0.9, { dl: 0.73 });
      p.say('aaa', [620, 900, 420], 0.45, 0.5, { dl: 0.78, size: 1.1 });
      p.noise('lowpass', 2600, 500, 0.35, 1.4, { dl: 1.23, q: 1.2 });
      p.drop(62, 1.1, 0.2, { dl: 1.23, dirt: 1.5 });
      p.noise('bandpass', 1900, 900, 0.3, 0.7, { dl: 1.27, grain: 1400 });
      for (let i = 0; i < 4; i++) {
        p.tone('sine', 300 + i * 70, 640 + i * 120, 0.05, 0.5, { dl: 1.46 + i * 0.05 });
      }
    }),
  },
  // a fin goes round, and up come the teeth
  shark: {
    T: 1.55,
    props: ['b_dorsal', 'b_jawup', 'b_jawlo', 'b_tooth'],
    go(t) {
      const { sc, cols, p } = this,
        snap = ss(t, 0.84, 0.92),
        y = this.floor + lerp(-2.6, 0.1, ss(t, 0.58, 0.82)) * sc - 3.2 * ss(t, 1.02, 1.3) * sc,
        yaw = this.yaw + PI;
      this.st.move = 'air';
      this.st.v.y = -14;
      this.off.y = -1 * ss(t, 0.1, 0.62) * sc;
      this.rot.z = 0.1 * sin(t * 18);
      this.edge('#ffffff', 0.07 * sc);
      this.above(this.floor + 0.02);
      if (this.at(0)) {
        this.spot(p, cols[0], 7);
      }
      if (t < 0.66) {
        const a = t * 10,
          r = lerp(2.2, 1.5, ss(t, 0, 0.6)) * sc;
        prop(
          'b_dorsal',
          p.x + cos(a) * r,
          this.floor - 0.04 - 0.7 * ss(t, 0.52, 0.64),
          p.z + sin(a) * r,
          0,
          -a,
          0.12,
          3.6 * sc * ss(t, 0, 0.12),
        );
        for (let i = this.rate(30); i--;) {
          this.fx?.puff?.({
            p: A.set(p.x + cos(a - 0.3) * r, this.floor + 0.1, p.z + sin(a - 0.3) * r),
            v: D.set(0, 1, 0),
            s: 0.2 * sc,
            life: 0.35,
            c: '#ffffff',
            c2: cols[0],
            op: 0.7,
            ink: 0.4,
            thin: 0.6,
          });
        }
      }
      if (t > 0.56 && t < 1.3) {
        const open = lerp(0.85, 0, snap) * ss(t, 0.56, 0.7);
        prop('b_jawup', p.x, y, p.z, -PI / 2 - open, yaw, 0, 7.4 * sc);
        prop('b_jawlo', p.x, y, p.z, -PI / 2 + open, yaw, 0, 7.4 * sc);
      }
      if (this.at(0.62)) {
        B.copy(p).setY(this.floor + 0.2);
        this.cubes(B, 20, [cols[0], cols[1]], 0.18, 9);
        this.puffs(B, 8, cols[1], cols[0], 0.45, 7);
        this.ring(B, 4, 0.4, cols[1], 1);
      }
      if (this.at(0.9)) {
        this.hide();
        this.shake(0.45);
        this.sparks(this.c, 9, ['#ffffff'], 13);
        this.toss('b_tooth', 3, { p: this.c, s: 2.4 });
      }
      if (this.at(1.28)) {
        B.copy(p).setY(this.floor + 0.15);
        this.ring(B, 2.4, 0.35, cols[1], 1);
        this.fx?.bubblepop?.(B, 0.6);
      }
    },
    loud: 1.7,
    sound: one('shark', 1.55, (p) => {
      for (const [t, f] of [
        [0, 1],
        [0.2, 1.06],
        [0.34, 1.12],
        [0.45, 1.19],
      ]) {
        p.tone('sawtooth', 82 * f, 82 * f, 0.1, 1, { dl: t, lp: 700, stay: 0.5, a: 0.01 });
      }
      p.noise('lowpass', 2200, 700, 0.3, 1.2, { dl: 0.6, a: 0.03 });
      p.struck('log', 170, 1.6, { dl: 0.9, hard: 2, d: 0.5 });
      p.struck('wood', 520, 1.2, { dl: 0.9, hard: 2 });
      p.drop(58, 1.4, 0.2, { dl: 0.9 });
      p.tone('sine', 300, 110, 0.13, 1.2, { dl: 1.12 });
      p.tone('sine', 130, 330, 0.07, 0.8, { dl: 1.24 });
      p.say('oe', [95, 70], 0.2, 0.7, { dl: 1.32, size: 0.7, rough: 0.8 });
    }),
  },
  // one clean line. Nothing. Then the upper half slides off. A tiger has more fingers
  slash: {
    T: 1.55,
    props: ['c_blade', 'b_paw'],
    go(t) {
      const { sc, cols, more, r, mem, c } = this,
        q = ss(t, 0.56, 1.08),
        claws = more.claws,
        a = claws ? 0.1 : 0.5;
      this.still = t > 0.05;
      if (!mem.n) {
        mem.c = c.clone();
        mem.n = r.clone().multiplyScalar(sin(a)).addScaledVector(UP, cos(a));
        mem.l = r.clone().multiplyScalar(cos(a)).addScaledVector(UP, -sin(a));
        mem.v = this.cam.getWorldDirection(V()).setY(0).normalize();
      }
      const { n, l, v } = mem,
        go = ss(t, 0.02, 0.1),
        thin = (1 - ss(t, 0.1, 0.26)) * 0.09 * sc;
      if (t < 0.56) {
        mem.c.copy(c);
      }
      // the strokes of light, in front of it
      if (thin > 0.001) {
        for (const o of claws ? [-1.1, -0.55, 0, 0.55, 1.1] : [0]) {
          H.copy(mem.c)
            .addScaledVector(v, -0.95 * sc)
            .addScaledVector(n, o * sc);
          stick(
            A.copy(H).addScaledVector(l, -2.4 * sc),
            C.copy(H).addScaledVector(l, (-2.4 + 4.8 * go) * sc),
            thin,
            thin,
            cols[1],
          );
        }
      }
      if (t < 0.2) {
        H.copy(mem.c)
          .addScaledVector(v, -1.3 * sc)
          .addScaledVector(l, (-2.4 + 5 * go) * sc);
        const turn = Math.atan2(-v.x, -v.z),
          s = (1 - ss(t, 0.13, 0.2)) * sc;
        if (claws) {
          prop('b_paw', H.x, H.y, H.z, 0, turn + PI, 0, 8 * s);
        } else {
          prop('c_blade', H.x, H.y, H.z, 0, turn, -a, 4.6 * s);
        }
      }
      if (this.at(0.06)) {
        this.sparks(c, 10, [cols[1], '#ffffff'], 18, 1.5);
        this.shake(0.2);
      }
      if (claws) {
        this.edge(cols[1]);
        this.a.u.eX.value.copy(r);
        this.bend(2, mem.c.x, mem.c.y, mem.c.z, t > 0.06 ? 0.04 + 2.6 * q * sc : 0, 1 / (0.55 * sc), 0.37);
        this.size.y = 1 - 0.25 * q;
      } else if (t > 0.1) {
        const w = 0.07 * sc * (1 - q * 0.6),
          d = n.dot(mem.c),
          lower = this.copy || this.twin(),
          set = (u, k) => {
            u.eL.value.set(n.x * k, n.y * k, n.z * k, d * k);
            this.edge(cols[1], w, u);
            u.eX.value.copy(v);
          };
        set(this.a.u, 1);
        set(lower.u, -1);
        const s = q * q * 1.5 * sc;
        this.bend(5, mem.c.x, mem.c.y, mem.c.z, 0, l.x * s, l.y * s - 0.5 * q * q * q * sc, l.z * s, -0.8 * q * q);
        this.bend(5, mem.c.x, this.p.y, mem.c.z, 0, 0, 0, 0, 0.28 * q * q, lower.u);
      }
      if (this.at(1.1)) {
        this.hide();
        B.copy(this.c).addScaledVector(r, 0.8 * sc);
        C.copy(this.c).addScaledVector(r, -0.4 * sc);
        const two = C.clone();
        this.puffs(B, 9, '#ffffff', cols[0], 0.5, 5);
        this.puffs(two, 9, '#ffffff', cols[0], 0.5, 5);
        this.toss(more.bits, 7, { p: this.c, s: 2.1, up: 8, out: 5 });
        this.toss('star', 4, { p: this.c, s: 1.8, up: 8 });
        this.ring(this.c, 3, 0.25, '#ffffff', 0);
      }
    },
    loud: 0.86,
    sound: one('slash', 1.4, (p) => {
      p.air(5200, 0.14, 1.2, { edge: 1, at: 0.7 });
      p.struck('steel', 2100, 0.9, { dl: 0.08, d: 1, hard: 2 });
      p.struck('steel', 3150, 0.5, { dl: 0.08, d: 0.8 });
      p.struck('wood', 1250, 0.9, { dl: 0.5, d: 1.5 }); // tock
      p.struck('steel', 700, 0.5, { dl: 0.58, rub: 0.4, d: 0.3 });
      p.tone('sine', 900, 260, 0.45, 0.5, { dl: 0.62, a: 0.05 });
      p.tone('sine', 300, 1100, 0.05, 1, { dl: 1.09 });
      p.noise('bandpass', 1800, 700, 0.08, 1.1, { dl: 1.1 });
      p.struck('bell', 1760, 0.5, { dl: 1.13, d: 0.25 });
    }),
  },
  // powers down, and the head comes off its spring
  robot: {
    T: 1.75,
    props: ['c_spring', 'c_puff'],
    go(t) {
      const { sc, cols, more } = this,
        w = max(0, t - 0.56),
        n = floor(t * 12);
      this.st.play = 'sad';
      this.still = t > 0.56;
      this.rot.y = t < 0.5 ? [0.25, -0.2, 0.1, -0.3, 0.18, 0][n % 6] * (1 - t) : 0;
      this.paint(cols[0], 0.72 * ss(t, 0, 0.12), 1, t < 0.5 && n % 3 == 0 ? 0.55 : 0);
      const h = w ? 1.05 * (1 - exp(-5 * w) * cos(w * 21)) : 0,
        b = this.bone('head');
      this.mem.h = h;
      if (b) {
        b.position.y = this.bones.get(b)[0].y + h;
        if (w) {
          b.rotation.z = 0.5 * exp(-2 * w) * sin(w * 17);
          b.rotation.x = 0.3 * exp(-2 * w) * cos(w * 13);
        }
      }
      if (this.at(0.1) || this.at(0.3)) {
        this.sparks(this.c, 7, [cols[1], '#ffffff'], 12);
      }
      if (this.at(0.56)) {
        B.copy(this.c).y += 0.5 * sc;
        this.sparks(B, 12, [cols[1], '#ffffff'], 15);
        this.ring(B, 2.2, 0.2, cols[1], 0);
        this.toss('c_nut', 4, { p: B, s: 2.4, up: 9 });
        this.shake(0.15);
      }
      if (more.steam || t > 0.56) {
        for (let i = this.rate(16); i--;) {
          this.fx?.smoke?.({
            p: A.set(this.c.x + rr(-0.4, 0.4), this.c.y + 0.4 * sc, this.c.z + rr(-0.4, 0.4)),
            v: D.set(rr(-1, 1), rr(2, 4), rr(-1, 1)),
            s: 0.28 * sc,
            life: 0.6,
            c: more.steam ? '#ffffff' : '#8f8296',
            c2: more.steam ? '#d8cfc0' : '#4a3f55',
          });
        }
      }
      if (this.at(1.36)) {
        this.hide();
        this.puffs(this.c, 10, '#fff6e8', '#9a90a6', 0.45, 6);
        for (const y of [-0.6, 0.3, 1.3]) {
          this.toss([...more.bits, 'c_nut'], 4, { p: A.copy(this.c).setY(this.c.y + y * sc), s: 2.1 });
        }
        this.mem.h = 0;
        this.toss('c_spring', 1, { p: this.c, s: 3.4, up: 11 });
      }
    },
    late() {
      const h = this.mem.h;
      if (!(h > 0.2)) {
        return;
      }
      // the neck would stretch along with it: bite it out, and there is the spring
      const b = this.a.body.bones,
        sc = this.sc;
      H.copy(this.bones.get(b.head)[0]).applyMatrix4(b.chest.matrixWorld);
      for (let i = -1; i < 2; i++) {
        C.set(i, 0, 0)
          .transformDirection(b.chest.matrixWorld)
          .multiplyScalar(abs(i) * 0.55 * sc)
          .add(H);
        this.a.u.eN.value[i + 1].set(C.x, C.y + (0.12 + h * 0.5) * sc, C.z, (h - 0.2) * 0.52 * sc);
      }
      b.chest.getWorldQuaternion(Q2);
      propQ('c_spring', H, Q2, 5 * sc, ((h + 0.25) * sc) / 0.22, 5 * sc);
    },
    loud: 0.75,
    sound: one('robot', 1.7, (p) => {
      const beep = (f, t, d) => p.tone('square', f, f, d, 0.5, { dl: t, lp: 3600, stay: 0.85 });
      beep(880, 0, 0.05);
      beep(660, 0.08, 0.05);
      beep(740, 0.16, 0.04);
      p.tone('sawtooth', 520, 46, 0.5, 0.7, { dl: 0.1, lp: 1500, flut: [22, 0.5] });
      p.say('eou', [300, 190, 60], 0.4, 0.6, { dl: 0.12, rough: 0.6 });
      p.struck('tin', 340, 0.9, { dl: 0.55, d: 1.5 });
      p.spring(190, 0.75, 1.1, { dl: 0.56, gap: 0.09 });
      p.struck('tin', 250, 1.2, { dl: 1.36, d: 1.4 });
      p.drops('steel', 1500, 8, 0.6, { dl: 1.38, gap: 0.06, d: 0.15 });
    }),
  },
  // somebody was hungry
  snack: {
    T: 1.65,
    go(t) {
      const { sc, cols, more, c, r, mem } = this;
      this.st.fx = 'stun';
      this.paint(more.solid || cols[0], more.solid ? 0.95 * ss(t, 0, 0.15) : 0.22, more.solid ? 0.9 : 0.3);
      this.edge('#ffffff');
      mem.n ||= 0;
      const B3 = [
        [0.26, 0.85, 1.35, 0.82],
        [0.58, -0.95, 0.55, 0.95],
        [0.9, 0.75, -0.45, 1],
      ];
      B3.forEach(([at, x, y, big], i) => {
        if (t >= at) {
          this.a.u.eN.value[i].set(c.x + r.x * x * sc, c.y + y * sc, c.z + r.z * x * sc, big * sc);
        }
        if (!this.at(at)) {
          return;
        }
        B.copy(c).addScaledVector(r, x * 0.8 * sc).y += y * sc;
        this.a.anim.pop(-7);
        this.a.anim.tv += x * 9;
        this.cubes(B, 11, cols, 0.14, 5);
        this.toss(more.bits, 2, { p: B, s: 1.8 });
        this.shake(0.1);
      });
      if (this.at(1.2)) {
        this.hide();
        this.puffs(c, 8, cols[1], cols[0], 0.4, 5);
        this.cubes(c, 18, cols, 0.15, 6);
        this.toss(more.bits, 4, { p: c, s: 2 });
        this.ring(c, 2.4, 0.22, '#ffffff', 0);
      }
    },
    loud: 1.7,
    sound: one('snack', 1.7, (p) => {
      for (const [t, k] of [
        [0.25, 1],
        [0.57, 1.12],
        [0.89, 0.95],
        [1.19, 0.8],
      ]) {
        p.struck('wood', 330 * k, 0.9, { dl: t, d: 0.5, hard: 2 });
        p.noise('bandpass', 2100 * k, 1000, 0.11, 1.4, { dl: t, grain: 1500, q: 0.9 });
        p.noise('bandpass', 1500 * k, 800, 0.09, 0.7, { dl: t + 0.11, grain: 900, q: 0.9 });
      }
      p.say('oae', [120, 92, 70], 0.3, 1.1, { dl: 1.36, size: 0.75, rough: 0.9 }); // excuse me
    }),
  },
  // the hive sends somebody to take out the rubbish
  bees: {
    T: 1.7,
    air: 1,
    props: ['b_bee', 'b_hdrip'],
    go(t) {
      const { sc, cols, p, off, c } = this,
        w = max(0, t - 0.36),
        gone = 1 - ss(t, 1.45, 1.68);
      this.st.move = 'air';
      this.st.v.y = -12;
      this.pivot = 2;
      off.copy(this.r).multiplyScalar(0.28 * sin(t * 9) + 1.6 * w * w);
      off.y = 4.6 * w * w + 0.12 * sin(t * 22);
      this.rot.z = 0.22 * sin(t * 10);
      this.size.setScalar(0.15 + 0.85 * gone);
      this.paint(cols[0], 0.42 * ss(t, 0, 0.25), 1);
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + t * (i % 2 ? 7 : -6),
          come = 1 + 5 * (1 - ss(t, 0, 0.3)),
          d = (i % 2 ? 1.15 : 0.95) * sc * come * (0.3 + 0.7 * gone);
        prop(
          'b_bee',
          c.x + off.x + cos(a) * d,
          c.y + off.y + ([1.1, 0.1, -0.5, 0.6][i % 4] + 0.12 * sin(t * 25 + i)) * sc * gone,
          c.z + off.z + sin(a) * d,
          0.1,
          -a + (i % 2 ? 0 : PI),
          0.2 * sin(t * 40 + i),
          3.2 * sc * gone,
        );
      }
      if (this.rate(13)) {
        this.toss('b_hdrip', 1, { p: A.copy(c).add(off), s: 1.6, out: 1.5, up: 1, b: 0.1 });
      }
      if (this.at(0.3)) {
        this.spot(p, cols[0], 2.6);
      }
    },
    loud: 0.7,
    sound: one('bees', 1.7, (p) => {
      for (const [f, v, t] of [
        [205, 0.5, 0],
        [243, 0.45, 0.03],
        [310, 0.35, 0.06],
      ]) {
        p.tone('sawtooth', f, f * 1.5, 1.6, v, {
          dl: t,
          a: 0.25,
          stay: 0.55,
          lp: 2600,
          vib: [13 + f / 40, 16],
          flut: [f / 7, 0.3],
        });
      }
      p.say('aeae', [520, 640, 540, 820], 0.9, 0.45, { dl: 0.3, size: 1.2 });
      p.tone('sine', 420, 190, 0.06, 0.7, { dl: 0.7 });
      p.tone('sine', 380, 170, 0.06, 0.6, { dl: 1 });
    }),
  },
  // up, over and into the pot
  rainbow: {
    T: 1.75,
    air: 1,
    props: ['star', 'c_sun', 'c_glint'],
    go(t) {
      const { sc, cols, more, p, r, off } = this,
        q = ss(t, 0.18, 1.26),
        clean = ss(t, 1.2, 1.7),
        L = 4.6,
        high = 2.5;
      const arc = (k, o) =>
        o
          .copy(p)
          .addScaledVector(r, L * k * sc)
          .setY(p.y + (0.9 + sin(k * PI) * high) * sc);
      this.pivot = 1.45;
      this.st.fx = 'bubble';
      arc(q, off).sub(p);
      off.y -= 0.9 * sc;
      this.size.setScalar(1 - 0.72 * q);
      off.y += 0.5 * sc * sin((min(1, q * 2) * PI) / 2);
      if (more.sun) {
        this.paint('#4a1540', 0.94, 0, 0.3);
      } else {
        this.paint('#ffffff', 0.85, 0.6, 0.5);
        this.a.u.eK.value.y = 1 + t * 0.9;
      }
      // six ribbons, laid down just behind it, rolled up from the start
      for (let i = 0; i < 16; i++) {
        const k0 = max(i / 16, clean),
          k1 = min((i + 1.06) / 16, q);
        if (k1 <= k0) {
          continue;
        }
        arc(k0, A);
        arc(k1, H);
        for (let j = 0; j < 6; j++) {
          const y = (1 - j) * 0.15 * sc;
          C.copy(A).y += y;
          D.copy(H).y += y;
          stick(C, D, 0.42 * sc, 0.15 * sc, cols[j]);
        }
      }
      arc(1, H);
      if (more.sun) {
        const s = back(ss(t, 0.1, 0.4)) * (1 - ss(t, 1.5, 1.72));
        prop('c_sun', H.x, H.y + 0.7 * sc, H.z, 0, this.facing(H), t, 6.5 * s * sc);
      }
      if (this.rate(q < 1 ? 16 : 0)) {
        this.toss(more.sun ? 'c_glint' : 'star', 1, { p: A.copy(this.c).add(off), s: 1.5, g: 9, out: 2, up: 3 });
      }
      if (this.at(1.27)) {
        this.hide();
        arc(1, B);
        this.toss('star', 8, { p: B, s: 2, up: 9 });
        this.fx?.confetti?.(B, 24);
        this.ring(B, 3, 0.28, '#ffffff', 0);
        this.sparks(B, 14, cols, 16);
      }
    },
    loud: 0.79,
    sound: one('rainbow', 1.75, (p) => {
      [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568].forEach((f, i) => {
        p.pluck(f, 0.5, 0.6, { dl: 0.18 + i * 0.115, soft: 0.5 });
        p.struck('bell', f * 2, 0.16, { dl: 0.18 + i * 0.115, d: 0.15 });
      });
      p.air(2600, 1.1, 0.35, { dl: 0.15, at: 0.6 });
      for (const f of [1047, 1319, 1568, 2093]) {
        p.struck('bell', f, 0.5, { dl: 1.26, d: 0.3 });
      }
      p.noise('highpass', 6500, 8000, 0.3, 0.3, { dl: 1.27, grain: 2500 });
      p.room('hall', 0.25);
    }),
  },
  // the wind takes it, petal by petal
  petals: {
    T: 1.75,
    air: 1,
    go(t) {
      const { sc, cols, more, r, p } = this,
        k = ss(t, 0.14, 1.15),
        y = p.y + this.top * sc * (1 - k);
      this.st.play = 'sad';
      this.still = t > 0.5;
      this.paint(cols[0], 0.6 * ss(t, 0, 0.2), 0.2, more.rise ? 0.7 : 0.15);
      if (more.rise) {
        this.a.u.eK.value.y = 1.35 + 0.18 * sin(t * 4);
      }
      this.edge(cols[1]);
      this.crumble(k, 0.1);
      for (let i = this.rate(k > 0 && k < 1 ? 42 : 0); i--;) {
        this.toss(more.bits, 1, {
          p: A.set(p.x + rr(-0.6, 0.6) * sc, y + rr(-0.2, 0.3), p.z + rr(-0.6, 0.6) * sc),
          s: more.big,
          g: more.rise ? -5 : 1.5,
          drag: 1.2,
          out: 1.5,
          up: 2,
          spin: 8,
          b: 0,
          c: more.rise && cols,
          v: D.copy(r).multiplyScalar(rr(2, 5)).clone(),
        });
      }
      for (let i = this.rate(k > 0 && k < 1 ? 20 : 0); i--;) {
        this.fx?.cube?.({
          p: A.set(p.x + rr(-0.6, 0.6) * sc, y, p.z + rr(-0.6, 0.6) * sc),
          v: D.copy(r).multiplyScalar(rr(2, 6)).setY(rr(0, 2)),
          s: 0.09 * sc,
          life: rr(0.5, 1),
          c: pick(cols),
          g: more.rise ? -4 : 2,
          drag: 0.8,
          fl: this.floor + 0.05,
        });
      }
    },
    loud: 0.69,
    sound: one('petals', 1.75, (p) => {
      p.noise('bandpass', 500, 1700, 1.5, 0.5, { a: 0.6, q: 1.1, flut: [2.3, 0.5] });
      p.noise('highpass', 5200, 6800, 1.1, 0.3, { dl: 0.15, a: 0.3, grain: 1300 });
      [1175, 1047, 880, 784, 587, 523].forEach((f, i) =>
        p.pluck(f, 0.8, 0.8 - i * 0.05, { dl: 0.06 + i * 0.17, soft: 0.3, bend: 0.02 }),
      );
      p.struck('bell', 2349, 0.3, { dl: 1.16, d: 0.3 });
      p.room('hall', 0.4);
    }),
  },
  // home to the fish tank
  bubble: {
    T: 1.65,
    air: 1,
    props: ['fishA', 'fishB'],
    go(t) {
      const { sc, cols, c, off } = this,
        up = back(ss(t, 0, 0.22)),
        pop = t >= 1.2;
      this.pivot = 1.45;
      this.st.fx = 'bubble';
      off.y = 1.9 * ss(t, 0.15, 1.2) * sc;
      off.addScaledVector(this.r, 0.2 * sin(t * 5));
      this.size.setScalar(1 - 0.36 * ss(t, 0, 0.2));
      this.paint(cols[0], 0.25, 0.8);
      const y = c.y + off.y,
        x = c.x + off.x,
        z = c.z + off.z,
        w = 0.05 * sin(t * 13);
      if (!pop) {
        propQ('bubble', R.set(x, y, z), Q.identity(), up * sc * (1 + w), up * sc * (1 - w), up * sc * (1 + w));
        for (let i = 0; i < 4; i++) {
          const a = t * 4.4 + (i * TAU) / 4;
          prop(
            i % 2 ? 'fishA' : 'fishB',
            x + cos(a) * 1.35 * sc,
            y + 0.7 * sin(a * 2 + i) * sc,
            z + sin(a) * 1.35 * sc,
            0,
            -a,
            0.2 * sin(t * 20 + i),
            1.35 * sc * ss(t, 0.05, 0.25),
          );
        }
      }
      for (let i = this.rate(pop ? 0 : 12); i--;) {
        this.fx?.puff?.({
          p: A.set(x + rr(-1, 1), y - 1 * sc, z + rr(-1, 1)),
          v: D.set(0, 3, 0),
          s: 0.12 * sc,
          life: 0.5,
          c: '#eafaff',
          c2: cols[1],
          op: 0.5,
          ink: 0.4,
        });
      }
      if (this.at(1.2)) {
        this.hide();
        B.set(x, y, z);
        this.fx?.bubblepop?.(B, 1.9 * sc);
        this.cubes(B, 20, [...cols, '#ffffff'], 0.15, 7);
        this.toss(['fishA', 'fishB'], 4, { p: B, s: 1.3, up: 6, b: 0.6 });
        this.spot(this.p, cols[1], 3.4);
      }
    },
    loud: 0.84,
    sound: one('bubble', 1.6, (p) => {
      p.tone('sine', 170, 620, 0.2, 1);
      p.tone('sine', 260, 820, 0.1, 0.5, { dl: 0.1 });
      for (let i = 0; i < 11; i++) {
        const f = rr(380, 900);
        p.tone('sine', f, f * 1.8, 0.05, 0.5, { dl: 0.26 + i * 0.085 + rr(0, 0.03) });
      }
      p.say('ouo', [300, 420, 340], 0.7, 0.35, { dl: 0.35 });
      p.cut('lowpass', 1800);
      p.noise('bandpass', 3000, 1500, 0.05, 1.2, { dl: 1.2 });
      p.tone('sine', 500, 1700, 0.04, 1, { dl: 1.19 });
      p.noise('lowpass', 2400, 600, 0.2, 0.6, { dl: 1.22 });
      p.struck('flesh', 330, 0.6, { dl: 1.42 });
      p.struck('flesh', 390, 0.5, { dl: 1.52 });
    }),
  },
  // light goes through it in six colours, and what is left is one small jewel
  prism: {
    T: 1.75,
    air: 1,
    props: ['h_jewel', 'h_prism', 'h_glint'],
    go(t) {
      const { sc, cols, c, r, off } = this,
        up = ss(t, 0, 0.5),
        k = ss(t, 0.55, 1),
        y = c.y + 0.7 * sc * up;
      this.st.fx = 'bubble';
      this.still = t > 0.35;
      off.y = 0.7 * sc * up;
      this.rot.y = 22 * k * k;
      this.pivot = 1.45;
      this.paint('#ffffff', 0.85 * ss(t, 0.1, 0.4), 1, 0.45);
      this.a.u.eK.value.y = 1 + t * 1.4;
      this.size.setScalar(1 - 0.45 * k);
      this.bend(4, c.x, y, c.z, k, (1.5 - 1.15 * k) * sc);
      // white light into a prism on the left, six rays out of it and through the monke
      H.copy(c).addScaledVector(r, -2.6 * sc).y = y;
      const beam = ss(t, 0.02, 0.2) * (1 - ss(t, 1, 1.12));
      if (beam > 0.01) {
        prop('h_prism', H.x, H.y, H.z, 0, this.facing(H), t * 2, 5 * sc * back(ss(t, 0, 0.2)) * (1 - ss(t, 1, 1.12)));
        stick(C.copy(H).addScaledVector(r, -2.4 * sc), H, 0.12 * sc * beam, 0.12 * sc * beam, '#ffffff');
        if (t > 0.18) {
          for (let i = 0; i < 6; i++) {
            D.copy(H).addScaledVector(r, 5.2 * sc * ss(t, 0.18, 0.4)).y += (2.5 - i) * 0.42 * sc * ss(t, 0.18, 0.4);
            stick(H, D, 0.14 * sc * beam, 0.14 * sc * beam, cols[i]);
          }
        }
      }
      if (this.at(0.4)) {
        this.sparks(c, 10, cols, 12);
      }
      if (t >= 1.05) {
        this.hide();
        // the jewel drops, bounces once, and twinkles
        const f = t - 1.05,
          low = this.floor + 0.34 * sc,
          yy = max(low, y - 22 * f * f),
          hop = f > 0.4 ? max(0, sin((f - 0.4) * 10)) * 0.35 * sc * max(0, 1 - (f - 0.4) * 2) : 0;
        prop('h_jewel', c.x, yy + hop, c.z, 0, t * 7, 0.12, 5.5 * sc * (1 - ss(t, 1.6, 1.74)));
        const w = ss(t, 1.4, 1.5) * (1 - ss(t, 1.52, 1.68));
        if (w > 0.01) {
          prop(
            'h_glint',
            c.x + r.x * 0.25 * sc,
            yy + 0.35 * sc,
            c.z + r.z * 0.25 * sc,
            0,
            this.facing(c),
            t * 4,
            4 * w * sc,
          );
        }
      }
      if (this.at(1.05)) {
        B.set(c.x, y, c.z);
        this.ring(B, 3.6, 0.3, '#ffffff', 0);
        this.sparks(B, 18, cols, 18, 1.5);
        this.toss('h_jewel', 6, { p: B, s: 1.8, up: 8, c: cols });
        this.fx?.confetti?.(B, 20);
        this.shake(0.25);
      }
    },
    loud: 0.9,
    sound: one('prism', 1.75, (p) => {
      p.tone('sine', 400, 1600, 0.35, 0.7, { a: 0.2 });
      [1047, 1175, 1319, 1568, 1760, 2093].forEach((f, i) =>
        p.tone('sine', f, f, 0.45, 0.35, { dl: 0.2 + i * 0.045, fm: [2.01, 0.2, 0] }),
      );
      p.tone('sawtooth', 220, 2200, 0.5, 0.35, { dl: 0.55, lp: 4000, a: 0.4 });
      p.struck('glass', 1400, 1.2, { dl: 1.05, d: 0.5, hard: 2 });
      p.drops('glass', 2600, 7, 0.5, { dl: 1.08, gap: 0.05, d: 0.2 });
      p.struck('glass', 2100, 0.9, { dl: 1.45, d: 0.3 });
      p.struck('bell', 4186, 0.25, { dl: 1.5, d: 0.15 });
      p.room('hall', 0.3);
    }),
  },
  // a cloud of its own, three strikes, a heap of soot, and then it rains on that
  tempest: {
    T: 1.75,
    props: ['h_storm', 'h_bolt'],
    go(t) {
      const { sc, cols, p, c } = this,
        HIT = [0.3, 0.52, 0.82],
        since = min(...HIT.map((h) => (t >= h ? t - h : 9))),
        lit = since < 0.11;
      const y = p.y + 4.3 * sc,
        grow = back(ss(t, 0, 0.25)) * (1 - ss(t, 1.6, 1.74));
      this.st.fx = 'stun';
      this.still = t > 0.82;
      this.paint(lit ? '#ffffff' : '#1a1420', lit ? 0.95 : 0.85 * ss(t, 0.3, 0.9), 0, lit ? 0.8 : 0);
      this.off.x = since < 0.16 ? 0.09 * sin(t * 110) : 0;
      for (let i = -1; i < 2; i++) {
        prop(
          'h_storm',
          c.x + this.r.x * i * 0.75 * sc,
          y + (i ? 0 : 0.2) * sc,
          c.z + this.r.z * i * 0.75 * sc,
          0,
          this.facing(c),
          0.06 * sin(t * 9 + i),
          (i ? 6.5 : 8.5) * sc * grow * (lit ? 1.08 : 1),
        );
      }
      if (lit) {
        const n = HIT.filter((h) => t >= h).length,
          lean = (n - 2) * 0.35 * sc;
        prop(
          'h_bolt',
          c.x + this.r.x * lean,
          p.y + 2.5 * sc,
          c.z + this.r.z * lean,
          0,
          this.facing(c),
          (n - 2) * 0.22,
          (n == 3 ? 13 : 9.5) * sc,
        );
      }
      HIT.forEach((h, i) => {
        if (this.at(h)) {
          this.sparks(c, 10 + i * 4, [cols[0], '#ffffff'], 17, 1.4);
          this.ring(p, 2.5 + i, 0.25, cols[1], 1);
          this.spot(p, '#241c30', 2.4 + i * 0.6);
          this.shake(0.15 + i * 0.1);
        }
      });
      this.edge(cols[0]);
      this.crumble(ss(t, 1, 1.35), 0.13);
      for (let i = this.rate(t > 1 && t < 1.35 ? 40 : 0); i--;) {
        this.fx?.cube?.({
          p: A.set(p.x + rr(-0.5, 0.5) * sc, p.y + rr(0.2, 2.6) * sc * (1 - ss(t, 1, 1.35)), p.z + rr(-0.5, 0.5) * sc),
          v: D.set(rr(-1, 1), rr(0, 1), rr(-1, 1)),
          s: 0.17 * sc,
          life: rr(0.5, 0.8),
          c: '#241c30',
          g: 22,
          b: 0.15,
          fl: this.floor + 0.08,
        });
      }
      for (let i = this.rate(t > 1.25 && t < 1.62 ? 50 : 0); i--;) {
        A.set(p.x + rr(-1, 1) * sc, y - 0.5 * sc, p.z + rr(-1, 1) * sc);
        this.fx?.spark?.({ p: A, v: D.set(0, -13, 0), s: 0.9 * sc, life: 0.25, c: cols[1], line: 1.2 });
      }
      if (this.at(1.35)) {
        this.puffs(B.copy(p).setY(p.y + 0.4), 7, '#6a6078', '#241c30', 0.45, 3);
      }
    },
    loud: 1.2,
    sound: one('tempest', 1.75, (p) => {
      p.noise('lowpass', 260, 90, 0.5, 0.9, { a: 0.15, flut: [10, 0.7] });
      for (const [t, v] of [
        [0.3, 0.8],
        [0.52, 0.9],
        [0.82, 1.4],
      ]) {
        p.noise('highpass', 2800, 1500, 0.03, v, { dl: t, a: 0.001 });
        p.noise('bandpass', 1800, 450, 0.1, v, { dl: t + 0.03, grain: 1100 });
        p.drop(55, v, 0.2, { dl: t + 0.03, dirt: 3 });
      }
      p.say('aeaeae', [480, 520, 380], 0.25, 0.6, { dl: 0.84, size: 1.2, rough: 0.7, flut: [22, 0.8] });
      p.noise('highpass', 4200, 3600, 0.45, 0.35, { dl: 1.25, grain: 900, a: 0.05 });
      p.tone('sine', 620, 240, 0.09, 0.6, { dl: 1.62 });
    }),
  },
  // a very big fist flattens it, and the ape roars over what is left
  kong: {
    T: 1.75,
    props: ['h_fist', 'h_ape', 'h_jaw', 'h_ember'],
    go(t) {
      const { sc, cols, p, r } = this,
        HIT = 0.55,
        fall = clamp((t - 0.36) / (HIT - 0.36), 0, 1) ** 2,
        flat = ss(t, HIT - 0.03, HIT + 0.03);
      this.st.fx = 'stun';
      this.still = t > 0.3;
      this.paint(cols[2], 0.75 * flat, 0.3);
      this.edge(cols[0]);
      this.size.set(1 + 0.8 * flat, 1 - 0.9 * flat, 1 + 0.8 * flat);
      // from high up, waits a moment, and down
      const high = t < 0.36 ? 5.2 + 0.6 * ss(t, 0.15, 0.36) : lerp(5.8, 0.95, fall),
        gone = ss(t, 0.85, 1.05),
        s = 14 * sc * back(ss(t, 0, 0.22)) * (1 - gone);
      if (gone < 1) {
        prop('h_fist', p.x, p.y + (high + 3 * gone) * sc, p.z, PI / 2, this.facing(p), 0, s);
      }
      if (this.at(HIT)) {
        this.shake(0.7);
        B.copy(p).setY(this.floor + 0.15);
        this.ring(B, 5.5, 0.45, cols[0], 1);
        this.ring(B, 3.5, 0.3, cols[1], 1);
        this.spot(p, '#241a30', 5);
        this.spot(p, cols[0], 2.8);
        this.sparks(B, 20, [cols[0], cols[1]], 18, 1.7);
        this.cubes(B, 22, [cols[2], cols[2], cols[0]], 0.22, 9);
        this.toss('h_ember', 12, { p: B, s: 3.4, up: 10, out: 6 });
      }
      for (let i = this.rate(t > HIT && t < 1.5 ? 14 : 0); i--;) {
        this.fx?.smoke?.({
          p: A.set(p.x + rr(-1, 1) * sc, p.y + 0.1, p.z + rr(-1, 1) * sc),
          v: D.set(rr(-0.5, 0.5), rr(1.5, 3), rr(-0.5, 0.5)),
          s: 0.25 * sc,
          life: 0.6,
          c: '#7a5a60',
          c2: '#241a30',
        });
      }
      // the head rises out of the smoke, opens wide, and goes
      const show = back(ss(t, 0.9, 1.1)) * (1 - ss(t, 1.58, 1.74));
      if (show > 0.01) {
        const roar = ss(t, 1.1, 1.22) * (1 - ss(t, 1.5, 1.6)),
          q = this.facing(p),
          h = 13 * sc * show,
          x = p.x + r.x * 0.04 * sin(t * 50) * roar,
          y = p.y + (1.5 + 0.6 * ss(t, 0.9, 1.15)) * sc,
          z = p.z + r.z * 0.04 * sin(t * 50) * roar;
        prop('h_ape', x, y, z, -0.2 * roar, q, 0, h);
        // the jaw hangs a little below and in front of the middle of the head, and swings there
        propQ(
          'h_jaw',
          R.set(x + sin(q) * 0.025 * h, y - 0.045 * h, z + cos(q) * 0.025 * h),
          Q.setFromEuler(E.set(0.07 + 0.6 * roar - 0.2 * roar, q, 0)),
          h,
          h,
          h,
        );
      }
      if (this.at(1.15)) {
        this.shake(0.35);
        B.copy(p).y += 2 * sc;
        this.ring(B, 4.5, 0.35, cols[1], 0);
        this.toss('h_ember', 8, { p: B, s: 2.6, up: 6, out: 6 });
      }
      if (this.at(1.6)) {
        this.hide();
        this.puffs(B.copy(p).setY(p.y + 0.3), 10, cols[1], cols[2], 0.5, 6);
        this.toss('star', 4, { p: B, s: 1.8, up: 9 });
      }
    },
    loud: 1.9,
    sound: one('kong', 1.75, (p) => {
      p.air(700, 0.35, 0.8, { dl: 0.15, at: 0.95 });
      p.drop(42, 1.6, 0.35, { dl: 0.55, dirt: 4 });
      p.struck('stone', 160, 1.4, { dl: 0.55, d: 0.6, hard: 2 });
      p.noise('lowpass', 1800, 300, 0.35, 1.2, { dl: 0.56, grain: 2200 });
      p.drops('stone', 700, 8, 0.5, { dl: 0.65, gap: 0.05, d: 0.2 });
      p.say('uaaaa', [120, 300, 270, 90], 0.6, 1.5, { dl: 1.08, size: 0.6, rough: 1, breath: 0.3 });
      p.tone('sine', 500, 1200, 0.05, 0.6, { dl: 1.6 });
      p.room('hall', 0.25);
    }),
  },
  // prestige
  // sinks into a puddle, and the puddle grows a hand of its own, which waves and gives a thumbs up
  ooze: {
    T: 1.75,
    props: ['p_mhand', 'p_drip', 'p_bub', 'i_joy'],
    go(t) {
      const { sc, cols, p, r } = this,
        k = ss(t, 0.08, 0.72),
        u = t - 0.8;
      this.st.fx = 'stun';
      this.fade = 1 - ss(t, 0.74, 0.86);
      this.paint(cols[0], 0.92 * ss(t, 0, 0.2), 1, 0.35);
      this.bend(3, p.x, p.y, p.z, k * 0.99, 1.25, 3.1 * sc, t * 6);
      if (this.at(0.25)) {
        this.spot(p, cols[0], 5.2);
      }
      if (this.at(0.5)) {
        this.spot(p, cols[2], 3.2);
        this.spot(A.copy(p).addScaledVector(r, 0.8), cols[0], 2.6);
      }
      for (let i = this.rate(t < 1.5 ? 16 : 0); i--;) {
        const a = rr(0, TAU),
          d = rr(0, 1.1) * sc;
        prop('p_bub', p.x + cos(a) * d, this.floor + 0.12, p.z + sin(a) * d, 0, this.facing(p), 0, rr(1.5, 4.5) * sc);
      }
      if (this.at(0.2) || this.at(0.45)) {
        this.toss('p_drip', 7, { p: this.c, s: 3, up: 8, out: 4 });
      }
      if (u < 0) {
        return;
      }
      // up it comes, waves hard, stops, and down again
      const up = back(ss(u, 0, 0.18)) * (1 - ss(u, 0.72, 0.86)),
        a = this.facing(p),
        wave = u < 0.55 ? 0.55 * sin(u * 24) : 0,
        y = this.floor - 0.3 * sc + 0.5 * up * sc;
      if (up > 0.01) {
        prop('p_mhand', p.x, y, p.z, 0, a, wave, 6.2 * sc * min(1, up * 1.6));
      }
      // a little face peeps out next to it
      const peek = back(ss(u, 0.22, 0.4)) * (1 - ss(u, 0.66, 0.8));
      if (peek > 0.01) {
        prop(
          'i_joy',
          p.x + r.x * 1.25 * sc,
          this.floor + 0.42 * peek * sc,
          p.z + r.z * 1.25 * sc,
          0,
          a,
          0.18 * sin(u * 14),
          5.5 * sc * peek,
        );
      }
      if (this.at(1.66)) {
        B.copy(p).y += 0.3;
        this.puffs(B, 8, cols[1], cols[2], 0.35, 4);
        this.ring(B, 2.4, 0.25, cols[1], 1);
        this.cubes(B, 14, cols, 0.14, 6);
      }
    },
    loud: 0.9,
    sound: one('ooze', 1.75, (p) => {
      p.noise('lowpass', 900, 220, 0.7, 0.8, { a: 0.08, q: 3, flut: [12, 0.7] });
      p.say('oou', [230, 170, 70], 0.6, 0.8, { rough: 0.6 });
      for (let i = 0; i < 8; i++) {
        const t = 0.1 + i * 0.09,
          f = rr(140, 400);
        p.tone('sine', f, f * 2.6, 0.05, 0.8, { dl: t });
      }
      p.tone('sine', 90, 520, 0.16, 1.2, { dl: 0.8, a: 0.05 });
      for (let i = 0; i < 4; i++) {
        p.tone('sine', 520 + (i % 2) * 220, 700 + (i % 2) * 220, 0.09, 0.6, { dl: 1 + i * 0.12, a: 0.02 });
      }
      p.struck('wood', 1200, 0.8, { dl: 1.52, d: 0.06 });
      p.noise('bandpass', 1600, 500, 0.07, 1, { dl: 1.66, q: 3 });
    }),
  },
  // wound up, squeezed thin, and swallowed whole. It burps up a little something
  gulp: {
    T: 1.75,
    props: ['p_coil', 'p_head', 'p_jaw', 'p_tongue', 'b_bone', 'b_skull'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        wind = ss(t, 0.02, 0.34),
        squeeze = ss(t, 0.36, 0.66),
        eaten = 0.92,
        gone = ss(t, 1.4, 1.68);
      this.st.fx = 'stun';
      this.still = t > 0.4;
      this.size.set(1 - 0.55 * squeeze, 1 + 0.45 * squeeze, 1 - 0.55 * squeeze);
      this.paint('#5a2ae0', 0.6 * squeeze * (1 - 0.4 * sin(t * 30)));
      // three turns of it come out of the floor and draw tight
      const wide = lerp(1.8, 0.68, ss(t, 0.3, 0.64)) * sc,
        fat = t > eaten ? 1 + 0.45 * sin(ss(t, eaten, 1.25) * PI) : 1;
      for (let i = 0; i < 2; i++) {
        const y = this.floor + (0.35 + i * 1.15) * wind * sc * (1 + 0.15 * squeeze) - 0.5 * sc * (1 - wind),
          s = (wide / 0.3) * (t > eaten ? lerp(1, 0.55, ss(t, eaten, 1.05)) * fat : 1) * (1 - gone);
        if (s > 0.05) {
          propQ(
            'p_coil',
            R.set(p.x + this.r.x * gone * 3 * sc, y, p.z + this.r.z * gone * 3 * sc),
            Q.setFromEuler(E.set(PI / 2, 0, t * (9 - 3 * squeeze) + i * 2.6, 'YXZ')),
            s,
            s,
            2.5 * sc,
            '#ffffff',
          );
        }
      }
      if (this.at(0.34) || this.at(0.5)) {
        this.sparks(c, 7, ['#ffffff', cols[1]], 9, 0.9);
        this.shake(0.15);
      }
      // the head rises behind, and comes down over it
      const rise = back(ss(t, 0.45, 0.72)),
        dive = ss(t, 0.8, eaten),
        hs = 11 * sc * rise * (1 - gone);
      if (hs > 0.1) {
        const open =
          (1 - ss(t, eaten - 0.02, eaten + 0.04)) * ss(t, 0.6, 0.74) + 0.5 * ss(t, 1.24, 1.3) * (1 - ss(t, 1.42, 1.5));
        const y =
            p.y +
            (t < eaten
              ? lerp(lerp(0.5, 5.2, rise), 1.9, dive * dive)
              : lerp(1.9, 2.6, ss(t, eaten, 1.15)) - 2.6 * gone) *
              sc,
          pitch = t < eaten ? lerp(0.25, 1.25, dive) : lerp(1.25, -0.1, ss(t, eaten, 1.15));
        const out = (t < eaten ? lerp(-1.6, -0.25, dive) : lerp(-0.25, 0.1, ss(t, eaten, 1.2))) * sc,
          x = p.x + r.x * out + r.x * gone * 3 * sc,
          z = p.z + r.z * out + r.z * gone * 3 * sc;
        // seen from the side while it strikes, then it turns to us, very pleased
        const face = Math.atan2(r.x, r.z) - 0.9 * ss(t, 1, 1.2);
        prop('p_head', x, y, z, pitch, face, 0, hs);
        Q.setFromEuler(E.set(pitch + open * 0.95, face, 0));
        propQ('p_jaw', R.set(x, y - 0.012 * hs, z), Q, hs, hs, hs);
        if (t > 1.12 && t < 1.3) {
          prop(
            'p_tongue',
            x + sin(face) * 0.17 * hs,
            y - 0.02 * hs,
            z + cos(face) * 0.17 * hs,
            0.3 * sin(t * 50),
            face,
            0,
            hs,
          );
        }
      }
      if (this.at(eaten)) {
        this.hide();
        this.shake(0.4);
        this.sparks(c, 10, ['#ffffff'], 13);
        this.ring(c, 2.6, 0.22, '#ffffff', 0);
      }
      if (this.at(1.34)) {
        B.copy(c).y += 1.1 * sc;
        this.puffs(B, 7, '#d8ff9a', cols[0], 0.35, 4);
        this.toss('b_skull', 1, { p: B, s: 2.6, up: 8, out: 3 });
        this.toss('b_bone', 3, { p: B, s: 2.2, up: 7, out: 4 });
      }
      if (this.at(1.62)) {
        B.copy(p).addScaledVector(r, 3 * sc).y += 0.4;
        this.puffs(B, 6, '#fff6e8', cols[0], 0.3, 3);
      }
    },
    loud: 1,
    sound: one('gulp', 1.75, (p) => {
      p.noise('highpass', 4000, 7000, 0.35, 0.7, { a: 0.2, grain: 6000 });
      for (let i = 0; i < 4; i++) {
        p.struck('rubber', 160 + i * 40, 0.8, { dl: 0.3 + i * 0.09, rub: 0.09 });
      }
      p.say('iii', [700, 1300], 0.25, 0.4, { dl: 0.5, size: 1.4 });
      p.tone('sine', 520, 70, 0.16, 1.4, { dl: 0.92 });
      p.struck('flesh', 110, 1.2, { dl: 0.93, d: 0.5 });
      p.say('oeaa', [95, 70, 55], 0.24, 1.3, { dl: 1.3, size: 0.55, rough: 1 });
      p.struck('wood', 900, 0.7, { dl: 1.5, d: 0.1 });
      p.struck('wood', 1150, 0.6, { dl: 1.58, d: 0.08 });
    }),
  },
  // lights out. Two eyes in the dark, a red cross on them, and only the chalk is left
  lights: {
    T: 1.75,
    props: ['p_eyes', 'p_chalk', 'p_ring'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        dark = ss(t, 0.04, 0.08),
        fall = clamp((t - 0.74) / 0.2, 0, 1) ** 2,
        a = this.facing(p);
      this.still = t > 0.12;
      this.st.fx = 'stun';
      this.paint(cols[2], dark, 0, 0.55);
      this.edge(cols[2]);
      if (this.at(0.04) || this.at(0.14)) {
        this.ring(c, 1.6, 0.12, '#ffffff', 0);
      }
      this.size.set(1, lerp(1, 0.04, fall), 1);
      this.fade = 1 - ss(t, 0.94, 1.02);
      // the cross: two lines that close in, and a ring that shrinks
      if (t > 0.2 && t < 0.74) {
        const k = ss(t, 0.2, 0.52),
          on = t < 0.58 || ((t * 24) | 0) % 2,
          q = A.copy(this.cam.position).sub(c).setY(0).normalize(),
          mx = c.x + q.x * 1.2 * sc,
          my = c.y + 0.2 * sc + lerp(1.6, 0, k) * sc,
          mz = c.z + q.z * 1.2 * sc,
          w = 0.035 * sc;
        if (on) {
          const L = lerp(3.2, 1.3, k) * sc,
            sx = (1 - k) * 1.4 * sc;
          stick(
            H.set(mx - r.x * L + r.x * sx, my, mz - r.z * L + r.z * sx),
            C.set(mx + r.x * L + r.x * sx, my, mz + r.z * L + r.z * sx),
            w,
            w,
            cols[0],
          );
          stick(
            H.set(mx + r.x * sx, my - L, mz + r.z * sx),
            C.set(mx + r.x * sx, my + L, mz + r.z * sx),
            w,
            w,
            cols[0],
          );
          prop('p_ring', mx + r.x * sx, my, mz + r.z * sx, 0, a, t * 5, lerp(12, 4.6, k) * sc);
        }
      }
      if (this.at(0.66)) {
        this.sparks(c, 16, [cols[0], '#ffffff'], 18, 1.4);
        this.shake(0.25);
      }
      // the eyes stay where they were, blink, look down, and drop after the rest
      if (t > 0.08 && t < 1.66) {
        const blink = (t > 0.36 && t < 0.4) || (t > 1.28 && t < 1.33) || (t > 1.38 && t < 1.43),
          drop = ss(t, 0.86, 1.06) ** 2,
          q = A.copy(this.cam.position).sub(c).setY(0).normalize();
        const y = lerp(p.y + 2.45 * sc, this.floor + 0.35 * sc, drop),
          look = t > 1.08 && t < 1.28 ? sin((t - 1.08) * 30) * 0.18 * sc : 0;
        Q.setFromEuler(E.set(-0.5 * drop, a, t > 0.6 && t < 0.8 ? 0.12 * sin(t * 40) : 0));
        propQ(
          'p_eyes',
          R.set(p.x + q.x * 0.75 * sc + r.x * look, y, p.z + q.z * 0.75 * sc + r.z * look),
          Q,
          3.4 * sc,
          blink ? 0.25 * sc : 3.4 * sc,
          3.4 * sc,
        );
      }
      if (this.at(0.94)) {
        this.hide();
        this.puffs(B.copy(p).setY(p.y + 0.2), 8, '#ffffff', '#c9c4d8', 0.3, 5);
        this.shake(0.2);
      }
      if (t > 0.94) {
        const s = back(ss(t, 0.94, 1.08)) * (1 - ss(t, 1.66, 1.75)) * 1.25 * sc,
          yaw = Math.atan2(r.x, r.z);
        prop('p_chalk', p.x, this.floor + 0.08, p.z, 0, yaw + 1.2, 0, s);
      }
      if (this.at(1.66)) {
        this.sparks(B.copy(p).setY(p.y + 0.4), 10, ['#ffffff'], 9, 1);
      }
    },
    loud: 1.2,
    sound: one('lights', 1.75, (p) => {
      p.struck('plastic', 900, 1.3, { d: 0.05, hard: 2 });
      p.tone('sawtooth', 120, 35, 0.18, 0.8, { dl: 0.02, lp: 900 }); // click, the fuse
      p.tone('sine', 1500, 1500, 0.05, 0.6, { dl: 0.24 });
      p.tone('sine', 1500, 1500, 0.05, 0.6, { dl: 0.36 });
      p.tone('sine', 2100, 2100, 0.18, 0.7, { dl: 0.47, stay: 0.9 });
      p.noise('lowpass', 2400, 400, 0.08, 1.3, { dl: 0.66 });
      p.struck('flesh', 130, 1, { dl: 0.92, d: 0.5 });
      p.struck('wood', 1900, 0.5, { dl: 1.28, d: 0.04 });
      p.struck('wood', 1900, 0.5, { dl: 1.38, d: 0.04 });
      p.noise('bandpass', 2600, 4200, 0.14, 0.8, { dl: 0.98, grain: 700 });
      p.tone('sine', 600, 1500, 0.05, 0.8, { dl: 1.65 });
    }),
  },
  // the ground opens, chains take it down, and what is down there burps
  hellpit: {
    T: 1.75,
    props: ['p_chain', 'p_flame', 'p_skull', 'p_sjaw', 'b_bone'],
    go(t) {
      const { sc, cols, p, c } = this,
        open = back(ss(t, 0, 0.22)) * (1 - ss(t, 1.52, 1.72)),
        pull = ss(t, 0.52, 0.92),
        a = this.facing(p),
        R0 = 1.5 * sc;
      this.st.fx = 'stun';
      this.still = t > 0.5;
      if (this.at(0)) {
        this.spot(p, cols[2], 5.6);
        this.shake(0.25);
      }
      if (this.at(0.08)) {
        this.spot(p, cols[0], 3.4);
        this.ring(p, 3, 0.4, cols[1], 1);
      }
      // a ring of fire round the hole
      for (let i = 0; i < 9 && open > 0.01; i++) {
        const q = (i * TAU) / 9 + 0.3;
        prop(
          'p_flame',
          p.x + cos(q) * R0 * open,
          this.floor,
          p.z + sin(q) * R0 * open,
          0,
          q + t * 3,
          0.1 * sin(t * 21 + i),
          (3.4 + 1.6 * sin(t * 17 + i * 2.3)) * sc * open,
        );
      }
      this.paint(cols[0], 0.65 * ss(t, 0.3, 0.6), 0, 0.5);
      this.edge(cols[1], 0.1 * sc);
      this.off.y = -3.6 * pull * pull * sc + (t > 0.34 && t < 0.52 ? 0.1 * sin(t * 70) : 0);
      this.size.set(1 - 0.25 * pull, 1 + 0.3 * pull, 1 - 0.25 * pull);
      this.above(this.floor + 0.02);
      // chains whip up out of the ground, take hold, and haul
      if (t > 0.14 && t < 0.96) {
        for (let i = 0; i < 4; i++) {
          const q = (i * PI) / 2 + 0.8,
            up = back(ss(t, 0.14 + i * 0.04, 0.36 + i * 0.04)),
            bx = p.x + cos(q) * 1.35 * sc,
            bz = p.z + sin(q) * 1.35 * sc;
          const hx = p.x + cos(q) * 0.45 * sc,
            hz = p.z + sin(q) * 0.45 * sc,
            hy = lerp(this.floor, p.y + (1.5 + (i % 2) * 0.6) * sc + this.off.y, up);
          A.set(bx, this.floor, bz);
          H.set(lerp(bx, hx, up), hy, lerp(bz, hz, up));
          // the mesh hangs .28 below its top
          B.subVectors(A, H);
          const len = B.length();
          if (len < 0.05) {
            continue;
          }
          Q.setFromUnitVectors(D.set(0, -1, 0), B.multiplyScalar(1 / len));
          propQ('p_chain', H, Q, 4.6 * sc, len / 0.27, 4.6 * sc);
        }
      }
      if (this.at(0.34)) {
        this.sparks(c, 12, [cols[1], '#ffffff'], 13);
      }
      if (this.at(0.92)) {
        this.hide();
        this.shake(0.5);
        B.copy(p).setY(this.floor + 0.2);
        this.ring(B, 4, 0.35, cols[0], 1);
        this.cubes(B, 18, [cols[2], cols[0], cols[1]], 0.18, 9);
        this.puffs(B, 6, cols[1], cols[2], 0.28, 6);
      }
      // the landlord comes up, licks his teeth and burps
      const sk = back(ss(t, 0.98, 1.16)) * (1 - ss(t, 1.46, 1.62));
      if (sk > 0.02) {
        const s = 10 * sc * sk,
          burp = ss(t, 1.24, 1.3) * (1 - ss(t, 1.38, 1.46)),
          y = this.floor + lerp(-0.3, 0.95, sk) * sc,
          chew = t < 1.22 ? 0.35 * abs(sin(t * 24)) : 0,
          roll = 0.14 * sin(t * 12);
        prop('p_skull', p.x, y, p.z, -0.25 * burp, a, roll, s);
        Q.setFromEuler(E.set(0.06 + chew + 0.75 * burp, a, roll));
        propQ('p_sjaw', R.set(p.x, y - (0.016 + 0.02 * burp) * s, p.z), Q, s, s, s);
      }
      if (this.at(1.3)) {
        B.copy(p).y += 1.2 * sc;
        this.ring(B, 2.4, 0.25, cols[1], 0);
        this.puffs(B, 8, '#c9ff7a', '#5a7a2a', 0.35, 4);
        this.toss('b_bone', 2, { p: B, s: 2.4, up: 8, out: 4 });
      }
      if (this.at(1.68)) {
        B.copy(p).y += 0.2;
        this.puffs(B, 6, '#8f8296', '#2a1218', 0.35, 2);
      }
    },
    loud: 1.5,
    sound: one('hellpit', 1.75, (p) => {
      p.noise('lowpass', 600, 120, 0.6, 1.2, { a: 0.03, grain: 1400 });
      p.drop(46, 1.2, 0.25, { dirt: 3 });
      for (let i = 0; i < 12; i++) {
        p.struck('steel', rr(700, 2100), 0.55, { dl: 0.14 + i * 0.03, d: 0.06, hard: 2 });
      }
      p.say('aaa', [520, 300], 0.35, 0.6, { dl: 0.52, size: 1.2 });
      p.noise('highpass', 2400, 6000, 0.3, 0.6, { dl: 0.62, a: 0.15, grain: 900 });
      p.drop(55, 1.3, 0.2, { dl: 0.92 });
      p.struck('wood', 420, 0.8, { dl: 1.08, d: 0.08, hard: 2 });
      p.struck('wood', 520, 0.8, { dl: 1.17, d: 0.08, hard: 2 });
      p.say('oae', [90, 140, 60], 0.18, 1.5, { dl: 1.28, size: 0.6, rough: 1 });
      p.tone('sine', 300, 900, 0.05, 0.6, { dl: 1.66 });
    }),
  },
  // arms out of the ink, a good shake, under it goes. One comes back up to show off a fish
  kraken: {
    T: 1.75,
    props: ['p_tent', 'p_keye', 'p_iris', 'i_fish', 'i_bubble'],
    go(t) {
      const { sc, cols, p, r } = this,
        rise = back(ss(t, 0.04, 0.3)),
        pull = ss(t, 0.78, 1.04),
        a = this.facing(p);
      this.st.fx = 'stun';
      this.still = t > 0.72;
      if (this.at(0)) {
        this.spot(p, cols[2], 6);
        this.ring(p, 3.4, 0.35, cols[0], 1);
      }
      if (this.at(0.5)) {
        this.spot(A.copy(p).addScaledVector(r, 0.9), '#1a1670', 3);
      }
      // it has hold of it, and shakes it like a money box
      const shake = ss(t, 0.34, 0.42) * (1 - ss(t, 0.72, 0.8)),
        q = sin(t * 34);
      this.off.x = r.x * q * 0.45 * shake * sc;
      this.off.z = r.z * q * 0.45 * shake * sc;
      this.rot.z = q * 0.3 * shake;
      this.off.y = (0.55 * ss(t, 0.3, 0.45) + 0.15 * abs(q) * shake - 4 * pull * pull) * sc;
      this.above(this.floor + 0.02);
      this.paint(cols[2], 0.6 * pull, 0.6, 0.2);
      for (let i = this.rate(shake > 0.5 ? 14 : 0); i--;) {
        this.toss(['b_button', 'a_coin'], 1, { p: this.c, s: 1.8, up: 7, out: 4 });
      }
      for (let i = 0; i < 4; i++) {
        const w = (i * PI) / 2 + 0.75,
          s = 11 * sc * rise * (1 - ss(t, 0.98 + i * 0.02, 1.14 + i * 0.02)),
          d = (1.5 - 0.45 * ss(t, 0.26, 0.4)) * sc,
          sway = 0.3 * sin(t * 7 + i * 2) * (1 - shake);
        if (s < 0.1) {
          continue;
        }
        // curls towards the middle
        Q.setFromEuler(E.set(sway * 0.4 + 0.08 * q * shake, Math.atan2(-cos(w), -sin(w)) + 0.85, sway * 0.3, 'YXZ'));
        propQ(
          'p_tent',
          R.set(
            p.x + cos(w) * d + this.off.x * 0.6,
            this.floor - 0.2 * sc - 0.6 * pull * sc,
            p.z + sin(w) * d + this.off.z * 0.6,
          ),
          Q,
          s * 0.6,
          s,
          s * 0.85,
        );
      }
      for (let i = this.rate(t < 1.6 ? 12 : 0); i--;) {
        const w = rr(0, TAU),
          d = rr(0.2, 1.4) * sc;
        prop('i_bubble', p.x + cos(w) * d, this.floor + 0.12, p.z + sin(w) * d, 0, a, 0, rr(1.5, 3.5) * sc);
      }
      if (this.at(1.04)) {
        this.hide();
        this.shake(0.3);
        B.copy(p).setY(this.floor + 0.2);
        this.ring(B, 3.8, 0.35, cols[0], 1);
        this.cubes(B, 20, ['#1a1670', cols[2], cols[0]], 0.18, 8);
      }
      // last look: the eye peeps out, and one arm holds up what it found
      const eye = back(ss(t, 1.1, 1.24)) * (1 - ss(t, 1.62, 1.72));
      if (eye > 0.02) {
        const s = 6.5 * sc * eye,
          x = p.x - r.x * 0.7 * sc,
          y = this.floor + lerp(-0.6, 0.45, eye) * sc,
          z = p.z - r.z * 0.7 * sc,
          blink = t > 1.44 && t < 1.5;
        Q.setFromEuler(E.set(-0.15, a, 0));
        propQ('p_keye', R.set(x, y, z), Q, s, blink ? s * 0.18 : s, s);
        if (!blink) {
          prop('p_iris', x, y, z, -0.15, a + 0.45 * sin(t * 13), 0, s);
        }
        const h = 10 * sc * eye,
          wav = 0.3 * sin(t * 16),
          tx = p.x + r.x * 0.8 * sc,
          tz = p.z + r.z * 0.8 * sc;
        Q.setFromEuler(E.set(0, a + PI / 2, wav, 'YXZ'));
        propQ('p_tent', R.set(tx, this.floor - 0.15 * sc, tz), Q, h * 0.75, h, h);
        prop(
          'i_fish',
          tx - sin(wav) * 0.24 * h + r.x * 0.12 * sc,
          this.floor - 0.15 * sc + 0.25 * h,
          tz,
          0,
          a + PI / 2,
          0.5 * sin(t * 30),
          6.5 * sc * eye,
        );
      }
      if (this.at(1.68)) {
        B.copy(p).y += 0.3;
        this.ring(B, 2.4, 0.25, cols[0], 1);
        this.puffs(B, 6, '#3a34a0', cols[2], 0.3, 3);
      }
    },
    loud: 1.3,
    sound: one('kraken', 1.75, (p) => {
      p.tone('sine', 60, 150, 0.5, 1, { a: 0.2, stay: 0.8, vib: [8, 10] });
      p.noise('lowpass', 1600, 300, 0.25, 0.8, { a: 0.04 });
      for (let i = 0; i < 6; i++) {
        p.tone('sine', i % 2 ? 420 : 300, i % 2 ? 700 : 520, 0.05, 0.8, { dl: 0.36 + i * 0.065 });
      }
      p.drops('brass', 2200, 7, 0.4, { dl: 0.4, gap: 0.055, d: 0.15 });
      p.noise('bandpass', 500, 2000, 0.14, 1.2, { dl: 0.88, q: 4, a: 0.08 });
      p.tone('sine', 500, 90, 0.12, 1.3, { dl: 1.02 });
      p.say('uii', [150, 260, 390], 0.32, 0.8, { dl: 1.18, size: 0.7 });
      p.tone('sine', 400, 1200, 0.05, 0.9, { dl: 1.66 });
      p.room('tube', 0.35);
    }),
  },
  // prestige
  // time runs backwards for it, in jerks. Then three ticks, and it is all wheels
  rewind: {
    T: 1.75,
    props: ['q_cdial', 'q_chand', 'q_cbig', 'q_csmall'],
    go(t) {
      const { sc, cols, c, p, r, off } = this,
        q = this.facing(p),
        TICK = [1.0, 1.18, 1.36];
      // in jerks: up and back along the way it came
      const k = floor(ss(t, 0.18, 0.92) * 9) / 9,
        beats = TICK.filter((h) => t >= h).length;
      this.pivot = 1.45;
      this.st.fx = 'stun';
      this.still = t > 0.92;
      off.copy(this.f).multiplyScalar(-1.1 * sin(k * PI) * sc);
      off.y = 1.5 * sin(k * PI) * sc;
      this.rot.x = -k * TAU;
      this.paint(cols[0], 0.65 * ss(t, 0.05, 0.3), 0.9, 0.15);
      this.edge(cols[1]);
      const since = beats ? t - TICK[beats - 1] : 9;
      if (since < 0.09) {
        this.size.set(1.22, 0.8, 1.22);
        this.rot.z = (beats % 2 ? 1 : -1) * 0.16;
      } else {
        this.rot.z = beats ? (beats % 2 ? 1 : -1) * 0.09 : 0;
      }
      // the great dial behind it, its hands racing the wrong way
      const grow = back(ss(t, 0, 0.22)) * (1 - ss(t, 1.62, 1.74)),
        x = c.x - sin(q) * 1.1 * sc,
        y = c.y + 0.35 * sc,
        z = c.z - cos(q) * 1.1 * sc,
        S = 18 * sc * grow;
      prop('q_cdial', x, y, z, 0, q, 0, S);
      const turn = t < 0.92 ? k * 34 + t * 3 : 33 + (beats * TAU) / 12;
      const hx = x + sin(q) * 0.25 * sc,
        hz = z + cos(q) * 0.25 * sc;
      prop('q_chand', hx, y, hz, 0, q, turn, S);
      prop('q_chand', hx, y, hz, 0, q, turn / 12 + 1.9, S * 0.68);
      for (let i = -1; i < 2; i += 2) {
        prop(
          i < 0 ? 'q_cbig' : 'q_csmall',
          x + r.x * i * 2 * sc,
          y - (i < 0 ? 1 : -1.2) * sc,
          z + r.z * i * 2 * sc,
          0,
          q,
          i * turn * 0.6,
          7 * sc * grow,
        );
      }
      for (let i = this.rate(t > 0.18 && t < 0.92 ? 30 : 0); i--;) {
        this.fx?.cube?.({
          p: A.copy(c).add(off),
          v: D.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)),
          s: 0.13 * sc,
          life: 0.3,
          c: pick(cols),
          g: 0,
        });
      }
      for (const h of TICK) {
        if (this.at(h)) {
          B.copy(c);
          this.ring(B, 2.6, 0.18, cols[1], 0);
          this.shake(0.08);
        }
      }
      if (this.at(1.52)) {
        this.ring(c, 3.6, 0.28, '#ffffff', 0);
        this.toss(['q_cbig', 'q_csmall', 'q_csmall'], 11, { p: c, s: 5, up: 9, out: 5 });
        this.toss('q_chand', 3, { p: c, s: 6, up: 8 });
        this.sparks(c, 16, cols, 15);
        this.puffs(c, 7, cols[1], cols[2], 0.4, 5);
        this.shake(0.25);
      }
      if (t >= 1.52) {
        this.hide();
      }
    },
    loud: 0.9,
    sound: one('rewind', 1.75, (p) => {
      for (let i = 0; i < 14; i++) {
        p.struck('tin', 700 + i * 110, 0.5, { dl: 0.18 + i * 0.052, d: 0.04 });
      }
      p.tone('sawtooth', 180, 900, 0.72, 0.35, { dl: 0.18, a: 0.6, lp: 2400, flut: [19, 0.8] });
      p.say('aoi', [180, 260, 520], 0.6, 0.5, { dl: 0.25, size: 0.9 });
      [1.0, 1.18, 1.36].forEach((t, i) => {
        p.struck('wood', i % 2 ? 900 : 1500, 1.2, { dl: t, d: 0.07, hard: 2 });
      });
      p.struck('bell', 1175, 1, { dl: 1.52, d: 0.3 });
      p.spring(260, 0.2, 0.8, { dl: 1.53, gap: 0.05 });
      p.drops('brass', 1900, 9, 0.5, { dl: 1.55, gap: 0.02, d: 0.12 });
      p.room('hall', 0.2);
    }),
  },
  // three beats on a war drum it happens to be standing on, and the third one throws it out of the war
  warband: {
    T: 1.75,
    props: ['q_wdrum', 'q_wbanner', 'q_wskull'],
    go(t) {
      const { sc, cols, p, c, off, r } = this,
        HIT = [0.26, 0.56, 0.9],
        q = this.facing(p),
        n = HIT.filter((h) => t >= h).length;
      const since = n ? t - HIT[n - 1] : 9,
        squash = since < 0.14 ? sin((since / 0.14) * PI) : 0,
        S = 11 * sc * back(ss(t, 0, 0.18)) * (1 - ss(t, 1.06, 1.16));
      const topAt = 0.135 * S * (1 - 0.3 * squash);
      if (S > 0.01) {
        propQ(
          'q_wdrum',
          R.set(p.x, p.y + 0.062 * S * (1 - 0.3 * squash), p.z),
          Q.setFromEuler(E.set(0, q, 0)),
          S * (1 + 0.18 * squash),
          S * (1 - 0.3 * squash),
          S * (1 + 0.18 * squash),
        );
      }
      this.st.fx = 'stun';
      // every beat throws it higher
      let y = 0.135 * 11 * sc * ss(t, 0, 0.18);
      if (n == 1) {
        y = topAt + sin(clamp(since / 0.3, 0, 1) * PI) * 0.9 * sc;
      }
      if (n == 2) {
        y = topAt + sin(clamp(since / 0.34, 0, 1) * PI) * 1.9 * sc;
      }
      if (n == 3) {
        const f = since;
        y = topAt + 17 * f * sc;
        off.addScaledVector(r, 5 * f * f * sc);
        this.rot.z = -f * 19;
        this.size.setScalar(max(0.05, 1 - f * 1.6));
        this.st.move = 'air';
      }
      off.y = y;
      this.pivot = 1.45;
      if (squash && n < 3) {
        this.size.set(1 + 0.3 * squash, 1 - 0.3 * squash, 1 + 0.3 * squash);
      }
      this.paint(cols[0], 0.25 * n, 0.2, since < 0.1 ? 0.5 : 0);
      this.edge(cols[1]);
      HIT.forEach((h, i) => {
        if (this.at(h)) {
          B.copy(p).y = this.floor + 0.2;
          this.ring(B, 3 + i, 0.3, cols[i % 2], 1);
          this.cubes(B, 10 + i * 6, cols, 0.17, 5 + i * 2);
          this.puffs(B, 4 + i * 2, '#c9a878', '#6a4a34', 0.35, 4 + i);
          this.shake(0.2 + i * 0.12);
        }
      });
      if (this.at(1.36)) {
        this.hide();
        B.copy(p).addScaledVector(r, 1.4 * sc).y = c.y + 4.2 * sc;
        this.sparks(B, 14, [cols[1], '#ffffff'], 12, 1.4);
        this.ring(B, 1.6, 0.22, '#ffffff', 0);
      }
      // what is left is a flag over it, and a skull
      if (t >= 1.08) {
        const drop = ss(t, 1.08, 1.24),
          land = 1 - ss(t, 1.64, 1.74),
          wob = exp(-6 * max(0, t - 1.24)) * sin((t - 1.24) * 26) * (t > 1.24 ? 0.35 : 0);
        prop('q_wbanner', p.x, this.floor + (1 - drop * drop) * 5 * sc, p.z, 0, q + 1.57, wob, 7.5 * sc * land);
        prop(
          'q_wskull',
          p.x + r.x * 0.8 * sc,
          this.floor + 0.38 * sc + (1 - ss(t, 1.2, 1.4) ** 2) * 4 * sc,
          p.z + r.z * 0.8 * sc,
          0,
          q,
          0.25,
          5 * sc * land * ss(t, 1.2, 1.26),
        );
      }
      if (this.at(1.24)) {
        B.copy(p).y = this.floor + 0.15;
        this.ring(B, 3.4, 0.3, cols[0], 1);
        this.spot(p, cols[0], 3.4);
        this.sparks(B, 10, [cols[1]], 10);
        this.shake(0.25);
      }
    },
    loud: 1.4,
    sound: one('warband', 1.75, (p) => {
      [
        [0.26, 90, 1],
        [0.56, 78, 1.2],
        [0.9, 62, 1.5],
      ].forEach(([t, f, v]) => {
        p.struck('skin', f, v, { dl: t, d: 0.5, hard: 1.5 });
        p.drop(f * 0.7, v, 0.14, { dl: t });
        p.noise('bandpass', 800, 300, 0.05, v * 0.6, { dl: t, grain: 900 });
      });
      p.say('uaaa', [200, 520, 900], 0.45, 0.8, { dl: 0.93, size: 0.8 });
      p.struck('glass', 3200, 0.4, { dl: 1.36, d: 0.2 });
      p.struck('wood', 210, 1.3, { dl: 1.24, d: 0.3, hard: 2 });
      p.noise('bandpass', 1200, 600, 0.25, 0.5, { dl: 1.28, flut: [14, 0.8] });
      p.struck('wood', 760, 0.8, { dl: 1.42, d: 0.08 });
      p.room('hall', 0.2);
    }),
  },
  // it swells into a little sun, falls in on itself and goes off. One very small planet is left
  nova: {
    T: 1.75,
    air: 1,
    props: ['q_nsun', 'q_nshell', 'q_nplanet', 'q_nmoon', 'q_nflare'],
    go(t) {
      const { sc, cols, c, p, off, r } = this,
        up = ss(t, 0, 0.5),
        swell = ss(t, 0.08, 0.55),
        fall = ss(t, 0.72, 0.98),
        y = c.y + 0.9 * sc * up,
        q = this.facing(p);
      this.st.fx = 'bubble';
      this.still = t > 0.35;
      off.y = 0.9 * sc * up;
      this.pivot = 1.45;
      this.paint(swell > 0.65 ? cols[1] : cols[0], 0.95 * ss(t, 0.05, 0.35), 0, 0.4 + 0.6 * swell);
      this.edge(cols[2]);
      this.bend(4, c.x, y, c.z, swell, 1.25 * sc);
      if (t >= 0.55) {
        this.hide();
      }
      if (t >= 0.55 && t < 1.08) {
        const s = (1.25 * (1 - fall) + 0.14) * sc,
          S = s / 0.09,
          sh = (s / 0.122) * 1.06,
          gap = (0.5 - 0.45 * ss(t, 0.55, 0.72)) * sc;
        prop('q_nsun', c.x, y, c.z, t * 3, t * 5, 0, S, '#ffc060');
        for (let i = -1; i < 2; i += 2) {
          prop('q_nshell', c.x, y + i * gap, c.z, 0, t * 4 * i, (i * PI) / 2, sh);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5 + t * 4;
          prop(
            'q_nflare',
            c.x + r.x * sin(a) * s,
            y + cos(a) * s,
            c.z + r.z * sin(a) * s,
            0,
            q,
            -a,
            7 * sc * (1 - fall),
          );
        }
        for (let i = this.rate(t > 0.7 ? 70 : 0); i--;) {
          D.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
          this.fx?.spark?.({
            p: A.set(c.x, y, c.z).addScaledVector(D, 3 * sc),
            v: D.multiplyScalar(-14),
            s: rr(0.8, 1.5),
            life: 0.18,
            c: pick(cols),
            line: 1.5,
          });
        }
      }
      if (this.at(1.1)) {
        B.set(c.x, y, c.z);
        this.ring(B, 6.5, 0.45, '#ffffff', 0);
        this.ring(B, 4.5, 0.35, cols[2], 0);
        this.ring(p, 5, 0.4, cols[0], 1);
        this.sparks(B, 30, cols, 22, 2);
        this.cubes(B, 24, cols, 0.18, 10);
        this.toss('q_nflare', 8, { p: B, s: 5, up: 7, out: 8, g: 6 });
        this.spot(p, cols[3], 4);
        this.shake(0.55);
      }
      // the small one that is left drops, and bonks
      if (t >= 1.12) {
        const f = t - 1.12,
          low = this.floor + 0.5 * sc,
          yy = max(low, y - 16 * f * f),
          hop = f > 0.36 ? max(0, sin((f - 0.36) * 11)) * 0.5 * sc * max(0, 1 - (f - 0.36) * 2.4) : 0,
          s = 1 - ss(t, 1.64, 1.74),
          a = t * 11;
        prop('q_nplanet', c.x, yy + hop, c.z, 0.35, t * 6, 0.3, 6.5 * sc * s);
        prop(
          'q_nmoon',
          c.x + cos(a) * 0.85 * sc,
          yy + hop + sin(a) * 0.3 * sc,
          c.z + sin(a) * 0.85 * sc,
          t * 3,
          0,
          0,
          4 * sc * s,
        );
      }
    },
    loud: 1.3,
    sound: one('nova', 1.75, (p) => {
      p.tone('sine', 90, 520, 0.55, 0.8, { a: 0.4 });
      p.say('oooi', [180, 240, 600], 0.55, 0.4, { dl: 0.05 });
      p.tone('sawtooth', 300, 2600, 0.36, 0.4, { dl: 0.7, a: 0.3, lp: 5000 });
      p.noise('highpass', 800, 7000, 0.36, 0.5, { dl: 0.7, a: 0.33 });
      p.drop(38, 1.8, 0.5, { dl: 1.1, dirt: 4 });
      p.noise('lowpass', 3000, 120, 0.5, 1.4, { dl: 1.1, grain: 3000 });
      p.drops('glass', 3600, 8, 0.4, { dl: 1.25, gap: 0.04, d: 0.15 });
      p.struck('wood', 480, 0.9, { dl: 1.48, d: 0.1 });
      p.tone('sine', 700, 1300, 0.06, 0.6, { dl: 1.64 });
      p.room('hall', 0.3);
    }),
  },
  // one swing of a very large scythe. Its soul floats off waving, until two others come to fetch it
  reap: {
    T: 1.75,
    props: ['q_rscythe', 'q_rsoul', 'q_rskull'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        q = this.facing(p),
        CUT = 0.42;
      this.st.fx = t > CUT ? 'stun' : null;
      this.still = t > 0.3;
      const swing = ss(t, CUT - 0.08, CUT + 0.08),
        gone = 1 - ss(t, 0.72, 0.92);
      if (gone > 0.01) {
        const a = lerp(1.9, -1.1, swing) - 0.35 * ss(t, 0, 0.32) * (1 - swing),
          x = c.x + r.x * lerp(-1.5, 1.2, swing) * sc + sin(q) * 0.9 * sc,
          z = c.z + r.z * lerp(-1.5, 1.2, swing) * sc + cos(q) * 0.9 * sc;
        prop('q_rscythe', x, c.y + 0.8 * sc, z, 0, q, a, 10 * sc * back(ss(t, 0, 0.22)) * gone);
        prop(
          'q_rskull',
          c.x - r.x * 2.6 * sc,
          c.y + (1.1 + 0.15 * sin(t * 7)) * sc,
          c.z - r.z * 2.6 * sc,
          0,
          q + 0.4,
          -0.15,
          7 * sc * back(ss(t, 0.05, 0.25)) * gone,
        );
      }
      if (this.at(CUT)) {
        for (let i = -1; i < 2; i += 2) {
          stick(
            C.copy(c).addScaledVector(r, -2.4 * sc),
            D.copy(c).addScaledVector(r, 2.4 * sc),
            0.2 * sc,
            0.2 * sc,
            '#ffffff',
          );
        }
        this.sparks(c, 18, cols, 18, 1.6);
        this.ring(c, 3, 0.22, cols[1], 0);
        this.shake(0.25);
        this.twin();
      }
      if (t > CUT && t < CUT + 0.12) {
        stick(
          C.copy(c).addScaledVector(r, -2.6 * sc),
          D.copy(c).addScaledVector(r, 2.6 * sc),
          0.16 * sc,
          0.16 * sc,
          cols[1],
        );
      }
      // the body stays behind, stiff as a plank, and goes over
      const over = ss(t, 0.68, 0.98) ** 2;
      this.rot.x = (-PI / 2) * over;
      this.paint(cols[2], 0.8 * ss(t, CUT, 0.6), 0.1);
      if (this.at(0.98)) {
        this.puffs(B.copy(p).setY(this.floor + 0.3), 7, '#8a90b0', cols[2], 0.4, 4);
        this.shake(0.12);
      }
      const m = this.copy;
      if (m) {
        // the soul
        const up = ss(t, CUT + 0.05, 1.2),
          away = ss(t, 1.34, 1.66),
          u = m.u,
          k = hue(cols[0]);
        u.eS.value.set(k.r, k.g, k.b, 0.92);
        u.eZ.value.y = 0.85;
        this.edge(cols[1], 0, u);
        this.bend(
          5,
          c.x,
          c.y,
          c.z,
          0,
          r.x * 0.35 * sin(t * 7) * sc,
          (1.7 * up + 5 * away * away) * sc,
          r.z * 0.35 * sin(t * 7) * sc,
          0.45 * sin(t * 9) * up,
          u,
        );
        u.eX.value.set(-r.z, 0, r.x).normalize();
        const come = ss(t, 0.95, 1.3),
          y = c.y + (1.9 * up + 5 * away * away) * sc;
        if (t > 0.95 && t < 1.68) {
          for (let i = -1; i < 2; i += 2) {
            const d = (1.05 + 2.5 * (1 - come)) * i * sc;
            prop(
              'q_rsoul',
              c.x + r.x * d,
              y + 0.25 * sin(t * 11 + i) * sc,
              c.z + r.z * d,
              0,
              q - i * 1.2,
              i * 0.25,
              8 * sc * come * (1 - ss(t, 1.58, 1.68)),
            );
          }
        }
      }
      for (let i = this.rate(t > CUT && t < 1.4 ? 22 : 0); i--;) {
        this.fx?.puff?.({
          p: A.set(p.x + rr(-0.7, 0.7) * sc, p.y + rr(0.1, 0.7), p.z + rr(-0.7, 0.7) * sc),
          v: D.set(0, rr(1.5, 3), 0),
          s: 0.16 * sc,
          life: 0.55,
          c: cols[0],
          c2: cols[2],
          op: 0.6,
        });
      }
      if (this.at(1.6)) {
        this.hide();
        B.copy(c).y += 5 * sc;
        this.sparks(B, 12, [cols[0], cols[1]], 10);
        this.ring(B, 2, 0.14, cols[1], 0);
      }
    },
    loud: 1.1,
    sound: one('reap', 1.75, (p) => {
      p.noise('bandpass', 600, 5600, 0.22, 1.1, { dl: 0.24, a: 0.18, q: 3 });
      p.struck('steel', 1900, 0.9, { dl: 0.42, d: 0.4, hard: 2 });
      p.struck('bell', 110, 1.1, { dl: 0.46, d: 1.1 });
      p.say('oooo', [330, 440, 390], 0.6, 0.6, { dl: 0.6, size: 1.3, breath: 0.6, vib: [6, 14] });
      p.struck('wood', 180, 1, { dl: 0.98, d: 0.2 });
      p.say('aae', [520, 700, 900], 0.3, 0.5, { dl: 1.3, size: 1.4 });
      p.struck('bell', 2637, 0.4, { dl: 1.6, d: 0.12 });
      p.room('hall', 0.45);
    }),
  },
  // wings and a halo, it hopes. Then the hand comes down and flicks it off
  judged: {
    T: 1.75,
    air: 1,
    props: ['q_apalm', 'q_ahalo', 'q_awing'],
    go(t) {
      const { sc, cols, p, c, r, off } = this,
        q = this.facing(p),
        FLICK = 0.98,
        f = max(0, t - FLICK),
        up = ss(t, 0.05, 0.45),
        y = 0.8 * sc * up;
      this.st.fx = t < FLICK ? 'bubble' : 'stun';
      this.pivot = 1.45;
      off.y = y + (f ? 9 * f * sc : 0.06 * sin(t * 9) * sc);
      off.addScaledVector(r, f * 19 * sc);
      if (f) {
        this.rot.z = -f * 24;
        this.size.setScalar(max(0.06, 1 - f * 1.7));
      }
      this.paint(cols[0], 0.5 * up, 0.9, 0.25 + (f && f < 0.1 ? 0.75 : 0));
      this.edge(cols[1]);
      // light from above
      const beam = ss(t, 0, 0.12) * (1 - ss(t, 0.9, 1.05));
      if (beam > 0.01) {
        for (let i = -1; i < 2; i++) {
          C.copy(p).addScaledVector(r, i * 1.25 * sc);
          D.copy(C).y += 11 * sc;
          stick(C, D, (i ? 0.09 : 0.16) * sc * beam, (i ? 0.09 : 0.16) * sc * beam, i ? cols[2] : cols[1]);
        }
      }
      // tiny wings, and hope
      const w = back(ss(t, 0.18, 0.4)) * (f ? max(0, 1 - f * 2) : 1),
        beat = sin(t * 22) * 0.45;
      if (w > 0.01) {
        for (let s = -1; s < 2; s += 2) {
          prop(
            'q_awing',
            c.x + off.x + r.x * s * 0.45 * sc,
            c.y + off.y + 0.3 * sc,
            c.z + off.z + r.z * s * 0.45 * sc,
            0,
            s > 0 ? q : q + PI,
            beat,
            2.6 * sc * w,
          );
        }
      }
      // its halo stays behind when it leaves, and drops
      const fall = max(0, t - FLICK - 0.04),
        hy = max(this.floor + 0.18, c.y + y + 1.75 * sc - 26 * fall * fall),
        hop = fall > 0.36 ? abs(sin((fall - 0.36) * 12)) * 0.4 * sc * max(0, 1 - (fall - 0.36) * 2.5) : 0;
      const halo = back(ss(t, 0.28, 0.46)) * (1 - ss(t, 1.64, 1.74));
      if (halo > 0.01) {
        prop(
          'q_ahalo',
          c.x,
          hy + hop,
          c.z,
          PI / 2 - 0.25 - (fall > 0.36 ? 0.1 * sin(fall * 30) : 0),
          q,
          t * 2,
          2.3 * sc * halo,
        );
      }
      // the hand: down from the sky, thinks about it, and flicks
      const come = ss(t, 0.38, 0.72),
        wind = ss(t, 0.72, 0.92),
        go = ss(t, FLICK - 0.05, FLICK + 0.03),
        leave = ss(t, 1.2, 1.5);
      if (t > 0.36 && t < 1.52) {
        const x = -2.5 - 0.7 * wind * (1 - go) + 1.6 * go,
          hyy = c.y + y + (1.1 + 8 * (1 - come) + 9 * leave * leave) * sc;
        prop(
          'q_apalm',
          c.x + r.x * x * sc,
          hyy,
          c.z + r.z * x * sc,
          0,
          q,
          0.55 + 0.16 * sin(t * 24) * (come >= 1 ? 1 - wind : 0) - 0.45 * wind * (1 - go) + 1.15 * go,
          14 * sc,
        );
      }
      for (let i = this.rate(t < 1 ? 24 : 0); i--;) {
        this.fx?.cube?.({
          p: A.set(p.x + rr(-1.2, 1.2) * sc, p.y + rr(0, 3) * sc, p.z + rr(-1.2, 1.2) * sc),
          v: D.set(0, rr(2, 5), 0),
          s: 0.09 * sc,
          life: 0.5,
          c: pick(cols),
          g: 0,
        });
      }
      if (this.at(0.72)) {
        this.ring(B.copy(c).setY(c.y + y), 3, 0.3, cols[0], 0);
      }
      if (this.at(FLICK)) {
        B.copy(c).y += y;
        this.ring(B, 4.5, 0.3, '#ffffff', 0);
        this.ring(B, 2.8, 0.25, cols[2], 0);
        this.sparks(B, 22, cols, 22, 1.8);
        this.toss('q_awing', 5, { p: B, s: 1.8, up: 6, out: 5, g: 5, drag: 1.5 });
        this.shake(0.55);
      }
      if (this.at(1.48)) {
        this.hide();
        B.copy(c).addScaledVector(r, 9.5 * sc).y += 5.5 * sc;
        this.sparks(B, 20, ['#ffffff', cols[0]], 14, 2);
        this.ring(B, 2.4, 0.24, '#ffffff', 0);
      }
      if (t >= 1.48) {
        this.hide();
      }
    },
    loud: 1.5,
    sound: one('judged', 1.75, (p) => {
      for (const [k, v] of [
        [1, 1],
        [1.26, 0.7],
        [1.5, 0.6],
      ]) {
        p.say('aaaa', [330 * k, 333 * k], 0.9, 0.5 * v, { a: 0.25, size: 0.85, vib: [5.5, 5] });
      }
      p.tone('sine', 900, 300, 0.34, 0.4, { dl: 0.38, a: 0.25 });
      p.tone('sine', 300, 520, 0.18, 0.5, { dl: 0.76 });
      p.struck('wood', 900, 1.4, { dl: 0.98, d: 0.1, hard: 2 });
      p.struck('brass', 131, 1.2, { dl: 0.98, d: 0.5 });
      p.drop(55, 1.4, 0.25, { dl: 0.98 });
      p.tone('sine', 400, 2400, 0.45, 0.6, { dl: 1.02, a: 0.02 });
      p.struck('brass', 1400, 0.6, { dl: 1.38, d: 0.12 });
      p.struck('bell', 3520, 0.6, { dl: 1.48, d: 0.2 });
      p.struck('brass', 1500, 0.35, { dl: 1.6, d: 0.1 });
      p.room('hall', 0.3);
    }),
  },
  // it swells, goes green, staggers two steps, and its head leaves. The rest waves it off
  turned: {
    T: 1.75,
    go(t) {
      const { sc, cols, p, off, f } = this,
        sick = ss(t, 0, 0.4),
        swell = ss(t, 0.05, 0.42) * (1 - ss(t, 0.95, 1.02));
      const step = ss(t, 0.45, 0.62) + ss(t, 0.7, 0.87),
        hop = max(0, sin(clamp((t - 0.45) / 0.17, 0, 1) * PI)) + max(0, sin(clamp((t - 0.7) / 0.17, 0, 1) * PI));
      this.st.fx = t < 1 ? 'stun' : null;
      this.size.set(1 + 0.28 * swell + 0.04 * sin(t * 40) * swell, 1 + 0.06 * swell, 1 + 0.28 * swell);
      off.copy(f).multiplyScalar(0.55 * step * sc);
      off.y = 0.16 * hop * sc;
      this.rot.z = t < 0.98 ? (t < 0.68 ? 0.2 : -0.2) * ss(t, 0.42, 0.52) : 0.05 * sin(t * 9);
      this.paint(cols[0], 0.88 * sick, 0.3, 0.12);
      this.edge(cols[2]);
      if (this.at(0.1) || this.at(0.3)) {
        this.cubes(this.c, 5, [cols[0], cols[2]], 0.11, 3);
      }
      for (const h of [0.58, 0.83]) {
        if (this.at(h)) {
          B.copy(p).add(off).y = this.floor + 0.15;
          this.puffs(B, 4, '#b8c878', '#4a5a2a', 0.25, 3);
        }
      }
      if (this.at(1)) {
        this.twin();
        B.copy(this.c).add(off).y += 1 * sc;
        this.ring(B, 2.4, 0.22, cols[1], 0);
        this.sparks(B, 12, cols, 11, 1.1);
        this.puffs(B, 6, cols[1], cols[0], 0.25, 4);
        this.shake(0.2);
      }
      for (let i = this.rate(t > 1 && t < 1.4 ? 26 : 0); i--;) {
        this.fx?.cube?.({
          p: A.copy(p)
            .add(off)
            .setY(p.y + 2 * sc),
          v: D.set(rr(-2, 2), rr(3, 7), rr(-2, 2)),
          s: 0.11 * sc,
          life: 0.6,
          c: cols[i % 2],
          g: 22,
          fl: this.floor + 0.06,
        });
      }
      if (this.at(1.58)) {
        this.hide();
        B.copy(this.c).add(off);
        this.puffs(B, 10, cols[0], cols[2], 0.45, 5);
        this.cubes(B, 20, cols, 0.16, 7);
        this.spot(p, cols[0], 3.4);
        this.shake(0.25);
      }
      if (t >= 1.58) {
        this.hide();
      }
    },
    late(t) {
      const b = this.a.body.bones,
        { sc, r } = this;
      // arms out like a good zombie, then one of them waves
      const arms = ss(t, 0.36, 0.5);
      const arms2: [string, number][] = [
        ['armL', 1],
        ['armR', -1],
      ];
      for (const [n, s] of arms2) {
        if (b[n]) {
          if (t < 1.02) {
            b[n].rotation.x = lerp(b[n].rotation.x, -1.5 + s * 0.12 * sin(t * 22), arms);
          } else if (s > 0) {
            b[n].rotation.set(-0.35, 0, 2.15 + 0.55 * sin(t * 24));
          }
          b[n].updateWorldMatrix(false, true);
        }
      }
      const m = this.copy;
      if (!m || !b.head) {
        return;
      }
      const neck = A.setFromMatrixPosition(b.head.matrixWorld),
        y = neck.y + 0.04 * sc,
        u = m.u,
        k = hue(this.cols[0]),
        up = t - 1;
      this.a.u.eL.value.set(0, -1, 0, -y);
      u.eL.value.set(0, 1, 0, y);
      u.eS.value.set(k.r, k.g, k.b, 0.88);
      u.eK.value.x = 0.3;
      u.eZ.value.y = 0.12;
      this.edge(this.cols[2], 0.1 * sc, u);
      // up, a long look back at us to say bye, and off
      const rise = back(ss(up, 0, 0.22)),
        away = ss(up, 0.4, 0.58) ** 2,
        side = 1.5 * rise + 7 * away;
      this.bend(
        5,
        neck.x,
        neck.y + 0.5 * sc,
        neck.z,
        0,
        r.x * side * sc,
        (1.3 * rise + 0.08 * sin(t * 18) + 4 * away) * sc,
        r.z * side * sc,
        -0.35 * sin(up * 16) * (1 - away) - 11 * away,
        u,
      );
      u.eX.value.set(-r.z, 0, r.x).normalize();
    },
    loud: 1.2,
    sound: one('turned', 1.75, (p) => {
      p.noise('lowpass', 300, 1500, 0.38, 0.9, { a: 0.3, q: 5, flut: [13, 0.8] });
      p.tone('sine', 70, 200, 0.38, 0.6, { a: 0.25 });
      for (const [t, f] of [
        [0.5, 130],
        [0.75, 105],
      ]) {
        p.say('uaa', [f, f * 1.2, f * 0.8], 0.2, 1, { dl: t, rough: 1, size: 0.75 });
        p.struck('flesh', 100, 0.8, { dl: t + 0.08, d: 0.15 });
      }
      p.tone('sine', 240, 1100, 0.06, 1.4, { dl: 0.99 });
      p.noise('bandpass', 1400, 500, 0.08, 1, { dl: 1, q: 3 });
      p.say('a', [520, 560], 0.09, 0.9, { dl: 1.14, size: 1.4 });
      p.say('ai', [640, 880], 0.24, 0.9, { dl: 1.27, size: 1.4 });
      p.noise('lowpass', 2200, 300, 0.14, 1.1, { dl: 1.58, grain: 1800 });
    }),
  },
  // boarded up in one second flat, hammer and all. Then all of it blows out
  boarded: {
    T: 1.75,
    props: ['plank', 'r_saw', 'r_tag1', 'r_batt'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        BOOM = 1.12;
      this.st.fx = 'stun';
      this.still = t > 0.3;
      const q = B.copy(this.cam.position).sub(c).setY(0).normalize(),
        qx = q.x,
        qz = q.z;
      // [height, tilt, which side it comes from, when]
      const PL = [
        [0.45, 0.06, 1, 0.06],
        [2.6, -0.08, -1, 0.2],
        [1.15, -0.12, -1, 0.34],
        [1.9, 0.1, 1, 0.48],
        [1.55, 0.72, 1, 0.64],
      ];
      const shake = t > 0.8 && t < BOOM ? sin(t * 70) * 0.07 * ss(t, 0.8, BOOM) : 0;
      PL.forEach(([h, tilt, side, when], i) => {
        if (t < when - 0.09 || t >= BOOM) {
          return;
        }
        const far = (1 - ss(t, when - 0.09, when)) * 6 * side,
          out = (0.95 + i * 0.045) * sc;
        Q.setFromRotationMatrix(M.makeBasis(C.set(0, 1, 0), D.set(qx, 0, qz), H.set(qz, 0, -qx)));
        Q.premultiply(Q2.setFromAxisAngle(D, tilt + shake * (i % 2 ? 1 : -1) + far * 0.05));
        propQ(
          'plank',
          R.set(p.x + qx * out + r.x * (far + shake) * sc, p.y + h * sc, p.z + qz * out + r.z * (far + shake) * sc),
          Q,
          6 * sc,
          6 * sc,
          (i == 4 ? 10.5 : 8.5) * sc,
        );
        if (this.at(when)) {
          B.set(p.x + qx * out, p.y + h * sc, p.z + qz * out);
          this.sparks(B, 7, ['#ffffff', cols[1]], 10, 0.9);
          this.puffs(B, 3, '#e8c795', cols[2], 0.2, 4);
          this.shake(0.14);
        }
      });
      if (this.at(BOOM)) {
        this.hide();
        this.shake(0.55);
        B.copy(c).x += qx * 0.6 * sc;
        B.z += qz * 0.6 * sc;
        this.ring(B, 4.6, 0.32, '#ffffff', 0);
        this.ring(p, 4, 0.35, cols[0], 1);
        this.sparks(B, 22, cols, 20, 1.7);
        this.puffs(B, 11, cols[1], cols[2], 0.5, 8);
        this.toss('plank', 6, { p: B, s: 5.5, up: 10, out: 8 });
        this.cubes(B, 16, ['#c48a42', '#8a5424', cols[0]], 0.17, 9);
        this.toss('r_saw', 2, { p: B, s: 4, up: 9, out: 7, spin: 22 });
        this.toss('r_tag1', 3, { p: B, s: 7, up: 8, out: 4 });
        this.toss('r_batt', 1, { p: B, s: 4.5, up: 11, out: 3 });
      }
      if (t >= BOOM) {
        this.hide();
      }
    },
    loud: 1.5,
    sound: one('boarded', 1.75, (p) => {
      [0.06, 0.2, 0.34, 0.48, 0.64].forEach((t, i) => {
        p.struck('wood', 300 + i * 40, 1.2, { dl: t, d: 0.1, hard: 2 });
        p.struck('steel', 2400, 0.4, { dl: t, d: 0.05, hard: 2 });
        p.noise('bandpass', 900, 500, 0.04, 0.5, { dl: t });
      });
      p.say('uu', [180, 260], 0.25, 0.5, { dl: 0.78, size: 1.1, breath: 0.4 });
      p.tone('sine', 200, 900, 0.28, 0.5, { dl: 0.84, a: 0.22 });
      p.drop(48, 1.6, 0.35, { dl: 1.12, dirt: 4 });
      p.noise('lowpass', 2600, 200, 0.3, 1.3, { dl: 1.12, grain: 2400 });
      p.drops('wood', 700, 7, 0.7, { dl: 1.2, gap: 0.05, d: 0.12 });
      p.struck('brass', 2600, 0.6, { dl: 1.62, d: 0.12 });
    }),
  },
  // two very large hands out of the floor, and under it goes. One eye looks up, blinks, and is gone
  dragged: {
    T: 1.75,
    props: ['r_ghand', 'r_eye1'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        rise = back(ss(t, 0.06, 0.34)),
        grab = ss(t, 0.34, 0.52),
        pull = ss(t, 0.66, 1.08),
        sink = ss(t, 1.0, 1.24);
      const q = B.copy(this.cam.position).sub(c).setY(0).normalize(),
        qx = q.x,
        qz = q.z;
      this.st.fx = 'stun';
      this.still = t > 1;
      if (this.at(0)) {
        this.spot(p, cols[2], 6);
        this.ring(p, 3.2, 0.35, cols[0], 1);
        this.shake(0.2);
      }
      if (this.at(0.4)) {
        this.spot(p, cols[2], 4.5);
      }
      this.off.y = (0.35 * ss(t, 0.36, 0.5) * (1 - pull) - 4.4 * pull * pull) * sc;
      this.off.x = r.x * 0.08 * sin(t * 45) * grab * sc;
      this.off.z = r.z * 0.08 * sin(t * 45) * grab * sc;
      this.size.set(1 - 0.2 * grab, 1 + 0.16 * pull, 1 - 0.2 * grab);
      this.above(this.floor + 0.02);
      this.paint(cols[2], 0.75 * pull, 0, 0.3);
      for (let side = -1; side < 2; side += 2) {
        const S = 6.6 * sc * rise * (1 - ss(t, 1.16, 1.28));
        if (S < 0.1) {
          continue;
        }
        const d = lerp(1.6, 0.72, grab) * sc,
          yaw = Math.atan2(-r.x * side + qx * 0.75, -r.z * side + qz * 0.75),
          y = this.floor + lerp(-1.2, 0.25, rise) * sc - 2.9 * sink * sc + (side > 0 ? 0.25 : 0) * sc * grab;
        Q.setFromEuler(E.set(lerp(-0.25, 0.42, grab) + 0.05 * sin(t * 13 + side), yaw, 0, 'YXZ'));
        propQ(
          'r_ghand',
          R.set(p.x + r.x * side * d + qx * 0.35 * sc, y, p.z + r.z * side * d + qz * 0.35 * sc),
          Q,
          S,
          S,
          S,
        );
      }
      for (let i = this.rate(t < 1.3 ? 18 : 0); i--;) {
        this.fx?.puff?.({
          p: A.set(p.x + rr(-1.3, 1.3) * sc, this.floor + 0.15, p.z + rr(-1.3, 1.3) * sc),
          v: D.set(0, rr(0.5, 2), 0),
          s: 0.22 * sc,
          life: 0.5,
          c: '#3a2c66',
          c2: cols[2],
          op: 0.7,
        });
      }
      if (this.at(1.08)) {
        this.hide();
        this.shake(0.35);
        B.copy(p).setY(this.floor + 0.2);
        this.ring(B, 3.6, 0.35, cols[0], 1);
        this.cubes(B, 14, [cols[2], '#3a2c66'], 0.16, 7);
      }
      if (t >= 1.08) {
        this.hide();
      }
      // the eye
      const open = back(ss(t, 1.24, 1.38)) * (1 - ss(t, 1.66, 1.73));
      if (open > 0.02) {
        const blink = t > 1.48 && t < 1.57 ? abs((t - 1.525) / 0.045) : 1;
        Q.setFromEuler(E.set(-0.55, Math.atan2(qx, qz), 0, 'YXZ'));
        propQ(
          'r_eye1',
          R.set(p.x, this.floor + 0.65 * sc, p.z),
          Q,
          9 * sc,
          max(0.4, 10 * sc * open * min(1, blink)),
          7 * sc,
        );
      }
      if (this.at(1.7)) {
        B.copy(p).y += 0.4 * sc;
        this.puffs(B, 6, '#3a2c66', cols[2], 0.35, 3);
      }
    },
    late(t) {
      const b = this.a.body.bones,
        k = ss(t, 0.5, 0.68);
      // it claws at the air
      const arms2: [string, number][] = [
        ['armL', 1],
        ['armR', -1],
      ];
      for (const [n, s] of arms2) {
        if (b[n]) {
          b[n].rotation.x = lerp(b[n].rotation.x, -2.8 + 0.5 * sin(t * 26 + s * 2), k);
          b[n].updateWorldMatrix(false, true);
        }
      }
    },
    loud: 1.35,
    sound: one('dragged', 1.75, (p) => {
      p.noise('lowpass', 300, 90, 0.9, 1, { a: 0.1, grain: 800 });
      p.tone('sine', 55, 40, 0.9, 0.8, { a: 0.2, stay: 0.7 });
      p.say('ha', [260, 520], 0.16, 0.8, { dl: 0.34, breath: 0.8 });
      p.struck('flesh', 90, 1.1, { dl: 0.42, d: 0.3 });
      p.say('aaaa', [600, 780, 180], 0.5, 0.9, { dl: 0.6, size: 1.15, vib: [11, 9] });
      p.drop(44, 1.4, 0.3, { dl: 1.08 });
      p.struck('china', 1900, 0.8, { dl: 1.5, d: 0.05, hard: 2 });
      p.struck('china', 2500, 0.6, { dl: 1.56, d: 0.05, hard: 2 });
      p.room('hall', 0.35);
    }),
  },
  // an enormous red moon behind it, bats straight through, and only the cape comes down
  moonrise: {
    T: 1.75,
    props: ['r_fmoon', 'r_bat', 'r_cape'],
    go(t) {
      const { sc, cols, p, c, r } = this,
        GONE = 0.82,
        rise = ss(t, 0, 0.5),
        set_ = ss(t, 1.45, 1.74);
      const q = B.copy(this.cam.position).sub(c).setY(0).normalize(),
        qx = q.x,
        qz = q.z,
        face = Math.atan2(qx, qz);
      this.st.fx = t < 0.3 ? 'stun' : 'bubble';
      this.still = t > 0.6;
      this.off.y = 0.45 * ss(t, 0.3, 0.8) * sc;
      this.paint(cols[2], 0.8 * ss(t, 0.25, 0.55), 0, 0.3);
      this.edge(cols[0], 0.08 * sc);
      const S = 21 * sc * back(ss(t, 0, 0.3)) * (1 - set_);
      if (S > 0.1) {
        prop(
          'r_fmoon',
          c.x - qx * 3.4 * sc,
          c.y + lerp(-2.6, 1.5, rise * (2 - rise)) * sc - 3 * set_ * sc,
          c.z - qz * 3.4 * sc,
          0,
          face + 0.25 * sin(t),
          t * 0.15,
          S,
        );
      }
      if (this.at(0)) {
        this.ring(p, 3.6, 0.4, cols[0], 1);
        this.shake(0.2);
      }
      for (let i = 0; i < 30; i++) {
        const k = (t - 0.42 - (i % 10) * 0.028 - ((i / 10) | 0) * 0.08) / 0.68;
        if (k <= 0 || k >= 1) {
          continue;
        }
        const x = (k - 0.5) * 13 * sc,
          y = c.y + (sin(i * 2.4) * 1.35 + 0.6 * (k - 0.5) * ((i % 3) - 1) + 0.25 * sin(t * 13 + i)) * sc,
          out = (0.4 + (i % 5) * 0.22) * sc,
          s = (4 + ((i * 7) % 5) * 0.7) * sc;
        Q.setFromEuler(E.set(0, face + 0.25, 0.25 * sin(t * 9 + i), 'YXZ'));
        propQ(
          'r_bat',
          R.set(c.x + r.x * x + qx * out, y, c.z + r.z * x + qz * out),
          Q,
          s,
          s * (0.5 + 0.9 * abs(sin(t * 24 + i))),
          s,
        );
      }
      if (this.at(GONE)) {
        this.hide();
        this.puffs(c, 7, '#3a1634', cols[2], 0.45, 5);
        this.sparks(c, 12, cols, 13, 1.1);
        this.shake(0.25);
      }
      if (t >= GONE) {
        this.hide();
        const k = clamp((t - GONE) / 0.42, 0, 1),
          land = t - GONE - 0.42,
          wob = land > 0 ? exp(-9 * land) * sin(land * 30) : 0;
        const hop = t > 1.42 && t < 1.52 ? sin((t - 1.42) * PI * 10) : 0,
          S2 = 9.5 * sc * (1 - ss(t, 1.68, 1.75)),
          sy = (land > 0 ? 0.55 - 0.2 * wob : 1) * (1 + 0.3 * hop);
        Q.setFromEuler(E.set(0, face, (1 - k) * 0.3 * sin(t * 14), 'YXZ'));
        propQ(
          'r_cape',
          R.set(
            p.x + r.x * 0.25 * sin(t * 11) * (1 - k) * sc,
            this.floor + ((1 - k * k) * 1.5 + 0.06 + 0.12 * hop) * sc,
            p.z + r.z * 0.25 * sin(t * 11) * (1 - k) * sc,
          ),
          Q,
          S2 * (1 + 0.12 * wob),
          S2 * sy,
          S2,
        );
      }
      if (this.at(1.24)) {
        B.copy(p).setY(this.floor + 0.15);
        this.puffs(B, 7, '#8a5a6a', cols[2], 0.3, 4);
      }
      // one last little one comes out from under it
      const u = t - 1.46;
      if (u > 0 && t < 1.73) {
        prop(
          'r_bat',
          p.x + r.x * u * 7 * sc + qx * 0.8 * sc,
          this.floor + (0.5 + u * 9 + 0.2 * sin(u * 40)) * sc,
          p.z + r.z * u * 7 * sc + qz * 0.8 * sc,
          0,
          face,
          0.2 * sin(u * 30),
          6 * sc,
        );
      }
    },
    loud: 1.2,
    sound: one('moonrise', 1.75, (p) => {
      for (const [f, v] of [
        [73, 1],
        [110, 0.7],
        [147, 0.5],
      ]) {
        p.tone('square', f, f, 0.55, v * 0.5, { a: 0.15, stay: 0.8, lp: 1400 });
      }
      p.say('ouu', [250, 520, 470], 0.42, 0.8, { dl: 0.08, size: 0.8, vib: [6, 10] });
      for (let i = 0; i < 14; i++) {
        p.noise('lowpass', 1800, 600, 0.035, 0.7, { dl: 0.45 + i * 0.03 });
      }
      for (let i = 0; i < 7; i++) {
        p.tone('sine', rr(2800, 3600), rr(4000, 4800), 0.035, 0.5, { dl: 0.5 + i * 0.06 });
      }
      p.noise('bandpass', 700, 300, 0.16, 0.9, { dl: 1.24, a: 0.03 });
      p.tone('sine', 3400, 4800, 0.05, 0.8, { dl: 1.48 });
      p.tone('sine', 3800, 5200, 0.05, 0.6, { dl: 1.56 });
      p.room('hall', 0.35);
    }),
  },
};
// for js/audio.js, which plays them as end_hole and so on
export const SOUNDS: Record<string, any> = {};
for (const k in ENDS) {
  SOUNDS['end_' + k] = { sound: ENDS[k].sound, limits: { lim: [0.12, 3], loud: ENDS[k].loud, reach: 22, prio: 2.6 } };
}
export const shows = Object.keys(ENDS);
