import { LONG } from './options.ts';
import * as THREE from 'three';
import { G, makePlayer, skinOf } from './core.ts';
import type { Game } from './types/game.ts';
import './types/core.ts';
import { TIME } from './toon.ts';
import './assets.ts';
import { ready as scenery } from './maps.ts';
import { makePace, LEVELS } from './pace.ts';
import { wornBy } from './extras/list.ts';

declare global {
  interface Window {
    /** set by js/check.js: shows a message over the loading screen, and says this browser cannot play */
    KB_SAY: (title: string, text: string, o?: { go?: () => void }) => void;
    KB_NO?: boolean;
    /** for the tests and the console */
    G: Game;
  }
}

// Each module exports init(G) and optionally update(G,dt) and reset(G,mode).
const LOAD = {
  input: () => import('./input.ts'),
  wheel: () => import('./wheel.ts'),
  world: () => import('./world.ts'),
  fx: () => import('./fx.ts'),
  audio: () => import('./audio.ts'),
  player: () => import('./player.ts'),
  vehicles: () => import('./vehicles.ts'),
  weapons: () => import('./weapons.ts'),
  den: () => import('./hideout/index.ts'),
  replay: () => import('./replay.ts'),
  watch: () => import('./watch.ts'),
  photo: () => import('./photo.ts'),
  monkes: () => import('./monkes.ts'),
  bots: () => import('./bots.ts'),
  variants: () => import('./variants.ts'),
  rules: () => import('./rules.ts'),
  chaos: () => import('./chaos.ts'),
  horror: () => import('./horror.ts'),
  zombies: () => import('./zombies.ts'),
  weather: () => import('./weather.ts'),
  ui: () => import('./ui.ts'),
  locker: () => import('./locker.ts'),
  powerups: () => import('./powerups.ts'),
  net: () => import('./net.ts'),
  cup: () => import('./cup.ts'),
  party: () => import('./party.ts'),
  extras: () => import('./extras/game.ts'),
};
const ORDER = Object.keys(LOAD),
  M: Record<string, any> = {};
const NEEDED = ['input', 'world', 'fx', 'player', 'weapons', 'monkes', 'rules', 'ui'];
const q = new URLSearchParams(location.search),
  skip = (q.get('skip') || '').split(',');
const boot = document.getElementById('boot'),
  bar = document.querySelector<HTMLElement>('#bootbar i');

G.save.load();
const set = () => G.save.data.set;
if (!['auto', 'low', 'high'].includes(set().quality)) {
  set().quality = 'auto';
}
let gl, scene, cam;

// ---------- picture quality ----------
// G.quality = 'auto' | 'low' | 'high'. Auto makes the picture a little less sharp when frames come late, and
// steps down a ladder of detail (js/pace.js) when that does not help. G.low says whether low detail is on.
// This computer remembers where it got to.
const remember = (key: string, v?: number): number | void => {
  try {
    return v === undefined ? +localStorage.getItem(key) || 0 : localStorage.setItem(key, String(v));
  } catch {
    return 0;
  }
};
const kept = (key: string, most: number) => Math.min(most, Math.max(0, +remember(key) | 0));
const pace = makePace(kept('kb.pace', 3), kept('kb.detail', LEVELS.length - 1));
const FIXED = {
  low: { q: 0.3, lim: 90, ink: 16, low: true, far: 420, shadow: 1024 },
  high: { q: 1, lim: 34, ink: 0, low: false, far: 420, shadow: 2048 },
};
let level = -1,
  shadowSize = 0;
const sharp = () => {
  const full = Math.min(devicePixelRatio || 1, 1.5);
  let want = full * pace.scale;
  if (set().quality == 'high') {
    want = full;
  } else if (set().quality == 'low') {
    want = Math.min(full, 1) * Math.min(0.85, pace.scale);
  }
  return Math.max(0.5, want);
};
function detail() {
  const L = FIXED[set().quality] || LEVELS[pace.level];
  level = pace.level;
  // pixels: below this size on screen a mesh uses its light version, and below noInk it loses its outline
  G.farSize = L.lim;
  G.noInk = L.ink;
  G.far = L.far;
  if (G.fx) {
    G.fx.lockQ = L.q;
  }
  // changing the kind of shadow builds every shader again, so only when somebody asks for it
  const type = set().quality == 'low' ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  if (gl.shadowMap.type != type) {
    gl.shadowMap.type = type;
    scene.traverse((o) => {
      if (o.receiveShadow && o.material) {
        o.material.needsUpdate = true;
      }
    });
  }
  G.low = L.low;
  if (G.world?.shadows && shadowSize != L.shadow) {
    shadowSize = L.shadow;
    G.world.shadows(L.shadow);
  }
}
Object.defineProperty(G, 'quality', {
  get: () => set().quality,
  set(v) {
    if (!['auto', 'low', 'high'].includes(v)) {
      return;
    }
    set().quality = v;
    pace.clear();
    G.save.write();
    pace.rest();
    detail();
    resized = 1;
  },
});
let resized = 1,
  sizeT = 0;
