import { need, here as packed } from './things.ts';
import * as THREE from 'three';
import { V, clamp, rr, pick, WEAPONS, GUNS, skinOf, SKINS, SHELF, FITS, CHARS, tallOf } from './core.ts';
import { HEAT, FX } from './toon.ts';
import { makeAnim, DANCES } from './anim.ts';
import { meshesOf } from './skins/ammo.ts';
import { flier } from './weapons/shots.ts';
import { makeStage } from './locker.fire.ts';
import * as Ends from './skins/ends.ts';
import { MORE } from './guns/index.ts';
import { owns, owned, priceOf, streaks, wallet, presOf, wonOf } from './road.ts';
import { HEAD as WON } from './trophies.ts';
import * as trophyui from './trophyui.ts';
import { RANKS, tierOf } from './ranks.ts';
import { ROMAN } from './prestige.ts';
import { openPrestige } from './career.ts';
import { badge } from './career.ts';
import * as ups from './upgrades.ts';
import * as mastery from './mastery.ts';
import { GOLD, levelOf } from './skins/i.gold.ts';
import { demo } from './skins/i.live.ts';
import { POWERS } from './powers.ts';
import { STYLES, TITLES, NAMEBOX, ownsTitle, titleOf, paint as paintName } from './names.ts';
import { SEASONAL } from './season.ts';
import { wornBy } from './extras/list.ts';
import { exModel } from './extras/models.ts';
import { sure } from './pop.ts';
import { calm } from './comfort.ts';
import { makeExtras } from './extras/locker.ts';
import { icon, SHAPE } from './icons.ts';
import { HINTS } from './hints.ts';

let G, A;

// ---------- monke on show: used by the stage, the home screen and the podium ----------
const REST = { play: 'rest' };
export function showMonke(look) {
  const g = new THREE.Group(),
    o = { g, look: {} };
  let rig = null,
    anim = null;
  const drop = () => {
    if (rig) {
      g.remove(rig);
      rig.dispose();
    }
    rig = anim = null;
  };
  o.set = (l) => {
    if (l.char === o.look.char && l.fit === o.look.fit) {
      return;
    }
    drop();
    o.look = { char: l.char, fit: l.fit };
    o.rig = rig = A.body(l.char, l.fit);
    g.add(rig);
    rig.traverse((m) => {
      m.castShadow = false;
    });
    o.anim = anim = makeAnim(rig);
    anim.update(0.016, REST);
  };
  // s is the state anim.js documents
  o.tick = (dt, s) => anim?.update(dt, s);
  o.drop = () => {
    drop();
    g.removeFromParent();
  };
  o.set(look);
  return o;
}

// ---------- weapon centred on its own box and scaled to one length ----------
const box = new THREE.Box3(),
  tmp = V(),
  fitCache = {};
// a name on a card. Its longest word must fit on one line, style.css makes it smaller when it does not
function label(t) {
  const e = el('span', 'cname', t);
  e.style.setProperty(
    '--n',
    Math.max(
      1,
      ...String(t)
        .split(' ')
        .map((w) => w.length),
    ),
  );
  return e;
}
function buildGun(k, s, where?) {
  return A.has(k) ? A.gun(k, s, where) : G.weapons?.model?.(k, s) || null;
}
export function showGun(k, s, where, len = 3.5) {
  const m = buildGun(k, s, where),
    g = new THREE.Group();
  if (!m) {
    return { g, k, s, animate() {} };
  }
  const f =
    fitCache[k] ||
    (fitCache[k] = (() => {
      const b = buildGun(k, 0);
      b.position.set(0, 0, 0);
      b.rotation.set(0, 0, 0);
      b.scale.setScalar(1);
      b.updateMatrixWorld(true);
      box.setFromObject(b);
      const c = box.getCenter(V()),
        d = box.getSize(tmp);
      return { c, s: 1 / Math.max(d.z, d.y * 1.6, d.x * 1.4, 0.01) };
    })());
  m.position.set(-f.c.x, -f.c.y, -f.c.z);
  const q = new THREE.Group();
  q.scale.setScalar(f.s * len);
  q.add(m);
  g.add(q);
  return { g, k, s, m, f, animate: (t) => m.animate?.(t) };
}

// ---------- pictures: every card and icon is rendered from the real model, once ----------
const TW = 232,
  TH = 190,
  cache = new Map(),
  queue = [],
  wait = new Map();
let studio,
  tcam,
  tkey,
  bigs = [];
const paint = (c, src) => {
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  c.dataset.ready = '1';
};
function request(key, first?) {
  if (wait.has(key)) {
    return;
  }
  wait.set(key, []);
  first ? queue.unshift(key) : queue.push(key);
}
function room() {
  studio = new THREE.Scene();
  lights(studio);
  tcam = new THREE.PerspectiveCamera(30, TW / TH, 0.1, 60);
  tkey = new THREE.Group();
  studio.add(tkey);
}
// pictures that other files build: 'made:name', name → a model to frame
export const made: Record<string, any> = {};
// true when the meshes and the skin for a picture are here. Otherwise it sends for them
export function here(key) {
  if (!studio) {
    room();
  }
  key = key.replace('big:', '');
  // pets are built here, nothing to wait for. Entrances are sculpted, the piano is the weapon's own.
  // The prestige ones of both are in a pack of their own
  const n = +/^ex:(?:pet|entry):(\d+)$/.exec(key)?.[1],
    pack = n > 9 ? 'won' : 'pres';
  if (n > 6) {
    if (packed(pack)) {
      return true;
    }
    need(pack);
    return false;
  }
  if (key.startsWith('ex:entry')) {
    if (!packed('match')) {
      need('match');
      return false;
    }
    if (key != 'ex:entry:1' || A.has('piano')) {
      return true;
    }
    A.want('piano');
    return false;
  }
  if (key.startsWith('ex:')) {
    return true;
  }
  // what is sculpted (js/things.js) says so: made.name.things = 'shop'
  if (key.startsWith('made:')) {
    const g = made[key.slice(5)]?.things;
    if (!g || packed(g)) {
      return true;
    }
    need(g);
    return false;
  }
  const [kind, a, s] = key.split(':'),
    meshes = !A.picture || A.picture(key);
  return (kind != 'gun' || !A.fitted || A.fitted(+s, studio)) && (kind != 'fit' || A.furred(+a, studio)) && meshes;
}
// points a canvas at a picture. keys: gun:rpg:3  pow:speed  fit:2:0 (outfit, monke)  char:1. With big: in front it is as sharp as the window allows
export function setPic(c, key, first) {
  if (c._key === key) {
    return;
  }
  c._key = key;
  const src = cache.get(key);
  if (src) {
    cache.delete(key);
    cache.set(key, src);
    return paint(c, src);
  }
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  delete c.dataset.ready;
  // every weapon of the packs is a download, so only the ones that come into view are sent for
  if (key.startsWith('gun:') && MORE[key.split(':')[1]] && !A.has(key.split(':')[1])) {
    seen.observe(c);
    return;
  }
  ask(c, key, first);
}
function ask(c, key, first?) {
  request(key, first);
  wait.get(key).push(c);
}
const seen = new IntersectionObserver((l) => {
  for (const e of l) {
    if (e.isIntersecting) {
      seen.unobserve(e.target);
      if (e.target._key && !e.target.dataset.ready) {
        ask(e.target, e.target._key);
      }
    }
  }
});
function blank(w = TW) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round((w * TH) / TW);
  c.className = 'pic';
  c.setAttribute('aria-hidden', 'true');
  return c;
}
export function pic(key, w, first?) {
  const c = blank(w);
  setPic(c, key, first);
  return c;
}
// for long lists: a picture is only asked for when it is about to scroll into view
export function lazy(root) {
  const eye = new IntersectionObserver(
    (l) => {
      for (const { target: c, isIntersecting: on } of l.reverse()) {
        c._near = on;
        if (on) {
          setPic(c, c._want, 1);
        }
      }
    },
    { root, rootMargin: '140px 0px' },
  );
  return {
    pic(key, w) {
      const c = blank(w);
      c._want = key;
      eye.observe(c);
      return c;
    },
    set(c, key) {
      c._want = key;
      if (c._near) {
        setPic(c, key, 1);
      }
    },
    clear() {
      eye.disconnect();
    },
  };
}
function lights(s) {
  s.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
  const l = new THREE.DirectionalLight('#fff3dc', 2.9);
  l.position.set(5, 9, 8);
  s.add(l);
}
function snapOne() {
  if (G.gl.getContext().isContextLost()) {
    return false;
  }
  // nobody waits for these any more: another gun was picked in the meantime
  for (let i = queue.length; i--;) {
    const l = wait.get(queue[i]);
    if (l?.length && l.every((c) => c._key !== queue[i])) {
      wait.delete(queue.splice(i, 1)[0]);
    }
  }
  // the first one whose meshes have arrived
  const at = queue.findIndex(here);
  if (at < 0) {
    return false;
  }
  const key = queue.splice(at, 1)[0];
  const big = key.startsWith('big:'),
    [kind, a, b] = key.replace('big:', '').split(':'),
    gl = G.gl,
    cv = gl.domElement;
  if (cv.width < TW || cv.height < TH) {
    queue.unshift(key);
    return false;
  }
  const up = big ? Math.min(3, cv.width / TW, cv.height / TH) : 1,
    w = Math.floor(TW * up),
    h = Math.floor(TH * up);
  let it;
  if (kind == 'gun') {
    it = showGun(a, +b, studio, 4.25);
    it.animate(1.1);
    // the piano shows its keys, everything else its left side
    it.g.rotation.set(0.3, a == 'piano' ? 0.95 + Math.PI : 0.95, 0);
    tcam.position.set(0.2, 0.05, 6.9);
    tcam.lookAt(0.2, 0.05, 0);
  } else if (kind == 'pow') {
    it = { g: A.mesh(POWERS[a].mesh) };
    it.g.rotation.set(0.15, -0.45, 0);
    tcam.position.set(0, 0, 2.6);
    tcam.lookAt(0, 0, 0);
  } else if (kind == 'ex' || kind == 'made') {
    it = { g: kind == 'ex' ? exModel(a, +b) : made[a]() };
    if (kind == 'ex') {
      it.g.rotation.y = 0.45;
    } else {
      it.drop = () =>
        it.g.traverse((c) => {
          if (!c.geometry?.userData.thing) {
            c.geometry?.dispose();
          }
        });
    }
    box.setFromObject(it.g);
    const c = box.getCenter(V()),
      s = box.getSize(tmp),
      d = Math.max(s.y * 1.15, s.x, s.z) * 2.1;
    tcam.position.set(c.x, c.y + d * 0.14, c.z + d);
    tcam.lookAt(c);
  } else {
    const fit = kind == 'fit' ? +a : 0;
    it = showMonke({ char: kind == 'char' ? +a : +b || 0, fit });
    it.g.rotation.y = 0.25;
    it.tick(0.016, REST);
    // a tall hat needs a step back
    const more = Math.max(0, tallOf(it.look) - 3.3);
    tcam.position.set(0, 2.2, 7.1 + more * 1.6);
    tcam.lookAt(0, 1.7 + more * 0.31, 0);
  }
  tkey.add(it.g);
  const old = gl.getClearColor(new THREE.Color()),
    oa = gl.getClearAlpha(),
    r = gl.getPixelRatio();
  gl.setClearColor(0, 0);
  gl.setViewport(0, 0, (w + 0.01) / r, (h + 0.01) / r);
  gl.setScissor(0, 0, (w + 0.01) / r, (h + 0.01) / r);
  gl.setScissorTest(true);
  gl.render(studio, tcam);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  gl.setScissorTest(false);
  gl.setViewport(0, 0, G.W, G.H);
  gl.setClearColor(old, oa);
  tkey.clear();
  it.drop?.();
  cache.set(key, c);
  // the big ones are heavy, so only the last few stay
  if (big && bigs.push(key) > 8) {
    cache.delete(bigs.shift());
  }
  // enough for every screen, without keeping each skin on each gun
  if (cache.size > 260) {
    cache.delete(cache.keys().next().value);
  }
  for (const t of wait.get(key) || []) {
    if (t._key === key) {
      paint(t, c);
    }
  }
  wait.delete(key);
  return true;
}
let snapT = 0;
// a couple of pictures per frame in menus, one now and then while playing
export function snapSome() {
  if (!queue.length) {
    return;
  }
  const now = performance.now();
  if (G.canPlay()) {
    if (now - snapT < 250) {
      return;
    }
    snapT = now;
    snapOne();
    return;
  }
  while (snapOne() && performance.now() - now < 5) {}
}

