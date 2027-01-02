import * as THREE from 'three';
import { V, PAL, WEAPONS, FITS, CHARS, clamp, rr, skinOf, tallOf } from './core.ts';
import { feed } from './skins/i.live.ts';
import { makeAnim, setGrips, EMOTES } from './anim.ts';
import { toon } from './toon.ts';
import { paint } from './rules.ts';
import { MORE } from './guns/index.ts';
import type { Game } from './types/game.ts';
import * as Ends from './skins/ends.ts';
import { STYLES, styleOf, titleOf } from './names.ts';
import { danceKey } from './extras/list.ts';

// Draws every player. You only see your own monke when it is popping, riding, or self.third is set.
//
// Public (G.monkes):
//   snap(id, {t, p:[x,y,z], v:[x,y,z], yaw, pitch, move, ground, jet, firing, steer})
//     A network snapshot. t = the sender's clock in seconds. Snapshots are played back DELAY seconds late,
//     with a short extrapolation, straight into player.p, v, yaw, pitch... so aiming hits what you see.
//     Leave t out to use the arrival time. Jumps over 9 m are treated as teleports.
//   get(id) -> the record {g, body, anim, ...} or null      flash(id, k)      pose(id, name) plays an emote
//   emotes  -> list of emote names                          top(p) -> height of the head, for things that float above
// A player may carry: move 'ground'|'air'|'slide'|'climb'|'jet'|'slam'|'ride', steer -1..1, third true.
// p.grab (a place) makes the free arm reach for it. The emote key and reloads of players I own are handled here.
const NEAR = 1.2,
  CLEAR = 1.65; // metres from the camera where a body is gone, and whole again
const DELAY = 0.1,
  EXTRA = 0.15,
  KEEP = 24,
  MAX_TAG = 24;
export const colourOf = (p) => FITS[p?.look?.fit]?.[2].c || CHARS[p?.look?.char]?.[1] || PAL.pink;

const TEAM = ['#2f8bff', '#ff8a1e'].map((c) => new THREE.Color(c));
export let G: Game;
export const useGame = (g: Game) => {
  useGame(g);
};
export let rings, flames, ices, bubbles, crown;
export let tags;
export const startTags = () => {
  tags = makeTags();
};
let losI = 0,
  warm = 4,
  emoteT = 0,
  emoteI = 0;
const M = new Map(),
  near = [];
const A = V(),
  B = V(),
  C = V(),
  camP = V(),
  camF = V();
const Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  X = new THREE.Matrix4();
const ICE = new THREE.Color('#8fe6ff'),
  HOT = new THREE.Color('#ff5a10'),
  WHITE = new THREE.Color('#ffffff');
const motion = { act: 9, k: -1, t: 0, dt: 0, fire: false, charge: 0, first: false }; // what moves the parts of a gun
/** what is told to the animator every frame, see anim.ts. One object, reused for every monke */
const state: Record<string, any> = {
  v: null,
  yaw: 0,
  pitch: 0,
  move: 'ground',
  fire: false,
  gun: null,
  scale: 1,
  steer: 0,
  fx: null,
  play: null,
};
const play = (n, o) => G.audio?.play?.(n, o);
const now = () => performance.now() / 1000;
const on = (p, k) => p.st[k] > G.time;
// a fur takes a moment to build for the graphics card. Until then it is street clothes
const furry = (b) => fadeable(b.mat, b.mat.userData.u);
const charOf = (p) => clamp(p.look.char | 0, 0, CHARS.length - 1),
  fitOf = (p) => {
    const f = clamp(p.look.fit | 0, 0, FITS.length - 1);
    return G.assets.furred(f, G.scene, furry) ? f : 0;
  };

// ---------- one monke ----------
function build(m, p) {
  m.char = charOf(p);
  m.fit = fitOf(p);
  const body = (m.body = G.assets.body(m.char, m.fit));
  m.g.add(body);
  m.anim = makeAnim(body);
  m.hat = body.hat || null;
  m.inks = [];
  body.traverse((o: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.Material>) => {
    if (!o.isMesh) {
      return;
    }
    if (o.isSkinnedMesh) {
      o.boundingSphere = new THREE.Sphere(V(0, 1.6, 0), 2.8);
    }
    o.castShadow = false; // the world draws a round shadow under everybody
    if (o.material.side === THREE.BackSide) {
      m.inks.push(o);
    }
  });
  m.u = body.mat.userData.u;
  fadeable(body.mat, m.u);
  if (m.hat) {
    m.hatHome = { up: m.hat.parent, p: m.hat.position.clone(), q: m.hat.quaternion.clone(), s: m.hat.scale.clone() };
  }
  m.gunKey = '';
  m.lod = -1;
}
// Bodies thin out in a dot pattern when the camera gets into them. 0 is gone
const DOTS = `float near_(vec2 p){vec2 q=mod(floor(p),4.),r=floor(q*.5);q=mod(q,2.);
  return (4.*mod(q.x*2.+q.y*3.,4.)+mod(r.x*2.+r.y*3.,4.)+.5)/16.;}\n`;
