// What Horror looks like: night and fog over any map, lamps that flicker, torches, what the monsters wear, ghosts, and the
// things on the floor. Only looks, nothing here is known to the rules. The lights are the ones the map has anyway: a new one
// would make the graphics card build every material again. What a map may bring for it is in js/maps/README.md.
import * as THREE from 'three';
import { V, clamp, rng, rr } from '../core.js';
import { toon, inkMat, TORCH } from '../toon.js';
import { U } from '../world/build.js';
import { paint } from '../rules.js';
import { makeHead, part } from './beast.js';
import { rakeGeo } from '../guns/j.js';
import { pose } from '../guns/melee.js';
import { MONSTERS } from './monsters.js';
import * as noise from './noise.js';

// maps that say nothing about the night get this one
const NIGHT = { top: '#070b1e', low: '#0c1224', fog: [1, 17], sun: ['#9db8ff', .2], hemi: ['#7088d8', '#241d3c', .15], moon: [40, 62, 35] };
const BLOOD = new THREE.Color('#3a030c'), ALARM = new THREE.Color('#ff3048'), DEEP = new THREE.Color('#06223a'), BOLT = new THREE.Color('#b9c8ff'), LAMP = new THREE.Color('#ffc45c');
const FUR = new THREE.Color(), MOSTGLOW = 96, LAMPS = 24, BLIND = 9.5, RINGS = 30;
// how big the head sits on each, as the body is pulled long or wide
const FIT = { saw: [1, 1, 1], stalk: [1.2, .86, 1.2], howl: [.95, 1.04, .95], puppet: [1.1, .94, 1.1] };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const UP = V(0, 1, 0), A = V(), B = V(), C = V(), PV = V(), SV = V(), Q = new THREE.Quaternion(), ONE = new THREE.Quaternion(), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), K = new THREE.Color();

let G, root, N = null, dark = false, lamps = [], t = 0, bolt = 0, gloom = 0, boltT = 20, out = false;
let stow = 0, moon, glows, cones, pools, posts, bats, peels, torches, rings, beast, hand, ghosts = [], ripples = [], flashes = [], eyes = null, heard = 0;
const sightless = () => S().kind == 'howl' && S().monster === G.me && S().phase != 'wait';

const S = () => G.horror.s;
const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...o });
const light = (o = {}) => basic({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o });

// ---------- small shapes ----------
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
// a tuft: a thin cone from one place towards another
function tuft(x, y, z, dx, dy, dz, r) {
  const d = V(dx, dy, dz), l = d.length(), g = new THREE.ConeGeometry(r, l, 5).translate(0, l / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l)));
  return g.translate(x, y, z);
}
// fades to black from the middle out (a pool) or from the tip on (a cone), which is nothing when it is added
function fade(g, f) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
// one drawing for many of the same. With an outline when there is one
function many(g, mat, n, line) {
  const make = (geo, m) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.count = 0; root.add(o); return o; };
  const o = make(g.geo || g, mat);
  // it has a colour from the start, so the material is never built a second time
  if (mat.blending == THREE.AdditiveBlending) o.setColorAt(0, K.set('#fff'));
  if (line) { o.ink = make(g.ink, inkMat(line)); o.ink.instanceMatrix = o.instanceMatrix; }
  o.put = (p, q, s, c) => {
    if (o.count >= n) return;
    o.setMatrixAt(o.count, M.compose(p, q, C.setScalar(1).multiply(s.isVector3 ? s : B.setScalar(s))));
    if (c) o.setColorAt(o.count, c);
    o.count++;
  };
  o.done = () => {
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
    o.visible = o.count > 0;
    if (o.ink) { o.ink.count = o.count; o.ink.visible = o.visible; }
  };
  return o;
}
// soft round lights that always face the camera, all in one drawing
function makeGlows() {
  const g = new THREE.BufferGeometry(), b = k => { const a = new THREE.BufferAttribute(new Float32Array(MOSTGLOW * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute('position', b(3)); g.setAttribute('color', b(3)); g.setAttribute('aS', b(1));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 500 } },
    vertexShader: 'attribute vec3 color;attribute float aS;uniform float uH;varying vec3 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(aS*uH/max(.1,-m.z),1.,420.);vC=color;}',
    fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.6)*.75+step(d,.24)*.35;gl_FragColor=vec4(vC*a,1.);\n#include <colorspace_fragment>\n}',
  }));
  o.frustumCulled = false; o.renderOrder = 5;
  let n = 0;
  o.put = (p, c, size, k = 1) => {
    if (n >= MOSTGLOW || k <= .01) return;
    g.attributes.position.setXYZ(n, p.x, p.y, p.z); g.attributes.color.setXYZ(n, c.r * k, c.g * k, c.b * k); g.attributes.aS.setX(n++, size);
  };
  o.done = () => {
    o.material.uniforms.uH.value = G.gl.domElement.height / Math.tan(G.cam.fov * Math.PI / 360) / 2;
    g.setDrawRange(0, n); o.visible = n > 0; n = 0;
    for (const k in g.attributes) g.attributes[k].needsUpdate = true;
  };
  root.add(o);
  return o;
}

