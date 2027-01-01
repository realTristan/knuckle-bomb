import * as THREE from 'three';
import { V, clamp, rr, pick, WEAPONS, GUNS, skinOf, SKINS, SHELF, FITS, CHARS, tallOf } from './core.js';
import { HEAT, FX } from './toon.js';
import { makeAnim, DANCES } from './anim.js';
import { starGeometry, Pieces, shower } from './fx.js';
import { AMMO, meshesOf } from './skins/ammo.js';
import { flier } from './weapons/shots.js';
import { MORE } from './guns/index.js';
import { owns, owned, find, streaks } from './road.js';
import { RANKS, tierOf } from './ranks.js';
import { badge } from './career.js';
import { POWERS } from './powers.js';
import { STYLES, TITLES, NAMEBOX, ownsTitle, titleOf, paint as paintName } from './names.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let G, A;

// ---------- monke on show: used by the stage, the home screen and the podium ----------
const REST = { play: 'rest' };
export function showMonke(look) {
  const g = new THREE.Group(), o = { g, look: {} };
  let rig = null, anim = null;
  const drop = () => {
    if (rig) { g.remove(rig); rig.dispose(); }
    rig = anim = null;
  };
  o.set = l => {
    if (l.char === o.look.char && l.fit === o.look.fit) return;
    drop();
    o.look = { char: l.char, fit: l.fit };
    o.rig = rig = A.body(l.char, l.fit);
    g.add(rig);
    rig.traverse(m => { m.castShadow = false; });
    o.anim = anim = makeAnim(rig);
    anim.update(.016, REST);
  };
  // s is the state anim.js documents
  o.tick = (dt, s) => anim?.update(dt, s);
  o.drop = () => { drop(); g.removeFromParent(); };
  o.set(look);
  return o;
}