// forget the last frames. A trial that was running is undone, so the picture may need its old size back
function settle(k?) {
  pace.rest(k);
  if (gl && G.dpr != sharp()) {
    resized = 1;
  }
}
function size() {
  resized = 0;
  sizeT = performance.now();
  G.W = Math.max(1, innerWidth);
  G.H = Math.max(1, innerHeight);
  G.dpr = sharp();
  gl.setPixelRatio(G.dpr);
  gl.setSize(G.W, G.H, false);
  cam.aspect = G.W / G.H;
  cam.updateProjectionMatrix();
  G.local('resize');
}

// ---------- game flow ----------
const errs: Record<string, any> = {};
const guard = (n, f, ...a) => {
  try {
    return M[n]?.[f]?.(G, ...a);
  } catch (e) {
    if (!(errs[n] > 3)) {
      errs[n] = (errs[n] || 0) + 1;
      console.error(n + '.' + f, e);
    }
  }
};
// start a match or practice. Called by ui and net. If the match files are still on their way it starts when they are here.
// o.map: which map, the city when it is not known here. G.maps.go picks and fetches one first
// the den has its own place, practice is always in the city
const mapFor = (mode: string, map?: string) => {
  if (mode == 'den') {
    return 'den';
  }
  return mode != 'practice' && G.maps.has(map) && G.maps.known(map) ? map : 'city';
};
G.start = (mode, o = {}) => {
  if (!G.ready) {
    whenReady(() => G.start(mode, o));
    return;
  }
  for (const [id] of G.players) {
    G.local('gone', { id });
  }
  G.players.clear();
  const was = G.mapId + G.mode;
  G.mapId = mapFor(mode, o.map);
  // missions are laid out for the whole map
  G.mapSize = G.variants?.kindNow?.() == 'adventure' ? 'l' : o.size || G.net?.size || G.save.data.set.size || 'l';
  if (mode != 'practice' && mode != 'den') {
    G.maps.played(G.mapId);
  }
  G.mode = mode;
  G.phase = 'play';
  G.time = 0;
  G.goal = G.net?.opts.goal || 150;
  G.endsAt = mode == 'match' ? LONG[G.goal] : 1e9;
  G.slow = 1;
  G.freeze = 0;
  const d = G.save.data;
  G.players.set(
    G.me,
    makePlayer({
      id: G.me,
      name: d.name || 'You',
      look: { char: d.char, fit: d.fit, tag: d.tag, title: d.title, skin: d.skin, skins: { ...d.skins }, ...wornBy(d) },
      load: [...d.load],
      w: d.load[0],
    }),
  );
  for (const n of ORDER) {
    guard(n, 'reset', mode);
  }
  if (was != G.mapId + mode) {
    G.maps.reveal();
  }
  G.setScreen(null);
  G.local('started', { mode });
};
G.leave = () => {
  for (const [id] of G.players) {
    G.local('gone', { id });
  }
  G.players.clear();
  G.was = G.mode; // for the map behind the menus
  G.mode = 'menu';
  G.phase = 'play';
  for (const n of ORDER) {
    guard(n, 'reset', 'menu');
  }
  G.setScreen('home');
  G.local('left');
};
// exactly one screen is ever open, so nothing can overlap
G.setScreen = (s) => {
  if (s == 'locker' && !G.ready && G.shown) {
    whenReady(() => G.setScreen(s));
    return;
  }
  G.screen = s;
  settle(10);
  G.local('screen', { s });
};

// ---------- every frame ----------
let last = performance.now(),
  ema = 16;