// ---------- the monster ----------
// The monke it was, gone dark, with a sculpted head over its own, something on its back and, for three of them, long hands
// The head of the monke is drawn smaller under it, so that no ear or hair looks out
const HEADK = .8;
function spikes() {
  const c = ['#1d1236', '#2a1a4c', '#3c2568'], back = [];
  for (let i = 0; i < 7; i++) for (const s of [-1, 0, 1]) back.push([tuft(s * .3, 1.75 - i * .15, -.34 - (s ? 0 : .08), s * .3, .2 - i * .05, -.62 + i * .03 - (s ? 0 : .22), .14), c[(i + s + 3) % 3]]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) back.push([tuft(s * (.42 + i * .03), 1.62, .16 - i * .12, s * .5, .1 - i * .03, -.1, .13), c[i % 3]]);
  const q = paint(back), o = new THREE.Mesh(q.geo, toon());
  o.add(new THREE.Mesh(q.ink, inkMat(.03)));
  return o;
}
// the Stalker's claws, black and longer than any weapon: over the back of a hand that hangs, hooked forward (tools/guns_j.js)
function talons() {
  const o = G.assets.mesh('claws.night');
  o.rotation.set(Math.PI / 2, 0, Math.PI); o.scale.setScalar(.62); o.position.set(0, -.21, 0);
  return o;
}
// made the first time somebody is it
function wardrobe(kind) {
  let w = beast.made[kind];
  if (w) return w;
  w = beast.made[kind] = { head: makeHead(kind, .03), hands: [] };
  if (kind == 'saw') w.back = spikes();
  else {
    const pre = kind == 'puppet' ? 'beast_doll' : 'beast_' + kind, mat = toon(), ink = inkMat(.03);
    w.back = part(pre + '_back', mat, ink);
    for (const s of [1, -1]) { const o = part(pre + '_hand', mat, ink); o.side = s; o.rotation.z = s * .7; if (kind == 'stalk') o.add(talons()); w.hands.push(o); }
  }
  for (const o of [w.head, w.back, ...w.hands]) o.traverse(q => { q.frustumCulled = false; });
  return w;
}
const makeBeast = () => ({ made: {}, on: null, body: null, shut: 0, jaw: 0 });
function undress() {
  if (!beast.body) return;
  const w = beast.on;
  w.head.removeFromParent(); w.back.removeFromParent();
  for (const o of w.hands) o.removeFromParent();
  beast.body.bones.head.scale.setScalar(1);
  if (beast.body.hat) beast.body.hat.visible = true;
  beast.body = beast.on = null;
}
function monster(dt) {
  const D = S(), m = D.phase != 'wait' && G.monkes.get(D.monster), p = G.players.get(D.monster);
  if (!m?.body || !p) return undress();
  const kind = D.kind, w = wardrobe(kind), head = w.head;
  // the body is built again when its clothes change, and the one it is may still change its mind
  if (beast.body !== m.body || beast.on !== w) {
    undress();
    beast.body = m.body;
    beast.on = w;
    const B_ = m.body.bones, h = m.body.rest.head, c = m.body.rest.chest, fit = FIT[kind];
    B_.head.scale.setScalar(HEADK);
    head.scale.set(...fit).divideScalar(HEADK);
    // pulled about its own middle, so it stays on the neck
    head.position.set(0, 2.16 * (1 - fit[1]), .1 * (1 - fit[2])).sub(h).divideScalar(HEADK);
    w.back.position.copy(c).negate();
    B_.head.add(head); B_.chest.add(w.back);
    for (const o of w.hands) (o.side > 0 ? B_.handL : B_.handR).add(o);
    head.userData.z = head.position.z;
  }
  // no funny hats on a monster
  if (m.body.hat) m.body.hat.visible = false;
  if (!m.g.visible) return;
  if (!(m.fl > .05)) { m.u.uC.value.copy(FUR.set(MONSTERS[kind].fur)); m.u.uF.value = .93; }
  const speed = Math.hypot(p.v.x, p.v.z), shut = D.blind > G.time, swipe = clamp((G.time - D.swipe) / .35, 0, 1), hit = Math.sin(swipe * Math.PI);
  w.back.rotation.set(Math.sin(t * 9) * .03 * Math.min(1, speed / 8), 0, Math.sin(t * 1.7) * .03);
  for (const o of w.hands) {
    const h = o.side == D.side ? hit : 0;
    o.scale.setScalar(1.05 + h * .25);
    o.rotation.set(-h * .9 + Math.sin(t * 7 + o.side) * .12 * Math.min(1, speed / 6), 0, o.side * (.7 - h * .5));
  }
  act(D, kind, m.body, head);
  // it breathes, gapes with the saw, a lunge, a swipe or a scream, and its teeth chatter while it is dazed
  const yell = since(D, 'scream') < 1.4 || kind == 'howl' && swipe < .35;
  const jaw = shut ? .22 + Math.sin(t * 38) * .18 : yell ? .95 + Math.sin(t * 50) * .05 : p.firing || D.dash > G.time || hit > .05 ? .8 : kind == 'puppet' ? (Math.sin(t * 2.3) > .8 ? .5 + Math.sin(t * 22) * .4 : .06) : .1 + Math.sin(t * 2.3) * .06;
  beast.jaw += (jaw - beast.jaw) * Math.min(1, dt * (shut ? 60 : 14));
  head.open(beast.jaw);
  // it blinks now and then, and does not look at all after a flash
  beast.shut += ((shut || t % 4.3 < .12 ? 1 : 0) - beast.shut) * Math.min(1, dt * 30);
  head.blink(beast.shut);
  // the Stalker holds its head on one side while it is looked at
  head.rotation.z = kind == 'stalk' ? (D.watched ? .45 : Math.sin(t * .8) * .12) : kind == 'puppet' ? Math.sin(Math.floor(t * 3) * 2.4) * .2 : 0;
  head.updateWorldMatrix(true, false);
  for (const e of head.eyeAt) glows.put(A.copy(e).applyMatrix4(head.matrixWorld), K.set(head.glow), shut ? .5 : (kind == 'stalk' ? .55 : kind == 'howl' ? .8 : 1.4) + Math.sin(t * 7) * .12, shut ? .2 : .7);
}