// ---------- the 3D stage ----------
let scene,
  cam,
  fx,
  stage,
  puffs = [],
  built = false;
const rect = { x: 0, y: 0, w: 1, h: 1 },
  view = { hw: 4, top: 4, d: 10 };
const UP = V(0, 1, 0),
  FW = V(0, 0, 1),
  aimAt = V(),
  q0 = new THREE.Quaternion(),
  e0 = new THREE.Euler();
const ray = new THREE.Raycaster(),
  ndc = new THREE.Vector2(),
  plane = new THREE.Plane(),
  hit = V();

function thing(o) {
  const g = new THREE.Group(),
    turn = new THREE.Group(),
    body = new THREE.Group();
  g.add(turn);
  turn.add(body);
  const s = new THREE.Mesh(
    new THREE.CircleGeometry(1, 32),
    new THREE.MeshBasicMaterial({ color: '#1c1230', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  s.rotation.x = -Math.PI / 2;
  scene.add(s, g);
  return Object.assign(
    {
      g,
      turn,
      body,
      blob: s,
      mode: 'rest',
      p: V(),
      v: V(),
      yaw: 0,
      pitch: 0,
      yawV: 0,
      w: V(),
      ax: 0,
      axv: 0,
      ay: 0,
      ayv: 0,
      t: 0,
      still: 0,
      idle: 9,
      from: V(),
      act: '',
      actT: 0,
      home: V(),
      bounces: 0,
      kick: 0,
      back: 0,
    },
    o,
  );
}
let M, N; // monke, gun
function build() {
  built = true;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#2c1c5c');
  lights(scene);
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshLambertMaterial({ color: '#3a2778' }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.3;
  scene.add(floor);
  const ped = (c, x, r) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.18, 0.3, 48),
      new THREE.MeshLambertMaterial({ color: c }),
    );
    const ink = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.05, r + 0.23, 0.36, 48),
      new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }),
    );
    m.position.set(x, -0.15, 0);
    m.add(ink);
    scene.add(m);
    return m;
  };
  M = thing({ r: 1.05, half: 1.5, big: 1 });
  N = thing({ r: 0.75, half: 0.7, big: 0 });
  M.home.set(-1.9, 1.5, 0);
  N.home.set(2.1, 1.95, 0);
  ped('#ffcb1f', M.home.x, 1.75);
  ped('#ee2f78', N.home.x, 1.35);
  M.p.copy(M.home);
  N.p.copy(N.home);
  fx = FX(110);
  scene.add(fx.m);
  stage = makeStage({
    scene,
    cam,
    mount: N.body,
    struck,
    late: () => 1 + (F.on ? clamp((0.34 - F.k) / 0.34, 0, 1) : 0) * 0.6,
    // what a hit can leave on him
    status(k, t) {
      if (k == 'dance') {
        act('dance', t);
        if (M.show.anim) {
          M.show.anim.danceK = 0;
        }
      }
      if (k == 'shrink') {
        M.small = t;
      }
      if (k == 'lift') {
        M.up = t;
      }
    },
    monke: () => ({ p: M.p, away: M.mode == 'back', nudge }),
  });
}
function nudge(v, dt) {
  if (v.lengthSq() < 0.04) {
    return;
  }
  if (M.mode == 'rest') {
    M.p.addScaledVector(v, dt * 2);
  } else {
    M.v.addScaledVector(v, 0.5);
  }
}
const cloud = (x, y, z, vx, vy, vz, r, life, c, d, heat = 0) => {
  if (puffs.length < 100) {
    puffs.push({
      p: V(x, y, z),
      v: V(vx, vy, vz),
      sz: r,
      s0: r,
      rot: rr(0, 6.28),
      seed: (Math.random() * 4) | 0,
      age: 0,
      life: Math.min(life, 0.6),
      heat,
      h0: heat,
      cl: c,
      cd: d,
      op: 0.9,
      free: 1,
    });
  }
};
const look = { char: 0, fit: 0, skin: 0 },
  stageGuns = new Map();
let gunKey = 'minigun',
  shownGun = null;
function dress(pop?) {
  if (ending) {
    stopEnd();
  }
  if (!M.show) {
    M.show = showMonke(look);
    M.show.g.position.y = -M.half;
    M.body.add(M.show.g);
  } else {
    M.show.set(look);
  }
  const id = gunKey + look.skin;
  if (shownGun?.id !== id) {
    // null: the same gun again, its mesh has arrived
    if (shownGun) {
      N.body.remove(shownGun.g);
      stage.clear();
    }
    here(`gun:${gunKey}:${look.skin}`);
    for (const k of [...meshesOf(look.skin), flier(gunKey)?.[0]]) {
      if (k) {
        A.want?.(k);
      }
    }
    if (!stageGuns.has(id)) {
      stageGuns.set(id, Object.assign(showGun(gunKey, look.skin, scene), { id }));
    }
    shownGun = stageGuns.get(id);
    N.body.add(shownGun.g);
  }
  stage.arm(gunKey, look, shownGun);
  if (pop == 'gun') {
    N.ayv += 7;
    N.kick = 0;
  }
  if (pop == 'monke') {
    M.ayv += 7;
    act('dance', 2.2);
    if (M.show.anim) {
      M.show.anim.danceK = (Math.random() * DANCES.length) | 0;
    }
  }
}
function act(k, s) {
  M.act = k;
  M.actT = s;
}

const play = (n, o) => G.audio?.play?.(n, o);
function puff(p, n, size, heat?) {
  if (calm) {
    n = Math.min(n, 2);
  }
  for (let i = 0; i < n && puffs.length < 60; i++) {
    puffs.push({
      p: p.clone(),
      v: V(rr(-3, 3), rr(0.5, 3), rr(-1, 2)),
      sz: size * rr(0.7, 1.2),
      s0: size,
      rot: rr(0, 6.28),
      seed: i % 4,
      age: 0,
      life: rr(0.35, 0.6),
      heat: heat || 0,
      h0: heat || 0,
      cl: '#ffffff',
      cd: '#b9a5e8',
      op: 0.9,
    });
  }
}
function layout() {
  if (!stageEl) {
    return;
  }
  const b = stageEl.getBoundingClientRect();
  rect.x = b.left;
  rect.y = b.top;
  rect.w = Math.max(80, b.width);
  rect.h = Math.max(80, b.height);
  const a = rect.w / rect.h,
    k = Math.tan((15 * Math.PI) / 180);
  // room for the buttons above and below
  view.d = Math.max(((2.3 / k) * rect.h) / Math.max(150, rect.h - 150), 4.35 / (k * a));
  view.hw = view.d * k * a;
  view.hh = view.d * k;
  cam.aspect = a;
  cam.position.set(0, 1.9 + view.d * 0.07, view.d);
  cam.lookAt(0, 1.75, 0);
  cam.setViewOffset(rect.w, rect.h, -rect.x, -rect.y, G.W, G.H);
  cam.updateMatrixWorld();
  stage.bounds(view.hw, 1.8 + view.hh, view.d);
}

// ---------- grab, spin, fling ----------
let grab = null,
  stageEl = null;
