// The monster up close, in a scene of its own drawn over the picture of the game: the fright when it gets you, and its head
// floating over the name when a round begins. Each of the four comes at you its own way. Its lights are its own, so the night of the map does not matter
//
// Called by hud.ts (init, show) and events (play, through hud.fright). draw() runs after the game picture is drawn.
// Careful: own scene and camera, so what is set here never shows in the map. stop() when the match ends.
import * as THREE from 'three';
import { clamp, rng } from '../core.ts';
import { TORCH } from '../toon.ts';
import { less } from '../comfort.ts';
import { PARTS, HEADS, makeHead } from './beast.ts';

const DUR = 1.25,
  SIDE = 1.6,
  FAR = 5,
  DROPS = 14; // seconds, and the smaller half of the screen at depth 0, seen from FAR
// the setting and the system (comfort.ts)
const calm = less;
const M = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  Z = new THREE.Vector3(0, 0, 1),
  S = new THREE.Vector3(),
  D = new THREE.Vector3(),
  Q = new THREE.Quaternion();
const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const span = (t, a, b) => ease((t - a) / (b - a));
const back = (x) => {
  x = clamp(x, 0, 1) - 1;
  return 1 + 2.7 * x * x * x + 1.7 * x * x;
}; // runs past and settles
const mix = THREE.MathUtils.lerp;

// one built head for each kind
const heads = {};
let G,
  scene,
  cam,
  rig,
  head,
  halos,
  kind = 'saw',
  shade,
  black,
  shine,
  spit,
  drops;
let time = DUR,
  reveal = false,
  mine = false,
  since = 0,
  warm = false,
  box = null;

// a flat shape over the whole screen: colour and cover, in the middle and at the edge. behind: drawn before the head, which is
// not see-through, so this must not count as see-through either
function veil(order, behind?) {
  const u = { c: { value: new THREE.Color() }, e: { value: new THREE.Color() }, a: { value: new THREE.Vector2(1, 1) } };
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: !behind,
      blending: THREE.CustomBlending,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform vec3 c,e;uniform vec2 a;varying vec2 v;void main(){float d=smoothstep(0.,1.15,length(v));gl_FragColor=vec4(mix(c,e,d),mix(a.x,a.y,d));}',
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = order;
  // the numbers are the ones on the screen, as in a style sheet
  const sheet = o as typeof o & { set?: (c: string, e: string, a: number, b: number) => void };
  sheet.set = (c, e, a, b) => {
    u.c.value.setStyle(c, THREE.LinearSRGBColorSpace);
    u.e.value.setStyle(e, THREE.LinearSRGBColorSpace);
    u.a.value.set(a, b);
  };
  scene.add(o);
  return o;
}

// Once: builds its own scene.
export function init(g) {
  G = g;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(40, 1, 0.05, 40);
  cam.position.z = FAR;
  const sun = (c, k, x, y, z) => {
    const l = new THREE.DirectionalLight(c, k);
    l.position.set(x, y, z);
    scene.add(l);
  };
  sun('#ffb27a', 2.6, -0.3, -1, 1.1);
  for (const s of [-1, 1]) {
    sun('#5f8cc0', 2.2, s * 1.2, 0.6, -0.7);
  }
  scene.add(new THREE.HemisphereLight('#a8b09a', '#5a3018', 0.55));
  shade = veil(-1, true);
  black = veil(10);
  black.set('#000', '#000', 0, 0);

  rig = new THREE.Group();
  for (const k in HEADS) {
    const h = (heads[k] = makeHead(k, 0.016));
    h.position.set(0, -2.16, -0.1);
    h.visible = k == kind;
    rig.add(h);
  }
  head = heads[kind];
  // the light round the eyes
  shine = new THREE.ShaderMaterial({
    uniforms: { k: { value: 1 }, c: { value: new THREE.Color() } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform float k;uniform vec3 c;varying vec2 v;void main(){float d=max(0.,1.-length(v)*2.);gl_FragColor=vec4(c,d*d*k);}',
  });
  const halo = new THREE.PlaneGeometry(0.75, 0.5);
  halos = [0, 1].map(() => {
    const o = new THREE.Mesh(halo, shine);
    o.renderOrder = 2;
    rig.add(o);
    return o;
  });
  wear(kind);
  scene.add(rig);

  spit = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.011, 6, 5),
    new THREE.MeshBasicMaterial({ color: '#e6d6ee', transparent: true, opacity: 0.7 }),
    DROPS,
  );
  spit.frustumCulled = false;
  spit.count = 0;
  const r = rng(9);
  drops = Array.from({ length: DROPS }, (_, i) => ({
    at: 0.36 + i * 0.03,
    x: (r() - 0.5) * 0.9,
    y: (r() - 0.6) * 0.7,
    v: 5 + r() * 4,
    s: 0.6 + r(),
  }));
  scene.add(spit);
}