// ---------- what a monster does with its body ----------
// seconds since it last did k
const since = (D, k) => G.time - (D.used[D.monster + k] - G.horror.WAIT[k]);
// [seconds, how far the arm is up (radians), how far in]
const SLASH = [[0, 0, 0], [.09, 2.5, -.55], [.2, 1, .65], [.3, .4, .9], [.5, 0, 0]];
const GRAB = [[0, 0, 0], [.07, 1.1, -.9], [.18, 1.5, .45], [.45, 0, 0]];
const HIGH = [[0, 0, 0], [.14, 2.1, -.7], [.7, 2.3, -.8], [1, 0, 0]];
const ARMS = [['armR', -1], ['armL', 1]];
// turns a bone on top of what js/anim.js has just set. Put back first, if nothing else has since
function twist(b, rx, ry) {
  const u = b.userData;
  if (u.last && b.quaternion.equals(u.last)) b.quaternion.copy(u.base);
  (u.base ||= new THREE.Quaternion()).copy(b.quaternion);
  b.quaternion.premultiply(Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')));
  (u.last ||= new THREE.Quaternion()).copy(b.quaternion);
}
// the ability it used last, that is shown with both hands up
const casting = D => Math.min(...['scream', 'step', 'string', 'puppet'].map(k => { const s = since(D, k); return s >= 0 ? s : 99; }));
function act(D, kind, body, head) {
  const s = G.time - D.swipe, B_ = body.bones, cast = casting(D), dash = D.dash > G.time;
  let lean = 0;
  for (const [n, side] of ARMS) {
    let up = 0, inward = 0;
    if (kind == 'howl') { if (s >= 0 && s < .45) [up, inward] = pose(GRAB, s); }
    else if (kind != 'saw' && side == D.side && s >= 0 && s < .5) [up, inward] = pose(SLASH, s);
    if (kind != 'saw' && cast < 1) [up, inward] = pose(HIGH, cast);
    if (B_[n]) twist(B_[n], -up, -side * inward);
  }
  const bite = kind == 'howl' && s >= 0 && s < .4 ? Math.sin(s / .4 * Math.PI) : 0;
  if (bite) lean = bite * .55;
  else if (s >= 0 && s < .4 && kind != 'saw') lean = Math.sin(s / .4 * Math.PI) * .25;
  if (dash) lean = .6;
  // the scream: chest out, head thrown back
  const yell = kind == 'howl' && cast < 1.2 ? Math.sin(Math.min(1, cast / 1.2) * Math.PI) : 0;
  twist(B_.chest, lean - yell * .35, 0);
  // the bite: the whole head goes for them
  head.position.z = head.userData.z + bite * .6;
  head.rotation.x = -yell * .4;
}

// ---------- marks in the air ----------
const fx = [];
let rakes = null, jaws = null, dusted = 0, did = -9, yelled = -9;
const flatMat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o });
// two rows of fangs that snap shut: upper and lower, each on a gum. Facing +z, about a metre wide
function fangs() {
  const o = new THREE.Group();
  o.rows = [1, -1].map(way => {
    const parts = [];
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4, long = i == 2 || i == 6 ? .34 : .16 + (i % 2) * .05, x = u * .55, y = way * (.06 - u * u * .14);
      parts.push([tuft(x, y, -u * u * .2, u * .04, -way * long, .04, i == 2 || i == 6 ? .065 : .045), '#fff1c9']);
    }
    parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -.5, 0, .5, 1].map(u => V(u * .6, way * (.1 - u * u * .14), -u * u * .2))), 24, .06, 8), '#a31f45']);
    const q = paint(parts), row = new THREE.Mesh(q.geo, basic());
    row.add(new THREE.Mesh(q.ink, inkMat(.018)));
    row.way = way; o.add(row);
    return row;
  });
  // 0 wide open, 1 shut
  o.shut = k => { for (const r of o.rows) r.position.y = r.way * .42 * (1 - k); };
  return o;
}
function makeRake(color) {
  const o = new THREE.Group();
  for (const [w, c, i] of [[.095, color, 0], [.035, '#ffffff', 1]]) { const m = new THREE.Mesh(rakeGeo(THREE, w), flatMat(c, { depthTest: !i })); m.position.z = i * .01; m.renderOrder = 7 + i; o.add(m); }
  o.visible = false; root.add(o);
  return o;
}
// claw marks torn into the air at a place. tilt: which way the hand went
function mark(p, color, size, tilt) {
  const o = rakes[color].pop();
  if (!o) return;
  o.position.copy(p);
  fx.push({ o, color, size, tilt, t: 0 });
}
// somebody was cut, on every page (js/horror.js). The one it happened to sees it big
export function clawed(p, kind) {
  const mine = p.id === G.me, at = V(p.p.x, p.p.y + 1.7, p.p.z), color = kind == 'howl' ? 'red' : kind == 'puppet' ? 'pink' : 'red';
  if (mine) at.addScaledVector(V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), 1.6);
  mark(at, color, mine ? 1.5 : 1.3, .6);
  mark(at, color, mine ? 1.2 : 1.1, -.7);
  for (let i = 0; i < 8; i++) G.fx?.spark?.({ p: V(p.p.x, p.p.y + 1.7, p.p.z), v: V(rr(-7, 7), rr(0, 7), rr(-7, 7)), g: 16, s: .9, line: .8, c: i % 2 ? '#ff3048' : '#ffffff', life: .3 });
  G.audio?.play?.('horror_rip', mine ? { own: true } : { p: p.p });
}
function drawActs(raw) {
  const D = S(), m = G.players.get(D.monster), kind = D.kind, hunting = m && D.phase != 'wait', me = m === G.self();
  const fwd = hunting && V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw));
  // a swing or a bite that just started
  if (hunting && D.swipe !== did) {
    did = D.swipe;
    if (G.time - D.swipe < .4) {
      if (kind == 'howl') { if (!me) fx.push({ o: jaws, jaws: true, t: 0 }); }
      else if (!me) mark(V(m.p.x, m.p.y + 2, m.p.z).addScaledVector(fwd, 2), kind == 'puppet' ? 'pink' : 'red', 1.5, D.side * .75);
    }
  }
  for (let i = fx.length; i--;) {
    const q = fx[i], k = (q.t += raw) / (q.jaws ? .42 : .3);
    if (k >= 1 || q.jaws && !hunting) { q.o.visible = false; if (!q.jaws) rakes[q.color].push(q.o); fx.splice(i, 1); continue; }
    q.o.visible = true;
    if (q.jaws) {
      q.o.position.set(m.p.x, m.p.y + 2.2, m.p.z).addScaledVector(fwd, 1.5 + k);
      q.o.rotation.set(0, Math.atan2(fwd.x, fwd.z), 0); q.o.scale.setScalar(1.8); q.o.shut(clamp((k - .15) * 4, 0, 1));
      continue;
    }
    q.o.quaternion.copy(G.cam.quaternion); q.o.rotateZ(q.tilt);
    const open = Math.min(1, k * 4);
    q.o.scale.set(q.size * (1 + k * .15), q.size * (.25 + .75 * open), q.size);
    for (const [j, c] of q.o.children.entries()) c.material.opacity = (j ? 1 : .8) * (1 - k * k);
  }
  if (!hunting) return;
  // the scream goes out of the mouth in rings
  const cry = kind == 'howl' ? since(D, 'scream') : 99;
  if (cry >= 0 && cry < 1.3 && !me && m.p.distanceTo(G.cam.position) < 40) for (let i = 0; i < 3; i++) {
    const k = cry * 1.4 - i * .25;
    if (k > 0 && k < 1) rings.put(V(m.p.x, m.p.y + 2.6, m.p.z).addScaledVector(fwd, 1 + k * 6), Q.setFromAxisAngle(UP, Math.atan2(fwd.x, fwd.z)), .4 + k * 2.4, K.set('#ff8a5a').multiplyScalar(1 - k));
  }
  // the lunge tears up the floor behind it
  if (D.dash > G.time && (dusted += raw) > .04) {
    dusted = 0;
    G.fx?.puff?.({ p: V(m.p.x + rr(-.5, .5), m.p.y + rr(.2, 1.4), m.p.z + rr(-.5, .5)), v: V(0, .8, 0), drag: 3, s: .35, grow: .4, c: '#5a4a7a', c2: '#1c1230', op: .6, life: .45 });
  }
}

