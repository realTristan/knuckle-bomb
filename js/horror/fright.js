// The monster up close, in a scene of its own drawn over the picture of the game: the fright when it gets you, and its head
// floating over the name when a round begins. Its lights are its own, so the night of the map does not matter
import * as THREE from 'three';
import { clamp, rng } from '../core.js';
import { TORCH } from '../toon.js';
import { PARTS, makeHead } from './beast.js';

const DUR = 1.25, SIDE = 1.6, FAR = 5, DROPS = 14;   // seconds, and the smaller half of the screen at depth 0, seen from FAR
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), S = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion();
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const span = (t, a, b) => ease((t - a) / (b - a));
const back = x => { x = clamp(x, 0, 1) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };   // runs past and settles
const mix = THREE.MathUtils.lerp;

let G, scene, cam, rig, head, shade, black, shine, spit, drops;
let time = DUR, reveal = false, mine = false, since = 0, warm = false, box = null;

// a flat shape over the whole screen: colour and cover, in the middle and at the edge. behind: drawn before the head, which is
// not see-through, so this must not count as see-through either
function veil(order, behind) {
  const u = { c: { value: new THREE.Color() }, e: { value: new THREE.Color() }, a: { value: new THREE.Vector2(1, 1) } };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: !behind, blending: THREE.CustomBlending, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform vec3 c,e;uniform vec2 a;varying vec2 v;void main(){float d=smoothstep(0.,1.15,length(v));gl_FragColor=vec4(mix(c,e,d),mix(a.x,a.y,d));}',
  }));
  o.frustumCulled = false; o.renderOrder = order;
  // the numbers are the ones on the screen, as in a style sheet
  o.set = (c, e, a, b) => { u.c.value.setStyle(c, THREE.LinearSRGBColorSpace); u.e.value.setStyle(e, THREE.LinearSRGBColorSpace); u.a.value.set(a, b); };
  scene.add(o);
  return o;
}

export function init(g) {
  G = g;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(40, 1, .05, 40);
  cam.position.z = FAR;
  const sun = (c, k, x, y, z) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); };
  sun('#ffb27a', 2.6, -.3, -1, 1.1);
  for (const s of [-1, 1]) sun('#5f8cc0', 2.2, s * 1.2, .6, -.7);
  scene.add(new THREE.HemisphereLight('#a8b09a', '#5a3018', .55));
  shade = veil(-1, true); black = veil(10);
  black.set('#000', '#000', 0, 0);

  rig = new THREE.Group();
  head = makeHead(.016);
  head.position.set(0, -2.16, -.1);
  rig.add(head);
  // the light round the eyes
  shine = new THREE.ShaderMaterial({
    uniforms: { k: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k;varying vec2 v;void main(){float d=max(0.,1.-length(v)*2.);gl_FragColor=vec4(1.,.45,.06,d*d*k);}',
  });
  const halo = new THREE.PlaneGeometry(.75, .5);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(halo, shine); o.position.set(s * .285, .135, .87); o.renderOrder = 2; rig.add(o); }
  scene.add(rig);

  spit = new THREE.InstancedMesh(new THREE.SphereGeometry(.011, 6, 5), new THREE.MeshBasicMaterial({ color: '#e6d6ee', transparent: true, opacity: .7 }), DROPS);
  spit.frustumCulled = false; spit.count = 0;
  const r = rng(9);
  drops = Array.from({ length: DROPS }, (_, i) => ({ at: .36 + i * .03, x: (r() - .5) * .9, y: (r() - .6) * .7, v: 5 + r() * 4, s: .6 + r() }));
  scene.add(spit);
}

export function play() { time = 0; }
export function stop() { time = DUR; reveal = false; }
export const busy = () => time < DUR;
export function show(on, own) {
  if (on && !reveal) { since = 0; box = null; }
  reveal = on; mine = !!own;
}

// the head stands at height y, as big as s, as near as z
function place(y, s, z, ry = 0, rz = 0, rx = 0) {
  rig.position.set(0, y, z); rig.scale.setScalar(s); rig.rotation.set(rx, ry, rz);
}
function skin(on) { head.skin.visible = head.jaw.visible = on; }