function aim(e) {
  ndc.set((e.clientX / G.W) * 2 - 1, 1 - (e.clientY / G.H) * 2);
  ray.setFromCamera(ndc, cam);
  return ray.ray;
}
const sph = new THREE.Sphere();
function under(e) {
  const r = aim(e);
  let best = null,
    bd = 1e9;
  for (const o of [M, N]) {
    if (o.mode == 'back') {
      continue;
    }
    for (let i = -1; i < 2; i++) {
      // three balls along the body, or along the barrel
      sph.center
        .copy(o.big ? UP : FW)
        .applyQuaternion(o.turn.quaternion)
        .multiplyScalar(i * (o.big ? 0.85 : 1.05))
        .add(o.p);
      sph.radius = o.big ? 1.05 : 0.75;
      if (r.intersectSphere(sph, hit)) {
        const d = hit.distanceTo(r.origin);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
    }
  }
  return best;
}
function toPlane(e, out) {
  aim(e);
  plane.setComponents(0, 0, 1, -0.9);
  if (!ray.ray.intersectPlane(plane, out)) {
    out.copy(M.p);
  }
  out.x = clamp(out.x, -view.hw, view.hw);
  return out;
}
function down(e) {
  if (e.button > 0 || grab) {
    return;
  }
  const o = under(e);
  if (!o) {
    return;
  }
  stageEl.setPointerCapture?.(e.pointerId);
  grab = {
    o,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    x0: e.clientX,
    y0: e.clientY,
    t0: performance.now(),
    at: V(),
    lt: performance.now(),
    px: (o.r * rect.h) / (view.hh * 2),
  };
  o.yawV = 0;
  o.idle = 0;
  stageEl.classList.add('grab');
  if (o.mode == 'fly') {
    lift(o, e);
  }
}
function lift(o, e) {
  o.mode = 'held';
  toPlane(e, grab.at);
  if (o.big) {
    act('flail', 99);
    play('yell', { own: 1, vol: 0.7 });
  } else {
    play('fling', { own: 1, vol: 0.6 });
  }
  o.ayv += 4;
}
function move(e) {
  if (!grab) {
    stageEl.classList.toggle('over', e.pointerType == 'mouse' && !!under(e));
    return;
  }
  if (e.pointerId != grab.id) {
    return;
  }
  const o = grab.o,
    now = performance.now(),
    dt = Math.max(1, now - grab.lt);
  const dx = e.clientX - grab.x,
    dy = e.clientY - grab.y,
    speed = Math.hypot(dx, dy) / dt;
  grab.x = e.clientX;
  grab.y = e.clientY;
  grab.lt = now;
  if (o.mode == 'held') {
    toPlane(e, grab.at);
    return;
  }
  if (o.mode != 'rest') {
    return;
  }
  const tx = Math.abs(e.clientX - grab.x0),
    ty = Math.abs(e.clientY - grab.y0);
  // gentle drag spins. A hard yank, or pulling well past the edge, picks it up
  if ((speed > 2.2 && tx + ty > 50) || ty > grab.px * 1.1 || tx > grab.px * 2.4) {
    lift(o, e);
    return;
  }
  o.yaw += dx * 0.011;
  o.yawV = ((dx * 0.011) / dt) * 1000;
  if (!o.big) {
    o.pitch = clamp(o.pitch + dy * 0.006, -0.9, 0.9);
  }
}
function up(e) {
  if (!grab || e.pointerId != grab.id) {
    return;
  }
  const o = grab.o,
    now = performance.now();
  const small = Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 9 && now - grab.t0 < 350;
  if (o.mode == 'held') {
    if (now - grab.lt > 90) {
      o.v.multiplyScalar(0.4);
    }
    fling(o, clampV(o.v.multiplyScalar(1.15), 20));
  } else if (small && e.type == 'pointerup') {
    poke(o);
  } else if (now - grab.lt > 90) {
    o.yawV = 0;
  }
  grab = null;
  stageEl.classList.remove('grab');
}
const clampV = (v, m) => v.clampLength(0, m);
function fling(o, v) {
  o.mode = 'fly';
  o.v.copy(v);
  o.t = 0;
  o.still = 0;
  o.bounces = 0;
  o.w.set(rr(-2, 2), -v.x * 0.25 + rr(-1, 1), -v.x * 0.5);
  const s = v.length();
  if (o.big) {
    act('flail', 99);
    if (s > 6) {
      play('yell', { own: 1, pitch: rr(0.9, 1.3) });
    }
  }
  if (s > 3) {
    play('fling', { own: 1 });
  }
}
function poke(o) {
  o.ayv -= 9;
  o.idle = 0;
  play(o.big ? pick(['bubble', 'yell', 'pop']) : 'hit', { own: 1, vol: 0.6, pitch: rr(1, 1.4) });
  if (o.big) {
    M.show.anim?.emote(pick(['laugh', 'wave', 'flex', 'flip', 'clap']));
    M.actT = 0;
  } else {
    o.yawV += rr(-5, 5);
  }
}

// ---------- the Fire button: hold it to keep going until the time in the button runs out ----------
const HOLD = 4,
  REFILL = 1;
const F = { on: false, k: 1, shots: 0, t: 0, shown: -1 };
// what the barrel points at, and one go of the real weapon
const barrel = () => aimAt.set(0, 0, 1).applyQuaternion(N.turn.quaternion);
function fired(at) {
  if (at == null) {
    return;
  }
  const hard = G.weapons.defs[gunKey]?.kick ?? 8;
  F.shots++;
  N.back = Math.min(0.55, N.back + 0.03 + hard * 0.012);
  N.idle = 0;
  if (N.mode == 'fly') {
    N.v.addScaledVector(barrel(), -hard * 0.12);
  }
}
// Shots at your own monke. Small ones shove him, and when it gets too much he flies off, hops back up and has another go
const spot = V();
let sore = 0;
// the barrel follows him while Fire is held, unless you turn the gun yourself
function track(dt) {
  if (!F.on || N.mode != 'rest' || grab?.o == N || M.mode == 'back') {
    return;
  }
  spot.subVectors(M.p, N.p);
  const yaw = Math.atan2(spot.x, spot.z),
    ease = 1 - Math.exp(-dt * 16);
  N.yaw += Math.atan2(Math.sin(yaw - N.yaw), Math.cos(yaw - N.yaw)) * ease;
  N.pitch += (clamp(-Math.atan2(spot.y, Math.hypot(spot.x, spot.z)), -1.2, 1.2) - N.pitch) * ease;
  N.yawV = 0;
  N.idle = 0;
}
// enough hits, and the skin on show does to him what it does in a match
// due: the way the last hit came. The hit arrives while the stage plays at being a match, so the show starts in update
let ending = null,
  due = null;
function startEnd(d) {
  const a = M.show,
    u = a.rig?.mat.userData.u;
  if (ending || !Ends.endOf(look.skin) || !u || Ends.running() || !G.monkes?.fadeable) {
    return false;
  }
  if (!u.uA) {
    G.monkes.fadeable(a.rig.mat, u);
  }
  a.rig.mat.needsUpdate = true;
  const p = V(M.p.x, M.p.y - M.half, M.p.z);
  Ends.stage(scene);
  // the show moves him in the world, so he leaves the springs for as long as it runs
  scene.add(a.g);
  a.g.position.copy(p);
  a.g.rotation.set(0, 0, 0);
  a.g.scale.setScalar(1);
  u.uF.value = 0;
  ending = Ends.play({ g: a.g, body: a.rig, anim: a.anim, u }, look.skin, {
    p,
    yaw: Math.PI,
    sc: 1,
    top: tallOf(look),
    dir: d,
    force: 0.8,
    cam,
    floor: 0,
    fx: stage.fx,
    play: (n) => play(n, { own: 1 }),
  });
  if (!ending) {
    stopEnd();
  }
  return !!ending;
}
function stopEnd() {
  const was = ending;
  ending = null;
  was?.stop();
  Ends.begin();
  Ends.end();
  Ends.stage(G.scene);
  if (!M.show) {
    return;
  }
  M.body.add(M.show.g);
  M.show.g.position.set(0, -M.half, 0);
  M.show.g.rotation.set(0, 0, 0);
  M.show.g.scale.setScalar(1);
  M.show.g.visible = true;
}
function endStep(dt) {
  Ends.begin();
  const on = ending.step(dt, 1);
  Ends.end();
  if (on) {
    return;
  }
  stopEnd();
  puff(M.p, 6, 0.45);
  play('pop', { own: 1 });
}
function struck(h) {
  if (M.mode == 'back' || ending || due) {
    return;
  }
  sore += h.k;
  M.idle = 0;
  M.white = 1;
  spot.copy(M.p).addScaledVector(h.d, -0.9);
  spot.y += rr(-0.5, 0.9);
  for (let i = calm ? 1 : 3; i--;) {
    cloud(
      spot.x,
      spot.y,
      spot.z + 0.3,
      rr(-4, 4) - h.d.x * 3,
      rr(0, 5),
      rr(0, 3),
      rr(0.1, 0.2) + h.k * 0.15,
      0.4,
      h.c[0],
      h.c[1],
    );
  }
  play('hit', { own: 1, w: gunKey, vol: 0.5, pitch: rr(0.9, 1.3) });
  if (M.mode == 'held') {
    M.v.addScaledVector(h.d, 9 * h.k);
    return;
  }
  if (M.mode == 'fly') {
    M.v.addScaledVector(h.d, 5 * h.k);
    M.v.y += 9 * h.k;
    M.w.z -= h.d.x * 6 * h.k;
    M.still = 0;
    return;
  }
  M.axv -= 5 * h.k + 2;
  M.ayv += rr(-4, 4) * h.k;
  M.p.addScaledVector(h.d, 0.25 + h.k * 0.4);
  act('flail', 0.35);
  if (sore < 1) {
    return;
  }
  sore = 0;
  if (M.mode == 'rest' && Ends.endOf(look.skin)) {
    due = { x: h.d.x, z: h.d.z };
    return;
  }
  puff(spot, 5, 0.45);
  fling(M, V(h.d.x * (7 + h.k * 6), rr(8, 11), rr(1, 3)));
}
function stepHits(dt) {
  sore = Math.max(0, sore - dt * 0.25);
  const u = M.show?.rig?.mat.userData.u;
  if (u) {
    M.white = Math.max(0, (M.white || 0) - dt * 7);
    u.uF.value = M.white * 0.6;
  }
  M.small = Math.max(0, (M.small || 0) - dt);
  if (ending) {
    return;
  }
  M.show.g.scale.setScalar(M.small ? 0.6 : 1);
  // falling up: on its head and off the floor
  if (M.up > 0 || M.flip) {
    M.up = Math.max(0, (M.up || 0) - dt);
    M.flip = (M.flip || 0) + ((M.up ? 1 : 0) - (M.flip || 0)) * Math.min(1, dt * 9);
    if (!M.up && M.flip < 0.01) {
      M.flip = 0;
    }
    M.show.g.rotation.z = Math.PI * M.flip;
    M.show.g.position.y = -M.half + 3.4 * M.flip;
  }
}
function trigger() {
  if (F.on) {
    return;
  }
  // nothing left yet
  if (F.k < 0.06) {
    play('empty', { own: 1, w: gunKey });
    return;
  }
  F.on = true;
  F.t = 0;
  // the very first shot goes at him too
  if (N.mode == 'rest' && grab?.o != N && M.mode != 'back') {
    track(1);
    N.turn.quaternion.setFromEuler(e0.set(N.pitch, N.yaw, 0, 'XYZ'));
  }
  els.fire.classList.add('on');
  N.g.updateMatrixWorld(true);
  fired(stage.press(N.p, barrel()));
  fireStep(0);
}
function release() {
  if (!F.on) {
    return;
  }
  F.on = false;
  els.fire.classList.remove('on');
  // a charged one lets fly now
  if (G.locker.active && stage.charging) {
    fired(stage.step(0.001, false, N.p, barrel()));
  }
}
function fireStep(dt) {
  if (F.on) {
    F.t += dt;
    F.k = Math.max(0, F.k - dt / HOLD);
    if (F.k <= 0) {
      release();
      play('empty', { own: 1, w: gunKey });
      puff(V(0, 0, 1.6).applyQuaternion(N.turn.quaternion).add(N.p), 3, 0.3);
    }
  } else if (F.k < 1) {
    F.k = Math.min(1, F.k + dt / REFILL);
  }
  const k = Math.round(F.k * 250) / 250;
  if (k !== F.shown) {
    F.shown = k;
    els.fire.style.setProperty('--k', k);
  }
}
// the gun on show steps aside while the hands' one is at work
function stageStep(dt) {
  fired(stage.step(Math.min(dt, 0.05), F.on, N.p, barrel()));
  if (stage.held) {
    N.idle = 0;
  }
  shownGun.g.visible = !stage.held;
}
function fireButton(b) {
  let pressed = -9e9;
  const go = () => {
    pressed = performance.now();
    trigger();
  };
  b.addEventListener('pointerdown', (e) => {
    if (e.button > 0) {
      return;
    }
    // a finger is normally tied to what it touched first. Untied, sliding off counts as leaving
    try {
      b.releasePointerCapture(e.pointerId);
    } catch {
      /* it was not tied */
    }
    go();
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) {
    b.addEventListener(t, release);
  }
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  const key = (e) => /^(Space|Enter|NumpadEnter)$/.test(e.code);
  b.addEventListener('keydown', (e) => {
    if (key(e)) {
      e.preventDefault();
      if (!e.repeat) {
        go();
      }
    }
  });
  b.addEventListener('keyup', (e) => {
    if (key(e)) {
      e.preventDefault();
      release();
    }
  });
  // a screen reader only sends a click
  b.addEventListener('click', () => {
    if (performance.now() - pressed > HOLD * 1000 + 800 && !F.on && !F.t) {
      trigger();
      release();
    }
    F.t = 0;
  });
  for (const t of ['pointerup', 'blur', 'pagehide']) {
    addEventListener(t, release);
  }
  document.addEventListener('visibilitychange', release);
}
function bounce(o, n, s) {
  // n: 'x' or 'y', the wall that was hit
  o.bounces++;
  const k = clamp(s / 10, 0.15, 1.2);
  if (n == 'x') {
    o.axv -= 11 * k;
    o.ayv += 4 * k;
  } else {
    o.ayv -= 12 * k;
    o.axv += 3 * k;
  }
  play(o.big ? pick(['land', 'jump', 'bubble']) : 'hit', { own: 1, vol: 0.3 + 0.5 * k, pitch: rr(0.9, 1.4) });
  if (k > 0.35) {
    puff(tmp.copy(o.p).setY(Math.max(-0.2, o.p.y - o.half * 0.8)), 4, 0.35);
  }
}
function step(o, dt) {
  o.actT -= dt;
  o.idle += dt;
  o.t += dt;
  const ease = 1 - Math.exp(-dt * 5);
  if (o.mode == 'rest') {
    const held = grab?.o == o;
    if (!held) {
      o.yaw += o.yawV * dt;
      o.yawV *= Math.exp(-dt * 2.2);
      if (o.idle > 3.5) {
        // drift back to a good angle, the short way round
        const base = o.big ? 0.3 : 1.05;
        const want = base + (calm ? 0 : Math.sin(o.t * 0.6) * (o.big ? 0.35 : 0.5));
        const d = Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw));
        o.yaw += d * (1 - Math.exp(-dt * 1.6));
        o.pitch += ((o.big ? 0 : 0.2) - o.pitch) * ease;
      }
    }
    o.p.lerp(o.home, 1 - Math.exp(-dt * 12));
    if (!o.big && !calm) {
      o.p.y += Math.sin(o.t * 1.6) * 0.05 * ease;
    }
    q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(q0, 1 - Math.exp(-dt * 24));
  } else if (o.mode == 'held') {
    const sag = o.big ? 1.15 : 0.5;
    tmp.set(grab.at.x, Math.max(grab.at.y - sag, o.half * 0.55 - 0.3), grab.at.z).sub(o.p);
    o.v.addScaledVector(tmp, 190 * dt).multiplyScalar(Math.exp(-dt * 15));
    clampV(o.v, 30);
    o.p.addScaledVector(o.v, dt);
    // hang from the cursor: the top of the body points at it
    const lean = Math.atan2(-(grab.at.x - o.p.x), Math.max(0.6, grab.at.y - o.p.y)) - o.v.x * 0.02;
    q0.setFromEuler(e0.set(clamp(o.v.y * 0.02, -0.5, 0.5), o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(FW, lean).multiply(q0), 1 - Math.exp(-dt * 14));
    o.ay += (clamp(tmp.length() * 0.16, 0, 0.35) - o.ay) * (1 - Math.exp(-dt * 16));
  } else if (o.mode == 'fly') {
    o.v.y -= 25 * dt;
    o.v.z += ((o.home.z + 0.9 - o.p.z) * 8 - o.v.z * 2) * dt;
    o.p.addScaledVector(o.v, dt);
    const a = o.w.length();
    if (a > 0.01) {
      o.turn.quaternion.premultiply(q0.setFromAxisAngle(tmp.copy(o.w).divideScalar(a), a * dt));
    }
    const wall = Math.max(1, view.hw - 1.55),
      low = -0.3 + o.r * 0.8,
      high = Math.max(low + 1, 1.8 + view.hh - o.r);
    if (Math.abs(o.p.x) > wall && o.p.x * o.v.x > 0) {
      o.p.x = Math.sign(o.p.x) * wall;
      bounce(o, 'x', Math.abs(o.v.x));
      o.v.x *= -0.72;
      o.w.z *= -0.8;
    }
    if (o.p.y > high && o.v.y > 0) {
      o.p.y = high;
      bounce(o, 'y', o.v.y);
      o.v.y *= -0.6;
    }
    if (o.p.y < low) {
      o.p.y = low;
      if (o.v.y < -1.6) {
        bounce(o, 'y', -o.v.y);
        o.v.y *= -0.58;
        o.v.x *= 0.86;
        o.w.z = -o.v.x * 0.9;
      } else {
        o.v.y = 0;
      }
      o.v.x *= Math.exp(-dt * 2.5);
      o.w.multiplyScalar(Math.exp(-dt * 2.5));
    }
    o.still = o.v.length() < 1.3 && o.p.y < low + 0.15 ? o.still + dt : 0;
    if (o.still > 0.45 || o.t > 9 || !isFinite(o.p.x + o.p.y)) {
      if (!isFinite(o.p.x + o.p.y)) {
        o.p.copy(o.home);
        o.v.set(0, 0, 0);
      }
      o.mode = 'back';
      o.t = 0;
      o.from.copy(o.p);
      o.ayv += 8;
      if (o.big) {
        act('jump', 0.7);
      }
      play('jump', { own: 1, vol: 0.7 });
    }
  } else {
    const k = Math.min(1, o.t / 0.6),
      s = k * k * (3 - 2 * k);
    o.p.lerpVectors(o.from, o.home, s);
    o.p.y += Math.sin(k * Math.PI) * 1.5;
    o.yaw = o.big ? 0.3 : 1.05;
    o.pitch = o.big ? 0 : 0.2;
    q0.setFromEuler(e0.set(o.pitch, o.yaw, 0, 'XYZ'));
    o.turn.quaternion.slerp(q0, k * 0.35);
    if (k >= 1) {
      o.mode = 'rest';
      o.v.set(0, 0, 0);
      o.yawV = 0;
      o.ayv -= 10;
      if (o.big) {
        act('land', 0.35);
      }
      play('land', { own: 1, vol: 0.6 });
      puff(tmp.copy(o.p).setY(0.1), 4, 0.32);
    }
  }
  // two springs: squash up and down, squash side to side
  o.ayv += (-o.ay * 260 - o.ayv * 13) * dt;
  o.ay = clamp(o.ay + o.ayv * dt, -0.45, 0.55);
  o.axv += (-o.ax * 260 - o.axv * 13) * dt;
  o.ax = clamp(o.ax + o.axv * dt, -0.45, 0.55);
  const m = calm ? 0.35 : 1,
    x = o.ax * m,
    y = o.ay * m;
  o.g.scale.set(1 + x - y * 0.5, 1 + y - x * 0.5, 1 - (x + y) * 0.5);
  o.kick *= Math.exp(-dt * 11);
  o.g.position.copy(o.p);
  // squash against the pedestal, not around the middle
  if (o.big && o.mode == 'rest') {
    o.g.position.y += (o.g.scale.y - 1) * o.half;
  }
  // shots shove it back on its stand, and it creeps forward again
  o.back *= Math.exp(-dt * (F.on ? 2 : 6));
  o.body.position.z = -o.kick * 0.3 - o.back;
  o.body.rotation.x = -o.kick * 0.2;
  const near = Math.abs(o.p.x - M.home.x) < 1.75 || Math.abs(o.p.x - N.home.x) < 1.35;
  o.blob.position.set(o.p.x, near ? 0.012 : -0.285, o.p.z);
  o.blob.scale.setScalar(Math.max(0.2, o.r * (1.05 - (o.p.y - o.half) * 0.09)));
}
function bump() {
  // a flying thing knocks the other one off its stand
  const a = M.mode == 'fly' ? M : N.mode == 'fly' ? N : null;
  if (!a) {
    return;
  }
  const b = a == M ? N : M;
  if (b.mode == 'back' || a.mode == 'back') {
    return;
  }
  tmp.subVectors(b.p, a.p);
  const d = tmp.length(),
    rel = a.v.clone().sub(b.v).dot(tmp) / (d || 1);
  if (d > M.r + N.r || rel < 3.5) {
    return;
  }
  tmp.divideScalar(d || 1);
  a.v.addScaledVector(tmp, -rel * 0.8);
  a.axv -= 6;
  if (b.mode != 'held') {
    fling(
      b,
      b.v
        .clone()
        .addScaledVector(tmp, rel * 0.9)
        .add(V(0, 4, 0)),
    );
  }
  play('hit', { own: 1 });
}
const ST = { play: 'rest', move: 'ground', v: V(), fx: null, yaw: Math.PI };
function monkeState() {
  const loose = M.mode == 'fly' || M.mode == 'held',
    hop = M.mode == 'back';
  ST.play = loose || hop ? null : 'rest';
  ST.move = loose || hop ? 'air' : 'ground';
  // a fast fall is the pose with the most flailing
  ST.v.set(0, loose ? -16 : hop ? (M.t < 0.3 ? 6 : -6) : 0, 0);
  ST.fx = M.actT > 0 && M.act == 'dance' && M.mode == 'rest' ? 'dance' : null;
  return ST;
}

// ---------- the panel ----------
export const LOCK = icon('lock');
export const TICK = icon('tick');
export const BANANA = icon('banana', 'ico nana');
const TABS = [
  ['skin', 'Skins'],
  ['fit', 'Outfits'],
  ['gun', 'Weapons'],
  ['char', 'Monkes'],
  ['tag', 'Name'],
  ['extra', 'Extras'],
];
// headings once the list of guns is long. New guns bring their own (g), the rest goes to the end
const KINDS = [
    'Melee',
    'Pistols',
    'Automatic',
    'Shotguns',
    'Long range',
    'Launchers',
    'Sprayers',
    'Throw and punch',
    'Gadgets',
    'More',
  ],
  LONG = 16;
const KIND = {
  minigun: 2,
  rpg: 5,
  shotgun: 3,
  sniper: 4,
  glove: 7,
  boomerang: 7,
  jam: 8,
  bees: 6,
  flame: 6,
  freeze: 6,
  toaster: 5,
  bubble: 6,
  plunger: 8,
  boombox: 8,
  disco: 7,
};
const kindOf = (k) =>
  MORE[k]?.melee ? 'Melee' : KINDS[KIND[k]] || (KINDS.includes(WEAPONS[k].g) ? WEAPONS[k].g : 'More');
// skins by price. Their place in SKINS is the number that is saved
const shelf = () => SHELF;
let root,
  tab = 'skin',
  slot = 0,
  els = {},
  cards = [],
  shots,
  extras = null;
const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
function dom() {
  root = document.querySelector('[data-s=locker]');
  const bar = root.querySelector('#bar');
  root.innerHTML = `<div id="lkstage"></div>
    <header class="lkhead"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Locker</h2></header>
    <div class="lkfoot"><p id="lkname" class="tag"></p><div id="lkgoal" hidden></div><button class="btn white" id="lkup" data-snd="open">Upgrade</button><button class="btn pink holdfill" id="lkfire" data-snd="none"><span>Fire</span></button></div>
    <div class="lkpanel"><div class="tabs" role="tablist"></div><div id="lkups" hidden></div><div id="lkslots" class="slots3"></div><div id="lkparts" hidden>${NAMEBOX}<div class="slots3 parts"></div></div><div id="lkcards" class="cards" role="tabpanel"></div></div>`;
  if (bar) {
    root.prepend(bar);
  }
  stageEl = root.querySelector('#lkstage');
  els = {
    tabs: root.querySelector('.tabs'),
    slots: root.querySelector('#lkslots'),
    naming: root.querySelector('#lkparts'),
    parts: root.querySelector('.parts'),
    cards: root.querySelector('#lkcards'),
    name: root.querySelector('#lkname'),
    goal: root.querySelector('#lkgoal'),
    fire: root.querySelector('#lkfire'),
    ups: root.querySelector('#lkups'),
    up: root.querySelector('#lkup'),
  };
  els.up.onclick = () => showUps(true);
  for (const [k, n] of TABS) {
    const b = el('button', 'tab', n);
    b.setAttribute('role', 'tab');
    b.dataset.tab = k;
    b.onclick = () => openTab(k);
    els.tabs.append(b);
  }
  els.tabs.addEventListener('keydown', (e) => {
    // only along the row or the column they stand in, the other way leaves them (js/ui.js)
    const [a, b] = els.tabs.children,
      down = b.offsetTop > a.offsetTop + 4;
    const d = (down ? /Down/ : /Right/).test(e.key) ? 1 : (down ? /Up/ : /Left/).test(e.key) ? -1 : 0;
    if (!d) {
      return;
    }
    const i = (TABS.findIndex((t) => t[0] == tab) + d + TABS.length) % TABS.length;
    openTab(TABS[i][0]);
    els.tabs.children[i].focus();
  });
  for (let i = 0; i < 3; i++) {
    const b = el('button', 'slot');
    b.append(el('b', '', i + 1), pic('gun:' + G.save.data.load[i] + ':0', 116));
    b.onclick = () => {
      slot = i;
      hold(G.save.data.load[i]);
      dress('gun');
      refresh();
    };
    els.slots.append(b);
  }
  for (const [k, n] of PARTS) {
    const b = el('button', 'slot');
    b.append(el('small', '', n), el('b'));
    b.dataset.part = k;
    b.onclick = () => {
      part = k;
      openTab('tag');
    };
    els.parts.append(b);
  }
  shots = lazy(els.cards);
  extras = makeExtras({
    G,
    cards: els.cards,
    pics: shots,
    LOCK,
    BANANA,
    TICK,
    wear,
    done: (name, won) => {
      els.name.textContent = name;
      goal(won, name);
    },
    // the monke in an outfit and the gun in a skin, to look at. Without them, as worn
    dress(fit, skin) {
      const d = G.save.data;
      Object.assign(look, { char: d.char, fit: fit ?? d.fit });
      hold(d.load[slot]);
      if (skin != null) {
        look.skin = skin;
      }
      dress();
    },
  });
  els.cards.before(extras.row);
  els.naming.addEventListener('input', () => showName());
  fireButton(els.fire);
  els.fire.dataset.hold = '1'; // A on a pad holds it down (js/input.js)
  els.fire.dataset.tip = 'Hold to fire';
  stageEl.addEventListener('pointerdown', down);
  stageEl.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stageEl.addEventListener(t, up);
  }
  // alt tab in the middle of a drag: let go
  addEventListener('blur', () => {
    if (grab) {
      up({ type: 'blur', pointerId: grab.id, clientX: grab.x, clientY: grab.y });
    }
  });
}
function openTab(k) {
  if (k != tab) {
    stage.clear();
  }
  tab = k;
  upping = false;
  const d = G.save.data;
  Object.assign(look, { char: d.char, fit: d.fit });
  hold(d.load[slot]);
  // number, name, picture, what it is called on the reward road, heading
  if (k != 'extra') {
    extras.leave();
  } else {
    cards = [];
    picks = [];
    every = null;
    extras.open();
    dress();
    return refresh();
  }
  if (k == 'tag') {
    return openName();
  }
  const list =
    k == 'skin'
      ? shelf().map((i) => [i, SKINS[i][0], `gun:${gunKey}:${i}`, 'skin:' + i, owns('skin', i) ? 'Yours' : 'Locked'])
      : k == 'fit'
        ? FITS.map((s, i) => [
            i,
            s[0],
            `fit:${i}:${d.char}`,
            'avatar:' + i,
            owns('avatar', i) ? 'Yours' : s[2].skin ? 'Furs' : 'Outfits',
          ])
            .filter((q) => owns('avatar', q[0]) || !SEASONAL.has('avatar:' + q[1]))
            .sort((a, b) => FITS[a[0]][1] - FITS[b[0]][1])
        : k == 'char'
          ? CHARS.map((s, i) => [i, s[0], 'char:' + i])
          : GUNS.map((g, i) => [i, WEAPONS[g].n, `gun:${g}:${skinOf(d, g)}`, 'gun:' + g, kindOf(g)]);
  // what a prestige gives and what is won in Zombies and Horror have their own headings at the end
  const prOf = (i) => (k == 'skin' ? presOf('skin', i) : k == 'fit' ? presOf('avatar', i) : 0);
  const won = (i) => (k == 'skin' ? wonOf('skin', i) : k == 'fit' ? wonOf('avatar', i) : 0);
  for (const q of list) {
    if (prOf(q[0]) || won(q[0])) {
      q[4] = won(q[0]) ? WON : 'Prestige';
    }
  }
  const long = list.length > LONG,
    all = [],
    last = (q) => (q[4] == WON ? 2 : q[4] == 'Prestige' ? 1 : 0);
  if (long) {
    list.sort(
      (a, b) =>
        last(a) - last(b) ||
        (last(a) == 2
          ? won(a[0]) - won(b[0])
          : last(a)
            ? prOf(a[0]) - prOf(b[0])
            : k == 'gun'
              ? KINDS.indexOf(a[4]) - KINDS.indexOf(b[4])
              : (a[4] < b[4]) - (a[4] > b[4])),
    );
  }
  let under;
  shots.clear();
  cards = list.map(([i, name, key, id, head]) => {
    if (long && head != under) {
      all.push(el('h3', 'sect', (under = head)));
    }
    const b = el('button', 'card'),
      no = !!id && !owns(...id.split(':')),
      tier = k == 'skin' && tierOf(i),
      pr = prOf(i),
      zh = won(i),
      price = no && !tier && !pr && !zh && priceOf(id).toLocaleString('en-US');
    b.dataset.snd = no ? 'open' : 'equip';
    b.append(shots.pic(key), label(name));
    const s = el('span', 'cstat');
    if (tier) {
      b.insertAdjacentHTML('beforeend', badge(tier));
    }
    if (no && zh) {
      b.classList.add('locked');
      b.dataset.snd = 'press';
      trophyui.locked(b, s, name, zh);
    } else if (no) {
      b.classList.add('locked');
      b.setAttribute(
        'aria-label',
        pr
          ? `${name}, locked, Prestige ${ROMAN[pr]}`
          : tier
            ? `${name}, locked, reach ${RANKS[tier].name}`
            : `${name}, locked, ${price} bananas`,
      );
      s.innerHTML = tier || pr ? LOCK : LOCK + BANANA;
      s.append(pr ? 'Prestige ' + ROMAN[pr] : tier ? 'Reach ' + RANKS[tier].name : price);
    }
    b.append(s);
    if (k == 'skin' && Ends.endOf(i)) {
      b.dataset.tip = 'Own knockout';
    }
    b._stat = s;
    b._no = no;
    b._i = i;
    b.dataset.id = i;
    // a locked one shows where it waits on the reward road, a rank one is tried on
    b.onclick = () =>
      !no
        ? choose(b)
        : zh
          ? k == 'fit'
            ? tryFit(i)
            : tryOn(i)
          : pr
            ? openPrestige()
            : tier
              ? tryOn(i)
              : G.rewards.open(id);
    all.push(b);
    return b;
  });
  picks = [];
  if (k == 'gun') {
    all.unshift(streakRow());
  }
  strip = null;
  if (k == 'gun') {
    for (const b of cards) {
      const l = levelOf(d, GUNS[b._i]);
      if (l) {
        b.insertAdjacentHTML('beforeend', mastery.badge(l));
        b.lastElementChild.classList.add('ms-mark');
        b.lastElementChild.dataset.tip = mastery.NAMES[l] + ' medal';
      }
    }
  }
  if (k == 'skin') {
    all.unshift(gunPicker());
    all.splice(long ? 1 : all.length, 0, every);
    all.splice(1, 0, masteryStrip());
  }
  els.cards.replaceChildren(...all);
  dress();
  refresh();
  // what you wear is in view
  const c = cards.find((b) => b.getAttribute('aria-pressed') == 'true'),
    h = els.cards.clientHeight;
  els.cards.scrollTop =
    long && c != cards[0] && c.offsetTop + c.offsetHeight > h
      ? c.offsetTop - Math.max(50, (h - c.offsetHeight) / 2)
      : 0;
}
// ---------- your name: what it says, a style and a title ----------
const PARTS = [
  ['tag', 'Style'],
  ['title', 'Title'],
];
let part = 'tag';
function openName() {
  const d = G.save.data,
    all = [];
  shots.clear();
  picks = [];
  every = null;
  const list =
    part == 'tag'
      ? STYLES.map((s, i) => [i, s[0], owns('tag', i), priceOf('tag:' + i).toLocaleString('en-US')])
      : TITLES.map((t, i) => [i, t[0], ownsTitle(d, i), t[3]]);
  // those of a season show once they are yours
  const seen = list.filter(([, name, yours]) => yours || !SEASONAL.has(part + ':' + name));
  let headed = false;
  cards = seen.map(([i, name, yours, need]) => {
    const pr = presOf(part, i);
    if (pr && !headed) {
      headed = true;
      all.push(el('h3', 'sect', 'Prestige'));
    }
    if (pr) {
      need = 'Prestige ' + ROMAN[pr];
    }
    const b = el('button', 'card word'),
      s = el('span', 'cstat');
    if (part == 'tag') {
      const t = label(d.name);
      paintName(t, { tag: i });
      b.append(t, el('span', 'what', name));
    } else {
      b.append(label(name));
    }
    b.dataset.id = b._i = i;
    b._stat = s;
    b._no = !yours;
    b.dataset.snd = yours ? 'equip' : part == 'tag' || pr ? 'open' : 'error';
    if (!yours) {
      b.classList.add('locked');
      b.setAttribute('aria-label', `${name}, locked, ${need}${part == 'tag' && !pr ? ' bananas' : ''}`);
      s.innerHTML = part == 'tag' && !pr ? LOCK + BANANA : LOCK;
      s.append(need);
    }
    b.append(s);
    b.onclick = () => {
      if (yours) {
        return rename(i);
      }
      if (pr) {
        return openPrestige();
      }
      if (part == 'tag') {
        return G.rewards.open('tag:' + i);
      }
      // a title is earned, its card says how: a shake of the head
      if (!calm) {
        b.animate([{ translate: '-6px 0' }, { translate: '5px 0' }, { translate: '0 0' }], 220);
      }
    };
    all.push(b);
    return b;
  });
  els.cards.replaceChildren(...all);
  dress();
  refresh();
  const c = cards.find((b) => b.getAttribute('aria-pressed') == 'true');
  els.cards.scrollTop =
    c && c.offsetTop + c.offsetHeight > els.cards.clientHeight ? c.offsetTop - els.cards.clientHeight / 2 : 0;
}
function rename(i) {
  G.save.data[part] = i;
  G.save.write();
  wear();
  refresh();
}
function showName() {
  const d = G.save.data,
    now = { tag: STYLES[d.tag][0], title: TITLES[d.title][0] },
    t = el('span', '', d.name),
    title = titleOf(d.title);
  for (const b of els.parts.children) {
    b.lastChild.textContent = now[b.dataset.part];
    b.setAttribute('aria-pressed', b.dataset.part == part);
  }
  for (const b of cards) {
    b.setAttribute('aria-pressed', b._i == d[part]);
    if (!b._no) {
      b._stat.innerHTML = b._i == d[part] ? TICK + 'On' : '';
    }
    if (part == 'tag') {
      b.firstChild.textContent = d.name;
    }
  }
  paintName(t, d);
  G.ui?.names?.(document.activeElement);
  els.name.replaceChildren(t, ...(title ? [el('small', 'ttl', title)] : []));
}
const hold = (k) => {
  gunKey = k;
  look.skin = skinOf(G.save.data, k);
};
// on top of the skins: which gun to dress, the three you carry first
let picks = [],
  every = null;