// which of them it is
function wear(k) {
  kind = k;
  for (const n in heads) {
    heads[n].visible = n == k;
  }
  head = heads[k];
  head.eyeAt.forEach((e, i) => halos[i].position.set(e.x, e.y - 2.16, e.z - 0.1));
  // red on nothing, and small: the other shine is the size of a lamp
  shine.uniforms.c.value.setStyle(head.glow, THREE.LinearSRGBColorSpace);
  for (const o of halos) {
    o.scale.setScalar({ stalk: 0.45, howl: 0.7 }[k] || 1);
  }
}
// It got me: the face comes at the screen.
export function play() {
  time = 0;
}
// Cut the fright short (reset).
export function stop() {
  time = DUR;
  reveal = false;
}
// Is the fright still showing.
export const busy = () => time < DUR;
// The head over the name when a round begins.
export function show(on, own?) {
  if (on && !reveal) {
    since = 0;
    box = null;
  }
  reveal = on;
  mine = !!own;
}

// the head stands at height y, as big as s, as near as z
function place(y, s, z, ry = 0, rz = 0, rx = 0) {
  rig.position.set(0, y, z);
  rig.scale.setScalar(s);
  rig.rotation.set(rx, ry, rz);
}
function skin(on) {
  head.skin.visible = head.jaw.visible = on;
}

// it gets you: eyes in the dark, the head bursts out, screams, and its jaws shut over the camera
function fright(t) {
  shade.visible = t < 1.05;
  rig.visible = t < 1.05 && G.assets.has(PARTS[0]);
  shade.set('#240409', '#050002', 1, 1);
  black.set('#000', '#000', 1, 1);
  const dark = t < 1.05 ? span(t, calm.matches ? 0.85 : 0.98, 1.05) : 1 - span(t, 1.05, DUR);
  black.material.uniforms.a.value.setScalar(dark);
  black.visible = dark > 0;
  spit.count = 0;
  if (t < 0.14) {
    // only the eyes, drawing back a little before it comes
    skin(false);
    head.blink(1 - t / 0.08);
    shine.uniforms.k.value = 0.9 * span(t, 0, 0.1);
    return place(-0.12, calm.matches ? 1 : 0.9 - 0.2 * span(t, 0.06, 0.14), 0);
  }
  skin(true);
  head.blink(0);
  shine.uniforms.k.value = 0.45;
  if (calm.matches) {
    head.open(0.5);
    return place(0, 1 + 0.25 * span(t, 0.14, 0.9), 0);
  }
  if (t < 0.85) {
    const u = (t - 0.14) / 0.21,
      b = back(u),
      q = span(t, 0.35, 0.85),
      k = span(t, 0.3, 0.42);
    if (kind == 'stalk') {
      // it does not jump: it leans in, slowly, and its head goes over and over to one side
      const o = span(t, 0.14, 0.8);
      head.open(0.12 + 0.8 * span(t, 0.55, 0.82));
      place(
        mix(-0.12, 0.42, o),
        mix(0.7, 1.3, o * o),
        mix(0, 0.45, o),
        Math.sin(t * 2) * 0.08,
        1.25 * span(t, 0.2, 0.68) + Math.sin(t * 60) * 0.02 * k,
        0,
      );
    } else if (kind == 'howl') {
      // from below, and the mouth never stops growing
      head.open(0.55 + 0.45 * b + Math.sin(t * 95) * 0.09);
      place(
        mix(-0.75, 0.55, ease(u)) + Math.sin(t * 71) * 0.025,
        mix(0.8, 1.12, b) + 0.22 * q,
        mix(0, 0.35, ease(u)),
        Math.sin(t * 47) * 0.06 * k,
        Math.sin(t * 39) * 0.07 * k,
        mix(-0.5, 0.05, ease(u)),
      );
    } else if (kind == 'puppet') {
      // in jerks, like something pulled by strings
      const f = Math.floor(t * 13),
        j = (n) => Math.sin(f * n * 7.31);
      head.open(f % 2 ? 0.9 : 0.1);
      place(
        mix(-0.12, 0.46, ease(u)) + j(1) * 0.09,
        mix(0.75, 1.12, Math.min(1, b)) + 0.14 * q,
        mix(0, 0.25, ease(u)),
        t < 0.3 ? (1 - ease((t - 0.14) / 0.16)) * 6.283 : j(2) * 0.35,
        j(3) * 0.5 * k,
        j(5) * 0.15,
      );
    } else {
      head.open(0.95 * back(u * 1.15) + Math.sin(t * 75) * 0.07 * k);
      place(
        mix(-0.12, 0.5, ease(u)),
        mix(0.7, 1.08, b) + 0.1 * q,
        mix(0, 0.2, ease(u)) + 0.25 * q,
        Math.sin(t * 27) * 0.15 * k,
        Math.sin(t * 19) * 0.06 * k,
        Math.sin(t * 33) * 0.03 * k,
      );
    }
  } else {
    // into the mouth, which then shuts: upper teeth from the top, lower from the bottom
    const go = span(t, 0.85, 0.94),
      shut = clamp((t - 0.93) / 0.08, 0, 1) ** 2,
      s = mix(1.18, 2.4, go);
    head.open(1 - shut);
    place(mix(0.5, mix(0.62, 0.38, shut) * s, go), s, mix(0.45, -0.36, go));
  }
  // drops fly out of the mouth at the camera
  const y = rig.position.y - 0.36 * rig.scale.x,
    z = rig.position.z + 0.95 * rig.scale.x;
  for (const d of drops) {
    const a = t - d.at,
      n = z + a * d.v;
    if (!rig.visible || a < 0 || n > FAR - 0.4 || t > 0.98) {
      continue;
    }
    D.set(d.x, d.y, 1).normalize();
    P.set(d.x * a * d.v * 0.8, y + d.y * a * d.v * 0.8, n);
    spit.setMatrixAt(spit.count++, M.compose(P, Q.setFromUnitVectors(Z, D), S.set(d.s, d.s, d.s * 4)));
  }
  spit.instanceMatrix.needsUpdate = true;
}