// They can also be bent, painted and cut for the shows in skins/ends.js
export function fadeable(mat, u, key = 'monke') {
  const old = mat.onBeforeCompile;
  u.uA = { value: 1 };
  Ends.uniforms(u);
  mat.onBeforeCompile = (s) => {
    old(s);
    Ends.shade(s);
    s.fragmentShader =
      'uniform float uA;\n' +
      DOTS +
      s.fragmentShader.replace('void main() {', 'void main() {\nif(uA<.99&&near_(gl_FragCoord.xy)>=uA)discard;');
  };
  mat.customProgramCacheKey = () => key;
}
// how much of a body to draw, from the distance between the camera and its middle line
function closeness(m, sc) {
  const y = clamp(camP.y, m.vis.y + 0.5 * sc, m.vis.y + 2.5 * sc);
  const d = Math.hypot(camP.x - m.vis.x, camP.y - y, camP.z - m.vis.z) - (sc - 1) * 0.9;
  return clamp((d - NEAR) / (CLEAR - NEAR), 0, 1);
}
function strip(m) {
  if (!m.body) {
    return;
  }
  endShow(m);
  hatBack(m);
  m.g.remove(m.body);
  m.body.dispose();
  m.body = null;
}
function gun(m, p) {
  // a stand in makes way when the real one has arrived
  if (m.gunW == p.w && m.gunS == skinOf(p.look, p.w) && m.gunKey && !(m.gun?.toy && G.assets.has(p.w))) {
    return;
  }
  m.gunW = p.w;
  m.gunS = skinOf(p.look, p.w);
  m.gunKey = 'x';
  m.anim.hold.clear();
  m.anim.hold2.clear();
  m.gun = null;
  if (!p.w) {
    return;
  }
  const o = (m.gun = G.assets.gun(p.w, m.gunS));
  o.traverse((q: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => {
    if (q.isMesh) {
      q.castShadow = false;
    }
  });
  m.gunInk = [];
  m.gear = [];
  for (const c of o.children) {
    if (c === o.second || c === o.body || c === o.spin || o.moving.includes(c)) {
      c.traverse((q: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => {
        if (q.isMesh && q.material.side === THREE.BackSide) {
          m.gunInk.push(q);
        }
      });
    } else {
      m.gear.push(c);
    }
  }
  m.anim.hold.add(o);
  if (o.second) {
    m.anim.hold2.add(o.second);
    o.second.position.set(0, 0, 0);
    o.second.rotation.set(0, 0, 0);
  }
  m.anim.pop(3);
}
function get(p) {
  let m = M.get(p.id);
  if (!m) {
    m = {
      id: p.id,
      g: new THREE.Group(),
      body: null,
      slot: -1,
      name: null,
      buf: [],
      off: null,
      gunKey: '',
      gun: null,
      gunInk: [],
      gear: [],
      fl: 0,
      dying: 0,
      popped: false,
      paid: false,
      end: null,
      by: null,
      head: false,
      hot: [9, 9],
      dir: V(),
      force: 1,
      at: V(),
      shot: 0,
      spin: 0,
      d: 0,
      see: 1,
      near: 1,
      step: 0,
      lastY: 0,
      seen: true,
      lag: 1,
      was: { ice: false, bubble: false },
      lod: -1,
      hatG: new THREE.Group(),
      hatT: 9,
      hatV: V(),
      hatW: V(),
      hatS: 1,
      vis: V(),
      fresh: true,
    };
    G.scene.add(m.g);
    M.set(p.id, m);
  }
  if (m.body && !m.dying && (m.char != charOf(p) || m.fit != fitOf(p))) {
    strip(m);
  }
  if (!m.body) {
    build(m, p);
  }
  gun(m, p);
  return m;
}
function drop(id) {
  const m = M.get(id);
  if (!m) {
    return;
  }
  strip(m);
  G.scene.remove(m.g, m.hatG);
  if (m.slot >= 0) {
    tags.free(m.slot);
  }
  M.delete(id);
}

// ---------- name tags: one picture, one draw call for everybody ----------
const LOOKS = [...STYLES, ...['#5aa8ff', '#ffa043'].map((c) => ['', 0, 1, c, c, c])]; // the last two are the teams
function makeTags() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d'),
    W = 256,
    H = 64,
    used = new Array(MAX_TAG).fill(null);
  cv.width = 1024;
  cv.height = 2048;
  c.scale(2, 2);
  const tex = new THREE.CanvasTexture(cv),
    g = new THREE.InstancedBufferGeometry();
  tex.premultiplyAlpha = true;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const many = () =>
    new THREE.InstancedBufferAttribute(new Float32Array(MAX_TAG * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iP = many(),
    iH = many();
  g.setAttribute('iP', iP);
  g.setAttribute('iH', iH);
  const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: tex },
      k: { value: 1 },
      t: { value: 0 },
      uH: { value: ['#35c46a', '#ffcc1f', '#f2334d'].map(raw) },
      cb: { value: 0 },
      uC: {
        value: LOOKS.flatMap((s) =>
          s.slice(3).map((c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)),
        ),
      },
      uK: { value: LOOKS.map((s) => s[2]) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // iP = place and slot, iH = health, lagging health, fade. and how the name is painted. From the bottom:
    // the bar .435, the name 1.015, the title .6. In the picture a name is white and a title green
    vertexShader: `attribute vec4 iP, iH; uniform float k; uniform vec3 uC[${LOOKS.length * 3}]; uniform float uK[${LOOKS.length}]; varying vec2 U, L; varying vec3 B; varying vec3 C0, C1, C2; varying float K;
      void main() {
        vec4 m = viewMatrix * vec4(iP.xyz, 1.);
        m.xy += vec2(position.x * 3.2, position.y * 2.05) * clamp(-m.z, 5., 34.) * k;
        L = vec2(position.x, position.y * 2.05); B = iH.xyz;
        int s = int(iH.w + .5); K = uK[s]; C0 = uC[s * 3]; C1 = uC[s * 3 + 1]; C2 = uC[s * 3 + 2];
        float c = mod(iP.w, 2.), r = floor(iP.w / 2.);
        U = vec2((position.x * .5 + .5 + c) * .5, 1. - (r + 1. - (L.y - .435) / 1.615) * ${(H / 1024).toFixed(6)});
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float t, cb; uniform vec3 uH[3]; varying vec2 U, L; varying vec3 B, C0, C1, C2; varying float K;
      vec3 three(float x) { x = fract(x) * 3.; return x < 1. ? mix(C0, C1, x) : x < 2. ? mix(C1, C2, x - 1.) : mix(C2, C0, x - 2.); }
      vec3 nick() {
        float x = L.x * 1.6, y = clamp((L.y - .62) / .6, 0., 1.);
        if (K < 1.5) return y > .5 ? mix(C1, C0, y * 2. - 1.) : mix(C2, C1, y * 2.);
        if (K < 2.5) return three(x * .45 - t * .25);
        if (K < 3.5) return mix(C0, C1, .5 + .5 * sin(t * 3.));
        if (K < 4.5) return mix(mix(C0, C1, y), C2, 1. - smoothstep(.05, .22, abs(mod(x + y * .3 - t * 1.3, 4.) - 2.)));
        if (K < 5.5) { float s = abs(fract((x + y * .35) * 2.2 - t * .6) - .5), w = fwidth(s) + .01; return mix(C0, C1, smoothstep(.25 - w, .25 + w, s)); }
        if (K < 6.5) return .62 + .38 * cos(6.283 * (x * .3 - t * .25 + vec3(0., .33, .67)));
        // the ten of the prestiges
        float shine = 1. - smoothstep(.04, .2, abs(mod(x + y * .35 - t * 1.6, 3.) - 1.5));
        vec2 g = vec2(x * 3.2 + y, y * 2.2 - t * 1.4); vec2 f = fract(g) - .5; float h = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 437.5);
        float dot1 = (1. - smoothstep(.1, .22, length(f))) * step(.55, h);
        if (K < 7.5) return mix(y > .5 ? mix(C1, C0, y * 2. - 1.) : mix(C2, C1, y * 2.), vec3(1.), dot1 * .85);
        if (K < 8.5) return mix(three(x * .7 + y * .3 - t * .8), vec3(1.), shine);
        float tw = dot1 * (.5 + .5 * sin(t * 9. + h * 40.));
        if (K < 9.5) return mix(three(x * .5 - t * .35), vec3(1.), tw);
        return mix(three(x * .8 - t * .6), vec3(1.), max(shine, tw));
      }
      void main() {
        vec4 c;
        vec4 m = texture2D(map, U);
        vec2 q = abs(vec2(L.x * 3.2, L.y - .2175)) - vec2(1.05, 0.);
        float d = length(max(q, 0.)), w = fwidth(d) + .001;
        if (L.y > .435) c = vec4(vec3(.11, .07, .19) * (m.a - m.g) + nick() * m.r + vec3(1., .8, .12) * (m.g - m.r), m.a); else {
          float a = 1. - smoothstep(.18, .18 + w, d), i = 1. - smoothstep(.1, .1 + w, d), x = (L.x * 3.2 + 1.15) / 2.3;
          // colour blind: low health is striped too, not only another colour
          vec3 f = x < B.x ? (B.x > .5 ? uH[0] : B.x > .25 ? uH[1] : uH[2] * (cb > .5 && fract((L.x * 3.2 + L.y) * 4.) > .6 ? .4 : 1.)) : x < B.y ? vec3(1.) : vec3(.3, .24, .42);
          c = vec4(mix(vec3(.11, .07, .19), f, i) * a, a);
        }
        c *= B.z;
        if (c.a < .01) discard;
        gl_FragColor = c;
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  G.scene.add(mesh);
  // the colours of comfort.js: health, and the two team names
  G.on('colours', () => {
    const u = mat.uniforms;
    u.cb.value = PAL.blind ? 1 : 0;
    PAL.health?.forEach((c, i) => u.uH.value[i].copy(raw(c)));
    const teams = PAL.blind ? PAL.team : ['#5aa8ff', '#ffa043'];
    teams.forEach((c, t) => {
      for (let i = 0; i < 3; i++) {
        u.uC.value[(LOOKS.length - 2 + t) * 3 + i].copy(raw(t && i && PAL.blind ? '#ffffff' : c));
      }
    });
    // and the second team's names are striped, so colour is not the only sign
    u.uK.value[LOOKS.length - 1] = PAL.blind ? 5 : 1;
  });
  const draw = (i) => {
    const x = (i % 2) * W,
      y = (i >> 1) * H,
      [name, title] = used[i];
    const line = (text, at, s, w, fill) => {
      do {
        c.font = `${s}px Bungee, Impact, sans-serif`;
      } while (c.measureText(text).width > W - 20 && --s > 10);
      c.lineWidth = w;
      c.strokeStyle = '#000';
      c.strokeText(text, x + W / 2, y + at);
      c.fillStyle = fill;
      c.fillText(text, x + W / 2, y + at);
    };
    c.clearRect(x, y, W, H);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    if (title) {
      line(title, 13, 16, 6, '#0f0');
    }
    line(name, 45, 27, 7, '#fff');
    tex.needsUpdate = true;
  };
  // asked for by name: 'ready' can come before the font was ever wanted, and the names kept a strange one
  document.fonts?.load?.('27px Bungee').then(
    () => used.forEach((n, i) => n && draw(i)),
    () => {},
  );
  let n = 0;
  return {
    mesh,
    // plain text only, control characters removed
    take(name, title, slot) {
      if (slot < 0) {
        slot = used.indexOf(null);
      }
      if (slot < 0) {
        return -1;
      }
      used[slot] = [
        String(name ?? '')
          .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
          .slice(0, 16) || ' ',
        title,
      ];
      draw(slot);
      return slot;
    },
    free(i) {
      used[i] = null;
    },
    begin() {
      n = 0;
      mat.uniforms.t.value = (performance.now() / 1000) % 1000;
      mat.uniforms.k.value = ((0.05 * Math.tan((G.cam.fov * Math.PI) / 360)) / 0.9) * clamp(720 / G.H, 1, 1.5);
    },
    put(x, y, z, slot, hp, lag, a, style) {
      if (n >= MAX_TAG) {
        return;
      }
      iP.setXYZW(n, x, y, z, slot);
      iH.setXYZW(n++, hp, lag, a, style);
    },
    end() {
      g.instanceCount = n;
      mesh.visible = n > 0;
      iP.needsUpdate = iH.needsUpdate = true;
    },
  };
}

const CRAWL = new THREE.Vector3(0, 5, 0);
// ---------- shared extras, each one draw call ----------
function makeMany(geo, mat, n, order = 0) {
  const o = new THREE.InstancedMesh(geo, mat, n);
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  o.count = 0;
  o.visible = false;
  o.renderOrder = order;
  G.scene.add(o);
  return o;
}
const put = (o, m) => {
  if (o.count < o.instanceMatrix.count) {
    o.setMatrixAt(o.count++, m);
  }
};
// jet flame: three cones in one, tip down, biggest first so the hot core shows through
export function flameGeometry() {
  const pos = [],
    col = [],
    ix = [],
    k = new THREE.Color();
  for (const [c, r, l] of [
    ['#ff6a1e', 0.2, 1.3],
    ['#ffb01f', 0.14, 0.95],
    ['#fff3b0', 0.075, 0.6],
  ] as [string, number, number][]) {
    const g = new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(Math.PI).translate(0, -l / 2, 0),
      o = pos.length / 3;
    pos.push(...g.attributes.position.array);
    k.set(c);
    for (let i = g.attributes.position.count; i--;) {
      col.push(k.r, k.g, k.b);
    }
    for (const i of g.index.array) {
      ix.push(i + o);
    }
    g.dispose();
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  fg.setIndex(ix);
  return fg;
}
function makeShared() {
  flames = makeMany(
    flameGeometry(),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, transparent: true }),
    48,
    3,
  );

  const shell = (geo, c, lo, hi, shine) =>
    makeMany(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new THREE.Color(c).convertLinearToSRGB() } },
        vertexShader: `varying vec3 N, P;
      void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; P = m.xyz; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `uniform vec3 c; varying vec3 N, P;
      void main() {
        vec3 n = normalize(N), v = normalize(-P);
        float e = smoothstep(.66, .7, 1. - abs(dot(n, v))), g = step(${shine}, dot(n, normalize(v + normalize(vec3(-.5, .9, .4)))));
        gl_FragColor = vec4(mix(c, vec3(1.), max(e * .55, g)), mix(${lo}, ${hi}, e) + g * .5);
      }`,
      }),
      16,
      6,
    );
  rings = makeMany(
    new THREE.RingGeometry(0.82, 1.02, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }),
    16,
    2,
  );
  for (let i = 0; i < 16; i++) {
    rings.setColorAt(i, TEAM[0]);
  }
  ices = shell(new THREE.BoxGeometry(1.9, 3.1, 1.9).translate(0, 1.5, 0), '#8fe6ff', '.42', '.75', '.985');
  bubbles = shell(new THREE.SphereGeometry(1.95, 28, 20), '#a8ecff', '.16', '.6', '.975');

  const bits: [THREE.BufferGeometry, string, number, number, number][] = [
    [new THREE.CylinderGeometry(0.62, 0.56, 0.3, 18), PAL.yel, 0, 0.15, 0],
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      x = Math.cos(a) * 0.5,
      z = Math.sin(a) * 0.5;
    bits.push([new THREE.ConeGeometry(0.17, 0.55, 8), PAL.yel, x, 0.5, z]);
    bits.push(
      [new THREE.SphereGeometry(0.09, 8, 6), PAL.pink, x, 0.8, z],
      [new THREE.SphereGeometry(0.075, 8, 6), PAL.pink, x * 1.16, 0.15, z * 1.16],
    );
  }
  const cg = paint(bits);
  crown = new THREE.Mesh(cg.geo, toon());
  crown.add(new THREE.Mesh(cg.ink, G.assets.INK));
  crown.visible = false;
  G.scene.add(crown);
}

