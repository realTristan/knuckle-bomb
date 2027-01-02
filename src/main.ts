// The start of the game and its clock. index.html loads this first; dev/build.js reads the LOAD list below.
//
// What it does, in order: loads the save, makes the renderer, loads the menu meshes, imports every part and calls its
// init(G), shows the home screen, then loads the match files in the background (G.ready).
// Every frame: step() calls every part's update(G, dt) in the order of LOAD, then the picture is drawn.
// G.start(mode, o), G.leave() and G.setScreen(s) are defined here and call every part's reset(G, mode).
//
// State it owns: the loaded parts, the screen flow, the clock (G.time, G.dt, G.slow, G.freeze), the boot screen and its
// bar. Everything here runs on every screen. The host and the guests each run their own clock; net.ts keeps them together.
// Careful:
// - G.start never plays another map than the one asked for: one that is not here goes through G.maps.go.
// - The order of LOAD is the order of update and reset. A new part goes where what it reads is already up to date.
// - A part that keeps anything across a match must export reset and clear it there.
// - A part that throws is logged three times and then stays quiet: look at the first lines of the console.
// - A hidden tab of an online player gets no frames, beat.ts drives step() instead (unseen).
import { sizeFor } from './world/sizefor.ts';
import { LONG } from './options.ts';
import * as THREE from 'three';
import { G, makePlayer, skinOf } from './core.ts';
import type { Game } from './types/game.ts';
import './types/core.ts';
import { TIME } from './toon.ts';
import './assets.ts';
import { ready as scenery } from './maps.ts';
import { MAPS } from './maps/list.ts';
import { set, sharp, detail, size, settle, resizeIfAsked, followPace, watchWindow } from './main/picture.ts';
import { wornBy } from './extras/list.ts';

declare global {
  interface Window {
    /** set by js/check.js: shows a message over the loading screen, and says this browser cannot play */
    KB_SAY: (title: string, text: string, o?: { go?: () => void }) => void;
    KB_NO?: boolean;
    /** tells js/check.js that the bar is taken over */
    KB_MAIN?: boolean;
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
if (!['auto', 'low', 'high'].includes(set().quality)) {
  set().quality = 'auto';
}
let gl, scene, cam;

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
// o.map: which map, the city when there is none of that name. One that is not here yet is fetched first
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
  if (mode != 'practice' && mode != 'den' && G.maps.known(o.map) && !G.maps.has(o.map)) {
    G.maps.go(mode, o.map);
    return;
  }
  for (const [id] of G.players) {
    G.local('gone', { id });
  }
  G.players.clear();
  const was = G.mapId + G.mode;
  G.mapId = mapFor(mode, o.map);
  // missions are laid out for the whole map
  G.mapSize = sizeFor(o.size);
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
      look: { char: d.char, fit: d.fit, tag: d.tag, title: d.title, cre: d.creator?.level | 0, skin: d.skin, skins: { ...d.skins }, ...wornBy(d) },
      load: [...d.load],
      w: d.load[0],
    }),
  );
  // the results screen gives the light and the haze back before the new map sets its own
  G.local('starting');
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
  G.local('starting');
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
  const held = !G.online && G.mode != 'menu' && (G.screen == 'pause' || G.screen == 'settings' || G.held),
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
  resizeIfAsked(t0);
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
  // the curtain covers everything: a picture now would only wait for shaders that are still being built
  if (G.building) {
    return;
  }
  gl.render(scene, cam);
  G.horror?.after(gl, all);
  followPace(ms, t0);
}

