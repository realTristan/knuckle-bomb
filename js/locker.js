import * as THREE from 'three';
import { V, clamp, rr, pick, WEAPONS, SKINS, FITS, CHARS } from './core.js';
import { HEAT, FX, toon } from './toon.js';
import { makeAnim } from './anim.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GUNS = Object.keys(WEAPONS).filter(k => !WEAPONS[k].power);
let G, A;

// ---------- monke on show: used by the stage, the home screen and the podium ----------
const REST = { play: 'rest' };
// stand-ins for a build without the rigged bodies
const FACE = { 0: ['L0'], 1: ['a0', 'h0', 'jet'], 2: ['a2', 'h2', 'jet'], 3: ['a1', 'h1', 'jet'] };
export function showMonke(look) {
  const g = new THREE.Group(), o = { g, look: {} };
  let parts = [], anim = null, mat = null;
  const drop = () => {
    for (const p of parts) g.remove(p);
    if (parts.rig) parts.rig.dispose?.();
    mat?.dispose(); mat = null; parts = []; anim = null;
  };
  o.set = l => {
    if (l.char === o.look.char && l.fit === o.look.fit) return;
    drop();
    o.look = { char: l.char, fit: l.fit };
    const rig = A.has(`m${l.char}_${l.fit == 5 ? 0 : l.fit}`) && A.body(l.char, l.fit);
    if (rig) {
      parts = [rig]; parts.rig = rig; g.add(rig);
      rig.traverse(m => { m.castShadow = false; });
      anim = makeAnim(rig);
      anim.update(.016, REST);
    } else {
      mat = toon({ skin: l.fit == 5 ? 3 : 0 });
      const keys = l.fit ? ['L' + (l.fit == 5 ? 0 : l.fit)] : FACE[l.char] || FACE[0];
      parts = keys.filter(k => A.has(k)).map(k => A.mesh(k, mat));
      for (const p of parts) { p.castShadow = false; g.add(p); }
    }
    o.anim = anim;
  };
  // s is the state anim.js documents
  o.tick = (dt, s) => anim?.update(dt, s);
  o.drop = () => { drop(); g.removeFromParent(); };
  o.set(look);
  return o;
}

// ---------- weapon centred on its own box and scaled to one length ----------
const box = new THREE.Box3(), tmp = V(), fitCache = {};
function buildGun(k, s) {
  return A.has(k) ? A.gun(k, s) : G.weapons?.model?.(k, s) || null;
}
function showGun(k, s, len = 3.5) {
  const m = buildGun(k, s), g = new THREE.Group();
  if (!m) return { g, k, s, animate() {} };
  const f = fitCache[k] || (fitCache[k] = (() => {
    const b = buildGun(k, 0);
    b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.setScalar(1);
    b.updateMatrixWorld(true);
    box.setFromObject(b);
    const c = box.getCenter(V()), d = box.getSize(tmp);
    return { c, s: 1 / Math.max(d.z, d.y * 1.6, d.x * 1.4, .01) };
  })());
  m.position.set(-f.c.x, -f.c.y, -f.c.z);
  const q = new THREE.Group();
  q.scale.setScalar(f.s * len); q.add(m); g.add(q);
  return { g, k, s, m, animate: t => m.animate?.(t) };
}