// One step of the game. Long frames are split, so a slow laptop gets a choppier game but never slow motion
function step(raw, t) {
  if (G._slowT > 0 && (G._slowT -= raw) <= 0) {
    G.slow = 1;
  }
  G.freeze -= raw;
  // offline, pausing stops the world. Online it cannot
  const held = !G.online && G.mode != 'menu' && (G.screen == 'pause' || G.screen == 'settings'),
    dt = held || G.freeze > 0 ? 0 : raw * G.slow;
  G.raw = raw;
  G.dt = dt;
  if (G.mode != 'menu' && G.phase == 'play' && !(G.locker?.active && !G.online)) {
    G.time += dt;
  }
  TIME.value = t / 1000;
  if (G.locker?.active) {
    // input still runs, or a gamepad could do nothing in there
    for (const n of G.online ? ORDER : ['input', 'audio', 'net']) {
      if (n != 'locker') {
        guard(n, 'update', G.online ? dt : raw);
      }
    }
    return;
  }
  for (const n of ORDER) {
    if (n != 'locker') {
      guard(n, 'update', dt);
    }
  }
}
// An online player in a hidden tab goes on existing: no pictures, but the clock runs and the others can see and hit them
let beat = null,
  beats = 0;
function unseen() {
  if (!document.hidden || !G.net?.busy) {
    beat?.terminate();
    beat = null;
    return;
  }
  if (beat) {
    return;
  }
  try {
    beat = new Worker(new URL('js/beat.js', document.baseURI));
  } catch {
    return;
  }
  last = performance.now();
  beat.onmessage = () => {
    if (!document.hidden || !G.net.busy) {
      return unseen();
    }
    const t = performance.now(),
      all = Math.min(0.5, (t - last) / 1000),
      n = Math.ceil(all / 0.05);
    if (G.online && t - last > 60) {
      last = t;
      for (let i = 0; i < n; i++) {
        step(all / n, t);
      }
    }
    if (++beats % 5 == 0) {
      G.net.tick();
    }
  };
}
document.addEventListener('visibilitychange', unseen);
G.on('net', unseen);
function frame(t) {
  requestAnimationFrame(frame);
  const ms = Math.max(0, t - last),
    t0 = performance.now();
  last = t;
  if (gl.getContext().isContextLost()) {
    return;
  }
  // dragging a window edge asks for a new size every frame, and each one costs new buffers
  if (resized && (resized == 1 || t0 - sizeT > 120)) {
    size();
  }
  if (ms < 250) {
    ema += (ms - ema) * 0.05;
  }
  G.fps = 1000 / ema;
  const all = Math.min(0.15, ms / 1000),
    n = Math.max(1, Math.ceil(all / 0.05));
  for (let i = 0; i < n; i++) {
    step(all / n, t);
  }
  if (G.locker?.active) {
    guard('locker', 'update', Math.min(all, 0.05));
    return;
  }
  gl.render(scene, cam);
  G.horror?.after(gl, all);
  if (set().quality != 'high' && !document.hidden && G.ready && pace.feed(ms, performance.now() - t0)) {
    resized = 1;
    remember('kb.pace', pace.tier);
  }
  if (pace.level != level && set().quality == 'auto') {
    remember('kb.detail', pace.extra);
    detail();
  } else if (!shadowSize && G.world?.shadows) {
    detail();
  }
  // Horror sees only as far as its lamp, and says so itself
  if (G.mode != 'horror' && G.far && cam.far != G.far) {
    cam.far = G.far;
    cam.updateProjectionMatrix();
  }
}

// ---------- loading ----------
const show = (k) => {
  bar.style.width = Math.round(k * 100) + '%';
};
const breathe = () =>
  new Promise<void>((r) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      r();
    };
    c.port2.postMessage(0);
  });
const uncover = () => {
  boot.hidden = true;
  document.getElementById('bootsay')?.remove();
  document.getElementById('bootbar').hidden = false;
};
const sorry = (go?) => window.KB_SAY('Could not load the game', 'Check your connection.', { go });
// pressed Play before everything arrived: keep the last wish, show the bar
let wish = null,
  failed = false,
  far = 0;