function gunPicker() {
  const d = G.save.data,
    box = el('div', GUNS.length > LONG ? 'picks long' : 'picks');
  picks = [...d.load, ...GUNS.filter((k) => !d.load.includes(k))].map((k) => {
    const b = el('button', 'slot');
    b._k = k;
    b.setAttribute('aria-label', WEAPONS[k].n);
    b.append(shots.pic(`gun:${k}:${skinOf(d, k)}`, 116));
    b.onclick = () => {
      const s = look.skin;
      hold(k);
      if (s != GOLD && !owns('skin', s)) {
        look.skin = s;
      }
      dress('gun');
      for (const c of cards) {
        shots.set(c.firstChild, `gun:${k}:${c._i}`);
      }
      refresh();
    };
    return b;
  });
  box.append(...picks);
  every = el('div', 'every');
  const b = el('button', 'btn white', 'Use on all guns');
  b.dataset.snd = 'equip';
  b.onclick = async () => {
    const skin = look.skin,
      own = Object.values(d.skins).filter((s) => s != skin && s != d.skin).length;
    // several guns dressed by hand: that work would be gone
    if (
      own > 1 &&
      !(await sure(b, { title: 'Use on all guns?', text: `${own} guns lose their own skin.`, yes: 'Use' }))
    ) {
      return;
    }
    d.skin = skin;
    d.skins = {};
    G.save.write();
    wear();
    refresh();
  };
  every.append(b);
  return box;
}
// under the guns: how far this one is on the way to its gold finish, and that finish
let strip = null;
function masteryStrip() {
  const row = (cls, pic) => {
    const r = el('div', cls),
      mid = el('div', 'ms-mid'),
      top = el('div', 'ms-top'),
      name = el('b'),
      num = el('span'),
      bar = el('span', 'bar'),
      fill = el('i');
    top.append(name, num);
    bar.append(fill);
    mid.append(top, bar);
    r.append(pic, mid);
    return { r, name, num, fill, bar };
  };
  const box = el('div', 'ms-strip'),
    face = el('span', 'ms-face'),
    look1 = shots.pic(`gun:${gunKey}:${GOLD}`, 116),
    next = row('ms-row', face),
    gold = row('ms-row', look1),
    use = el('button', 'btn white ms-use');
  gold.name.textContent = 'Gold finish';
  gold.r.append(use);
  use.type = 'button';
  use.onclick = () => {
    if (!owns('skin', GOLD, gunKey)) {
      return tryOn(GOLD);
    }
    look.skin = G.save.data.skins[gunKey] = GOLD;
    G.save.write();
    wear();
    dress('gun');
    refresh();
  };
  next.r.dataset.tip = gold.r.dataset.tip = 'Zombie kills count a quarter';
  box.append(next.r, gold.r);
  strip = { face, next, gold, use, pic: look1 };
  return box;
}
function drawStrip() {
  const d = G.save.data,
    p = mastery.progress(d, gunKey),
    yours = owns('skin', GOLD, gunKey);
  const n = (v) => Math.floor(v).toLocaleString('en-US'),
    all = mastery.GOLD_AT,
    set = (q, have, of, k) => {
      q.num.textContent = `${n(Math.min(have, of))} / ${n(of)} kills`;
      q.fill.style.transform = `translateX(${(k - 1) * 100}%)`;
    };
  strip.next.r.hidden = p.l >= 4; // the last medal is the gold finish
  strip.face.innerHTML = mastery.badge(Math.min(5, p.l + 1));
  strip.next.name.textContent = mastery.NAMES[Math.min(5, p.l + 1)] + ' medal';
  set(strip.next, p.n, p.to, p.k);
  set(strip.gold, p.n, all, Math.min(1, p.n / all));
  shots.set(strip.pic, `gun:${gunKey}:${GOLD}`);
  const on = yours && skinOf(d, gunKey) == GOLD;
  strip.use.textContent = yours ? (on ? 'In use' : 'Use') : 'Try it';
  strip.use.disabled = on;
  strip.use.dataset.snd = yours ? 'equip' : 'press';
}
// which streak items a match may hand you. At least one stays on
function streakRow() {
  const d = G.save.data,
    box = el('div', 'picks streaks');
  const mine = (k) => owns('streak', k);
  box.append(
    el('h3', 'sect', 'Streak items'),
    ...owned('streak', true).map((k) => {
      const b = el('button', 'slot'),
        s = el('span', 'cstat');
      const show = () => {
        const on = mine(k) && !d.streaksOff.includes(k);
        if (!mine(k)) {
          b.classList.add('locked');
          s.textContent = 'In rewards';
          return;
        }
        b.setAttribute('aria-pressed', on);
        s.innerHTML = on ? TICK : '';
        s.append(on ? 'On' : 'Off');
      };
      b.dataset.snd = mine(k) ? 'none' : 'open';
      b.dataset.streak = k;
      b.append(shots.pic(`gun:${k}:0`, 116), label(WEAPONS[k].n), s);
      b.onclick = () => {
        if (!mine(k)) {
          return G.rewards.open('streak:' + k);
        }
        hold(k);
        dress('gun');
        refresh();
        const off = d.streaksOff.includes(k),
          last = !off && streaks().length < 2;
        G.audio?.ui?.(last ? 'error' : 'equip');
        if (last) {
          s.textContent = 'Keep one on';
          setTimeout(show, 1400);
          return;
        }
        d.streaksOff = off ? d.streaksOff.filter((x) => x != k) : [...d.streaksOff, k];
        G.save.write();
        show();
      };
      show();
      return b;
    }),
  );
  return box;
}
// a skin you have not earned, only to look at and shoot with in here. Nothing is saved
function tryOn(i) {
  look.skin = i;
  dress('gun');
  refresh();
}
// an outfit that is still to be won, the same way
function tryFit(i) {
  look.fit = i;
  dress('monke');
  refresh();
}
// under the stage, where the name is: what it takes to get the thing on show, and the way to go and do it
function goal(i, name?) {
  els.name.hidden = !!i;
  els.goal.hidden = !i;
  if (i) {
    trophyui.goal(els.goal, i, name, G.mode == 'menu' && !G.net?.room);
  }
}
// ---------- upgrades of the weapon on show ----------
let upping = false;
// Esc is one step back: out of the upgrades first. Added as this file loads, so it comes before the keys of the menu.
// An open question has Esc for itself
addEventListener(
  'keydown',
  (e) => {
    if (e.code != 'Escape' || !G?.locker?.active || !upping || document.querySelector('.popover:not([hidden])')) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) {
      return;
    }
    G.audio?.ui?.('back');
    showUps(false);
  },
  true,
);
const UPI = {
  clip: '<path d="M7 21V9l2-5 2 5v12zM14 21V9l2-5 2 5v12z"/>',
  hands: '<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>',
  quick: '<path d="M4 6l6 6-6 6M13 6l6 6-6 6"/>',
  feet: '<path d="M7 4v9l11 3.500a3 3 0 0 1 2 3V21H5V4zM1 8h2M1 13h2"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  knock: '<path d="M3 12h13M11 6l6 6-6 6M21 4v16"/>',
  splash:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  hit: `<path d="${SHAPE.star}"/>`,
  tough: `<path d="${SHAPE.shield}"/>`,
  fuel: '<path d="M7 7h10v14H7zM9 7V3h6v4M7 13h10"/>',
  mend: `<path d="${SHAPE.heart}"/>`,
  draw: '<path d="M4 20l9-9M11 5l8 8M13 3l8 8M3 9h5M3 14h3"/>',
  over: `<path d="${SHAPE.bolt}"/>`,
  rush: '<path d="M6 13l6-6 6 6M6 19l6-6 6 6M12 2v3"/>',
};
const many = (n) => n.toLocaleString('en-US'),
  brief = (n) => (n < 1000 ? String(n) : n / 1000 + 'k');