// ---------- events ----------
function flash(id, k = 1) {
  const m = M.get(id);
  if (m) {
    m.fl = Math.max(m.fl, k);
  }
}
function onHurt(d) {
  const p = G.players.get(d.id),
    m = M.get(d.id);
  if (!m || !p) {
    return;
  }
  m.fl = 1;
  const by = G.players.get(d.by);
  const x = by && by !== p ? p.p.x - by.p.x : 0,
    z = by && by !== p ? p.p.z - by.p.z : 0;
  const l = Math.hypot(x, z) || 1;
  m.anim.hit(x / l, z / l, clamp((d.dmg || 0) / 26, 0.3, 1.6), d.head);
}
// somebody starts to reload, or to draw a bow, a sling or the like
function onAct(d) {
  const p = G.players.get(d.id),
    m = M.get(d.id);
  if (!p || !m || !p.alive || p.w !== d.w) {
    return;
  }
  const draw = d.k === 'pull',
    full = G.weapons?.defs?.[d.w]?.charge?.full;
  if (draw && full) {
    m.pull = { w: d.w, at: G.time, len: d.t, full };
  } else if (!draw && !G.mine(p) && d.t > 0) {
    m.reload = { w: d.w, at: G.time, len: d.t };
  }
  // my own I have heard already
  if (draw ? !G.mine(p) : d.id !== G.me) {
    play(draw ? d.w + '_charge' : 'reload', { p: m.vis, vol: draw ? 0.8 : 0.45, w: d.w });
  }
}
function onDie(d) {
  const p = G.players.get(d.id);
  if (!p) {
    return;
  }
  const m = get(p);
  if (m.dying) {
    return;
  }
  m.dying = 0.0001;
  m.was.ice = m.was.bubble = false;
  m.popped = m.paid = false;
  m.by = d.by;
  m.head = d.head;
  if (d.dir) {
    m.dir.fromArray(d.dir).clampLength(0, 1);
  } else {
    m.dir.set(0, 0, 0);
  }
  m.force = clamp((d.f || 0) / 14, 0.3, 1.6);
  if (d.p) {
    m.at.fromArray(d.p);
  } else {
    m.at.copy(p.p);
  }
  m.g.position.copy(m.at);
  m.g.rotation.y = p.yaw + Math.PI;
  m.g.rotation.z = m.lean = 0;
  m.g.visible = true;
  // the skin of the gun that did it may have a way of its own. Everybody works it out from the killer's look
  const by = d.by !== d.id && Object.hasOwn(WEAPONS, d.w) && G.players.get(d.by),
    skin = by ? skinOf(by.look, d.w) : 0;
  m.end = skin
    ? Ends.play(m, skin, {
        p: m.at,
        yaw: p.yaw,
        sc: p.scale || 1,
        top: topOf(p),
        dir: m.dir,
        force: m.force,
        colour: colourOf(p),
      })
    : null;
  if (!m.end) {
    m.anim.die();
    play('swell', { p: m.at });
  }
  play('yell', { p: m.at });
  if (d.by === G.me || d.id === G.me) {
    G.hitstop?.(0.075);
  }
}
// what it is worth flies to whoever did it
function pay(m, p) {
  if (m.paid) {
    return;
  }
  m.paid = true;
  A.copy(m.at).y += 1.3 * (p.scale || 1);
  if (m.by && m.by !== m.id && G.players.has(m.by)) {
    G.fx?.banana?.(A, 5 + (m.head ? 3 : 0), m.by);
  }
}
function endShow(m) {
  if (!m.end) {
    return;
  }
  m.end.stop();
  m.end = null;
  m.popped = true;
  m.g.visible = false;
}
function burst(m, p) {
  m.popped = true;
  m.g.visible = false;
  A.copy(m.at).y += 1.3 * (p.scale || 1);
  G.fx?.monkepop?.(A, colourOf(p), m.dir, G.players.get(m.by)?.multi || 1);
  play('pop', { p: A });
  pay(m, p);
  if (m.hat) {
    hatOff(m);
  }
}
// the hat flies off and bounces about until its monke is back
function hatOff(m) {
  const h = m.hat;
  if (h.parent === m.hatG) {
    return;
  }
  m.g.updateWorldMatrix(true, true);
  const g = h.geometry || h.children[0]?.geometry;
  if (g) {
    if (!g.boundingSphere) {
      g.computeBoundingSphere();
    }
    A.copy(g.boundingSphere.center);
  } else {
    A.set(0, 0.6, 0);
  }
  m.hatG.position.copy(A).applyMatrix4(h.matrixWorld);
  m.hatG.quaternion.identity();
  m.hatG.rotation.set(0, m.g.rotation.y, 0);
  m.hatS = Math.min(2.4, m.g.scale.x);
  m.hatG.scale.setScalar(m.hatS);
  h.position.copy(A).negate();
  h.quaternion.identity();
  h.scale.setScalar(1);
  m.hatG.add(h);
  G.scene.add(m.hatG);
  m.hatT = 0;
  m.hatV.set(rr(-3, 3) + m.dir.x * 4, rr(11, 15), rr(-3, 3) + m.dir.z * 4);
  m.hatW.set(rr(-9, 9), rr(-5, 5), rr(-9, 9));
}
function hatBack(m) {
  m.hatT = 9;
  if (!m.hat || m.hat.parent !== m.hatG) {
    return;
  }
  const o = m.hatHome;
  o.up.add(m.hat);
  m.hat.position.copy(o.p);
  m.hat.quaternion.copy(o.q);
  m.hat.scale.copy(o.s);
  G.scene.remove(m.hatG);
}
function tickHat(m, dt) {
  if (m.hatT > 3.2) {
    return;
  }
  if ((m.hatT += dt) > 3.2) {
    G.scene.remove(m.hatG);
    return;
  }
  const p = m.hatG.position,
    v = m.hatV,
    fl = (G.world?.ground?.(p.x, p.z, p.y + 0.3) ?? 0) + 0.35;
  v.y -= 22 * dt;
  p.addScaledVector(v, dt);
  if (p.y < fl && v.y < 0) {
    p.y = fl;
    v.y *= -0.5;
    v.x *= 0.6;
    v.z *= 0.6;
    m.hatW.multiplyScalar(0.5);
    if (v.y > 1.5) {
      play('tap', { p });
    }
  }
  m.hatG.rotation.x += m.hatW.x * dt;
  m.hatG.rotation.z += m.hatW.z * dt;
  if (m.hatT > 2.8) {
    m.hatG.scale.setScalar(m.hatS * Math.max(0.01, (3.2 - m.hatT) / 0.4));
  }
}
function onSpawn(d) {
  const p = G.players.get(d.id);
  if (!p) {
    return;
  }
  const m = get(p);
  // came back before the pop or the show had its moment
  if (m.end) {
    m.end.puffs(m.end.c, 7, '#ffffff', '#d9def2');
    pay(m, p);
    endShow(m);
  } else if (m.dying && !m.popped) {
    burst(m, p);
  }
  hatBack(m);
  m.dying = 0;
  m.popped = false;
  m.fl = 0;
  m.lag = 1;
  m.fresh = true;
  m.buf.length = 0;
  m.off = null;
  m.anim.spawn();
}