// ---------- pictures: every card and icon is rendered from the real model, once ----------
const TW = 232, TH = 190, cache = new Map(), queue = [], wait = new Map();
let studio, tcam, tkey;
const paint = (c, src) => {
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  c.dataset.ready = '1';
};
function request(key, first) {
  if (wait.has(key)) return;
  wait.set(key, []);
  first ? queue.unshift(key) : queue.push(key);
}
// points a canvas at a picture. keys: gun:rpg:3  fit:2:0 (outfit, monke)  char:1
export function setPic(c, key, first) {
  if (c._key === key) return;
  c._key = key;
  const src = cache.get(key);
  if (src) return paint(c, src);
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  delete c.dataset.ready;
  request(key, first);
  wait.get(key).push(c);
}
export function pic(key, w = TW, first) {
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round(w * TH / TW);
  c.className = 'pic'; c.setAttribute('aria-hidden', 'true');
  setPic(c, key, first);
  return c;
}
function lights(s) {
  s.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
  const l = new THREE.DirectionalLight('#fff3dc', 2.9);
  l.position.set(5, 9, 8);
  s.add(l);
}
function snapOne() {
  const key = queue.shift();
  if (!key) return false;
  const [kind, a, b] = key.split(':'), gl = G.gl, cv = gl.domElement;
  if (cv.width < TW || cv.height < TH) { queue.unshift(key); return false; }
  if (!studio) {
    studio = new THREE.Scene(); lights(studio);
    tcam = new THREE.PerspectiveCamera(30, TW / TH, .1, 60);
    tkey = new THREE.Group(); studio.add(tkey);
  }
  let it;
  if (kind == 'gun') {
    it = showGun(a, +b, 4.6);
    it.animate(1.1);
    it.g.rotation.set(.3, .95, 0);
    tcam.position.set(0, .05, 6.9); tcam.lookAt(0, .05, 0);
  } else {
    const fit = kind == 'fit' ? +a : 0;
    it = showMonke({ char: kind == 'char' ? +a : +b || 0, fit });
    it.g.rotation.y = .25;
    it.tick(.016, REST);
    const tall = fit == 1;
    tcam.position.set(0, 2.2, tall ? 8.4 : 7.1); tcam.lookAt(0, tall ? 1.95 : 1.7, 0);
  }
  tkey.add(it.g);
  const old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(), r = gl.getPixelRatio();
  gl.setClearColor(0, 0);
  gl.setViewport(0, 0, (TW + .01) / r, (TH + .01) / r);
  gl.setScissor(0, 0, (TW + .01) / r, (TH + .01) / r);
  gl.setScissorTest(true);
  gl.render(studio, tcam);
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  c.getContext('2d').drawImage(cv, 0, cv.height - TH, TW, TH, 0, 0, TW, TH);
  gl.setScissorTest(false);
  gl.setViewport(0, 0, G.W, G.H);
  gl.setClearColor(old, oa);
  tkey.clear();
  it.drop?.();
  cache.set(key, c);
  for (const t of wait.get(key) || []) if (t._key === key) paint(t, c);
  wait.delete(key);
  return true;
}
let snapT = 0;
// a couple of pictures per frame in menus, one now and then while playing
export function snapSome() {
  if (!queue.length) return;
  const now = performance.now();
  if (G.canPlay()) { if (now - snapT < 250) return; snapT = now; snapOne(); return; }
  do snapOne(); while (queue.length && performance.now() - now < 5);
}

// ---------- unlocking ----------
export const unlocked = (kind, i) => kind == 'skin' ? G.save.data.splats >= SKINS[i][1]
  : kind == 'fit' ? G.save.data.wins >= FITS[i][1] : true;
// the closest thing still locked: { kind, i, have, need, unit, name, key }
export function nextUnlock() {
  const d = G.save.data, all = [];
  const s = SKINS.findIndex(x => d.splats < x[1]), f = FITS.findIndex(x => d.wins < x[1]);
  if (s > 0) all.push({ kind: 'skin', i: s, have: d.splats, need: SKINS[s][1], unit: 'splats',
    name: SKINS[s][0], key: `gun:${d.load[0]}:${s}` });
  if (f > 0) all.push({ kind: 'fit', i: f, have: d.wins, need: FITS[f][1], unit: 'wins',
    name: FITS[f][0], key: `fit:${f}:${d.char}` });
  return all.sort((a, b) => b.have / b.need - a.have / a.need)[0] || null;
}
const num = n => n.toLocaleString('en-US');
const units = (n, u) => num(n) + ' ' + (n == 1 ? u.slice(0, -1) : u);

// ---------- the 3D stage ----------
let scene, cam, fx, puffs = [], built = false;
const rect = { x: 0, y: 0, w: 1, h: 1 }, view = { hw: 4, top: 4, d: 10 };
const UP = V(0, 1, 0), FW = V(0, 0, 1), q0 = new THREE.Quaternion(), e0 = new THREE.Euler();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = V();