// ---------- my own hands, when I am the one ----------
let claws = null;
const ARM_COL = { stalk: '#cfc8bd', howl: '#7a4636', puppet: '#a8704a' };
// [seconds, x, y, z, rx, ry, rz] for the right hand, the left one is the mirror
const STILL = [0, 0, 0, 0, 0, 0];
const SWIPE = [[0, ...STILL], [.07, .16, .3, .05, .5, -.4, -.4], [.16, -.34, -.02, -.3, -.15, .65, .7], [.25, -.46, -.18, -.22, -.4, .85, .9], [.48, ...STILL]];
const PAWS = [[0, ...STILL], [.07, .2, .18, .1, .35, -.5, -.3], [.17, -.22, .04, -.32, -.1, .35, .2], [.45, ...STILL]];
const RAISE = [[0, ...STILL], [.14, .1, .24, -.08, .8, -.35, -.5], [.6, .1, .26, -.08, .85, -.4, -.5], [.9, ...STILL]];
const inFront = o => o.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.onBeforeRender = r => r.getContext().depthRange(0, .1); q.onAfterRender = r => r.getContext().depthRange(0, 1); } });
function makeClaws(kind) {
  const o = new THREE.Group(), pre = kind == 'puppet' ? 'beast_doll' : 'beast_' + kind;
  o.kind = kind;
  o.hands = [1, -1].map(side => {
    const h = new THREE.Group(), q = paint([
      [new THREE.CylinderGeometry(.115, .062, .8, 14).rotateX(Math.PI / 2).translate(0, 0, .42), ARM_COL[kind]],
      [new THREE.SphereGeometry(.07, 12, 10).translate(0, 0, .02), ARM_COL[kind]],
    ]), arm = new THREE.Mesh(q.geo, toon()), hand = part(pre + '_hand', toon(), inkMat(.014));
    arm.add(new THREE.Mesh(q.ink, inkMat(.012)));
    // it hangs from the wrist in the model, here the fingers point ahead
    hand.rotation.x = Math.PI / 2; hand.scale.setScalar(.6);
    if (kind == 'stalk') hand.add(talons());
    h.add(arm, hand); h.side = side; o.add(h);
    return h;
  });
  inFront(o);
  o.fangs = fangs(); o.fangs.position.set(0, 0, -1.1); o.fangs.visible = false; inFront(o.fangs); o.add(o.fangs);
  G.cam.add(o);
  return o;
}
function myClaws() {
  const D = S(), me = G.self(), on = D.phase != 'wait' && D.monster === G.me && D.kind != 'saw' && D.win != 'slain' && me?.alive && !G.screen && G.phase == 'play';
  if (claws) claws.visible = false;
  if (!on) return;
  if (claws?.kind != D.kind) { claws?.removeFromParent(); claws = makeClaws(D.kind); }
  claws.visible = true;
  const f = Math.tan(G.cam.fov * Math.PI / 360) / Math.tan(31 * Math.PI / 180), thin = G.cam.aspect < 1 ? .6 : 1;
  const walk = me.ground ? Math.min(1, Math.hypot(me.v.x, me.v.z) / 11) : 0, s = G.time - D.swipe, cast = casting(D), dazed = D.blind > G.time;
  claws.scale.set(f, f, 1);
  for (const h of claws.hands) {
    const side = h.side;
    let p = STILL;
    if (D.kind == 'howl') { if (s >= 0 && s < .45) p = pose(PAWS, s); }
    else if (side == D.side && s >= 0 && s < .48) p = pose(SWIPE, s);
    if (cast < .9) p = pose(RAISE, cast);
    const [x, y, z, rx, ry, rz] = p, step = (me.stride || 0) + (side > 0 ? 0 : Math.PI);
    // back of the hand up, elbows low and out
    h.position.set(side * (.46 + x) * thin + Math.sin(step) * .02 * walk, -.42 + y + Math.sin(t * 2.2 + side) * .012 + Math.abs(Math.cos(step)) * .03 * walk - (dazed ? .25 : 0), -.9 + z);
    h.rotation.set(.42 + rx, side * (.24 + ry), side * (rz - .12) + (dazed ? Math.sin(t * 13) * .2 : 0), 'YXZ');
  }
  // the Howler is blind, and sees its own teeth shut
  const b = claws.fangs;
  b.visible = D.kind == 'howl' && s >= 0 && s < .34;
  if (b.visible) { b.scale.set(1.5 * thin, 1.3, 1); b.shut(s < .14 ? s / .14 : 1 - Math.max(0, s - .22) / .12); }
}