// ---------- loading ----------
// the bar of the boot screen. It never goes back while the screen is up
let full = 0;
const show = (k) => {
  full = Math.max(full, k);
  bar.style.width = Math.round(full * 100) + '%';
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
const note = document.querySelector<HTMLElement>('#boot p'),
  back = document.createElement('button');
back.type = 'button';
back.className = 'btn white';
back.textContent = 'Back';
back.hidden = true;
boot.append(back);
const uncover = () => {
  boot.hidden = true;
  back.hidden = true;
  note.textContent = '';
  document.getElementById('bootsay')?.remove();
  document.getElementById('bootbar').hidden = false;
};
const sorry = (go?) => window.KB_SAY('Could not load the game', 'Check your connection.', { go });
// pressed Play before everything arrived: keep the last wish and show how far it is. drop: told when the wish is given up
let wish: { f: () => void; drop?: () => void } = null,
  failed = false,
  far = 0,
  moved = 0;
function whenReady(f, drop?) {
  const old = wish;
  wish = { f, drop };
  old?.drop?.();
  full = 0;
  boot.hidden = false;
  back.hidden = false;
  note.textContent = 'Getting ready';
  moved = performance.now();
  show(far);
  if (failed) {
    rest();
  }
}
function unwish() {
  const old = wish;
  wish = null;
  G.audio?.ui?.('back');
  uncover();
  old?.drop?.();
  // out of a room that was being joined, too
  G.net?.leave();
  if (G.screen != 'home') {
    G.setScreen('home');
  }
}
back.onclick = unwish;
back.onpointerenter = () => G.audio?.ui?.('hover');
addEventListener(
  'keydown',
  (e) => {
    if (wish && !boot.hidden && e.code == 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      unwish();
    }
  },
  true,
);
// say something long before the download gives up
setInterval(() => {
  if (wish && !boot.hidden && !failed && performance.now() - moved > 7000) {
    note.textContent = 'Slow connection, still trying';
  }
}, 1000);
async function rest() {
  failed = false;
  uncover();
  if (wish) {
    boot.hidden = false;
    back.hidden = false;
    note.textContent = 'Getting ready';
  }
  try {
    await G.assets.rest((k) => {
      if (k > far + 0.001) {
        moved = performance.now();
        if (wish) {
          note.textContent = 'Getting ready';
        }
      }
      far = k;
      if (wish) {
        show(0.9 * k);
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
  const w = wish;
  wish = null;
  uncover();
  if (w) {
    w.f();
  } else if (q.get('mode')) {
    G.maps.go(q.get('mode'), q.get('map') || undefined);
  }
  later();
}
// what nobody waits for, once the menu stands and the match files are here: the pictures of the maps
function later() {
  setTimeout(() => {
    for (const id of MAPS) {
      new Image().src = `art/maps/${id}.webp`;
    }
    // and of the modes, which wait out of sight (ui/markup.ts)
    for (const i of document.querySelectorAll<HTMLImageElement>('.tiles img')) {
      i.loading = 'eager';
    }
  }, 1500);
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
        const go = () =>
          Promise.all([G.maps.all(), G.variants.all()]).then(() => {
            if (n != turn) {
              r(false);
            } else if (G.maps.here() && G.variants.here()) {
              r(f(...a));
            } else {
              // a room without them would show its guests other walls than the host has
              G.local('net', { status: 'failed', why: 'maps' });
              r(false);
            }
          });
        if (G.ready) {
          go();
        } else {
          whenReady(go, () => r(false));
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
    await G.assets.first((k) => show(0.4 + 0.2 * k));
  } catch (e) {
    console.warn(e.message);
    return sorry(() => {
      uncover();
      boot.hidden = false;
      start();
    });
  }
  await scenery;
  let done = 0;
  for (const n of ORDER) {
    show(0.62 + (0.2 * done++) / ORDER.length);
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
  // three.js works out the place of every object each frame, hidden ones too: the pool of the zombies alone is 1400,
  // more than the rest of a match. A hidden group waits until it is shown, and is worked out before that picture
  for (const o of scene.children) {
    if (o.type == 'Group') {
      const up = o.updateMatrixWorld;
      o.updateMatrixWorld = (force) => {
        if (o.visible) {
          up.call(o, force);
        }
      };
    }
  }
  detail();
  size();
  // for tests on this machine only: on the public page it was an open door to the console
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    window.G = G;
  }
  // build the shaders of the first picture before drawing it. No number comes from that, so the bar creeps
  const creep = setInterval(() => show(full + (0.97 - full) * 0.06), 120);
  try {
    await ready(scene);
  } catch (e) {
    console.warn('warm', e);
  }
  clearInterval(creep);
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
  // asking each new shader for its errors makes the page wait for it to be built, so only on this machine
  gl.debug.checkShaderErrors = ['localhost', '127.0.0.1'].includes(location.hostname);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  scene = G.scene = new THREE.Scene();
  cam = G.cam = new THREE.PerspectiveCamera(85, 1, 0.08, 420);
  scene.add(cam);
  G.low = false;
  G.dpr = sharp();
  watchWindow();
  window.KB_MAIN = true;
  show(0.38);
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