function thing(o) {
  const g = new THREE.Group(), turn = new THREE.Group(), body = new THREE.Group();
  g.add(turn); turn.add(body);
  const s = new THREE.Mesh(new THREE.CircleGeometry(1, 32),
    new THREE.MeshBasicMaterial({ color: '#1c1230', transparent: true, opacity: .35, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  scene.add(s, g);
  return Object.assign({ g, turn, body, blob: s, mode: 'rest', p: V(), v: V(), yaw: 0, pitch: 0,
    yawV: 0, w: V(), ax: 0, axv: 0, ay: 0, ayv: 0, t: 0, still: 0, idle: 9, from: V(), act: '', actT: 0,
    home: V(), bounces: 0, kick: 0 }, o);
}
let M, N; // monke, gun
function build() {
  built = true;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#2c1c5c');
  lights(scene);
  cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshLambertMaterial({ color: '#3a2778' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.3;
  scene.add(floor);
  const ped = (c, x, r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .18, .3, 48), new THREE.MeshLambertMaterial({ color: c }));
    const ink = new THREE.Mesh(new THREE.CylinderGeometry(r + .05, r + .23, .36, 48),
      new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }));
    m.position.set(x, -.15, 0); m.add(ink); scene.add(m);
    return m;
  };
  M = thing({ r: 1.05, half: 1.5, big: 1 });
  N = thing({ r: .75, half: .7, big: 0 });
  M.home.set(-1.9, 1.5, 0); N.home.set(2.1, 1.95, 0);
  ped('#ffcb1f', M.home.x, 1.75); ped('#ee2f78', N.home.x, 1.35);
  M.p.copy(M.home); N.p.copy(N.home);
  fx = FX(60); scene.add(fx.m);
}
const look = { char: 0, fit: 0, skin: 0 }, stageGuns = new Map();
let gunKey = 'minigun', shownGun = null;
function dress(pop) {
  if (!M.show) {
    M.show = showMonke(look);
    M.show.g.position.y = -M.half;
    M.body.add(M.show.g);
  } else M.show.set(look);
  const id = gunKey + look.skin;
  if (shownGun?.id !== id) {
    if (shownGun) N.body.remove(shownGun.g);
    if (!stageGuns.has(id)) stageGuns.set(id, Object.assign(showGun(gunKey, look.skin), { id }));
    shownGun = stageGuns.get(id);
    N.body.add(shownGun.g);
  }
  if (pop == 'gun') { N.ayv += 7; N.kick = 0; }
  if (pop == 'monke') { M.ayv += 7; act('dance', 2.2); if (M.show.anim) M.show.anim.danceK = Math.random() * 4 | 0; }
}
function act(k, s) { M.act = k; M.actT = s; }

const play = (n, o) => G.audio?.play?.(n, o);
function puff(p, n, size, heat) {
  if (calm) n = Math.min(n, 2);
  for (let i = 0; i < n && puffs.length < 60; i++) puffs.push({
    p: p.clone(), v: V(rr(-3, 3), rr(.5, 3), rr(-1, 2)), sz: size * rr(.7, 1.2), s0: size, rot: rr(0, 6.28),
    seed: i % 4, age: 0, life: rr(.35, .6), heat: heat || 0, h0: heat || 0, cl: '#ffffff', cd: '#b9a5e8', op: .9 });
}
function layout() {
  if (!stageEl) return;
  const b = stageEl.getBoundingClientRect();
  rect.x = b.left; rect.y = b.top; rect.w = Math.max(80, b.width); rect.h = Math.max(80, b.height);
  const a = rect.w / rect.h, k = Math.tan(15 * Math.PI / 180);
  // room for the buttons above and below
  view.d = Math.max(2.3 / k * rect.h / Math.max(150, rect.h - 150), 4.35 / (k * a));
  view.hw = view.d * k * a; view.hh = view.d * k;
  cam.aspect = a;
  cam.position.set(0, 1.9 + view.d * .07, view.d);
  cam.lookAt(0, 1.75, 0);
  cam.setViewOffset(rect.w, rect.h, -rect.x, -rect.y, G.W, G.H);
  cam.updateMatrixWorld();
}

// ---------- grab, spin, fling ----------
let grab = null, stageEl = null;
function aim(e) {
  ndc.set(e.clientX / G.W * 2 - 1, 1 - e.clientY / G.H * 2);
  ray.setFromCamera(ndc, cam);
  return ray.ray;
}
const sph = new THREE.Sphere();
function under(e) {
  const r = aim(e);
  let best = null, bd = 1e9;
  for (const o of [M, N]) {
    if (o.mode == 'back') continue;
    for (let i = -1; i < 2; i++) {
      // three balls along the body, or along the barrel
      sph.center.copy(o.big ? UP : FW).applyQuaternion(o.turn.quaternion).multiplyScalar(i * (o.big ? .85 : 1.05)).add(o.p);
      sph.radius = o.big ? 1.05 : .75;
      if (r.intersectSphere(sph, hit)) {
        const d = hit.distanceTo(r.origin);
        if (d < bd) { bd = d; best = o; }
      }
    }
  }
  return best;
}
function toPlane(e, out) {
  aim(e);
  plane.setComponents(0, 0, 1, -.9);
  if (!ray.ray.intersectPlane(plane, out)) out.copy(M.p);
  out.x = clamp(out.x, -view.hw, view.hw);
  return out;
}
function down(e) {
  if (e.button > 0 || grab) return;
  const o = under(e);
  if (!o) return;
  stageEl.setPointerCapture?.(e.pointerId);
  grab = { o, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(),
    at: V(), lt: performance.now(), px: o.r * rect.h / (view.hh * 2) };
  o.yawV = 0; o.idle = 0;
  stageEl.classList.add('grab');
  if (o.mode == 'fly') lift(o, e);
}
function lift(o, e) {
  o.mode = 'held';
  toPlane(e, grab.at);
  if (o.big) { act('flail', 99); play('yell', { own: 1, vol: .7 }); } else play('fling', { own: 1, vol: .6 });
  o.ayv += 4;
}
function move(e) {
  if (!grab) { stageEl.classList.toggle('over', e.pointerType == 'mouse' && !!under(e)); return; }
  if (e.pointerId != grab.id) return;
  const o = grab.o, now = performance.now(), dt = Math.max(1, now - grab.lt);
  const dx = e.clientX - grab.x, dy = e.clientY - grab.y, speed = Math.hypot(dx, dy) / dt;
  grab.x = e.clientX; grab.y = e.clientY; grab.lt = now;
  if (o.mode == 'held') { toPlane(e, grab.at); return; }
  if (o.mode != 'rest') return;
  const tx = Math.abs(e.clientX - grab.x0), ty = Math.abs(e.clientY - grab.y0);
  // gentle drag spins. A hard yank, or pulling well past the edge, picks it up
  if (speed > 2.2 && tx + ty > 50 || ty > grab.px * 1.1 || tx > grab.px * 2.4) { lift(o, e); return; }
  o.yaw += dx * .011; o.yawV = dx * .011 / dt * 1000;
  if (!o.big) o.pitch = clamp(o.pitch + dy * .006, -.9, .9);
}
function up(e) {
  if (!grab || e.pointerId != grab.id) return;
  const o = grab.o, now = performance.now();
  const small = Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 9 && now - grab.t0 < 350;
  if (o.mode == 'held') {
    if (now - grab.lt > 90) o.v.multiplyScalar(.4);
    fling(o, clampV(o.v.multiplyScalar(1.15), 20));
  } else if (small && e.type == 'pointerup') poke(o);
  else if (now - grab.lt > 90) o.yawV = 0;
  grab = null;
  stageEl.classList.remove('grab');
}
const clampV = (v, m) => v.clampLength(0, m);
function fling(o, v) {
  o.mode = 'fly'; o.v.copy(v); o.t = 0; o.still = 0; o.bounces = 0;
  o.w.set(rr(-2, 2), -v.x * .25 + rr(-1, 1), -v.x * .5);
  const s = v.length();
  if (o.big) { act('flail', 99); if (s > 6) play('yell', { own: 1, pitch: rr(.9, 1.3) }); }
  if (s > 3) play('fling', { own: 1 });
}
function poke(o) {
  o.ayv -= 9; o.idle = 0;
  play(o.big ? pick(['bubble', 'yell', 'pop']) : 'hit', { own: 1, vol: .6, pitch: rr(1, 1.4) });
  if (o.big) { M.show.anim?.emote(pick(['laugh', 'wave', 'flex', 'flip', 'clap'])); M.actT = 0; }
  else o.yawV += rr(-5, 5);
}
function pop() {
  if (N.mode != 'rest') return;
  const a = V(0, 0, 1.6).applyQuaternion(N.turn.quaternion).add(N.p);
  play(gunKey, { own: 1, vol: .7 });
  N.kick = 1; N.ayv -= 2; N.idle = 0;
  puff(a, 5, .42, 1.4);
}
function bounce(o, n, s) {
  // n: 'x' or 'y', the wall that was hit
  o.bounces++;
  const k = clamp(s / 10, .15, 1.2);
  if (n == 'x') { o.axv -= 11 * k; o.ayv += 4 * k; } else { o.ayv -= 12 * k; o.axv += 3 * k; }
  play(o.big ? pick(['land', 'jump', 'bubble']) : 'hit', { own: 1, vol: .3 + .5 * k, pitch: rr(.9, 1.4) });
  if (k > .35) puff(tmp.copy(o.p).setY(Math.max(-.2, o.p.y - o.half * .8)), 4, .35);
}
function step(o, dt) {
  o.actT -= dt; o.idle += dt; o.t += dt;
  const ease = 1 - Math.exp(-dt * 5);
  if (o.mode == 'rest') {
    const held = grab?.o == o;
    if (!held) {
      o.yaw += o.yawV * dt; o.yawV *= Math.exp(-dt * 2.2);
      if (o.idle > 3.5) {
        // drift back to a good angle, the short way round
        const base = o.big ? .3 : 1.05;
        const want = base + (calm ? 0 : Math.sin(o.t * .6) * (o.big ? .35 : .5));
        const d = Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw));
        o.yaw += d * (1 - Math.exp(-dt * 1.6));
        o.pitch += ((o.big ? 0 : .2) - o.pitch) * ease;
      }
    }
    o.p.lerp(o.home, 1 - Math.exp(-dt * 12));
    if (!o.big && !calm) o.p.y += Math.sin(o.t * 1.6) * .05 * ease;
    q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(q0, 1 - Math.exp(-dt * 24));
  } else if (o.mode == 'held') {
    const sag = o.big ? 1.15 : .5;
    tmp.set(grab.at.x, Math.max(grab.at.y - sag, o.half * .55 - .3), grab.at.z).sub(o.p);
    o.v.addScaledVector(tmp, 190 * dt).multiplyScalar(Math.exp(-dt * 15));
    clampV(o.v, 30);
    o.p.addScaledVector(o.v, dt);
    // hang from the cursor: the top of the body points at it
    const lean = Math.atan2(-(grab.at.x - o.p.x), Math.max(.6, grab.at.y - o.p.y)) - o.v.x * .02;
    q0.setFromEuler(e0.set(clamp(o.v.y * .02, -.5, .5), o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(FW, lean).multiply(q0), 1 - Math.exp(-dt * 14));
    o.ay += (clamp(tmp.length() * .16, 0, .35) - o.ay) * (1 - Math.exp(-dt * 16));
  } else if (o.mode == 'fly') {
    o.v.y -= 25 * dt;
    o.v.z += ((o.home.z + .9 - o.p.z) * 8 - o.v.z * 2) * dt;
    o.p.addScaledVector(o.v, dt);
    const a = o.w.length();
    if (a > .01) o.turn.quaternion.premultiply(q0.setFromAxisAngle(tmp.copy(o.w).divideScalar(a), a * dt));
    const wall = Math.max(1, view.hw - 1.55), low = -.3 + o.r * .8, high = Math.max(low + 1, 1.8 + view.hh - o.r);
    if (Math.abs(o.p.x) > wall && o.p.x * o.v.x > 0) {
      o.p.x = Math.sign(o.p.x) * wall; bounce(o, 'x', Math.abs(o.v.x));
      o.v.x *= -.72; o.w.z *= -.8;
    }
    if (o.p.y > high && o.v.y > 0) { o.p.y = high; bounce(o, 'y', o.v.y); o.v.y *= -.6; }
    if (o.p.y < low) {
      o.p.y = low;
      if (o.v.y < -1.6) { bounce(o, 'y', -o.v.y); o.v.y *= -.58; o.v.x *= .86; o.w.z = -o.v.x * .9; } else o.v.y = 0;
      o.v.x *= Math.exp(-dt * 2.5); o.w.multiplyScalar(Math.exp(-dt * 2.5));
    }
    o.still = o.v.length() < 1.3 && o.p.y < low + .15 ? o.still + dt : 0;
    if (o.still > .45 || o.t > 9 || !isFinite(o.p.x + o.p.y)) {
      if (!isFinite(o.p.x + o.p.y)) { o.p.copy(o.home); o.v.set(0, 0, 0); }
      o.mode = 'back'; o.t = 0; o.from.copy(o.p); o.ayv += 8;
      if (o.big) act('jump', .7);
      play('jump', { own: 1, vol: .7 });
    }
  } else {
    const k = Math.min(1, o.t / .6), s = k * k * (3 - 2 * k);
    o.p.lerpVectors(o.from, o.home, s); o.p.y += Math.sin(k * Math.PI) * 1.5;
    o.yaw = o.big ? .3 : 1.05; o.pitch = o.big ? 0 : .2;
    q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(q0, k * .35);
    if (k >= 1) {
      o.mode = 'rest'; o.v.set(0, 0, 0); o.yawV = 0; o.ayv -= 10;
      if (o.big) act('land', .35);
      play('land', { own: 1, vol: .6 });
      puff(tmp.copy(o.p).setY(.1), 4, .32);
    }
  }
  // two springs: squash up and down, squash side to side
  o.ayv += (-o.ay * 260 - o.ayv * 13) * dt; o.ay = clamp(o.ay + o.ayv * dt, -.45, .55);
  o.axv += (-o.ax * 260 - o.axv * 13) * dt; o.ax = clamp(o.ax + o.axv * dt, -.45, .55);
  const m = calm ? .35 : 1, x = o.ax * m, y = o.ay * m;
  o.g.scale.set(1 + x - y * .5, 1 + y - x * .5, 1 - (x + y) * .5);
  o.kick *= Math.exp(-dt * 11);
  o.g.position.copy(o.p);
  // squash against the pedestal, not around the middle
  if (o.big && o.mode == 'rest') o.g.position.y += (o.g.scale.y - 1) * o.half;
  o.body.position.z = -o.kick * .45; o.body.rotation.x = -o.kick * .25;
  const near = Math.abs(o.p.x - M.home.x) < 1.75 || Math.abs(o.p.x - N.home.x) < 1.35;
  o.blob.position.set(o.p.x, near ? .012 : -.285, o.p.z);
  o.blob.scale.setScalar(Math.max(.2, o.r * (1.05 - (o.p.y - o.half) * .09)));
}
function bump() {
  // a flying thing knocks the other one off its stand
  const a = M.mode == 'fly' ? M : N.mode == 'fly' ? N : null;
  if (!a) return;
  const b = a == M ? N : M;
  if (b.mode == 'back' || a.mode == 'back') return;
  tmp.subVectors(b.p, a.p);
  const d = tmp.length(), rel = a.v.clone().sub(b.v).dot(tmp) / (d || 1);
  if (d > M.r + N.r || rel < 3.5) return;
  tmp.divideScalar(d || 1);
  a.v.addScaledVector(tmp, -rel * .8);
  a.axv -= 6;
  if (b.mode != 'held') fling(b, b.v.clone().addScaledVector(tmp, rel * .9).add(V(0, 4, 0)));
  play('hit', { own: 1 });
}
const ST = { play: 'rest', move: 'ground', v: V(), fx: null, yaw: Math.PI };
function monkeState() {
  const loose = M.mode == 'fly' || M.mode == 'held', hop = M.mode == 'back';
  ST.play = loose || hop ? null : 'rest';
  ST.move = loose || hop ? 'air' : 'ground';
  // a fast fall is the pose with the most flailing
  ST.v.set(0, loose ? -16 : hop ? (M.t < .3 ? 6 : -6) : 0, 0);
  ST.fx = M.actT > 0 && M.act == 'dance' && M.mode == 'rest' ? 'dance' : null;
  return ST;
}