// ---------- remote players ----------
const num = (x, d) => (Number.isFinite(x) ? x : d);
function snap(id, s) {
  const p = G.players.get(id);
  if (!p || G.mine(p) || !s) {
    return;
  }
  const m = get(p),
    b = m.buf,
    t0 = now(),
    t = num(s.t, t0),
    off = t0 - t;
  // the smallest delay seen is the real clock difference. It may creep up slowly if the route gets longer
  if (m.off == null || Math.abs(off - m.off) > 3) {
    b.length = 0;
    m.off = off;
  } else if (off < m.off) {
    m.off = off;
  } else {
    m.off += Math.min(0.002, (off - m.off) * 0.02);
  }
  const last = b[b.length - 1];
  if (last && t <= last.t) {
    return;
  }
  const P = Array.isArray(s.p) ? s.p : [],
    W = Array.isArray(s.v) ? s.v : [];
  const x = num(P[0], p.p.x),
    y = num(P[1], p.p.y),
    z = num(P[2], p.p.z);
  if (last && Math.hypot(x - last.x, y - last.y, z - last.z) > 9) {
    b.length = 0;
    m.fresh = true;
  }
  const o = b.length >= KEEP ? b.shift() : {};
  o.t = t;
  o.x = x;
  o.y = y;
  o.z = z;
  o.vx = num(W[0], 0);
  o.vy = num(W[1], 0);
  o.vz = num(W[2], 0);
  o.yaw = num(s.yaw, p.yaw);
  o.pitch = clamp(num(s.pitch, p.pitch), -1.57, 1.57);
  o.move = s.move;
  o.ground = s.ground;
  o.jet = s.jet;
  o.firing = s.firing;
  o.steer = s.steer;
  b.push(o);
}
const TAU = Math.PI * 2;
const turn = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
function follow(m, p) {
  const b = m.buf,
    t = now() - m.off - DELAY;
  while (b.length > 2 && b[1].t <= t) {
    b.shift();
  }
  const q = b[0],
    n = b[1] || q,
    late = t - n.t;
  let s = q;
  if (late > 0) {
    // nothing newer yet: keep gliding for a moment, then stop
    s = n;
    const k = Math.min(late, EXTRA);
    p.p.set(s.x + s.vx * k, s.y + s.vy * k, s.z + s.vz * k);
    if (late > 0.6) {
      p.v.set(0, 0, 0);
    } else {
      p.v.set(s.vx, s.vy, s.vz);
    }
    p.yaw = s.yaw;
    p.pitch = s.pitch;
  } else {
    const k = n === q ? 0 : clamp((t - q.t) / (n.t - q.t), 0, 1);
    p.p.set(q.x + (n.x - q.x) * k, q.y + (n.y - q.y) * k, q.z + (n.z - q.z) * k);
    p.v.set(q.vx + (n.vx - q.vx) * k, q.vy + (n.vy - q.vy) * k, q.vz + (n.vz - q.vz) * k);
    p.yaw = turn(q.yaw, n.yaw, k);
    p.pitch = q.pitch + (n.pitch - q.pitch) * k;
    if (k > 0.5) {
      s = n;
    }
  }
  if (s.move !== undefined) {
    p.move = s.move;
  }
  if (s.ground !== undefined) {
    p.ground = !!s.ground;
  }
  if (s.jet !== undefined) {
    p.jet = !!s.jet;
  }
  if (s.firing !== undefined) {
    p.firing = !!s.firing;
  }
  if (s.steer !== undefined) {
    p.steer = num(s.steer, 0);
  }
}