// ---------- ghosts, torches, things ----------
function makeGhost() {
  const pts = [[.02, 1.95], [.26, 1.9], [.5, 1.7], [.62, 1.38], [.6, .95], [.56, .5], [.62, .12]].map(q => new THREE.Vector2(...q)).reverse(), g = new THREE.LatheGeometry(pts, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .3) p.setY(i, p.getY(i) + Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 5) * .16);
  g.computeVertexNormals();
  const body = paint([[g, '#cfe6ff'], [new THREE.SphereGeometry(.2, 10, 8).translate(.68, 1.45, 0), '#cfe6ff'], [new THREE.SphereGeometry(.2, 10, 8).translate(-.68, 1.45, 0), '#cfe6ff'], [at(new THREE.SphereGeometry(.16, 8, 8).scale(1, 1, 1.6), .62, .9, .25), '#cfe6ff'], [at(new THREE.SphereGeometry(.16, 8, 8).scale(1, 1, 1.6), -.62, .9, .25), '#cfe6ff']]);
  const face = paint([[at(new THREE.SphereGeometry(.11, 10, 8).scale(1, 1.5, .5), .2, 1.45, .56), '#1c1230'], [at(new THREE.SphereGeometry(.11, 10, 8).scale(1, 1.5, .5), -.2, 1.45, .56), '#1c1230'], [at(new THREE.SphereGeometry(.12, 10, 8).scale(1, 1.3, .5), 0, 1.08, .6), '#3a2a66'], [at(new THREE.SphereGeometry(.035, 6, 6), .23, 1.52, .62), '#ffffff'], [at(new THREE.SphereGeometry(.035, 6, 6), -.17, 1.52, .62), '#ffffff']]);
  const o = new THREE.Group();
  o.add(new THREE.Mesh(body.geo, makeGhost.mat ||= basic({ transparent: true, opacity: .62, depthWrite: false })), new THREE.Mesh(face.geo, makeGhost.ink ||= basic()));
  o.visible = false; o.boo = 0;
  root.add(o);
  return o;
}
function torchShape() {
  const z = (g, k) => g.rotateX(-Math.PI / 2).translate(0, 0, k);
  return paint([
    [z(new THREE.CylinderGeometry(.075, .085, .5, 12), 0), '#ffcb1f'], [z(new THREE.CylinderGeometry(.15, .09, .16, 14), -.32), '#1c1230'],
    [z(new THREE.CylinderGeometry(.16, .16, .07, 14), -.43), '#ee2f78'], [z(new THREE.CylinderGeometry(.13, .13, .02, 14), -.47), '#fff6d0'],
    [z(new THREE.CylinderGeometry(.09, .09, .05, 12), .25), '#1c1230'], [new THREE.BoxGeometry(.05, .03, .1).translate(0, .09, -.08), '#ee2f78'],
  ]);
}
// a gun that lies about: the real thing, turning slowly. Made the first time one turns up in its place
const lying = new Map();
function gunMesh(i, w) {
  if (!G.assets.has(w)) return null;
  let o = lying.get(i + w);
  if (!o) {
    const g = G.assets.gun(w), s = G.assets.geo[w].boundingSphere;
    g.position.copy(s.center).negate();
    o = new THREE.Group(); o.add(g); o.scale.setScalar(.8 / s.radius);
    root.add(o); lying.set(i + w, o);
  }
  return o;
}
// my own torch, in a hand, drawn in front of everything like the guns are
function holdTorch(p) {
  const key = p.look.char + '.' + p.look.fit;
  if (hand?.key != key) {
    hand?.arm.dispose?.();
    hand?.removeFromParent();
    hand = new THREE.Group(); hand.key = key;
    const arm = hand.arm = G.assets.arm('R', p.look.char | 0, p.look.fit | 0), s = torchShape(), o = new THREE.Mesh(s.geo, toon());
    o.add(new THREE.Mesh(s.ink, inkMat(.012)));
    o.position.set(.34, -.29, -.72); o.rotation.set(.05, .06, 0);
    const from = V(.52, -.74, .02), z = V(.34, -.36, -.68).sub(from).normalize(), x = V().crossVectors(UP, z).normalize(), y = V().crossVectors(z, x);
    arm.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); arm.rotateZ(-1.35);
    arm.scale.setScalar(.42); arm.position.set(.34, -.33, -.68).addScaledVector(z, -.084); arm.setGrip(.95);
    hand.add(arm, o);
    hand.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.onBeforeRender = r => r.getContext().depthRange(0, .1); q.onAfterRender = r => r.getContext().depthRange(0, 1); } });
    G.cam.add(hand);
  }
  const f = Math.tan(G.cam.fov * Math.PI / 360) / Math.tan(31 * Math.PI / 180), walk = p.ground ? Math.min(1, Math.hypot(p.v.x, p.v.z) / 11) : 0, low = p.move == 'climb' || p.move == 'swim' ? .45 : 0;
  hand.scale.set(f * (G.cam.aspect < 1 ? .6 : 1), f, 1);
  hand.position.set(Math.sin(p.stride || 0) * .018 * walk, Math.abs(Math.cos(p.stride || 0)) * .018 * walk - low * f, 0);
}
const things = () => ({
  bat: paint([
    [new THREE.CylinderGeometry(.24, .24, .62, 16).translate(0, .36, 0), '#1c1230'], [new THREE.CylinderGeometry(.245, .245, .24, 16).translate(0, .58, 0), '#ffcb1f'], [new THREE.CylinderGeometry(.1, .1, .1, 12).translate(0, .75, 0), '#d5cbee'],
    ...[0, Math.PI].flatMap(a => [[at(new THREE.BoxGeometry(.06, .2, .02), .03 * Math.cos(a), .38, .245 * Math.cos(a), 0, a, .5), '#4be1ff'], [at(new THREE.BoxGeometry(.06, .2, .02), -.03 * Math.cos(a), .24, .245 * Math.cos(a), 0, a, .5), '#4be1ff']]),
  ]),
  peel: paint([
    [new THREE.CylinderGeometry(.05, .09, .26, 7).translate(0, .34, 0), '#8a5a2a'], [new THREE.SphereGeometry(.15, 10, 7).scale(1, 1.1, 1).translate(0, .2, 0), '#ffe27a'],
    ...[0, 1, 2, 3].flatMap(i => { const a = i * Math.PI / 2 + .3, c = Math.cos(a), s = Math.sin(a); return [[at(new THREE.SphereGeometry(.2, 8, 6).scale(1.3, .28, .7), c * .24, .17, s * .24, 0, -a, -.45), '#ffcb1f'], [at(new THREE.SphereGeometry(.17, 8, 6).scale(1.3, .22, .62), c * .5, .05, s * .5, 0, -a, .1), '#ffb31a']]; }),
  ]),
});
function lanternShape() {
  const p = [[new THREE.CylinderGeometry(.34, .42, .22, 8).translate(0, .11, 0), '#3a2f5c'], [new THREE.CylinderGeometry(.07, .1, 3, 8).translate(0, 1.6, 0), '#4b3d73'], [new THREE.CylinderGeometry(.3, .2, .1, 8).translate(0, 3.05, 0), '#3a2f5c'], [new THREE.ConeGeometry(.42, .34, 8).translate(0, 3.78, 0), '#3a2f5c'], [new THREE.SphereGeometry(.2, 10, 8).translate(0, 3.34, 0), '#ffd98a']];
  for (let i = 0; i < 4; i++) p.push([new THREE.BoxGeometry(.05, .6, .05).translate(Math.cos(i * 1.571 + .785) * .27, 3.34, Math.sin(i * 1.571 + .785) * .27), '#4b3d73']);
  return paint(p);
}