// ---------- the panel ----------
const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="currentColor"/></svg>';
const TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TABS = [['skin', 'Skins'], ['fit', 'Outfits'], ['gun', 'Guns'], ['char', 'Monkes']];
let root, tab = 'skin', slot = 0, els = {}, cards = [];
const el = (t, c, txt) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (txt != null) e.textContent = txt;
  return e;
};
function dom() {
  root = document.querySelector('[data-s=locker]');
  root.innerHTML = `<div id="lkstage"></div>
    <header class="lkhead"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Locker</h2></header>
    <div class="lkfoot"><p id="lkname" class="tag"></p><button class="btn pink" id="lkfire">Fire</button></div>
    <div class="lkpanel"><div class="tabs" role="tablist"></div><div id="lkslots" class="slots3"></div><div id="lkcards" class="cards" role="tabpanel"></div></div>`;
  stageEl = root.querySelector('#lkstage');
  els = { tabs: root.querySelector('.tabs'), slots: root.querySelector('#lkslots'), cards: root.querySelector('#lkcards'),
    name: root.querySelector('#lkname') };
  for (const [k, n] of TABS) {
    const b = el('button', 'tab', n);
    b.setAttribute('role', 'tab'); b.dataset.tab = k;
    b.onclick = () => openTab(k);
    els.tabs.append(b);
  }
  els.tabs.addEventListener('keydown', e => {
    const d = e.key == 'ArrowRight' ? 1 : e.key == 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const i = (TABS.findIndex(t => t[0] == tab) + d + TABS.length) % TABS.length;
    openTab(TABS[i][0]); els.tabs.children[i].focus();
  });
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'slot');
    b.append(el('b', '', i + 1), pic('gun:' + G.save.data.load[i] + ':0', 116));
    b.setAttribute('aria-label', 'Slot ' + (i + 1));
    b.onclick = () => { slot = i; gunKey = G.save.data.load[i]; dress('gun'); refresh(); };
    els.slots.append(b);
  }
  root.querySelector('#lkfire').onclick = pop;
  root.querySelector('#lkfire').dataset.snd = 'none';
  stageEl.addEventListener('pointerdown', down);
  stageEl.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stageEl.addEventListener(t, up);
}
function openTab(k) {
  tab = k;
  const d = G.save.data;
  // leaving a tab drops any preview of something you do not own
  Object.assign(look, { char: d.char, fit: d.fit, skin: d.skin });
  gunKey = d.load[slot];
  const list = k == 'skin' ? SKINS.map((s, i) => [s[0], `gun:${gunKey}:${i}`, s[1], 'splats', d.splats])
    : k == 'fit' ? FITS.map((s, i) => [s[0], `fit:${i}:${d.char}`, s[1], 'wins', d.wins])
    : k == 'char' ? CHARS.map((s, i) => [s[0], 'char:' + i, 0])
    : GUNS.map(g => [WEAPONS[g].n, `gun:${g}:0`, 0]);
  cards = list.map(([name, key, need, unit, have], i) => {
    const b = el('button', 'card'), no = need > 0 && have < need;
    b.dataset.snd = no ? 'press' : 'equip';
    b.append(pic(key), el('span', 'cname', name));
    const s = el('span', 'cstat');
    if (no) {
      b.classList.add('locked');
      s.innerHTML = LOCK;
      s.append(units(need, unit));
      const p = el('i', 'thin'), f = el('i');
      f.style.transform = `translateX(${(have / need - 1) * 100}%)`;
      p.append(f); b.append(s, p);
    } else b.append(s);
    b._stat = s; b._no = no;
    b.onclick = () => choose(i);
    return b;
  });
  els.cards.replaceChildren(...cards);
  els.cards.scrollTop = 0;
  dress();
  refresh();
}
function choose(i) {
  const d = G.save.data, no = cards[i]._no;
  if (tab == 'skin') { look.skin = i; if (!no) d.skin = i; }
  if (tab == 'fit') { look.fit = i; if (!no) d.fit = i; }
  // a costume hides who you are, so picking a monke goes back to street clothes
  if (tab == 'char') { look.char = d.char = i; look.fit = d.fit = 0; }
  if (tab == 'gun') {
    const k = GUNS[i], at = d.load.indexOf(k);
    if (at >= 0) d.load[at] = d.load[slot];
    d.load[slot] = gunKey = k;
  }
  if (!no) { G.save.write(); wear(); }
  dress(tab == 'skin' || tab == 'gun' ? 'gun' : 'monke');
  refresh();
}
// wear it right away when the locker was opened in the middle of a game
function wear() {
  const d = G.save.data, me = G.self();
  if (!me) return;
  Object.assign(me.look, { char: d.char, fit: d.fit, skin: d.skin });
  const same = me.load.indexOf(me.w);
  // keep the find from a crate in the fourth slot
  me.load = [...d.load, ...me.load.slice(3)];
  if (same >= 0 && me.w != me.load[same]) G.weapons?.select ? G.weapons.select(me.load[same]) : me.w = me.load[same];
  G.local('look', { id: me.id });
}
function refresh() {
  const d = G.save.data;
  els.slots.hidden = tab != 'gun';
  [...els.tabs.children].forEach(b => b.setAttribute('aria-selected', b.dataset.tab == tab));
  [...els.slots.children].forEach((b, i) => {
    b.setAttribute('aria-pressed', i == slot);
    setPic(b.lastChild, `gun:${d.load[i]}:0`, 1);
  });
  const on = tab == 'skin' ? look.skin : tab == 'fit' ? look.fit : tab == 'char' ? look.char : GUNS.indexOf(gunKey);
  cards.forEach((b, i) => {
    b.setAttribute('aria-pressed', i == on);
    if (b._no) return;
    const worn = tab == 'gun' ? d.load.includes(GUNS[i]) : i == d[tab];
    const at = tab == 'gun' ? 'Slot ' + (d.load.indexOf(GUNS[i]) + 1) : 'On';
    b._stat.innerHTML = worn ? TICK : '';
    if (worn) b._stat.append(at);
  });
  const c = cards[on];
  els.name.classList.toggle('no', !!c?._no);
  els.name.innerHTML = c?._no ? LOCK : '';
  els.name.append(c ? c.querySelector('.cname').textContent : '');
}