// the card looked at: which gun, step and one of the two
let sel = null;
function showUps(on) {
  if (on && upping) {
    return;
  }
  upping = on;
  sel = null;
  refresh();
  (on ? els.ups.querySelector('.lku-card[aria-pressed=true]') : els.up).focus({ preventScroll: true });
}
function drawUps() {
  const w = gunKey,
    at = ups.level(w),
    head = el('div', 'uph'),
    back = el('button', 'btn white', 'Weapons'),
    rows = el('div', 'rows'),
    b = el('button', 'btn yel big buy');
  if (sel?.w != w) {
    sel = { w, i: Math.min(at, ups.STEPS - 1), k: at >= ups.STEPS ? ups.pickOf(w, ups.STEPS - 1) : 0 };
  }
  back.dataset.snd = 'back';
  back.onclick = () => showUps(false);
  head.append(el('h3', '', WEAPONS[w].n), back);
  rows.append(
    ...ups.list(w).map((pair, i) => {
      const row = el('div', 'lku-step' + (i < at ? ' got' : i == at ? ' now' : ' no')),
        tag = el('span', 'lku-tag');
      if (i < at) {
        tag.innerHTML = TICK;
      } else if (!ups.RANKED(i)) {
        tag.innerHTML = badge(ups.RANK[i]);
        tag.title = ups.rankName(i);
      } else {
        tag.innerHTML = BANANA;
        tag.append(brief(ups.COST[i]));
      }
      row.append(
        tag,
        ...pair.map(([kind, name, text], k) => {
          const c = el('button', 'lku-card' + (i < at && ups.pickOf(w, i) == k ? ' mine' : ''));
          c.innerHTML = `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UPI[kind]}</svg></i>`;
          c.append(el('b', '', name), el('small', '', text));
          c.dataset.c = i + '-' + k;
          c.dataset.snd = 'equip';
          // only the picked card says what it does, the others on hover
          c.dataset.tip = text;
          c.setAttribute('aria-label', `${name}, ${text}`);
          c.setAttribute('aria-pressed', sel.i == i && sel.k == k);
          c.onclick = () => {
            sel = { w, i, k };
            drawUps();
            els.ups.querySelector(`[data-c="${i}-${k}"]`).focus({ preventScroll: true });
          };
          return c;
        }),
      );
      return row;
    }),
  );
  const { i, k } = sel,
    mine = i < at && ups.pickOf(w, i) == k,
    cost = i < at ? ups.swapCost(i) : ups.COST[i];
  // what the button does with the card looked at
  const why = mine ? 'mine' : i > at ? 'early' : i == at && !ups.RANKED(i) ? 'rank' : wallet() < cost ? 'poor' : '';
  b.disabled = !!why;
  b.dataset.snd = 'none';
  if (why == 'mine') {
    b.innerHTML = TICK;
    b.append(at >= ups.STEPS ? 'Fully upgraded' : 'Yours');
  } else if (why == 'early') {
    b.append(ups.RANKED(i) ? 'Buy the one before' : 'Reach ' + ups.rankName(i));
  } else if (why == 'rank') {
    b.append('Reach ' + ups.rankName(i));
  } else {
    b.append(i < at ? 'Switch' : 'Upgrade');
    b.insertAdjacentHTML('beforeend', BANANA);
    b.append(many(cost));
  }
  b.onclick = async () => {
    if (
      cost >= 150 &&
      !(await sure(b, {
        title: `Buy for ${many(cost)}?`,
        text: `That leaves you ${many(wallet() - cost)}.`,
        yes: 'Buy',
      }))
    ) {
      return;
    }
    if (!(i < at ? ups.swap(w, i) : ups.buy(w, k))) {
      return;
    }
    play('levelup', { own: 1 });
    N.ayv += 9;
    puff(tmp.copy(N.p), 8, 0.5);
    if (i == at) {
      sel = null;
    }
    refresh();
    if (!calm) {
      els.ups
        .querySelector(`[data-c="${i}-${k}"]`)
        ?.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 260);
    }
    (els.ups.querySelector('.buy:not(:disabled)') || els.ups.querySelector('.lku-card[aria-pressed=true]'))?.focus({
      preventScroll: true,
    });
  };
  const left = why == 'poor' && cost - wallet();
  head.firstChild.dataset.tip = 'Off in Horror and quick 1v1';
  els.ups.replaceChildren(
    head,
    rows,
    ...(left ? [el('p', 'more', `${many(left)} more ${left == 1 ? 'banana' : 'bananas'}`)] : []),
    b,
  );
  // the one looked at is in view
  const now = rows.children[i];
  rows.scrollTop = now.offsetTop - rows.offsetTop - (rows.clientHeight - now.offsetHeight) / 2;
}
const pips = (n) => {
  const p = el('span', 'pips');
  p.setAttribute('role', 'img');
  p.setAttribute('aria-label', `Level ${n} of ${ups.STEPS}`);
  for (let i = 0; i < ups.STEPS; i++) {
    p.append(el('i', i < n ? 'y' : ''));
  }
  return p;
};
function choose(c) {
  const d = G.save.data,
    i = c._i;
  if (tab == 'skin') {
    look.skin = i;
    d.skins[gunKey] = i;
  }
  if (tab == 'fit') {
    look.fit = d.fit = i;
  }
  // a costume hides who you are, so picking a monke goes back to street clothes
  if (tab == 'char') {
    look.char = d.char = i;
    look.fit = d.fit = 0;
  }
  if (tab == 'gun') {
    const k = GUNS[i],
      at = d.load.indexOf(k);
    if (at >= 0) {
      d.load[at] = d.load[slot];
    }
    d.load[slot] = k;
    hold(k);
  }
  G.save.write();
  wear(tab == 'gun');
  dress(tab == 'skin' || tab == 'gun' ? 'gun' : 'monke');
  refresh();
}
const later = () => G.ui?.toast?.('New weapons next game', '#ffcb1f');
// wear it right away when the locker was opened in the middle of a game
function wear(guns?) {
  const d = G.save.data,
    me = G.self();
  if (!me) {
    return;
  }
  Object.assign(me.look, {
    char: d.char,
    fit: d.fit,
    tag: d.tag,
    title: d.title,
    skin: d.skin,
    skins: { ...d.skins },
    ...wornBy(d),
  });
  G.local('look', { id: me.id });
  // practice may have handed you other weapons, and new clothes do not change those
  if (!guns) {
    return;
  }
  const same = me.load.indexOf(me.w);
  // a 1v1 gives both the same three, and Horror has none to carry. Hardcore: a gun swapped in would come full
  if (G.mode == 'duel' || G.mode == 'horror' || G.zombies?.hardcore) {
    return later();
  }
  // where the mode hands out the weapon there are no three to carry
  if (G.variant?.weapon) {
    return later();
  }
  // a mode or a mission that hands out the weapon keeps it in your hands
  if (G.variant?.weapon?.(me) != null) {
    return;
  }
  // keep the find from a crate in the fourth slot
  me.load = [...d.load, ...me.load.slice(3)];
  if (same >= 0 && me.w != me.load[same]) {
    G.weapons?.select ? G.weapons.select(me.load[same]) : (me.w = me.load[same]);
  }
}
function refresh() {
  const d = G.save.data;
  if (tab != 'gun') {
    upping = false;
  }
  els.slots.hidden = tab != 'gun' || upping;
  els.ups.hidden = !upping;
  els.cards.hidden = upping;
  els.up.hidden = tab != 'gun' || upping || !GUNS.includes(gunKey);
  root.classList.toggle('upping', upping);
  els.naming.hidden = tab != 'tag';
  [...els.tabs.children].forEach((b) => b.setAttribute('aria-selected', b.dataset.tab == tab));
  if (tab == 'extra') {
    return extras.refresh();
  }
  if (tab == 'tag') {
    goal(0);
    return showName();
  }
  [...els.slots.children].forEach((b, i) => {
    b.setAttribute('aria-pressed', i == slot);
    b.setAttribute('aria-label', `Slot ${i + 1}, ${WEAPONS[d.load[i]].n}`);
    b.dataset.tip = WEAPONS[d.load[i]].n;
    setPic(b.lastChild, `gun:${d.load[i]}:${skinOf(d, d.load[i])}`, 1);
  });
  const on = tab == 'skin' ? look.skin : tab == 'fit' ? look.fit : tab == 'char' ? look.char : GUNS.indexOf(gunKey);
  let c;
  for (const b of cards) {
    const i = b._i;
    b.setAttribute('aria-pressed', i == on);
    if (i == on) {
      c = b;
    }
    if (b._no) {
      continue;
    }
    const worn = tab == 'gun' ? d.load.includes(GUNS[i]) : i == (tab == 'skin' ? skinOf(d, gunKey) : d[tab]);
    const at = tab == 'gun' ? 'Slot ' + (d.load.indexOf(GUNS[i]) + 1) : 'On';
    b._stat.innerHTML = worn ? TICK : '';
    if (worn) {
      b._stat.append(at);
    }
  }
  els.name.textContent = '';
  const does = tab == 'gun' && HINTS[gunKey]?.[1];
  for (const b of picks) {
    b.setAttribute('aria-pressed', b._k == gunKey);
    shots.set(b.lastChild, `gun:${b._k}:${skinOf(d, b._k)}`);
  }
  if (every) {
    const b = every.firstChild,
      why = !owns('skin', look.skin)
        ? 'Unlock this skin first'
        : GUNS.every((k) => skinOf(d, k) == look.skin)
          ? 'Already on all guns'
          : '';
    b.disabled = !!why;
    if (why) {
      b.dataset.tip = why;
    } else {
      delete b.dataset.tip;
    }
  }
  els.name.append(c ? c.querySelector('.cname').textContent : tab == 'skin' && look.skin == GOLD ? 'Gold finish' : '');
  if (tab == 'skin' && strip) {
    drawStrip();
  }
  if (tab == 'gun' && GUNS.includes(gunKey)) {
    els.name.append(pips(ups.level(gunKey)));
    if (upping) {
      drawUps();
    }
  }
  // a streak item has no card in the list to take the name from
  else if (tab == 'gun') {
    els.name.textContent = WEAPONS[gunKey].n;
  }
  if (does && !upping) {
    els.name.append(el('small', 'ttl does', does));
  }
  const zh =
    tab == 'skin'
      ? !owns('skin', on, gunKey) && wonOf('skin', on)
      : tab == 'fit' && !owns('avatar', on) && wonOf('avatar', on);
  goal(zh || 0, c?.querySelector('.cname').textContent);
  if (c?._no && tab == 'skin' && tierOf(on)) {
    els.name.append(el('small', 'ttl', 'Reach ' + RANKS[tierOf(on)].name));
  } else if (tab == 'skin' && Ends.endOf(on)) {
    els.name.append(el('small', 'ttl', 'Own knockout'));
  }
}