// what others hear of somebody moving. My own come from js/player.js
function heard(m, p, move, raw) {
  if (move == 'ride') {
    m.grounded = null;
    m.fall = 0;
    return;
  }
  const ground = move != 'jet' && !!p.ground;
  m.jetT = (m.jetT || 0) - raw;
  if ((move == 'jet' || move == 'slide') && m.jetT <= 0) {
    m.jetT = 0.16;
    play(move, { p: m.vis, vol: move == 'jet' ? 0.45 : 0.6 });
  }
  if (m.grounded === true && !ground && p.v.y > 3 && move != 'jet') {
    play('jump', { p: m.vis, vol: 0.5 });
  }
  if (m.grounded === false && ground && m.fall > 9 && move != 'slam') {
    play('land', { p: m.vis, vol: clamp(m.fall / 30, 0.2, 0.8) });
  }
  m.fall = ground ? 0 : Math.max(m.fall || 0, -p.v.y);
  m.grounded = ground;
}

// ---------- every frame ----------
const topOf = (p) => tallOf(p.look);
// how coarse: 0 close, 3 far away
const levelFor = (d, rank) => {
  if (d > 30) {
    return d > 50 ? 3 : 2;
  }
  return d > 16 || rank > 3 ? 1 : 0;
};
// detail by distance. rank 0 is the closest monke
function detail(m, rank) {
  const l = levelFor(m.d, rank),
    lod = l + (rank ? 10 : 0) + (m.near < 0.99 ? 20 : 0);
  if (lod == m.lod && m.lodGun == m.gun) {
    return;
  }
  m.lod = lod;
  m.lodGun = m.gun;
  for (const o of m.inks) {
    o.visible = l < 3 && m.near > 0.99;
  } // the outline cannot fade and would fill the view
  for (const o of m.gunInk) {
    o.visible = l < 1;
  }
  for (const o of m.gear) {
    o.visible = !rank && l < 1;
  }
}
function tint(m, c, k) {
  m.u.uF.value = k;
  if (k) {
    m.u.uC.value.copy(c);
  }
}
function ended(m, p, k, sc) {
  const a = on(p, k);
  if (m.was[k] && !a) {
    B.copy(m.vis).y += 1.4 * sc;
    if (k == 'ice') {
      G.fx?.ice?.(B);
    } else {
      G.fx?.bubblepop?.(B, 1.6 * sc);
    }
    play(k, { p: B, vol: 0.7 });
    m.anim.pop(8);
  }
  m.was[k] = a;
  return a;
}
function pop(m, p, dt, sc) {
  if (m.popped) {
    m.g.visible = false;
    return;
  }
  if (m.end) {
    return show(m, p, dt, sc);
  }
  m.dying += dt;
  const k = Math.min(1, m.dying / 0.1);
  m.at.y += dt * 3;
  m.at.addScaledVector(m.dir, dt * 9 * m.force);
  m.g.position.copy(m.at);
  m.vis.copy(m.at);
  m.near = m.u.uA.value = closeness(m, sc);
  m.g.scale.setScalar(sc);
  Object.assign(state, { v: p.v, move: 'air', gun: p.w, scale: sc, fx: null, play: null, fire: false });
  m.anim.update(dt, state);
  tint(m, WHITE, k * 0.75);
  if (k >= 1) {
    burst(m, p);
  }
}
function show(m, p, dt, sc) {
  // the last hit of a duel is in slow motion, but a show has to be over before everybody is back
  const e = dt && Math.max(dt, 0.6 * G.raw);
  m.dying += e;
  m.vis.copy(m.g.position);
  m.d = camP.distanceTo(m.vis);
  m.near = closeness(m, sc);
  tint(m, WHITE, Math.max(0, 0.8 - m.dying * 7));
  if (m.dying > 0.1) {
    pay(m, p);
  }
  if (!m.end.step(e, m.near)) {
    endShow(m);
  }
}
// the snapshot says how somebody moves. Without one it is read off jet and ground
const moveOf = (p, ride) => {
  if (ride) {
    return 'ride';
  }
  if (p.move && p.move != 'ride') {
    return p.move;
  }
  if (p.jet) {
    return 'jet';
  }
  return p.ground ? 'ground' : 'air';
};
// the state that takes over the pose, the strongest first
const fxOf = (p, ice, bub) => {
  if (ice) {
    return 'ice';
  }
  if (bub) {
    return 'bubble';
  }
  if (on(p, 'dance')) {
    return 'dance';
  }
  return p.stun > 0.3 ? 'stun' : null;
};
// how far a reload is, 0 to 1, or -1. Mine from the weapons, others from what their owner told
const reloadOf = (m, p) => {
  if (G.mine(p)) {
    return G.weapons?.reloading?.(p) ?? -1;
  }
  return m.reload ? clamp((G.time - m.reload.at) / m.reload.len, 0, 1) : -1;
};
function drawOne(m, p, dt, raw) {
  const ride = G.vehicles?.of?.(p.id) || null,
    me = p.id === G.me,
    sc = (p.scale || 1) * (G.mode == 'horror' ? p.loom || 1 : 1);
  if (m.dying) {
    return pop(m, p, dt, sc);
  }
  if (!p.alive) {
    m.g.visible = false;
    return;
  }
  // glide over small corrections when something else moves p
  if (m.fresh || G.mine(p) || m.buf.length || m.vis.distanceToSquared(p.p) > 30) {
    m.vis.copy(p.p);
  } else {
    m.vis.lerp(p.p, 1 - Math.exp(-raw * 22));
  }
  // a ledge lifts the body at once, the picture follows smoothly
  const rise = p.p.y - m.lastY;
  if (m.fresh || !p.ground || ride) {
    m.step *= Math.exp(-raw * 30);
  } else if (Math.abs(rise) < 1.6) {
    m.step -= rise - clamp(rise, -raw * 13, raw * 13);
  }
  m.lastY = p.p.y;
  m.step = clamp(m.step * Math.exp(-raw * 14), -1.3, 1.3);
  m.vis.y += m.step;
  m.fresh = false;
  m.g.visible = (!me || !!ride || !!p.third) && !ride?.hideRider && !G.horror?.in?.(p.id);
  m.d = camP.distanceTo(m.vis);
  // ice and bubbles burst when they end
  const ice = ended(m, p, 'ice', sc),
    bub = ended(m, p, 'bubble', sc),
    burn = on(p, 'burn');
  if (!m.g.visible) {
    return;
  }
  m.g.position.copy(m.vis);
  const yaw = Number.isFinite(ride?.seatYaw) ? ride.seatYaw : p.yaw;
  m.g.rotation.y = yaw + Math.PI;
  // down in Zombies: flat on the back, until somebody lifts them
  const flat = G.mode == 'zombie' && G.zombies.isDown(p);
  if (G.mode == 'zombie') {
    m.g.rotation.order = 'YXZ';
    m.g.rotation.x = flat ? -Math.PI / 2 : 0;
    if (flat) {
      m.g.position.y += 0.45 * sc;
    }
  }
  // falling up (guns/h.js): head over heels around the same middle
  m.flip = (m.flip || 0) + ((on(p, 'lift') ? 1 : 0) - (m.flip || 0)) * Math.min(1, dt * 9);
  if (m.flip > 0.005) {
    m.g.rotation.order = 'YXZ';
    m.g.rotation.x = Math.PI * m.flip;
    m.g.position.y += 1.45 * sc * (1 - Math.cos(Math.PI * m.flip));
    m.flipped = true;
  } else if (m.flipped) {
    m.flipped = false;
    m.g.rotation.x = 0;
  }
  m.g.scale.setScalar(sc);
  if (G.mode == 'horror' && p.thin) {
    m.g.scale.set(sc * p.thin, sc * p.tall, sc * p.thin);
  } // monsters are pulled long or wide
  m.near = Math.min(me && !ride ? 1 : closeness(m, sc), G.powers?.haze(p) ?? 1);
  m.u.uA.value = m.near;
  if (m.near <= 0) {
    m.g.visible = false;
  }
  // just arriving: out of the crate, down from the parachute
  const come = G.extras?.off(p.id);
  if (come) {
    const s = Math.sin(m.g.rotation.y),
      c = Math.cos(m.g.rotation.y);
    m.g.position.x += (come.x * c + come.z * s) * sc;
    m.g.position.y += come.y * sc;
    m.g.position.z += (come.z * c - come.x * s) * sc;
    m.g.rotation.y += come.turn;
    if (come.hide) {
      m.g.visible = false;
    }
    // some are pulled long and thin, or tip over
    m.g.scale.x *= come.thin;
    m.g.scale.z *= come.thin;
    m.g.scale.y *= come.tall;
  }
  if (come?.lean) {
    m.g.rotation.order = 'YXZ';
    m.g.rotation.x = come.lean;
    m.leaned = true;
  } else if (m.leaned) {
    m.leaned = false;
    m.g.rotation.x = 0;
  }
  B.copy(m.vis).y += 1.5 * sc;
  const ahead = C.subVectors(B, camP).dot(camF);
  m.seen = m.d < 9 || ahead > m.d * 0.4;
  m.shot -= dt;
  m.fl = Math.max(0, m.fl - raw * 9);
  let move = moveOf(p, ride);
  if (!me && dt) {
    heard(m, p, move, raw);
  }
  // js/player.js calls a run along a wall 'climb' too. Only a run is this fast: legs going, gun up, leaning off the wall
  let lean = 0;
  if (move == 'climb' && Math.hypot(p.v.x, p.v.z) > 6.8) {
    move = 'ground';
    const wall = (s) => G.world?.solid?.(p.p.x + Math.cos(yaw) * s, p.p.y + 1.2 * sc, p.p.z - Math.sin(yaw) * s);
    if (m.seen) {
      if (wall(1)) {
        lean = -0.32;
      } else if (wall(-1)) {
        lean = 0.32;
      }
    }
  }
  m.lean = (m.lean || 0) + (lean - (m.lean || 0)) * Math.min(1, raw * 12);
  m.g.rotation.z = m.lean;
  // the arm that grabs walls. Bots and remote players bring p.grab too
  if (p.grab && !m.grab && move == 'air' && m.seen && !me) {
    m.g.updateWorldMatrix(true, true);
    m.anim.fling(A.copy(p.grab));
  }
  m.grab = !!p.grab;
  if (m.seen) {
    animate(m, p, { ride, yaw, move, sc, ice, bub, come, flat, dt });
  }
  effects(m, p, { move, sc, ice, bub, burn, dt });
}
// runs only while the monke can be seen: the pose, the gun and its moving parts, footsteps
function animate(m, p, { ride, yaw, move, sc, ice, bub, come, flat, dt }) {
  const me = p.id === G.me;
  state.v = p.v;
  state.yaw = yaw;
  state.pitch = p.pitch;
  state.move = move;
  state.scale = sc;
  state.gun = ride ? null : p.w;
  state.fire = !!p.firing || m.shot > 0;
  state.steer = ride ? (ride.steer ?? p.steer ?? 0) : 0;
  state.fx = fxOf(p, ice, bub);
  state.play = null;
  state.dance = null;
  state.beat = G.audio?.beat;
  if (G.phase == 'results') {
    // three on the podium are happy, the rest are not
    const at = G.rules?.results?.ranks?.findIndex((r) => r.id == p.id) ?? -1;
    state.fx = null;
    if (move == 'ground' && Math.hypot(p.v.x, p.v.z) < 2) {
      state.play = at >= 0 && at < 3 ? 'victory' : 'sad';
    }
    // the winner does the dance they brought
    if (at == 0 && state.play == 'victory' && (state.dance = danceKey(p.look.dance))) {
      state.play = 'dance';
    }
  }
  // crawling: he climbs along the air
  if (come?.crawl) {
    state.move = 'climb';
    state.v = CRAWL;
    state.gun = null;
    state.pitch = come.look;
  }
  // some arrive down on one knee
  if (come?.kneel) {
    state.play = 'dance';
    state.dance = 'kneel';
    state.fx = null;
    state.gun = null;
  }
  m.anim.hold.visible = m.anim.hold2.visible = !ride && !flat && m.near > 0.5;
  m.body.still = m.d > (G.low ? 14 : 45);
  m.anim.update(dt, state);
  // what the owner of somebody else told (see onAct). My own reloads I know for myself
  const R = m.reload,
    D = m.pull;
  if (R && (R.w !== p.w || G.time > R.at + R.len)) {
    m.reload = null;
  }
  if (D && (D.w !== p.w || !p.alive || G.time > D.at + D.len + 0.3)) {
    m.pull = null;
  }
  const rel = reloadOf(m, p);
  if (rel >= 0 && !m.rel) {
    m.anim.reload((G.mine(p) ? G.weapons.defs[p.w]?.rel || 1 : m.reload.len) * (1 - rel));
  }
  m.rel = rel >= 0;
  const charge = m.pull ? clamp((G.time - m.pull.at) / m.pull.full, 0, 1) : 0;
  if (m.gun && m.d < 40) {
    if (m.gun.spin) {
      m.spin += ((state.fire ? 34 : 0) - m.spin) * Math.min(1, dt * 7);
      m.gun.spin.rotation.z += m.spin * dt;
    }
    const mv = m.gun.moving.length && MORE[p.w]?.move;
    if (mv) {
      motion.t = G.time;
      motion.dt = dt;
      motion.fire = state.fire;
      motion.k = rel;
      motion.first = false;
      motion.charge = charge;
      m.hot[0] += dt;
      m.hot[1] += dt;
      motion.act = m.hot[0];
      mv(m.gun.parts, motion);
      if (m.gun.second) {
        motion.act = m.hot[1];
        mv(m.gun.second.parts, motion);
      }
    }
    if (m.gun.live) {
      feed(m.gun, p, rel, state.fire);
    }
    if (m.gear[0]?.visible) {
      m.gun.animate?.(G.time);
    }
  }
  if (m.anim.step && dt && sc > 1.5) {
    play('land', { p: m.vis, vol: me ? 0.5 : 0.8, own: me });
    G.fx?.shake?.(0.22 * clamp(1 - m.d / 30, 0, 1));
  } else if (m.anim.step && dt && !me && m.d < 24 && m.anim.spd > 5) {
    play('step', { p: m.vis, vol: 0.35 });
  }
}
// everything around a body that is drawn: flash and tint, jet flames, team ring, ice and bubble shells, trails
function effects(m, p, { move, sc, ice, bub, burn, dt }) {
  if (m.fl > 0.02) {
    tint(m, WHITE, m.fl * 0.85);
  } else if (ice) {
    tint(m, ICE, 0.45);
  } else if (burn) {
    tint(m, HOT, 0.3 + 0.2 * Math.sin(G.time * 31));
  } else if (p.safe > G.time) {
    tint(m, WHITE, 0.25 + 0.2 * Math.sin(G.time * 22));
  } else {
    tint(m, WHITE, 0);
  }

  if (move == 'jet' && m.seen && m.near > 0.5) {
    const ch = m.body.bones.chest,
      r = m.body.rest.chest;
    ch.updateWorldMatrix(true, false);
    ch.getWorldQuaternion(Q);
    for (let i = -1; i < 2; i += 2) {
      // flames hang from the two nozzles on the back
      A.set(i * 0.28, 0.64 - r.y, -0.62 - r.z).applyMatrix4(ch.matrixWorld);
      put(flames, X.compose(A, Q, C.set(sc, sc * rr(0.7, 1.3), sc)));
    }
    G.fx?.trail?.('jet', A);
  }
  const side = G.variants.sides ? G.variants.team(p) : -1;
  if (side >= 0 && p.alive) {
    A.copy(m.vis).y += 0.06;
    put(rings, X.compose(A, Q.identity(), C.setScalar(sc)));
    rings.setColorAt(rings.count - 1, TEAM[side]);
    rings.instanceColor.needsUpdate = true;
  }
  if (ice && m.near > 0) {
    put(ices, X.compose(m.vis, Q.setFromEuler(E.set(0, p.yaw, 0)), C.setScalar(sc)));
  }
  if (bub) {
    const w = Math.sin(G.time * 6) * 0.04;
    put(bubbles, X.compose(B, Q.identity(), C.set(sc * (1 + w), sc * (1 - w), sc * (1 + w))));
  }
  if (!dt) {
    return;
  }
  if (burn) {
    A.copy(m.vis).y += rr(0.4, 2.4) * sc;
    G.fx?.trail?.('flame', A);
  }
  if (move == 'slide') {
    G.fx?.trail?.('slide', m.vis, p.v);
  }
  if (p.golden) {
    A.copy(m.vis).y += 3.4 * sc;
    G.fx?.trail?.('golden', A);
  }
}
function drawTag(m, p) {
  const title = titleOf(p.look.title);
  if (m.name !== p.name || m.title !== title) {
    m.name = p.name;
    m.title = title;
    m.slot = tags.take(p.name, title, m.slot);
  }
  const hp = clamp(p.hp / (p.maxHp || 100), 0, 1);
  m.lag = hp > m.lag ? hp : m.lag + (hp - m.lag) * Math.min(1, G.raw * 4);
  m.see +=
    ((m.clear && m.d < (G.horror?.on ? G.horror.tag(p) : 42) && !G.powers?.hidden(p) ? 1 : 0) - m.see) *
    Math.min(1, G.raw * 9);
  if (p.id === G.me || !m.g.visible || m.dying || m.slot < 0 || m.see < 0.03 || G.photo?.on || G.screen == 'results') {
    return;
  }
  const y = topOf(p) * (p.scale || 1) + 0.25 + (p.crown ? 1.15 : 0) + (p.golden ? 1 : 0);
  tags.put(
    m.vis.x,
    m.vis.y + y,
    m.vis.z,
    m.slot,
    hp,
    m.lag,
    m.see,
    G.variants.sides && G.variants.team(p) >= 0 ? STYLES.length + G.variants.team(p) : styleOf(p.look.tag),
  );
}