// it gets you: eyes in the dark, the head bursts out, screams, and its jaws shut over the camera
function fright(t) {
  shade.visible = t < 1.05;
  rig.visible = t < 1.05 && G.assets.has(PARTS[0]);
  shade.set('#240409', '#050002', 1, 1);
  black.set('#000', '#000', 1, 1);
  const dark = t < 1.05 ? span(t, calm.matches ? .85 : .98, 1.05) : 1 - span(t, 1.05, DUR);
  black.material.uniforms.a.value.setScalar(dark);
  black.visible = dark > 0;
  spit.count = 0;
  if (t < .14) {
    // only the eyes, drawing back a little before it comes
    skin(false);
    head.blink(1 - t / .08);
    shine.uniforms.k.value = .9 * span(t, 0, .1);
    return place(-.12, calm.matches ? 1 : .9 - .2 * span(t, .06, .14), 0);
  }
  skin(true);
  head.blink(0);
  shine.uniforms.k.value = .45;
  if (calm.matches) {
    head.open(.5);
    return place(0, 1 + .25 * span(t, .14, .9), 0);
  }
  if (t < .85) {
    const u = (t - .14) / .21, b = back(u), q = span(t, .35, .85), k = span(t, .3, .42);
    head.open(.95 * back(u * 1.15) + Math.sin(t * 75) * .07 * k);
    place(mix(-.12, .5, ease(u)), mix(.7, 1.08, b) + .1 * q, mix(0, .2, ease(u)) + .25 * q, Math.sin(t * 27) * .15 * k, Math.sin(t * 19) * .06 * k, Math.sin(t * 33) * .03 * k);
  } else {
    // into the mouth, which then shuts: upper teeth from the top, lower from the bottom
    const go = span(t, .85, .94), shut = clamp((t - .93) / .08, 0, 1) ** 2, s = mix(1.18, 2.4, go);
    head.open(1 - shut);
    place(mix(.5, mix(.62, .38, shut) * s, go), s, mix(.45, -.36, go));
  }
  // drops fly out of the mouth at the camera
  const y = rig.position.y - .36 * rig.scale.x, z = rig.position.z + .95 * rig.scale.x;
  for (const d of drops) {
    const a = t - d.at, n = z + a * d.v;
    if (!rig.visible || a < 0 || n > FAR - .4 || t > .98) continue;
    D.set(d.x, d.y, 1).normalize();
    P.set(d.x * a * d.v * .8, y + d.y * a * d.v * .8, n);
    spit.setMatrixAt(spit.count++, M.compose(P, Q.setFromUnitVectors(Z, D), S.set(d.s, d.s, d.s * 4)));
  }
  spit.instanceMatrix.needsUpdate = true;
}

// the room the text of the cover leaves free, in pixels. Measured once
function room() {
  const q = s => document.querySelector(s)?.getBoundingClientRect(), top = q('#hud .h-hunt')?.bottom || 0, end = q('#hud .h-cover .hn')?.top || G.H * .57;
  return { w: G.W, h: G.H, top: top + 8, size: Math.max(40, end - top - 16) };
}
function float(raw) {
  const t = since += raw, still = calm.matches;
  if (box?.w != G.W || box.h != G.H) box = room();
  shade.visible = true; black.visible = false; spit.count = 0;
  shade.set(mine ? '#07040f' : '#05030d', mine ? '#07040f' : '#05030d', mine ? 1 : .6, mine ? 1 : .2);
  rig.visible = G.assets.has(PARTS[0]);
  const h = SIDE / Math.min(1, cam.aspect), px = G.H / (2 * h);
  // the head is about 3.2 high with its horns and 3.3 wide with its ears
  const s = Math.min(box.size / px / 3.2, 1.84 * h * cam.aspect / 3.3), grow = still ? 1 : back(t / .6);
  skin(true);
  head.open(still ? .22 : .22 + Math.sin(t * 2.1) * .07);
  head.blink(1 - Math.abs(t % 2.6 - 2.4) / .1);
  shine.uniforms.k.value = .45;
  const y = h - (box.top + box.size / 2) / px - .22 * s;
  if (still) place(y, s, 0);
  else place(y + Math.sin(t * 1.6) * .04 * s, s * grow, 0, Math.sin(t * 1.3) * .4 + Math.sin(t * 2.9) * .06, Math.sin(t * .7) * .06, Math.sin(t * .9) * .07);
}

// every frame, right after the game has been drawn (js/main.js)
export function draw(gl, raw) {
  if (!G.horror?.on) return stop();
  // built as soon as Horror starts, so that the fright never makes anybody wait
  if (!warm) {
    warm = true;
    for (const k of PARTS) G.assets.want(k);
    gl.compile(scene, cam);
  }
  if (time >= DUR && !reveal) return;
  const a = G.W / G.H;
  if (cam.aspect != a) {
    cam.aspect = a;
    cam.fov = 2 * Math.atan(SIDE / FAR / Math.min(1, a)) * 180 / Math.PI;
    cam.updateProjectionMatrix();
  }
  if (time < DUR) { time += raw; fright(Math.min(time, DUR)); } else float(raw);
  const torch = TORCH.value, clear = gl.autoClear;
  TORCH.value = 0;
  gl.autoClear = false;
  gl.clearDepth();
  gl.render(scene, cam);
  gl.autoClear = clear;
  TORCH.value = torch;
}
