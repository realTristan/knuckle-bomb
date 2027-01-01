// What Horror looks like: night and fog over any map, lamps that flicker, torches, the monster's fur and eyes, ghosts, and the
// things on the floor. Only looks, nothing here is known to the rules. The lights are the ones the map has anyway: a new one
// would make the graphics card build every material again. What a map may bring for it is in js/maps/README.md.
import * as THREE from 'three';
import { V, clamp, rng, rr } from '../core.js';
import { toon, inkMat, TORCH } from '../toon.js';
import { U } from '../world/build.js';
import { paint } from '../rules.js';

// maps that say nothing about the night get this one
const NIGHT = { top: '#070b1e', low: '#1a2440', fog: [1.5, 22], sun: ['#9db8ff', .4], hemi: ['#7088d8', '#241d3c', .3], moon: [40, 62, 35] };
const DEEP = new THREE.Color('#06223a'), BOLT = new THREE.Color('#b9c8ff'), LAMP = new THREE.Color('#ffc45c');
const FUR = new THREE.Color('#120a22'), MOSTGLOW = 96, LAMPS = 24;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const UP = V(0, 1, 0), A = V(), B = V(), C = V(), Q = new THREE.Quaternion(), ONE = new THREE.Quaternion(), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), K = new THREE.Color();

let G, root, N = null, dark = false, lamps = [], t = 0, bolt = 0, gloom = 0, boltT = 20, out = false;
let moon, glows, cones, pools, posts, bats, peels, torches, rings, beast, hand, ghosts = [], ripples = [], flashes = [], eyes = null, lastRip = new Map();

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
// The monke it was, gone dark, with a mane, crooked horns, back spikes, and a face that is only light
function makeBeast() {
  const c = ['#1d1236', '#2a1a4c', '#3c2568'], r = rng(4), head = [], back = [], face = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + r() * .2, s = Math.sin(a), q = Math.cos(a), l = .5 + r() * .34;
    head.push([tuft(s * .52, 2.24 + q * .5, -.02 - r() * .18, s * l, q * l * .75 - .12, -.42 - r() * .3, .17), c[i % 3]]);
  }
  for (let i = 0; i < 9; i++) head.push([tuft((i - 4) * .1, 1.72, .52 + .1 * Math.cos(i - 4), (i - 4) * .05, -.34 - r() * .2, .1, .085), c[i % 3]]);
  for (const s of [-1, 1]) {
    head.push([tuft(s * .34, 2.68, .05, s * .34, .42, -.02, .15), '#d8c9a4'], [tuft(s * .66, 3.06, .03, -s * .1, .5, .1, .1), '#fff0cf'], [tuft(s * .82, 2.3, 0, s * .72, .3, -.22, .2), c[1]]);
    // a slanted eye with a slit in it
    face.push([at(new THREE.SphereGeometry(.2, 14, 10).scale(1, .62, .4), s * .25, 2.24, .86, 0, s * .22, s * .42), '#ffd21f'], [at(new THREE.SphereGeometry(.07, 8, 8).scale(.6, 1.5, .6), s * .235, 2.235, .935), '#c4102f']);
  }
  // a grin from ear to ear: one row of teeth up, one down
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .105, y = 1.83 + x * x * .62, z = .93 - x * x * .9;
    for (const s of [-1, 1]) face.push([at(new THREE.ConeGeometry(.058, i % 2 ? .13 : .19, 4), x + (s > 0 ? .05 : 0), y + s * .05, z, 0, 0, s > 0 ? Math.PI : 0), '#fff3c4']);
  }
  for (let i = 0; i < 7; i++) for (const s of [-1, 0, 1]) back.push([tuft(s * .3, 1.75 - i * .15, -.34 - (s ? 0 : .08), s * .3, .2 - i * .05, -.62 + i * .03 - (s ? 0 : .22), .14), c[(i + s + 3) % 3]]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) back.push([tuft(s * (.42 + i * .03), 1.62, .16 - i * .12, s * .5, .1 - i * .03, -.1, .13), c[i % 3]]);
  const mat = toon(), ink = inkMat(.03), fur = l => { const g = paint(l), o = new THREE.Mesh(g.geo, mat); o.add(new THREE.Mesh(g.ink, ink)); return o; };
  const b = { head: fur(head), back: fur(back), face: new THREE.Mesh(paint(face).geo, basic()), body: null };
  for (const k of ['head', 'back', 'face']) b[k].traverse(o => { o.frustumCulled = false; });
  return b;
}
function undress() {
  if (!beast.body) return;
  for (const k of ['head', 'back', 'face']) beast[k].removeFromParent();
  if (beast.body.hat) beast.body.hat.visible = true;
  beast.body = null;
}
function monster(dt) {
  const D = S(), m = D.phase != 'wait' && G.monkes.get(D.monster), p = G.players.get(D.monster);
  if (!m?.body || !p) return undress();
  // the body is built again when its clothes change
  if (beast.body !== m.body) {
    undress();
    beast.body = m.body;
    for (const [k, b] of [['head', 'head'], ['face', 'head'], ['back', 'chest']]) { const r = m.body.rest[b]; beast[k].position.set(-r.x, -r.y, -r.z); m.body.bones[b].add(beast[k]); }
  }
  // no funny hats on a monster
  if (m.body.hat) m.body.hat.visible = false;
  if (!m.g.visible) return;
  if (!(m.fl > .05)) { m.u.uC.value.copy(FUR); m.u.uF.value = .93; }
  const w = Math.hypot(p.v.x, p.v.z), shut = D.blind > G.time;
  beast.back.rotation.set(Math.sin(t * 9) * .03 * Math.min(1, w / 8), 0, Math.sin(t * 1.7) * .03);
  beast.head.rotation.z = Math.sin(t * 2.3) * .025;
  // it blinks now and then, and does not look at all after a flash
  const k = shut ? .08 : t % 4.3 < .12 ? .1 : 1;
  beast.face.scale.y += (k - beast.face.scale.y) * Math.min(1, dt * 30);
  beast.face.position.y = -m.body.rest.head.y + 2.24 * (1 - beast.face.scale.y);
  const h = m.body.bones.head, r = m.body.rest.head;
  h.updateWorldMatrix(true, false);
  for (const s of [-1, 1]) glows.put(A.set(s * .26, 2.24 - r.y, .95 - r.z).applyMatrix4(h.matrixWorld), K.set('#ff5a1e'), shut ? .6 : 1.9 + Math.sin(t * 7) * .15, shut ? .2 : .75);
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
  for (const l of lamps) {
    const d = l.p.distanceTo(c);
    if (d > far + 12) continue;
    const seen = clamp(1.25 - d / (far + 12), 0, 1), bad = l.i % 4 == 1 ? (Math.sin(t * 31) + Math.sin(t * 7.3 + l.i) > 1.1 ? .15 : 1) : 1;
    // the light does not like the monster: it trembles, and dies when it stands below
    const e = m ? m.p.distanceTo(l.p) : 99, shy = e < 7.5 ? 0 : e < 15 ? (Math.sin(t * 41 + l.i) + Math.sin(t * 17) > .2 ? .25 : 1) : 1;
    const k = (l.fire ? .85 + Math.sin(t * 11) * .1 + Math.sin(t * 17) * .07 : gone ? 0 : bad * shy * (.93 + Math.sin(t * 9 + l.i) * .05)) * seen;
    if (k < .02) continue;
    glows.put(l.p, l.c, l.fire ? 7 : 3.4, k * .8);
    const r = l.fire ? 9 : l.r, h = l.p.y - l.y;
    pools.put(A.set(l.p.x, l.y, l.p.z), ONE, V(r, 1, r), K.copy(l.c).multiplyScalar(k * .42));
    if (!l.fire && h > 1.2) cones.put(l.p, Q.setFromUnitVectors(C.set(0, 0, -1), A.set(0, -1, 0)), V(r * .55, r * .55, h), K.copy(l.c).multiplyScalar(k * .13));
  }
}