// with a dance of your own, every other press of the emote key is that one
const emoteFor = (dance, n) => {
  if (!dance) {
    return EMOTES[n % EMOTES.length];
  }
  return n & 1 ? EMOTES[(n >> 1) % EMOTES.length] : dance;
};

export function init(g) {
  G = g;
  setGrips(G.assets.grips);
  makeShared();
  startTags();
  Ends.init(G, {
    paint,
    fadeable,
    ice: { geo: ices.geometry, mat: ices.material },
    bubble: { geo: bubbles.geometry, mat: bubbles.material },
  });
  G.monkes = {
    fadeable,
    endShows: () => {
      for (const m of M.values()) {
        endShow(m);
      }
    },
    snap,
    flash,
    get: (id) => M.get(id) || null,
    pose: (id, n) => M.get(id)?.anim.emote(n),
    emotes: EMOTES,
    colourOf,
    top: topOf,
    count: () => M.size,
  };
  G.on('hurt', onHurt);
  G.on('die', onDie);
  G.on('spawn', onSpawn);
  G.on('gone', (d) => drop(d.id));
  G.on('shot', (d) => {
    const m = M.get(d.id);
    if (!m) {
      return;
    }
    if (typeof d.x === 'string') {
      return;
    } // popping something in the air
    m.shot = 0.22;
    m.pull = null;
    const side = G.players.get(d.id)?.side | 0;
    m.hot[side] = 0;
    m.anim.recoil(side);
    if (d.w == 'jam' || d.w == 'disco' || d.w == 'boomerang' || MORE[d.w]?.hold.toss) {
      m.anim.toss();
    }
  });
  G.on('emote', (d) => M.get(d.id)?.anim.emote(d.k));
  G.on('act', onAct);
}