// ---------- module ----------
export function init(g) {
  G = g; A = G.assets;
  
  const L = G.locker = {
    active: false, pic, setPic, showMonke,
    open() { G.setScreen('locker'); },
    close() { G.ui?.back ? G.ui.back() : G.setScreen('home'); },
  };
  // warm up the pictures the menus and the HUD need first
  const d = G.save.data;
  for (const k of [...d.load, ...GUNS]) request(`gun:${k}:0`);
  G.on('screen', ({ s }) => {
    if (s == 'locker') start(); else if (L.active) stop();
  });
  G.on('resize', () => { if (L.active) layout(); });
}
function start() {
  if (!built) build();
  if (!root) dom();
  slot = 0;
  G.locker.active = true;
  openTab(tab);
  layout();
  G.fx?.clear?.();
  const c = document.getElementById('fx'), x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
}
function stop() {
  G.locker.active = false;
  grab = null;
  stageEl.classList.remove('grab', 'over');
  for (const o of [M, N]) {
    o.mode = 'rest'; o.p.copy(o.home); o.v.set(0, 0, 0); o.yawV = o.ax = o.axv = o.ay = o.ayv = o.kick = 0;
  }
  M.actT = 0; puffs.length = 0;
  for (const [k, v] of stageGuns) if (v != shownGun) stageGuns.delete(k);
  G.gl.setScissorTest(false);
  G.gl.setViewport(0, 0, G.W, G.H);
}
export function update(g, raw) {
  if (!G.locker.active) return;
  HEAT.value = .5 + .5 * Math.sin(performance.now() * .0015);
  // short fixed steps keep the springs steady on slow machines
  const n = Math.max(1, Math.ceil(raw / .0125));
  for (let i = 0; i < n; i++) { step(M, raw / n); step(N, raw / n); bump(); }
  M.show.tick(raw, monkeState());
  shownGun.animate(performance.now() / 1000);
  if (shownGun.m?.spin) shownGun.m.spin.rotation.z += raw * (1 + N.kick * 30);
  for (const p of puffs) {
    p.life -= raw; p.age = Math.min(1, p.age + raw * 1.9); p.p.addScaledVector(p.v, raw); p.v.multiplyScalar(Math.exp(-raw * 4));
    p.sz += raw * p.s0 * .8; p.heat = p.h0 * (1 - p.age);
  }
  puffs = puffs.filter(p => p.life > 0);
  fx.write(puffs, cam);
  snapSome();
  G.gl.render(scene, cam);
}