// ---------- lamps ----------
// The ones of the map, or a few old lanterns where the crates of a normal match come down
function findLamps() {
  const W = G.world, own = W.map?.lamps;
  posts.count = 0;
  if (own?.length) lamps = own.slice(0, LAMPS).map((p, i) => ({ p, c: p.c ? new THREE.Color(p.c) : LAMP, r: p.r || 5, fire: p.k == 'fire', i }));
  else {
    const r = rng(11), l = [];
    for (const s of [...W.crates || [], ...W.spawns || []].map(s => [r(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1])) {
      const y = W.ground(s.x, s.z, s.y + 1);
      if (l.length < 9 && !W.hazard(s.x, y, s.z) && !(W.map.deep > y) && l.every(q => q.distanceTo(s) > 13)) l.push(V(s.x + 1.2, y, s.z));
    }
    for (const p of l) posts.put(p, ONE, 1);
    lamps = l.map((p, i) => ({ p: V(p.x, p.y + 3.34, p.z), c: LAMP, r: 5, fire: false, i }));
  }
  posts.done();
  for (const l of lamps) l.y = W.ground(l.p.x, l.p.z, l.p.y) + .07;
}
function drawLamps(raw) {
  const c = G.cam.position, far = G.scene.fog.far;
  // every half minute all of them go out for a few seconds
  const gone = S().phase == 'hunt' && (G.time + 9) % 32 < 3.6;
  if (gone && !out) G.audio?.play?.('horror_dark', { own: true, vol: .5 });
  out = gone;
  gloom += ((gone ? 1 : 0) - gloom) * Math.min(1, raw * 3);
  const m = S().phase != 'wait' && G.players.get(S().monster);
  const none = sightless();
  for (const l of lamps) {
    const d = l.p.distanceTo(c);
    if (d > far + 12 || none && d > BLIND + 3) continue;
    const seen = clamp(1.25 - d / (far + 12), 0, 1), bad = l.i % 4 == 1 ? (Math.sin(t * 31) + Math.sin(t * 7.3 + l.i) > 1.1 ? .15 : 1) : 1;
    // the light does not like the monster: it trembles, and dies when it stands below
    const e = m ? m.p.distanceTo(l.p) : 99, shy = e < 7.5 ? 0 : e < 15 ? (Math.sin(t * 41 + l.i) + Math.sin(t * 17) > .2 ? .25 : 1) : 1;
    // in the last half minute every lamp turns to a red alarm
    const panic = S().panic, c2 = panic ? ALARM : l.c, alarm = panic ? .45 + .55 * Math.max(0, Math.sin(t * 7)) : 1;
    const k = (l.fire ? .85 + Math.sin(t * 11) * .1 + Math.sin(t * 17) * .07 : gone && !panic ? 0 : bad * shy * alarm * (.93 + Math.sin(t * 9 + l.i) * .05)) * seen;
    if (k < .02) continue;
    glows.put(l.p, c2, l.fire ? 7 : 3.4, k * .8);
    const r = l.fire ? 9 : l.r, h = l.p.y - l.y;
    pools.put(A.set(l.p.x, l.y, l.p.z), ONE, SV.set(r, 1, r), K.copy(c2).multiplyScalar(k * .42));
    if (!l.fire && h > 1.2) cones.put(l.p, Q.setFromUnitVectors(C.set(0, 0, -1), A.set(0, -1, 0)), SV.set(r * .55, r * .55, h), K.copy(c2).multiplyScalar(k * .13));
  }
}

// ---------- what others carry ----------
function drawPlayers(raw) {
  const D = S(), me = G.self(), mine = D.phase == 'wait' ? '' : G.horror.role(G.me);
  let g = 0;
  const none = sightless();
  for (const p of G.players.values()) {
    if (p.dummy || D.phase == 'wait') continue;
    const r = G.horror.role(p.id);
    // who got away is gone
    if (p.id in D.out) continue;
    if (r == 'ghost' && G.time - (D.free[p.id] ?? -9) > 1.2) {
      const o = ghosts[g++];
      if (!o) continue;
      // in front of my own eyes there is nothing
      o.visible = p !== me;
      o.boo = Math.max(0, (o.who == p.id ? o.boo : 0) - raw); o.who = p.id;
      o.position.set(p.p.x, p.p.y + .5 + Math.sin(t * 2.4 + g) * .14, p.p.z);
      o.rotation.set(0, p.yaw + Math.PI, Math.sin(t * 1.9 + g) * .1);
      o.scale.setScalar(.9 + o.boo * .9).y *= 1 + Math.sin(t * 5 + g) * .03;
      if (o.visible) glows.put(A.copy(o.position).setY(o.position.y + 1.1), K.set('#5f8fff'), 3.2, .28);
      continue;
    }
    // without eyes there are no lights to see
    if (r == 'runner' && p !== me && p.alive && !D.hid[p.id] && !D.off[p.id] && !(none && p.p.distanceTo(me.p) > BLIND)) {
      const k = clamp(1.3 - p.p.distanceTo(G.cam.position) / 42, 0, 1) * (Math.sin(t * 43 + p.p.x) > -.96 ? 1 : .2);
      Q.setFromEuler(E.set(p.pitch, p.yaw, 0));
      A.set(.55, 0, -.5).applyAxisAngle(UP, p.yaw).add(p.p).setY(p.p.y + 1.5);
      // with a gun the hands are full, the light stays
      if (!D.gun[p.id]) torches.put(A, Q, 1.15);
      // a small warm light round everybody who runs
      pools.put(PV.set(p.p.x, G.world.float(p.p.x, p.p.z, p.p.y + .6) + .08, p.p.z), ONE, SV.set(4, 1, 4), K.set('#ffb45c').multiplyScalar(.3 * k));
      const tip = PV.set(0, 0, -.52).applyQuaternion(Q).add(A);
      cones.put(tip, Q, SV.set(2.4, 2.4, 8), K.set('#ffe9b0').multiplyScalar(.16 * k));
      glows.put(tip, K.set('#ffe9b0'), 1.1, .9 * k);
    }
  }
  for (; g < ghosts.length; g++) ghosts[g].visible = false;
  // what is heard: the monster sees rings go out from there, through walls
  for (const q of noise.list) {
    if (q.n <= heard) continue;
    heard = q.n;
    if (mine == 'monster' && D.phase == 'hunt' && me && q.p.distanceTo(me.p) < MONSTERS[D.kind].hear * (q.loud > 1 ? 1.8 : 1) && ripples.length < RINGS - 4) ripples.push({ p: V(q.p.x, q.p.y + 1.3, q.p.z), t: 0, big: q.loud });
  }
  for (let i = ripples.length; i--;) {
    const q = ripples[i], k = (q.t += raw) / 1.1;
    if (k >= 1) { ripples.splice(i, 1); continue; }
    rings.put(q.p, G.cam.quaternion, (.5 + k * 2.6) * (q.big > 1 ? 1.8 : 1), K.set(q.big > 1 ? '#ffcb1f' : '#ff7a3c').multiplyScalar((1 - k) * .8));
  }
  // a string, the puppet or a scream has given a runner away
  if (mine == 'monster') for (const p of G.players.values()) {
    if (!p.alive || !(D.seen[p.id] > G.time) || D.in[p.id] != null || G.horror.role(p.id) != 'runner') continue;
    const q = (t * 1.2) % 1;
    rings.put(A.set(p.p.x, p.p.y + 1.4, p.p.z), G.cam.quaternion, .6 + q * 1.3, K.set('#ff5ad0').multiplyScalar(1 - q));
  }
  // a ghost has called: for a while everybody sees where the monster is, through walls
  const m = G.players.get(D.monster);
  if (D.mark > G.time && m && m !== me) for (const k of [0, .5]) { const q = (t * 1.2 + k) % 1; rings.put(V(m.p.x, m.p.y + 1.6, m.p.z), G.cam.quaternion, .8 + q * 1.8, K.set('#ff3d6a').multiplyScalar(1 - q)); }
  for (let i = flashes.length; i--;) {
    const q = flashes[i], k = 1 - (q.t += raw) / .35;
    if (k <= 0) { flashes.splice(i, 1); continue; }
    glows.put(q.p, K.set('#eaf6ff'), 9 * k, k);
    if (!q.mine) cones.put(q.p, q.q, V(9, 9, 15), K.set('#dff0ff').multiplyScalar(k * .7));
  }
  // my own torch
  const on_ = mine == 'runner' && me?.alive && !G.screen && G.phase == 'play';
  const off = !!D.off[G.me];
  stow += ((off ? 1 : 0) - stow) * Math.min(1, raw * 11);
  if (on_) { holdTorch(me); hand.position.y -= stow * .9; }
  if (hand) hand.visible = on_ && !D.gun[G.me] && stow < .97;
  const scared = D.close < 9 ? (Math.sin(t * 37) + Math.sin(t * 13.7) > 1.15 ? .25 : 1) : 1, f = flashes.find(q => q.mine);
  const want = on_ || mine == 'runner' && me?.alive ? (off ? .05 : D.hid[G.me] ? .2 : scared) : .22;
  TORCH.value += (want - TORCH.value) * Math.min(1, raw * 22);
  if (f) TORCH.value = Math.max(TORCH.value, 3.4 * (1 - f.t / .35));
}
function drawThings() {
  const D = S(), see = D.phase != 'wait' && G.horror.role(G.me) != 'monster';
  for (const o of lying.values()) o.visible = false;
  if (see) for (const [i, q] of D.items.entries()) {
    if (G.time < q.back) continue;
    const y = G.world.float(q.p.x, q.p.z, q.p.y + .6) + .35 + Math.sin(t * 2.2 + q.p.x) * .1;
    if (q.k == 'gun') {
      const o = gunMesh(i, q.w);
      if (o) { o.visible = true; o.position.set(q.p.x, y + .45, q.p.z); o.rotation.y = t * .9 + q.p.z; }
      glows.put(A.set(q.p.x, y + .45, q.p.z), K.set('#ff7ab8'), 2.6, .36 + Math.sin(t * 3 + q.p.x) * .08);
      continue;
    }
    (q.k == 'bat' ? bats : peels).put(A.set(q.p.x, y, q.p.z), Q.setFromAxisAngle(UP, t * 1.5 + q.p.z), q.k == 'bat' ? 1 : .85);
    glows.put(A.setY(y + .35), K.set(q.k == 'bat' ? '#4be1ff' : '#ffcb1f'), 2, .34 + Math.sin(t * 3 + q.p.x) * .08);
  }
  for (const q of D.peels) peels.put(q.p, Q.setFromAxisAngle(UP, q.p.x * 7), 1);
}

// ---------- night ----------
// what the weather does to it: how far one sees, and a colour in the fog
const AIR = { day: [1], night: [.88], rain: [.9, '#101c2e', .4], sand: [.8, '#2c1d10', .6], fog: [.68, '#1c2432', .6] };
function night(raw) {
  const W = G.world, env = W.env, f = G.scene.fog, r = S().phase == 'wait' ? '' : G.horror.role(G.me), under = W.map.deep && G.cam.position.y < W.map.deep;
  // now and then the sky lights up, and a moment later one hears it
  if ((boltT -= raw) < 0) { boltT = rr(19, 42); bolt = 1; setTimeout(() => { if (dark) G.audio?.play?.('horror_thunder', { own: true, vol: rr(.4, .9) }); }, rr(500, 1800)); }
  bolt = Math.max(0, bolt - raw * 1.9);
  const b = (calm.matches ? .25 : 1) * bolt * (bolt > .72 || bolt < .5 ? 1 : .2);
  const sky = G.weather?.now || 'day', air = AIR[sky] || AIR.day;
  if (sky == 'rain') boltT -= raw;   // twice the lightning in the rain
  U.top.value.copy(N.top).lerp(BOLT, b * .5); U.low.value.copy(under ? DEEP : N.low).lerp(BOLT, b * .3);
  if (air[1] && !under) U.low.value.lerp(K.set(air[1]), air[2]);
  if (S().panic && S().phase == 'hunt' && !calm.matches) U.low.value.lerp(BLOOD, Math.max(0, Math.sin(t * 7)) * .6);
  f.color.copy(U.low.value);
  f.near = under ? -4 : N.fog[0]; f.far = under ? 24 : sightless() ? BLIND : N.fog[1] * (r == 'monster' ? 1.45 : r == 'ghost' ? 1.4 : 1) * (1 - gloom * .18) * (r == 'monster' || r == 'ghost' ? (1 + air[0]) / 2 : air[0]);
  env.sun.color.copy(N.sun); env.sun.intensity = N.power * (sky == 'day' ? 1 : .7) + b * 2.2;
  env.hemi.color.copy(N.up); env.hemi.groundColor.copy(N.down); env.hemi.intensity = N.hemi * (r == 'monster' || r == 'ghost' ? 3 : 1) + b * .9;
  U.dark.value = 1;
  env.clouds.visible = false;
  // under water the sky belongs to the water (js/world/water.js)
  env.sky.material.uniforms.a = U.top; env.sky.material.uniforms.b = U.low;
  // what the fog hides need not be drawn. A map with a moon of its own hangs it further out
  const far = N.own ? 420 : f.far + 8;
  if (Math.abs(G.cam.far - far) > .5) { G.cam.far = far; G.cam.updateProjectionMatrix(); }
  moon.visible = !N.own;
  if (!N.own) { moon.position.copy(G.cam.position).addScaledVector(N.moon, 30); moon.lookAt(G.cam.position); glows.put(A.copy(G.cam.position).addScaledVector(N.moon, f.far + 4), K.set('#8fa8ff'), 24, .3); }
}
function prepare() {
  const q = G.world.map?.night, own = q?.top, n = { ...NIGHT, ...own ? q : {} }, c = x => new THREE.Color(x);
  N = { own: !!own, top: c(n.top), low: c(n.low), fog: n.fog, sun: c(n.sun[0]), power: n.sun[1], up: c(n.hemi[0]), down: c(n.hemi[1]), hemi: n.hemi[2], moon: V(...n.moon).normalize() };
  // the map made for this is the darkest, whatever it asks for
  if (own) { N.fog = [1, Math.min(14, n.fog[1])]; N.power *= .22; N.hemi *= .26; N.top.multiplyScalar(.35); N.low.multiplyScalar(.2); }
  findLamps();
}
function day() {
  if (!dark) return;
  dark = false;
  root.visible = false;
  if (hand) hand.visible = false;
  undress();
  TORCH.value = U.dark.value = 0;
  if (claws) claws.visible = false;
  G.world.day();
  G.world.env.clouds.visible = !G.world.map.stars && !G.world.map.night;
  G.cam.far = 420; G.cam.updateProjectionMatrix();
}

// ---------- called from js/horror.js ----------
export const flash = (p, dir) => {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), dir.lengthSq() ? dir : V(0, 0, -1));
  flashes.push({ p: V(p.p.x, p.p.y + 1.7, p.p.z).addScaledVector(dir, .8), q, t: 0, mine: p.id === G.me });
};
export function boo(p) {
  const at = V(p.x, p.y + 1.5, p.z), o = ghosts.reduce((a, b) => (b.visible && (!a || b.position.distanceTo(p) < a.position.distanceTo(p)) ? b : a), null);
  if (o && o.position.distanceTo(p) < 2) o.boo = 1;
  G.fx?.ring?.(at, 6, .55, '#9fc4ff', 0);
  for (let i = 0; i < 8; i++) G.fx?.puff?.({ p: at.clone(), v: V(rr(-4, 4), rr(-1, 3), rr(-4, 4)), drag: 3, s: rr(.2, .4), grow: .2, c: '#dff0ff', c2: '#6f8fe0', op: .5, life: .7 });
}
export function slip(m) {
  G.monkes?.get?.(m.id)?.anim.pop(-9);
  const p = V(m.p.x, m.p.y + .2, m.p.z);
  G.fx?.ring?.(p, 3, .4, '#ffcb1f');
  for (let i = 0; i < 9; i++) G.fx?.spark?.({ p: V(p.x, p.y + 1.4, p.z), v: V(rr(-6, 6), rr(3, 9), rr(-6, 6)), g: 14, s: .8, line: .8, c: i % 2 ? '#ffcb1f' : '#fff6e6', life: .5 });
}
// two small eyes out there that look back, and are gone when one goes to see
export const stare = (p, secs) => { eyes = { p, t: 0, secs, y: rr(.16, .24), s: rr(.5, .8) }; };
function drawEyes(raw) {
  if (!eyes) return;
  const d = eyes.p.distanceTo(G.cam.position);
  if ((eyes.t += raw) > eyes.secs || d < 7) { eyes = null; return; }
  const k = Math.min(1, eyes.t * 2, (eyes.secs - eyes.t) * 6) * (eyes.t % 1.7 < .12 ? 0 : 1);
  A.set(1, 0, 0).applyQuaternion(G.cam.quaternion).multiplyScalar(eyes.y);
  for (const s of [-1, 1]) glows.put(C.copy(eyes.p).addScaledVector(A, s), K.set('#e8ffb0'), eyes.s, k * .9);
}
export function round() {
  eyes = null; ripples.length = flashes.length = 0; boltT = rr(8, 16); did = -9;
  for (const q of fx.splice(0)) { q.o.visible = false; if (!q.jaws) rakes[q.color].push(q.o); }
}