function whenReady(f) {
  wish = f;
  boot.hidden = false;
  show(far);
  if (failed) {
    rest();
  }
}
async function rest() {
  failed = false;
  uncover();
  boot.hidden = !wish;
  try {
    await G.assets.rest((k) => {
      far = k;
      if (wish) {
        show(k);
      }
    });
  } catch (e) {
    console.warn(e.message);
    failed = true;
    if (wish) {
      sorry(rest);
    } else {
      setTimeout(() => {
        if (failed) {
          rest();
        }
      }, 8000);
    }
    return;
  }
  await warm();
  G.ready = true;
  G.local('ready');
  const f = wish;
  wish = null;
  uncover();
  if (f) {
    f();
  } else if (q.get('mode')) {
    await G.maps.load(q.get('map'));
    G.start(q.get('mode'), { map: q.get('map') });
  }
}
// have the driver build the shaders a fight needs while the menu is up. In the background where the browser can
const ready = (o, max = 6000) => Promise.race([gl.compileAsync(o, cam, scene), new Promise((r) => setTimeout(r, max))]);
async function warm() {
  try {
    const A = G.assets,
      g = new THREE.Group(),
      plain = A.body(0, 0),
      lava = A.body(0, 5);
    for (const b of [plain, lava]) {
      M.monkes?.fadeable?.(b.mat, b.mat.userData.u);
    }
    g.add(plain, lava, A.arm('L', 0, 0), A.arm('L', 0, 5), A.mesh('crate'));
    const d = G.save.data;
    await Promise.all([ready(g), ...d.load.map((k) => A.wear(skinOf(d, k)))]);
    // three.js throws a shader away when nothing uses it, so these stay
    G.kept = g;
  } catch (e) {
    console.warn('warm', e);
  }
}
// online rooms also wait for the files, and for every map, because the host may pick any of them
function patient(net) {
  let turn = 0;
  for (const k of ['quick', 'host', 'join', 'watch']) {
    const f = net[k];
    net[k] = (...a) => {
      const n = ++turn;
      if (G.ready && G.maps.here() && G.variants.here()) {
        return f(...a);
      }
      // say so at once. Leaving, or asking for another room, calls this one off
      if (!['join', 'watch'].includes(k) || /^[a-z]{5}$/i.test(a[0])) {
        G.local('net', { status: { quick: 'finding', host: 'making', join: 'joining', watch: 'joining' }[k], why: '' });
      }
      return new Promise((r) => {
        const go = () => Promise.all([G.maps.all(), G.variants.all()]).then(() => r(n == turn ? f(...a) : false));
        if (G.ready) {
          go();
        } else {
          whenReady(go);
        }
      });
    };
  }
  const leave = net.leave;
  net.leave = (...a) => {
    turn++;
    return leave.apply(net, a);
  };
}
async function start() {
  try {
    await G.assets.first((k) => show(0.05 + 0.85 * k));
  } catch (e) {
    console.warn(e.message);
    return sorry(() => {
      uncover();
      boot.hidden = false;
      start();
    });
  }
  await scenery;
  for (const n of ORDER) {
    if (!skip.includes(n)) {
      try {
        M[n] = await mods[n];
      } catch (e) {
        console.error('module ' + n, e);
        // the rest still runs without the small ones
        if (NEEDED.includes(n)) {
          return sorry();
        }
        continue;
      }
      try {
        await M[n].init?.(G);
      } catch (e) {
        console.error('module ' + n, e);
      }
      await breathe();
    }
  }
  if (G.net) {
    patient(G.net);
  }
  // see-through two sided things would be drawn twice, with three.js working out their shader again each time
  scene.traverse((o) => {
    const m = o.material;
    if (m?.transparent && m.side == THREE.DoubleSide && !m.depthWrite) {
      m.forceSinglePass = true;
    }
  });
  detail();
  size();
  window.G = G;
  // build the shaders of the first picture before drawing it, so the bar keeps moving
  try {
    await ready(scene);
  } catch (e) {
    console.warn('warm', e);
  }
  show(1);
  G.setScreen('home');
  G.shown = true;
  uncover();
  // net.js joins an invitation from the address bar on this event
  G.local('shown');
  requestAnimationFrame(frame);
  rest();
}
let mods;
if (!window.KB_NO) {
  // old tablets and laptops with little memory do better without edge smoothing when low is chosen
  gl = G.gl = new THREE.WebGLRenderer({
    canvas: document.getElementById('gl'),
    antialias: set().quality != 'low',
    powerPreference: 'high-performance',
  });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  scene = G.scene = new THREE.Scene();
  cam = G.cam = new THREE.PerspectiveCamera(85, 1, 0.08, 420);
  scene.add(cam);
  G.low = false;
  G.dpr = sharp();
  addEventListener('resize', () => {
    resized ||= 2;
  });
  document.getElementById('gl').addEventListener('webglcontextrestored', () => {
    G.world?.shadows?.();
    resized = 1;
    pace.rest();
  });
  document.addEventListener('visibilitychange', () => settle());
  show(0.05);
  // scripts and meshes travel at the same time
  mods = {};
  for (const n of ORDER) {
    if (!skip.includes(n)) {
      mods[n] = LOAD[n]();
      mods[n].catch(() => {});
    }
  }
  start();
}