// ---------- weapon centred on its own box and scaled to one length ----------
const box = new THREE.Box3(), tmp = V(), fitCache = {};
function buildGun(k, s, where) {
  return A.has(k) ? A.gun(k, s, where) : G.weapons?.model?.(k, s) || null;
}
function showGun(k, s, where, len = 3.5) {
  const m = buildGun(k, s, where), g = new THREE.Group();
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
let studio, tcam, tkey, bigs = [];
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
function room() {
  studio = new THREE.Scene(); lights(studio);
  tcam = new THREE.PerspectiveCamera(30, TW / TH, .1, 60);
  tkey = new THREE.Group(); studio.add(tkey);
}
// true when the meshes and the skin for a picture are here. Otherwise it sends for them
function here(key) {
  if (!studio) room();
  key = key.replace('big:', '');
  const [kind, a, s] = key.split(':'), meshes = !A.picture || A.picture(key);
  return (kind != 'gun' || !A.fitted || A.fitted(+s, studio)) && (kind != 'fit' || A.furred(+a, studio)) && meshes;
}
// points a canvas at a picture. keys: gun:rpg:3  pow:speed  fit:2:0 (outfit, monke)  char:1. With big: in front it is as sharp as the window allows
export function setPic(c, key, first) {
  if (c._key === key) return;
  c._key = key;
  const src = cache.get(key);
  if (src) { cache.delete(key); cache.set(key, src); return paint(c, src); }
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  delete c.dataset.ready;
  // every weapon of the packs is a download, so only the ones that come into view are sent for
  if (key.startsWith('gun:') && MORE[key.split(':')[1]] && !A.has(key.split(':')[1])) { seen.observe(c); return; }
  ask(c, key, first);
}
function ask(c, key, first) { request(key, first); wait.get(key).push(c); }
const seen = new IntersectionObserver(l => {
  for (const e of l) if (e.isIntersecting) {
    seen.unobserve(e.target);
    if (e.target._key && !e.target.dataset.ready) ask(e.target, e.target._key);
  }
});
function blank(w = TW) {
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round(w * TH / TW);
  c.className = 'pic'; c.setAttribute('aria-hidden', 'true');
  return c;
}
export function pic(key, w, first) {
  const c = blank(w);
  setPic(c, key, first);
  return c;
}
// for long lists: a picture is only asked for when it is about to scroll into view
export function lazy(root) {
  const eye = new IntersectionObserver(l => {
    for (const { target: c, isIntersecting: on } of l.reverse()) { c._near = on; if (on) setPic(c, c._want, 1); }
  }, { root, rootMargin: '140px 0px' });
  return {
    pic(key, w) { const c = blank(w); c._want = key; eye.observe(c); return c; },
    set(c, key) { c._want = key; if (c._near) setPic(c, key, 1); },
    clear() { eye.disconnect(); },
  };
}
function lights(s) {
  s.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
  const l = new THREE.DirectionalLight('#fff3dc', 2.9);
  l.position.set(5, 9, 8);
  s.add(l);
}
function snapOne() {
  if (G.gl.getContext().isContextLost()) return false;
  // nobody waits for these any more: another gun was picked in the meantime
  for (let i = queue.length; i--;) {
    const l = wait.get(queue[i]);
    if (l?.length && l.every(c => c._key !== queue[i])) wait.delete(queue.splice(i, 1)[0]);
  }
  // the first one whose meshes have arrived
  const at = queue.findIndex(here);
  if (at < 0) return false;
  const key = queue.splice(at, 1)[0];
  const big = key.startsWith('big:'), [kind, a, b] = key.replace('big:', '').split(':'), gl = G.gl, cv = gl.domElement;
  if (cv.width < TW || cv.height < TH) { queue.unshift(key); return false; }
  const up = big ? Math.min(3, cv.width / TW, cv.height / TH) : 1, w = Math.floor(TW * up), h = Math.floor(TH * up);
  let it;
  if (kind == 'gun') {
    it = showGun(a, +b, studio, 4.25);
    it.animate(1.1);
    // the piano shows its keys, everything else its left side
    it.g.rotation.set(.3, a == 'piano' ? .95 + Math.PI : .95, 0);
    tcam.position.set(.2, .05, 6.9); tcam.lookAt(.2, .05, 0);
  } else if (kind == 'pow') {
    it = { g: A.mesh(POWERS[a].mesh) };
    it.g.rotation.set(.15, -.45, 0);
    tcam.position.set(0, 0, 2.6); tcam.lookAt(0, 0, 0);
  } else {
    const fit = kind == 'fit' ? +a : 0;
    it = showMonke({ char: kind == 'char' ? +a : +b || 0, fit });
    it.g.rotation.y = .25;
    it.tick(.016, REST);
    // a tall hat needs a step back
    const more = Math.max(0, tallOf(it.look) - 3.3);
    tcam.position.set(0, 2.2, 7.1 + more * 1.6); tcam.lookAt(0, 1.7 + more * .31, 0);
  }
  tkey.add(it.g);
  const old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(), r = gl.getPixelRatio();
  gl.setClearColor(0, 0);
  gl.setViewport(0, 0, (w + .01) / r, (h + .01) / r);
  gl.setScissor(0, 0, (w + .01) / r, (h + .01) / r);
  gl.setScissorTest(true);
  gl.render(studio, tcam);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  gl.setScissorTest(false);
  gl.setViewport(0, 0, G.W, G.H);
  gl.setClearColor(old, oa);
  tkey.clear();
  it.drop?.();
  cache.set(key, c);
  // the big ones are heavy, so only the last few stay
  if (big && bigs.push(key) > 8) cache.delete(bigs.shift());
  // enough for every screen, without keeping each skin on each gun
  if (cache.size > 260) cache.delete(cache.keys().next().value);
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
  while (snapOne() && performance.now() - now < 5);
}

// ---------- the 3D stage ----------
let scene, cam, fx, star, puffs = [], built = false;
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
    home: V(), bounces: 0, kick: 0, back: 0 }, o);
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
  fx = FX(110); scene.add(fx.m);
  star = new THREE.Mesh(starGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  star.visible = false; scene.add(star);
  STAR.plain = star.geometry; STAR.dyed = starGeometry('#ffffff', '#c9c9c9');
  bits = new Pieces(scene, 140, 8, () => cam);
  bits.arrive = (o, k) => burst(o.e, o.to, k);
  // ready before the first shot
  for (const k of ['m', 'i']) G.gl.compileAsync(bits.sets[0][k], cam, scene).catch(() => {});
  for (let i = 0; i < 8; i++) { const m = A.mesh('warhead'); m.visible = m.castShadow = m.receiveShadow = false; scene.add(m); fliers.push({ m, p: V(), v: V(), c: V(), t: 9, life: 0, e: null }); }
}
// What a skin makes the gun fire flies over the stage too, a lot slower than in a match, and bursts at its edge
const STAR = {}, fliers = [], back3 = V(), turn3 = new THREE.Quaternion();
let bits = null;
const cloud = (x, y, z, vx, vy, vz, r, life, c, d, heat = 0) => {
  if (puffs.length < 100) puffs.push({ p: V(x, y, z), v: V(vx, vy, vz), sz: r, s0: r, rot: rr(0, 6.28), seed: Math.random() * 4 | 0, age: 0, life: Math.min(life, .6), heat, h0: heat, cl: c, cd: d, op: .9, free: 1 });
  return null;
};
const STAGE = {
  piece: (...a) => bits.add(...a),
  cube: (x, y, z, vx, vy, vz, r, life, e) => cloud(x, y, z, vx, vy, vz, r * .9, life * .6, pick(e.mix || e.pal), e.pal[1]),
  spark: (x, y, z, vx, vy, vz, r, life, e) => cloud(x, y, z, vx * .5, vy * .5, vz * .5, .07, life, e.pal[0], pick(e.mix || e.pal)),
  puff: (x, y, z, vx, vy, vz, r, life, e) => cloud(x, y, z, vx, vy, vz, r, life, pick(e.mix || e.pal), e.pal[1]),
  hot: (x, y, z, vx, vy, vz, r, life) => cloud(x, y, z, vx, vy, vz, r, life, '#8f8296', '#5a3344', 1.5),
  floor: (p, r) => r * .7 - .3,
};
const burst = (e, p, k) => shower(e, e.hit, p, STAGE, calm ? k * .4 : k, 1.3, .8);
// how far it goes before it leaves the picture
function reach(a, d) {
  const x = d.x > 0 ? view.hw * .9 - a.x : -view.hw * .9 - a.x, y = d.y > 0 ? 1.75 + view.hh * .75 - a.y : -.1 - a.y;
  return clamp(Math.min(Math.abs(d.x) < .05 ? 9 : x / d.x, Math.abs(d.y) < .05 ? 9 : y / d.y, d.z > 0 ? (view.d * .6 - a.z) / d.z : 9), .8, 9);
}
function launch(e, a, d, q, far) {
  const own = flier(gunKey), still = q.star === 0 || MORE[gunKey]?.melee, L = far || reach(a, d), b = d.clone().multiplyScalar(L).add(a);
  if (own && A.has(own[0])) {
    const o = fliers.find(o => o.t >= o.life) || fliers[0], s = look.skin && A.fitted(look.skin, scene) ? A.gunMat(look.skin) : null;
    A.swap(o.m, own[0]);
    o.m.material = s ? s.m : A.BODY; o.m.children[0].material = s ? s.i : A.INK;
    o.p.copy(a); o.v.copy(d).multiplyScalar(11); o.c.copy(A.geo[own[0]].boundingSphere.center); o.m.scale.setScalar(own[1]);
    o.t = 0; o.life = L / 11; o.e = e; o.m.visible = true;
  } else if (own) A.want(own[0]);
  else if (!still) {
    for (let i = calm || q.n < 5 ? 1 : 4; i--;) {
      const c = i ? b.clone().add(V(rr(-.8, .8), rr(-.6, .6), rr(-.5, .5))) : b, o = bits.fly(e, a, c, (e.r || .19) * 1.25, .9);
      if (o) o.life = L / 12;
    }
  }
  if (!own && still) shower(e, e.hit, a, STAGE, .6, 1.1, 1, back3.copy(d).multiplyScalar(1.5));
}
function stepAmmo(dt) {
  for (const o of fliers) {
    if (!o.m.visible) continue;
    o.p.addScaledVector(o.v, dt);
    if ((o.t += dt) >= o.life) { o.m.visible = false; burst(o.e, o.p, 1.6); continue; }
    o.m.quaternion.setFromUnitVectors(FW, back3.copy(o.v).normalize()).multiply(turn3.setFromAxisAngle(FW, o.t * 6));
    o.m.position.copy(o.p).sub(back3.copy(o.c).multiplyScalar(o.m.scale.x).applyQuaternion(o.m.quaternion));
    shower(o.e, [o.e.shed], o.p, STAGE, dt * (calm ? 3 : 9), 1.5);
  }
  bits.step(dt);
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
    here(`gun:${gunKey}:${look.skin}`);
    for (const k of [...meshesOf(look.skin), flier(gunKey)?.[0]]) if (k) A.want?.(k);
    if (!stageGuns.has(id)) stageGuns.set(id, Object.assign(showGun(gunKey, look.skin, scene), { id }));
    shownGun = stageGuns.get(id);
    N.body.add(shownGun.g);
  }
  if (pop == 'gun') { N.ayv += 7; N.kick = 0; }
  if (pop == 'monke') { M.ayv += 7; act('dance', 2.2); if (M.show.anim) M.show.anim.danceK = Math.random() * DANCES.length | 0; }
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