// ---------- module ----------
export function init(g) {
  G = g;
  A = G.assets;
  const L = (G.locker = {
    active: false,
    pic,
    setPic,
    showMonke,
    wear,
    // where the two things are and what the Fire button does, for the tests
    state: () =>
      [M, N].map((o) => ({ mode: o.mode, x: o.p.x, y: o.p.y, hw: view.hw, top: 1.8 + view.hh, back: o.back })),
    get fire() {
      return { on: F.on, k: F.k, shots: F.shots };
    },
    // for the tests: any weapon by key, the button, and what is going on on the stage
    arm(k) {
      hold(k);
      dress('gun');
    },
    press(on) {
      on ? trigger() : release();
    },
    get stage() {
      return { held: stage.held, busy: stage.busy, flying: stage.flying, hits: stage.count.hits };
    },
    open() {
      G.setScreen('locker');
    },
    preview(i) {
      tab = 'skin';
      G.setScreen('locker');
      if (!owns('skin', i)) {
        tryOn(i);
      }
      const c = cards.find((b) => b._i == i);
      if (c) {
        els.cards.scrollTop = c.offsetTop - (els.cards.clientHeight - c.offsetHeight) / 2;
      }
    },
    close() {
      G.ui?.back ? G.ui.back() : G.setScreen('home');
    },
  });
  // warm up the pictures the menus and the HUD need first
  const d = G.save.data;
  for (const k of [...d.load, ...GUNS.slice(0, LONG)]) {
    MORE[k] || request(`gun:${k}:0`);
  }
  G.on('screen', ({ s }) => {
    if (s == 'locker') {
      start();
    } else if (L.active) {
      stop();
    }
  });
  G.on('resize', () => {
    if (L.active) {
      layout();
    }
  });
}
function start() {
  if (!built) {
    build();
  }
  if (!root) {
    dom();
  }
  slot = 0;
  G.locker.active = true;
  openTab(tab);
  layout();
  G.fx?.clear?.();
  const c = document.getElementById('fx'),
    x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, c.width, c.height);
}
function stop() {
  G.locker.active = false;
  if (ending) {
    stopEnd();
  }
  due = null;
  release();
  stage.clear();
  shownGun.g.visible = true;
  F.k = 1;
  M.small = M.up = M.flip = 0;
  M.show.g.rotation.z = 0;
  grab = null;
  sore = 0;
  stageEl.classList.remove('grab', 'over');
  for (const o of [M, N]) {
    o.mode = 'rest';
    o.p.copy(o.home);
    o.v.set(0, 0, 0);
    o.yawV = o.ax = o.axv = o.ay = o.ayv = o.kick = o.back = 0;
  }
  M.actT = 0;
  puffs.length = 0;
  extras?.leave();
  M.show.g.position.set(0, -M.half, 0);
  M.show.g.visible = true;
  for (const [k, v] of stageGuns) {
    if (v != shownGun) {
      stageGuns.delete(k);
    }
  }
  G.gl.setScissorTest(false);
  G.gl.setViewport(0, 0, G.W, G.H);
}
export function update(g, raw) {
  if (!G.locker.active) {
    return;
  }
  HEAT.value = 0.5 + 0.5 * Math.sin(performance.now() * 0.0015);
  track(raw);
  fireStep(raw);
  stepHits(raw);
  // short fixed steps keep the springs steady on slow machines
  const n = Math.max(1, Math.ceil(raw / 0.0125));
  for (let i = 0; i < n; i++) {
    step(M, raw / n);
    step(N, raw / n);
    bump();
  }
  const ex = extras.tick(raw, scene, tmp.set(M.p.x, M.p.y - M.half, M.p.z)),
    st = monkeState();
  st.dance = null;
  if (M.mode == 'rest' && ex.dance) {
    st.play = 'dance';
    st.dance = ex.dance;
  }
  if (M.mode == 'rest' && ex.fly) {
    st.play = null;
    st.move = 'jet';
  }
  if (ex.kneel) {
    st.play = 'dance';
    st.dance = 'kneel';
  }
  if (ex.crawl) {
    st.play = null;
    st.move = 'climb';
    st.v = tmp.set(0, 5, 0);
    st.pitch = ex.look;
  }
  if (due) {
    if (M.mode == 'rest' && !startEnd(due)) {
      fling(M, V(due.x * 10, 10, 2));
    }
    due = null;
  }
  if (ending) {
    endStep(raw);
  } else {
    M.show.g.position.set(ex.x, ex.y - M.half, ex.z);
    M.show.g.visible = !ex.hide;
    M.show.g.rotation.y = ex.turn;
    M.show.g.rotation.order = 'YXZ';
    M.show.g.rotation.x = ex.lean;
    M.show.g.scale.set(ex.thin, ex.tall, ex.thin);
    M.show.tick(raw, st);
  }
  // its mesh was still on the way
  if (!shownGun.m && A.has(gunKey)) {
    N.body.remove(shownGun.g);
    stageGuns.delete(shownGun.id);
    shownGun = null;
    dress();
  }
  if (shownGun.m?.live) {
    demo(shownGun.m, gunKey);
  }
  shownGun.animate(performance.now() / 1000);
  if (shownGun.m?.spin) {
    shownGun.m.spin.rotation.z += raw * (F.on ? 34 : 1 + N.kick * 30);
  }
  for (const p of puffs) {
    p.life -= raw;
    p.age = Math.min(1, p.age + raw * 1.9);
    p.p.addScaledVector(p.v, raw);
    p.v.multiplyScalar(Math.exp(-raw * (p.free ? 1.2 : 4)));
    if (p.g) {
      p.v.y -= p.g * raw;
    }
    p.sz += raw * p.s0 * 0.8;
    p.heat = p.h0 * (1 - p.age);
  }
  puffs = puffs.filter((p) => p.life > 0);
  stageStep(raw);
  fx.write(puffs, cam);
  snapSome();
  G.gl.render(scene, cam);
}