export function init(g) {
  G = g;
  root = new THREE.Group(); root.visible = false;
  G.scene.add(root);
  glows = makeGlows();
  const cone = fade(new THREE.CylinderGeometry(1, .05, 1, 18, 5, true).translate(0, .5, 0).rotateX(-Math.PI / 2), (x, y, z) => (1 + z) ** 1.5);
  const pool = fade(new THREE.RingGeometry(0, 1, 26, 5).rotateX(-Math.PI / 2), (x, y, z) => (1 - Math.min(1, Math.hypot(x, z))) ** 1.4);
  cones = many(cone, light(), 40); pools = many(pool, light({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), LAMPS + 8);
  rings = many(fade(new THREE.RingGeometry(.8, 1, 30), () => 1), light({ depthTest: false }), RINGS);
  cones.renderOrder = 6; rings.renderOrder = 8; pools.renderOrder = 2;
  const q = things();
  bats = many(q.bat, toon(), 16, .03); peels = many(q.peel, toon(), 24, .03); torches = many(torchShape(), toon(), 8, .02); posts = many(lanternShape(), toon(), 9, .035);
  beast = makeBeast();
  rakes = { red: Array.from({ length: 6 }, () => makeRake('#e0103c')), pink: Array.from({ length: 4 }, () => makeRake('#ff3db0')) };
  jaws = fangs(); jaws.visible = false; root.add(jaws);
  for (let i = 0; i < 8; i++) ghosts.push(makeGhost());
  const disc = (r, c, x = 0, y = 0, z = 0) => [new THREE.CircleGeometry(r, 30).translate(x, y, z), c];
  moon = new THREE.Mesh(paint([disc(4.2, '#ffefb8'), disc(.8, '#e5cf8e', -1.3, 1, .01), disc(.5, '#e5cf8e', 1.2, -.9, .01), disc(.35, '#e5cf8e', .6, 1.9, .01), disc(.6, '#e5cf8e', -.6, -1.8, .01)]).geo, basic({ depthWrite: false, depthTest: false }));
  moon.renderOrder = -9; moon.frustumCulled = false;
  root.add(moon);
}
export function reset(mode) {
  round();
  if (mode != 'horror') return day();
  prepare();
}
export function update(dt) {
  const raw = G.raw || 0;
  t += raw;
  // the winners stand in the light
  if (G.screen == 'results' || G.screen == 'unlocked') return day();
  dark = root.visible = true;
  for (const o of [cones, pools, bats, peels, torches, rings]) o.count = 0;
  night(raw);
  drawLamps(raw);
  monster(raw);
  myClaws();
  drawActs(raw);
  drawPlayers(raw);
  drawThings();
  drawEyes(raw);
  for (const o of [cones, pools, bats, peels, torches, rings, glows]) o.done();
}