// ---------- what others carry ----------
function drawPlayers(raw) {
  const D = S(), me = G.self(), mine = D.phase == 'wait' ? '' : G.horror.role(G.me);
  let g = 0;
  for (const p of G.players.values()) {
    if (p.dummy || D.phase == 'wait') continue;
    const r = G.horror.role(p.id);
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
    if (r == 'runner' && p !== me && p.alive && !D.hid[p.id]) {
      const k = clamp(1.3 - p.p.distanceTo(G.cam.position) / 42, 0, 1) * (Math.sin(t * 43 + p.p.x) > -.96 ? 1 : .2);
      Q.setFromEuler(E.set(p.pitch, p.yaw, 0));
      A.set(.55, 0, -.5).applyAxisAngle(UP, p.yaw).add(p.p).setY(p.p.y + 1.5);
      torches.put(A, Q, 1.15);
      // a small warm light round everybody who runs
      pools.put(V(p.p.x, G.world.float(p.p.x, p.p.z, p.p.y + .6) + .08, p.p.z), ONE, V(4, 1, 4), K.set('#ffb45c').multiplyScalar(.3 * k));
      const tip = V(0, 0, -.52).applyQuaternion(Q).add(A);
      cones.put(tip, Q, V(2.4, 2.4, 8), K.set('#ffe9b0').multiplyScalar(.16 * k));
      glows.put(tip, K.set('#ffe9b0'), 1.1, .9 * k);
    }
    // loud feet: the monster sees rings go out from there, through walls
    if (mine == 'monster' && r == 'runner' && p.alive && !D.hid[p.id] && D.phase == 'hunt' && p.p.distanceTo(me.p) < 32 && (p.jet || Math.hypot(p.v.x, p.v.z) > 8.5) && t - (lastRip.get(p.id) || 0) > .6) {
      lastRip.set(p.id, t);
      if (ripples.length < 14) ripples.push({ p: V(p.p.x, p.p.y + 1.3, p.p.z), t: 0 });
    }
  }
  for (; g < ghosts.length; g++) ghosts[g].visible = false;
  for (let i = ripples.length; i--;) {
    const q = ripples[i], k = (q.t += raw) / 1.1;
    if (k >= 1) { ripples.splice(i, 1); continue; }
    rings.put(q.p, G.cam.quaternion, .5 + k * 2.6, K.set('#ff7a3c').multiplyScalar((1 - k) * .8));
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
  if (on_) holdTorch(me);
  if (hand) hand.visible = on_;
  const scared = D.close < 9 ? (Math.sin(t * 37) + Math.sin(t * 13.7) > 1.15 ? .25 : 1) : 1, f = flashes.find(q => q.mine);
  const want = on_ || mine == 'runner' && me?.alive ? (D.hid[G.me] ? .2 : scared) : .22;
  TORCH.value += (want - TORCH.value) * Math.min(1, raw * 22);
  if (f) TORCH.value = Math.max(TORCH.value, 3.4 * (1 - f.t / .35));
}
function drawThings() {
  const D = S(), see = D.phase != 'wait' && G.horror.role(G.me) != 'monster';
  if (see) for (const q of D.items) {
    if (G.time < q.back) continue;
    const y = G.world.float(q.p.x, q.p.z, q.p.y + .6) + .35 + Math.sin(t * 2.2 + q.p.x) * .1;
    (q.k == 'bat' ? bats : peels).put(A.set(q.p.x, y, q.p.z), Q.setFromAxisAngle(UP, t * 1.5 + q.p.z), q.k == 'bat' ? 1 : .85);
    glows.put(A.setY(y + .35), K.set(q.k == 'bat' ? '#4be1ff' : '#ffcb1f'), 2, .34 + Math.sin(t * 3 + q.p.x) * .08);
  }
  for (const q of D.peels) peels.put(q.p, Q.setFromAxisAngle(UP, q.p.x * 7), 1);
}

// ---------- night ----------
function night(raw) {
  const W = G.world, env = W.env, f = G.scene.fog, r = S().phase == 'wait' ? '' : G.horror.role(G.me), under = W.map.deep && G.cam.position.y < W.map.deep;
  // now and then the sky lights up, and a moment later one hears it
  if ((boltT -= raw) < 0) { boltT = rr(19, 42); bolt = 1; setTimeout(() => { if (dark) G.audio?.play?.('horror_thunder', { own: true, vol: rr(.4, .9) }); }, rr(500, 1800)); }
  bolt = Math.max(0, bolt - raw * 1.9);
  const b = (calm.matches ? .25 : 1) * bolt * (bolt > .72 || bolt < .5 ? 1 : .2);
  U.top.value.copy(N.top).lerp(BOLT, b * .5); U.low.value.copy(under ? DEEP : N.low).lerp(BOLT, b * .3);
  f.color.copy(U.low.value);
  f.near = under ? -4 : N.fog[0]; f.far = under ? 24 : N.fog[1] * (r == 'monster' ? 1.45 : r == 'ghost' ? 1.4 : 1) * (1 - gloom * .18);
  env.sun.color.copy(N.sun); env.sun.intensity = N.power + b * 2.2;
  env.hemi.color.copy(N.up); env.hemi.groundColor.copy(N.down); env.hemi.intensity = N.hemi * (r == 'monster' ? 1.5 : 1) + b * .9;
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
  if (own) { N.fog = [1, Math.min(17, n.fog[1])]; N.power *= .5; N.hemi *= .55; N.top.multiplyScalar(.6); N.low.multiplyScalar(.42); }
  findLamps();
}
function day() {
  if (!dark) return;
  dark = false;
  root.visible = false;
  if (hand) hand.visible = false;
  undress();
  TORCH.value = U.dark.value = 0;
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
export function round() { eyes = null; ripples.length = flashes.length = 0; lastRip.clear(); boltT = rr(8, 16); }

export function init(g) {
  G = g;
  root = new THREE.Group(); root.visible = false;
  G.scene.add(root);
  glows = makeGlows();
  const cone = fade(new THREE.CylinderGeometry(1, .05, 1, 18, 5, true).translate(0, .5, 0).rotateX(-Math.PI / 2), (x, y, z) => (1 + z) ** 1.5);
  const pool = fade(new THREE.RingGeometry(0, 1, 26, 5).rotateX(-Math.PI / 2), (x, y, z) => (1 - Math.min(1, Math.hypot(x, z))) ** 1.4);
  cones = many(cone, light(), 40); pools = many(pool, light({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), LAMPS + 8);
  rings = many(fade(new THREE.RingGeometry(.8, 1, 30), () => 1), light({ depthTest: false }), 14);
  cones.renderOrder = 6; rings.renderOrder = 8; pools.renderOrder = 2;
  const q = things();
  bats = many(q.bat, toon(), 16, .03); peels = many(q.peel, toon(), 24, .03); torches = many(torchShape(), toon(), 8, .02); posts = many(lanternShape(), toon(), 9, .035);
  beast = makeBeast();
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
  drawPlayers(raw);
  drawThings();
  drawEyes(raw);
  for (const o of [cones, pools, bats, peels, torches, rings, glows]) o.done();
}