// ---------- the Fire button: hold it to keep going until the time in the button runs out ----------
const HOLD = 4, REFILL = 1;
const F = { on: false, k: 1, cool: 0, shots: 0, t: 0, shown: -1 };
// what leaves the barrel. c and d = light and dark colour, v speed, n how many, s size, heat = fire, g falls, life
const SHOT = {
  minigun: { c: '#fff3a0', d: '#ff9a1f', v: 34, n: 1, s: .13, heat: 1.8, life: .2 },
  flame: { c: '#8f8296', d: '#5a3344', v: 11, n: 2, s: .3, heat: 1.7, life: .55, wide: 1.3, star: 0 },
  bubble: { c: '#eafaff', d: '#7fdcf7', v: 6, n: 1, s: .32, life: .8, wide: 1.6, star: 0, cd: .11 },
  rpg: { c: '#ffffff', d: '#aaa2b6', v: 20, n: 5, s: .34, heat: 1.5, life: .5 },
  shotgun: { c: '#fff3a0', d: '#ff9a1f', v: 26, n: 7, s: .16, heat: 1.7, life: .28, wide: 6 },
  sniper: { c: '#ffffff', d: '#b9a5e8', v: 44, n: 3, s: .2, heat: 1.6, life: .25 },
  glove: { c: '#ffb0d0', d: '#ee2f78', v: 12, n: 4, s: .26, life: .3, star: 0 },
  boomerang: { c: '#fff3a0', d: '#f2a51a', v: 10, n: 3, s: .2, life: .35, star: 0 },
  jam: { c: '#ff5f9a', d: '#a5164b', v: 13, n: 4, s: .26, g: 16, life: .7, wide: 2, star: 0 },
  bees: { c: '#ffcb1f', d: '#4a3c00', v: 9, n: 4, s: .14, life: .8, wide: 4, star: 0 },
  freeze: { c: '#f2fdff', d: '#8fdcf5', v: 17, n: 2, s: .25, life: .45, wide: 1.5, star: 0 },
  toaster: { c: '#f0c987', d: '#b06a2a', v: 15, n: 3, s: .24, g: 12, life: .55 },
  plunger: { c: '#ffffff', d: '#e0562f', v: 22, n: 3, s: .22, life: .35, star: 0 },
  boombox: { c: '#4be1ff', d: '#7c3df0', v: 11, n: 7, s: .3, life: .35, wide: 5, star: 0 },
  disco: { c: '#ff9ce0', d: '#4be1ff', v: 11, n: 6, s: .2, g: 10, life: .7, wide: 5, star: 0 },
};
// a flame thrower stays one, all other puffs take the colours of the skin
const heat = (e, q) => e && !e.fire && gunKey != 'flame' ? 0 : q.heat || 0;
function shoot() {
  const q = SHOT[gunKey] || MORE[gunKey]?.puff || SHOT.minigun, D = G.weapons?.defs?.[gunKey], hard = D?.kick ?? 8;
  const d = V(0, 0, 1).applyQuaternion(N.turn.quaternion), a = d.clone().multiplyScalar(1.7).add(N.p);
  // the last second and a bit climbs in pitch, so you hear the end coming
  const late = F.on ? clamp((.34 - F.k) / .34, 0, 1) : 0;
  F.shots++;
  play(gunKey, { own: 1, skin: look.skin, vol: .65, pitch: 1 + late * .6 });
  N.kick = Math.min(1.3, N.kick + .25 + hard * .05);
  N.back = Math.min(.55, N.back + .03 + hard * .012);
  N.ayv -= Math.min(3, .3 + hard * .13); N.idle = 0;
  if (gunKey == 'boomerang') N.yawV = 17;
  if (N.mode == 'fly') N.v.addScaledVector(d, -hard * .12);
  const e = AMMO[look.skin];
  const far = target(a, d), wait = far && (q.n && !e ? far / Math.max(14, q.v) : far / 12);
  if (far) hits.push({ t: wait, d, k: clamp(.1 + hard * .03, .12, 1), c: e ? e.pal : [q.c, q.d] });
  if (e) launch(e, a, d, q, far);
  for (let i = calm ? 1 : e ? Math.ceil(q.n / 2) : q.n; i-- && puffs.length < 110;) {
    const w = q.wide || .7, s = q.s * rr(.75, 1.25), m = rr(.75, 1.1) * q.v;
    puffs.push({ p: a.clone(), v: V(d.x * m + rr(-w, w), d.y * m + rr(-w, w), d.z * m + rr(-w, w) * .5), sz: s, s0: s * 1.6, rot: rr(0, 6.28),
      seed: i % 4, age: 0, life: q.life * rr(.75, 1.1), heat: heat(e, q), h0: heat(e, q), cl: e ? e.pal[0] : q.c, cd: e ? e.pal[1] : q.d, op: .95, g: q.g || 0, free: 1 });
  }
  if (q.star !== 0 && !calm) {
    star.visible = true; F.star = .05;
    star.geometry = e ? STAR.dyed : STAR.plain; star.material.color.set(e ? pick(e.mix || e.pal) : '#ffffff');
    star.position.copy(a); star.quaternion.copy(N.turn.quaternion); star.rotateZ(rr(0, 6));
    star.scale.setScalar(.45 + Math.min(.6, hard * .03));
  }
}
// Shots at your own monke. Small ones shove him, and when it gets too much he flies off, hops back up and has another go
const hits = [], spot = V();
let sore = 0;
// how far the barrel is from him, 0 when it points somewhere else
function target(a, d) {
  if (M.mode == 'back') return 0;
  const l = spot.copy(M.p).sub(a).dot(d);
  return l > .2 && spot.addScaledVector(d, -l).length() < 1.5 ? Math.max(.3, l - .8) : 0;
}
// the barrel follows him while Fire is held, unless you turn the gun yourself
function track(dt) {
  if (!F.on || N.mode != 'rest' || grab?.o == N || M.mode == 'back') return;
  spot.subVectors(M.p, N.p);
  const yaw = Math.atan2(spot.x, spot.z), ease = 1 - Math.exp(-dt * 16);
  N.yaw += Math.atan2(Math.sin(yaw - N.yaw), Math.cos(yaw - N.yaw)) * ease;
  N.pitch += (clamp(-Math.atan2(spot.y, Math.hypot(spot.x, spot.z)), -1.2, 1.2) - N.pitch) * ease;
  N.yawV = 0; N.idle = 0;
}
function struck(h) {
  if (M.mode == 'back') return;
  sore += h.k; M.idle = 0; M.white = 1;
  spot.copy(M.p).addScaledVector(h.d, -.9); spot.y += rr(-.5, .9);
  for (let i = calm ? 1 : 3; i--;) cloud(spot.x, spot.y, spot.z + .3, rr(-4, 4) - h.d.x * 3, rr(0, 5), rr(0, 3), rr(.1, .2) + h.k * .15, .4, h.c[0], h.c[1]);
  play('hit', { own: 1, w: gunKey, vol: .5, pitch: rr(.9, 1.3) });
  if (M.mode == 'held') { M.v.addScaledVector(h.d, 9 * h.k); return; }
  if (M.mode == 'fly') { M.v.addScaledVector(h.d, 5 * h.k); M.v.y += 9 * h.k; M.w.z -= h.d.x * 6 * h.k; M.still = 0; return; }
  M.axv -= 5 * h.k + 2; M.ayv += rr(-4, 4) * h.k; M.p.addScaledVector(h.d, .25 + h.k * .4); act('flail', .35);
  if (sore < 1) return;
  sore = 0;
  puff(spot, 5, .45);
  fling(M, V(h.d.x * (7 + h.k * 6), rr(8, 11), rr(1, 3)));
}
function stepHits(dt) {
  sore = Math.max(0, sore - dt * .25);
  for (let i = hits.length; i--;) if ((hits[i].t -= dt) <= 0) struck(hits.splice(i, 1)[0]);
  const u = M.show?.rig?.mat.userData.u;
  if (u) { M.white = Math.max(0, (M.white || 0) - dt * 7); u.uF.value = M.white * .6; }
}
function trigger() {
  if (F.on) return;
  // nothing left yet
  if (F.k < .06) { play('empty', { own: 1, w: gunKey }); return; }
  F.on = true; F.t = 0; F.cool = 0;
  // the very first shot goes at him too
  if (N.mode == 'rest' && grab?.o != N && M.mode != 'back') { track(1); N.turn.quaternion.setFromEuler(e0.set(N.pitch, N.yaw, 0, 'XYZ')); }
  els.fire.classList.add('on');
  fireStep(0);
}
function release() {
  if (!F.on) return;
  F.on = false;
  els.fire.classList.remove('on');
}
function fireStep(dt) {
  if (F.star > 0 && (F.star -= dt) <= 0) star.visible = false;
  if (F.on) {
    F.t += dt; F.cool -= dt; F.k = Math.max(0, F.k - dt / HOLD);
    const cd = SHOT[gunKey]?.cd || MORE[gunKey]?.puff?.cd || G.weapons?.defs?.[gunKey]?.cd || .3;
    for (let i = 0; F.cool <= 0 && i < 4; i++) { shoot(); F.cool += cd; }
    if (F.k <= 0) {
      release();
      play('empty', { own: 1, w: gunKey });
      puff(V(0, 0, 1.6).applyQuaternion(N.turn.quaternion).add(N.p), 3, .3);
    }
  } else if (F.k < 1) F.k = Math.min(1, F.k + dt / REFILL);
  const k = Math.round(F.k * 250) / 250;
  if (k !== F.shown) { F.shown = k; els.fire.style.setProperty('--k', k); }
}
function fireButton(b) {
  let pressed = -9e9;
  const go = () => { pressed = performance.now(); trigger(); };
  b.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    // a finger is normally tied to what it touched first. Untied, sliding off counts as leaving
    try { b.releasePointerCapture(e.pointerId); } catch { /* it was not tied */ }
    go();
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(t, release);
  b.addEventListener('contextmenu', e => e.preventDefault());
  const key = e => /^(Space|Enter|NumpadEnter)$/.test(e.code);
  b.addEventListener('keydown', e => { if (key(e)) { e.preventDefault(); if (!e.repeat) go(); } });
  b.addEventListener('keyup', e => { if (key(e)) { e.preventDefault(); release(); } });
  // a screen reader only sends a click
  b.addEventListener('click', () => { if (performance.now() - pressed > HOLD * 1000 + 800 && !F.on && !F.t) shoot(); F.t = 0; });
  for (const t of ['pointerup', 'blur', 'pagehide']) addEventListener(t, release);
  document.addEventListener('visibilitychange', release);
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
  // shots shove it back on its stand, and it creeps forward again
  o.back *= Math.exp(-dt * (F.on ? 2 : 6));
  o.body.position.z = -o.kick * .3 - o.back; o.body.rotation.x = -o.kick * .2;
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
export const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="currentColor"/></svg>';
export const TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const BANANA = '<svg class="ico nana" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.500 2.500c2.800 9-2 16-11.800 15.800-1.700 0-2.600 1.900-1 2.700 9 4.300 19.800-2.300 17-13.700-.4-1.700-1.400-3-1.700-5.100z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/><path d="M15.800 1.400h3.400l.4 3-3 .6zM2.600 18.300l2.800-.2-.2 3.200-2.200-.8z" fill="#6b4320" stroke="#1c1230" stroke-width="1.500" stroke-linejoin="round"/></svg>';
const TABS = [['skin', 'Skins'], ['fit', 'Outfits'], ['gun', 'Weapons'], ['char', 'Monkes'], ['tag', 'Name']];
// headings once the list of guns is long. New guns bring their own (g), the rest goes to the end
const KINDS = ['Melee', 'Pistols', 'Automatic', 'Shotguns', 'Long range', 'Launchers', 'Sprayers', 'Throw and punch', 'Gadgets', 'More'], LONG = 16;
const KIND = { minigun: 2, rpg: 5, shotgun: 3, sniper: 4, glove: 7, boomerang: 7, jam: 8, bees: 6, flame: 6, freeze: 6, toaster: 5, bubble: 6, plunger: 8, boombox: 8, disco: 7 };
const kindOf = k => MORE[k]?.melee ? 'Melee' : KINDS[KIND[k]] || (KINDS.includes(WEAPONS[k].g) ? WEAPONS[k].g : 'More');
// skins by price. Their place in SKINS is the number that is saved
const shelf = () => SHELF;
let root, tab = 'skin', slot = 0, els = {}, cards = [], shots;
const el = (t, c, txt) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (txt != null) e.textContent = txt;
  return e;
};
function dom() {
  root = document.querySelector('[data-s=locker]');
  const bar = root.querySelector('#bar');
  root.innerHTML = `<div id="lkstage"></div>
    <header class="lkhead"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Locker</h2></header>
    <div class="lkfoot"><p id="lkname" class="tag"></p><button class="btn pink holdfill" id="lkfire" data-snd="none"><span>Fire</span></button></div>
    <div class="lkpanel"><div class="tabs" role="tablist"></div><div id="lkslots" class="slots3"></div><div id="lkparts" hidden>${NAMEBOX}<div class="slots3 parts"></div></div><div id="lkcards" class="cards" role="tabpanel"></div></div>`;
  if (bar) root.prepend(bar);
  stageEl = root.querySelector('#lkstage');
  els = { tabs: root.querySelector('.tabs'), slots: root.querySelector('#lkslots'), naming: root.querySelector('#lkparts'), parts: root.querySelector('.parts'), cards: root.querySelector('#lkcards'),
    name: root.querySelector('#lkname'), fire: root.querySelector('#lkfire') };
  for (const [k, n] of TABS) {
    const b = el('button', 'tab', n);
    b.setAttribute('role', 'tab'); b.dataset.tab = k;
    b.onclick = () => openTab(k);
    els.tabs.append(b);
  }
  els.tabs.addEventListener('keydown', e => {
    const d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0;
    if (!d) return;
    const i = (TABS.findIndex(t => t[0] == tab) + d + TABS.length) % TABS.length;
    openTab(TABS[i][0]); els.tabs.children[i].focus();
  });
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'slot');
    b.append(el('b', '', i + 1), pic('gun:' + G.save.data.load[i] + ':0', 116));
    b.onclick = () => { slot = i; hold(G.save.data.load[i]); dress('gun'); refresh(); };
    els.slots.append(b);
  }
  for (const [k, n] of PARTS) {
    const b = el('button', 'slot');
    b.append(el('small', '', n), el('b'));
    b.dataset.part = k;
    b.onclick = () => { part = k; openTab('tag'); };
    els.parts.append(b);
  }
  shots = lazy(els.cards);
  els.naming.addEventListener('input', () => showName());
  fireButton(els.fire);
  stageEl.addEventListener('pointerdown', down);
  stageEl.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stageEl.addEventListener(t, up);
  // alt tab in the middle of a drag: let go
  addEventListener('blur', () => { if (grab) up({ type: 'blur', pointerId: grab.id, clientX: grab.x, clientY: grab.y }); });
}
function openTab(k) {
  tab = k;
  const d = G.save.data;
  Object.assign(look, { char: d.char, fit: d.fit });
  hold(d.load[slot]);
  // number, name, picture, what it is called on the reward road, heading
  if (k == 'tag') return openName();
  let list = k == 'skin' ? shelf().map(i => [i, SKINS[i][0], `gun:${gunKey}:${i}`, 'skin:' + i, owns('skin', i) ? 'Yours' : 'Locked'])
    : k == 'fit' ? FITS.map((s, i) => [i, s[0], `fit:${i}:${d.char}`, 'avatar:' + i, owns('avatar', i) ? 'Yours' : s[2].skin ? 'Furs' : 'Outfits']).sort((a, b) => FITS[a[0]][1] - FITS[b[0]][1])
    : k == 'char' ? CHARS.map((s, i) => [i, s[0], 'char:' + i])
    : GUNS.map((g, i) => [i, WEAPONS[g].n, `gun:${g}:${skinOf(d, g)}`, 'gun:' + g, kindOf(g)]);
  const long = list.length > LONG, all = [];
  if (long) list.sort((a, b) => k == 'gun' ? KINDS.indexOf(a[4]) - KINDS.indexOf(b[4]) : (a[4] < b[4]) - (a[4] > b[4]));
  let under;
  shots.clear();
  cards = list.map(([i, name, key, id, head]) => {
    if (long && head != under) all.push(el('h3', 'sect', under = head));
    const b = el('button', 'card'), no = !!id && !owns(...id.split(':')), tier = k == 'skin' && tierOf(i), price = no && !tier && (find(id)?.price || 0).toLocaleString('en-US');
    b.dataset.snd = no ? 'open' : 'equip';
    b.append(shots.pic(key), el('span', 'cname', name));
    const s = el('span', 'cstat');
    if (tier) b.insertAdjacentHTML('beforeend', badge(tier));
    if (no) {
      b.classList.add('locked');
      b.setAttribute('aria-label', tier ? `${name}, locked, reach ${RANKS[tier].name}` : `${name}, locked, ${price} bananas`);
      s.innerHTML = tier ? LOCK : LOCK + BANANA;
      s.append(tier ? 'Reach ' + RANKS[tier].name : price);
    }
    b.append(s);
    b._stat = s; b._no = no; b._i = i; b.dataset.id = i;
    // a locked one shows where it waits on the reward road
    b.onclick = () => !no ? choose(b) : tier ? G.setScreen('rank') : G.rewards.open(id);
    all.push(b);
    return b;
  });
  picks = [];
  if (k == 'gun') all.unshift(streakRow());
  if (k == 'skin') { all.unshift(gunPicker()); all.splice(long ? 1 : all.length, 0, every); }
  els.cards.replaceChildren(...all);
  dress();
  refresh();
  // what you wear is in view
  const c = cards.find(b => b.getAttribute('aria-pressed') == 'true'), h = els.cards.clientHeight;
  els.cards.scrollTop = long && c != cards[0] && c.offsetTop + c.offsetHeight > h ? c.offsetTop - Math.max(50, (h - c.offsetHeight) / 2) : 0;
}
// ---------- your name: what it says, a style and a title ----------
const PARTS = [['tag', 'Style'], ['title', 'Title']];
let part = 'tag';
function openName() {
  const d = G.save.data, all = [];
  shots.clear();
  picks = []; every = null;
  const list = part == 'tag' ? STYLES.map((s, i) => [i, s[0], owns('tag', i), (find('tag:' + i)?.price || 0).toLocaleString('en-US')])
    : TITLES.map((t, i) => [i, t[0], ownsTitle(d, i), t[3]]);
  cards = list.map(([i, name, yours, need]) => {
    const b = el('button', 'card word'), s = el('span', 'cstat');
    if (part == 'tag') {
      const t = el('span', 'cname', d.name);
      paintName(t, { tag: i });
      b.append(t, el('span', 'what', name));
    } else b.append(el('span', 'cname', name));
    b.dataset.id = b._i = i; b._stat = s; b._no = !yours;
    b.dataset.snd = yours ? 'equip' : part == 'tag' ? 'open' : 'error';
    if (!yours) {
      b.classList.add('locked');
      b.setAttribute('aria-label', `${name}, locked, ${need}${part == 'tag' ? ' bananas' : ''}`);
      s.innerHTML = part == 'tag' ? LOCK + BANANA : LOCK;
      s.append(need);
    }
    b.append(s);
    b.onclick = () => yours ? rename(i) : part == 'tag' && G.rewards.open('tag:' + i);
    all.push(b);
    return b;
  });
  els.cards.replaceChildren(...all);
  dress();
  refresh();
  const c = cards.find(b => b.getAttribute('aria-pressed') == 'true');
  els.cards.scrollTop = c && c.offsetTop + c.offsetHeight > els.cards.clientHeight ? c.offsetTop - els.cards.clientHeight / 2 : 0;
}
function rename(i) {
  G.save.data[part] = i;
  G.save.write(); wear(); refresh();
}
function showName() {
  const d = G.save.data, now = { tag: STYLES[d.tag][0], title: TITLES[d.title][0] }, t = el('span', '', d.name), title = titleOf(d.title);
  for (const b of els.parts.children) { b.lastChild.textContent = now[b.dataset.part]; b.setAttribute('aria-pressed', b.dataset.part == part); }
  for (const b of cards) {
    b.setAttribute('aria-pressed', b._i == d[part]);
    if (!b._no) b._stat.innerHTML = b._i == d[part] ? TICK + 'On' : '';
    if (part == 'tag') b.firstChild.textContent = d.name;
  }
  paintName(t, d);
  G.ui?.names?.(document.activeElement);
  els.name.replaceChildren(t, ...title ? [el('small', 'ttl', title)] : []);
}
const hold = k => { gunKey = k; look.skin = skinOf(G.save.data, k); };
// on top of the skins: which gun to dress, the three you carry first
let picks = [], every = null;
function gunPicker() {
  const d = G.save.data, box = el('div', GUNS.length > LONG ? 'picks long' : 'picks');
  picks = [...d.load, ...GUNS.filter(k => !d.load.includes(k))].map(k => {
    const b = el('button', 'slot');
    b._k = k;
    b.setAttribute('aria-label', WEAPONS[k].n);
    b.append(shots.pic(`gun:${k}:${skinOf(d, k)}`, 116));
    b.onclick = () => {
      hold(k); dress('gun');
      for (const c of cards) shots.set(c.firstChild, `gun:${k}:${c._i}`);
      refresh();
    };
    return b;
  });
  box.append(...picks);
  every = el('div', 'every');
  const b = el('button', 'btn white', 'Use on all guns');
  b.dataset.snd = 'equip';
  b.onclick = () => { d.skin = look.skin; d.skins = {}; G.save.write(); wear(); refresh(); };
  every.append(b);
  return box;
}
// which streak items a match may hand you. At least one stays on
function streakRow() {
  const d = G.save.data, box = el('div', 'picks streaks');
  box.append(el('h3', 'sect', 'Streak items'), ...owned('streak').map(k => {
    const b = el('button', 'slot'), s = el('span', 'cstat');
    const show = () => {
      const on = !d.streaksOff.includes(k);
      b.setAttribute('aria-pressed', on);
      s.innerHTML = on ? TICK : '';
      s.append(on ? 'On' : 'Off');
    };
    b.dataset.snd = 'none'; b.dataset.streak = k;
    b.append(shots.pic(`gun:${k}:0`, 116), el('span', 'cname', WEAPONS[k].n), s);
    b.onclick = () => {
      const off = d.streaksOff.includes(k), last = !off && streaks().length < 2;
      G.audio?.ui?.(last ? 'error' : 'equip');
      if (last) return;
      d.streaksOff = off ? d.streaksOff.filter(x => x != k) : [...d.streaksOff, k];
      G.save.write(); show();
    };
    show();
    return b;
  }));
  return box;
}
function choose(c) {
  const d = G.save.data, i = c._i;
  if (tab == 'skin') { look.skin = i; d.skins[gunKey] = i; }
  if (tab == 'fit') look.fit = d.fit = i;
  // a costume hides who you are, so picking a monke goes back to street clothes
  if (tab == 'char') { look.char = d.char = i; look.fit = d.fit = 0; }
  if (tab == 'gun') {
    const k = GUNS[i], at = d.load.indexOf(k);
    if (at >= 0) d.load[at] = d.load[slot];
    d.load[slot] = k; hold(k);
  }
  G.save.write(); wear(tab == 'gun');
  dress(tab == 'skin' || tab == 'gun' ? 'gun' : 'monke');
  refresh();
}
// wear it right away when the locker was opened in the middle of a game
function wear(guns) {
  const d = G.save.data, me = G.self();
  if (!me) return;
  Object.assign(me.look, { char: d.char, fit: d.fit, tag: d.tag, title: d.title, skin: d.skin, skins: { ...d.skins } });
  G.local('look', { id: me.id });
  // practice may have handed you other weapons, and new clothes do not change those
  if (!guns) return;
  const same = me.load.indexOf(me.w);
  // a 1v1 gives both the same three
  if (G.mode == 'duel') return;
  // keep the find from a crate in the fourth slot
  me.load = [...d.load, ...me.load.slice(3)];
  if (same >= 0 && me.w != me.load[same]) G.weapons?.select ? G.weapons.select(me.load[same]) : me.w = me.load[same];
}
function refresh() {
  const d = G.save.data;
  els.slots.hidden = tab != 'gun';
  els.naming.hidden = tab != 'tag';
  [...els.tabs.children].forEach(b => b.setAttribute('aria-selected', b.dataset.tab == tab));
  if (tab == 'tag') return showName();
  [...els.slots.children].forEach((b, i) => {
    b.setAttribute('aria-pressed', i == slot);
    b.setAttribute('aria-label', `Slot ${i + 1}, ${WEAPONS[d.load[i]].n}`);
    setPic(b.lastChild, `gun:${d.load[i]}:${skinOf(d, d.load[i])}`, 1);
  });
  const on = tab == 'skin' ? look.skin : tab == 'fit' ? look.fit : tab == 'char' ? look.char : GUNS.indexOf(gunKey);
  let c;
  for (const b of cards) {
    const i = b._i;
    b.setAttribute('aria-pressed', i == on);
    if (i == on) c = b;
    if (b._no) continue;
    const worn = tab == 'gun' ? d.load.includes(GUNS[i]) : i == (tab == 'skin' ? skinOf(d, gunKey) : d[tab]);
    const at = tab == 'gun' ? 'Slot ' + (d.load.indexOf(GUNS[i]) + 1) : 'On';
    b._stat.innerHTML = worn ? TICK : '';
    if (worn) b._stat.append(at);
  }
  els.name.textContent = '';
  for (const b of picks) { b.setAttribute('aria-pressed', b._k == gunKey); shots.set(b.lastChild, `gun:${b._k}:${skinOf(d, b._k)}`); }
  if (every) every.firstChild.disabled = GUNS.every(k => skinOf(d, k) == look.skin);
  els.name.append(c ? c.querySelector('.cname').textContent : '');
}