export function reset() {
  for (const id of [...M.keys()]) {
    drop(id);
  }
  crown.visible = false;
  for (const o of [rings, flames, ices, bubbles]) {
    o.count = 0;
    o.visible = false;
  }
  tags.begin();
  tags.end();
  Ends.begin();
  Ends.end();
  losI = 0;
  warm = 4;
  emoteT = 0;
}

const byD = (a, b) => a.d - b.d;
function hideAll() {
  for (const m of M.values()) {
    m.g.visible = false;
    if (m.hatT <= 3.2) {
      m.hatT = 9;
      G.scene.remove(m.hatG);
    }
  }
  crown.visible = false;
  for (const o of [flames, ices, bubbles]) {
    o.count = 0;
    o.visible = false;
  }
  tags.begin();
  tags.end();
}
export function update(g, dt) {
  if (G.mode == 'menu') {
    return;
  }
  if (G.replay?.on) {
    return hideAll();
  } // the play of the match draws its own
  const raw = G.raw || 0,
    self = G.self();
  if (G.input?.emoteHit && self?.alive && G.canPlay() && G.time > emoteT && !G.vehicles?.of?.(G.me)) {
    emoteT = G.time + 1.2;
    // with a dance of your own, every other press is that one
    const dance = danceKey(self.look.dance),
      n = emoteI++;
    G.send('emote', {
      id: G.me,
      k: emoteFor(dance, n),
    });
  }
  G.cam.updateMatrixWorld();
  camP.setFromMatrixPosition(G.cam.matrixWorld);
  G.cam.getWorldDirection(camF);
  rings.count = flames.count = ices.count = bubbles.count = near.length = 0;
  tags.begin();
  Ends.begin();
  let king = null,
    kp = null;
  for (const p of G.players.values()) {
    const m = get(p);
    if (m.buf.length && p.alive && !G.mine(p)) {
      follow(m, p);
    }
    drawOne(m, p, dt, raw);
    tickHat(m, dt);
    drawTag(m, p);
    if (!m.g.visible) {
      continue;
    }
    near.push(m);
    if (p.crown && !m.dying) {
      king = m;
      kp = p;
    }
  }
  near.sort(byD);
  for (let i = 0; i < near.length; i++) {
    detail(near[i], i);
  }
  // one line of sight check a frame is enough for name tags
  if (near.length) {
    const m = near[losI++ % near.length];
    B.copy(m.vis).y += 2.2 * m.g.scale.x;
    const d = C.subVectors(B, camP).length();
    m.clear = d < 42 && !(G.world?.ray && d > 0.8 && G.world.ray(camP, C.multiplyScalar(1 / d), d - 0.6));
  }
  crown.visible = !!king;
  if (king) {
    const s = king.g.scale.x;
    crown.position.copy(king.vis).y += topOf(kp) * s + 0.12 + Math.sin(G.time * 3) * 0.06 + (kp.golden ? 1.1 : 0);
    crown.rotation.y = G.time * 1.6;
    crown.scale.setScalar(Math.min(1.6, s));
  }
  // right after a reset draw one invisible speck of each, so nothing has to compile in the middle of a fight
  if (warm > 0) {
    warm--;
    X.makeScale(0, 0, 0);
    for (const o of [flames, ices, bubbles]) {
      put(o, X);
    }
  }
  for (const o of [rings, flames, ices, bubbles]) {
    o.visible = o.count > 0;
    if (o.count) {
      o.instanceMatrix.needsUpdate = true;
    }
  }
  tags.end();
  Ends.end();
}