// the room the text of the cover leaves free, in pixels. Measured once
function room() {
  const q = (s) => document.querySelector(s)?.getBoundingClientRect(),
    top = q('#hud .h-hunt')?.bottom || 0,
    end = q('#hud .h-cover .hn')?.top || G.H * 0.57;
  return { w: G.W, h: G.H, top: top + 8, size: Math.max(40, end - top - 16) };
}
function float(raw) {
  const t = (since += raw),
    still = calm.matches;
  if (box?.w != G.W || box.h != G.H) {
    box = room();
  }
  shade.visible = true;
  black.visible = false;
  spit.count = 0;
  // who runs has things to do: after a moment the head goes up into the corner and the dark lifts
  const away = mine ? 0 : span(t, 2, 2.6);
  shade.set(
    mine ? '#07040f' : '#05030d',
    mine ? '#07040f' : '#05030d',
    mine ? 1 : 0.6 * (1 - away),
    mine ? 1 : 0.2 * (1 - away),
  );
  rig.visible = G.assets.has(PARTS[0]);
  const h = SIDE / Math.min(1, cam.aspect),
    px = G.H / (2 * h);
  // a head is about 3.2 high with its horns and 3.3 wide with its ears
  let s = Math.min(box.size / px / 3.2, (1.84 * h * cam.aspect) / 3.3);
  const grow = still ? 1 : back(t / 0.6);
  skin(true);
  head.open(still ? 0.22 : 0.22 + Math.sin(t * 2.1) * 0.07);
  head.blink(1 - Math.abs((t % 2.6) - 2.4) / 0.1);
  shine.uniforms.k.value = 0.45;
  let y = h - (box.top + box.size / 2) / px - 0.22 * s,
    x = 0;
  if (away) {
    const size = Math.min(110, G.H * 0.22),
      small = size / px / 3.2;
    x = ((G.W / 2 - size * 0.7) / px) * away;
    y = mix(y, h - (76 + size / 2) / px - 0.22 * small, away);
    s = mix(s, small, away);
  }
  if (still) {
    place(y, s, 0);
  } else if (kind == 'puppet') {
    const f = Math.floor(t * 3);
    place(y, s * grow, 0, Math.sin(f * 2.1) * 0.45, Math.sin(f * 3.7) * 0.28, 0);
    head.open(Math.sin(t * 2) > 0.5 && Math.floor(t * 12) % 2 ? 0.55 : 0);
  } else {
    place(
      y + Math.sin(t * 1.6) * 0.04 * s,
      s * grow,
      0,
      Math.sin(t * 1.3) * 0.4 + Math.sin(t * 2.9) * 0.06,
      Math.sin(t * 0.7) * 0.06 + (kind == 'stalk' ? Math.sin(t * 0.5) * 0.3 : 0),
      Math.sin(t * 0.9) * 0.07,
    );
  }
  rig.position.x = x;
}

// every frame, right after the game has been drawn (src/main.ts)
export function draw(gl, raw) {
  if (!G.horror?.on) {
    return stop();
  }
  // built as soon as Horror starts, so that the fright never makes anybody wait
  if (!warm) {
    warm = true;
    for (const k of PARTS) {
      G.assets.want(k);
    }
    gl.compile(scene, cam);
  }
  if (time >= DUR && !reveal) {
    return;
  }
  const is = G.horror.s?.kind;
  if (is && is != kind && heads[is]) {
    wear(is);
  }
  const a = G.W / G.H;
  if (cam.aspect != a) {
    cam.aspect = a;
    cam.fov = (2 * Math.atan(SIDE / FAR / Math.min(1, a)) * 180) / Math.PI;
    cam.updateProjectionMatrix();
  }
  if (time < DUR) {
    time += raw;
    fright(Math.min(time, DUR));
  } else {
    float(raw);
  }
  const torch = TORCH.value,
    clear = gl.autoClear;
  TORCH.value = 0;
  gl.autoClear = false;
  gl.clearDepth();
  gl.render(scene, cam);
  gl.autoClear = clear;
  TORCH.value = torch;
}