// ---------- module ----------
export function init(g) {
  G = g; A = G.assets;
  const L = G.locker = {
    active: false, pic, setPic, showMonke, wear,
    // where the two things are and what the Fire button does, for the tests
    state: () => [M, N].map(o => ({ mode: o.mode, x: o.p.x, y: o.p.y, hw: view.hw, top: 1.8 + view.hh, back: o.back })),
    get fire() { return { on: F.on, k: F.k, shots: F.shots }; },
    open() { G.setScreen('locker'); },
    close() { G.ui?.back ? G.ui.back() : G.setScreen('home'); },
  };
  // warm up the pictures the menus and the HUD need first
  const d = G.save.data;
  for (const k of [...d.load, ...GUNS.slice(0, LONG)]) MORE[k] || request(`gun:${k}:0`);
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
  release();
  F.k = 1; F.star = 0; star.visible = false;
  grab = null; hits.length = 0; sore = 0;
  stageEl.classList.remove('grab', 'over');
  for (const o of [M, N]) {
    o.mode = 'rest'; o.p.copy(o.home); o.v.set(0, 0, 0); o.yawV = o.ax = o.axv = o.ay = o.ayv = o.kick = o.back = 0;
  }
  M.actT = 0; puffs.length = 0; bits.clear();
  for (const o of fliers) o.m.visible = false;
  for (const [k, v] of stageGuns) if (v != shownGun) stageGuns.delete(k);
  G.gl.setScissorTest(false);
  G.gl.setViewport(0, 0, G.W, G.H);
}
export function update(g, raw) {
  if (!G.locker.active) return;
  HEAT.value = .5 + .5 * Math.sin(performance.now() * .0015);
  track(raw); fireStep(raw); stepHits(raw);
  // short fixed steps keep the springs steady on slow machines
  const n = Math.max(1, Math.ceil(raw / .0125));
  for (let i = 0; i < n; i++) { step(M, raw / n); step(N, raw / n); bump(); }
  M.show.tick(raw, monkeState());
  // its mesh was still on the way
  if (!shownGun.m && A.has(gunKey)) { N.body.remove(shownGun.g); stageGuns.delete(shownGun.id); shownGun = null; dress(); }
  shownGun.animate(performance.now() / 1000);
  if (shownGun.m?.spin) shownGun.m.spin.rotation.z += raw * (F.on ? 34 : 1 + N.kick * 30);
  for (const p of puffs) {
    p.life -= raw; p.age = Math.min(1, p.age + raw * 1.9); p.p.addScaledVector(p.v, raw); p.v.multiplyScalar(Math.exp(-raw * (p.free ? 1.2 : 4))); if (p.g) p.v.y -= p.g * raw;
    p.sz += raw * p.s0 * .8; p.heat = p.h0 * (1 - p.age);
  }
  puffs = puffs.filter(p => p.life > 0);
  stepAmmo(raw);
  fx.write(puffs, cam);
  snapSome();
  G.gl.render(scene, cam);
}
