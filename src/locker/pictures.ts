// Pictures: every card and icon in the game is rendered from the real model, once, and kept. Read src/locker.ts first.
// Called by nearly every menu (pic, setPic, lazy) and once a frame by ui.ts and the locker (snapSome). Each screen makes
// its own, nothing is sent. It owns the cache, the queue and a small scene of its own.
//
// A key says what is on the picture:  gun:rpg:3 (weapon, skin)  fit:2:0 (outfit, monke)  char:1  pow:speed
//   ex:pet:4 (dance, trail, entry, pet)  made:name (built by another file, see made)  and big: in front for a sharp one.
//
// A canvas remembers the key it wants in _key. Pictures are drawn later, so a canvas that has been given another key in
// the meantime must be left alone (snapOne drops work nobody waits for).
//
// Careful:
// - The picture is rendered into the corner of the game's own canvas and copied from there, then the viewport is put
//   back. A canvas smaller than a picture (TW x TH) renders nothing until the window grows.
// - A new kind of picture needs a case in frame(), and in here() if its mesh has to be downloaded first. A key whose
//   mesh never arrives stays queued forever and is skipped.
import * as THREE from 'three';
import { need, here as packed } from '../things.ts';
import { G, V, tallOf } from '../core.ts';
import { MORE } from '../guns/index.ts';
import { POWERS } from '../powers.ts';
import { exModel, PET_PACKS } from '../extras/models.ts';
import { showMonke, showGun, REST } from './monke.ts';

/** the size of a small picture, in canvas pixels */
const TW = 232,
  TH = 190;
/** how many pictures are kept, small and big */
const KEEP = 260,
  KEEP_BIG = 8;
const cache = new Map<string, HTMLCanvasElement>(),
  queue: string[] = [],
  wait = new Map<string, any[]>(),
  bigs: string[] = [];
let studio: THREE.Scene, tcam: THREE.PerspectiveCamera, tkey: THREE.Group;
const box = new THREE.Box3(),
  size = V();

const paint = (c, src) => {
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  c.dataset.ready = '1';
};
/** Queue a picture before anybody shows it. first: ahead of the others. */
export function request(key: string, first?) {
  if (wait.has(key)) {
    return;
  }
  wait.set(key, []);
  if (first) {
    queue.unshift(key);
  } else {
    queue.push(key);
  }
}
/** The light of the stage and of the pictures, so that a card looks like the thing on show. */
export function lights(s: THREE.Scene) {
  s.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
  const l = new THREE.DirectionalLight('#fff3dc', 2.9);
  l.position.set(5, 9, 8);
  s.add(l);
}
function room() {
  studio = new THREE.Scene();
  lights(studio);
  tcam = new THREE.PerspectiveCamera(30, TW / TH, 0.1, 60);
  tkey = new THREE.Group();
  studio.add(tkey);
}
/** Pictures that other files build: 'made:name', name to a model to frame (the Zombies shop uses this). */
export const made: Record<string, any> = {};

// true when the pack is here, otherwise it is sent for
function pack(name: string) {
  if (packed(name)) {
    return true;
  }
  need(name);
  return false;
}
// entrances are sculpted, the piano is the weapon's own
function entryHere(key: string) {
  // the rocket is the one of the maps
  if (!pack('match') || (key == 'ex:entry:5' && !pack('extra'))) {
    return false;
  }
  if (key != 'ex:entry:1' || G.assets.has('piano')) {
    return true;
  }
  G.assets.want('piano');
  return false;
}
/** True when the meshes and the skin for a picture are here. Otherwise it sends for them, so ask again later. */
export function here(key: string): boolean {
  if (!studio) {
    room();
  }
  key = key.replace('big:', '');
  // the prestige ones (above 6) and the won ones (above 9) of pets and entrances are in packs of their own
  const n = +/^ex:(?:pet|entry):(\d+)$/.exec(key)?.[1];
  if (n > 6) {
    return pack(n > 9 ? 'won' : 'pres');
  }
  if (key.startsWith('ex:entry')) {
    return entryHere(key);
  }
  if (key.startsWith('ex:')) {
    return PET_PACKS.filter((p) => !pack(p)).length == 0;
  }
  // what is sculpted (src/things.ts) says so: made.name.things = 'shop'
  if (key.startsWith('made:')) {
    const g = made[key.slice(5)]?.things;
    return !g || pack(g);
  }
  const A = G.assets,
    [kind, a, s] = key.split(':'),
    meshes = !A.picture || A.picture(key);
  return (kind != 'gun' || !A.fitted || A.fitted(+s, studio)) && (kind != 'fit' || A.furred(+a, studio)) && meshes;
}
/** Point a canvas at a picture. It is painted at once if known, else when it has been rendered. */
export function setPic(c, key: string, first?) {
  if (c._key === key) {
    return;
  }
  c._key = key;
  const src = cache.get(key);
  if (src) {
    // to the young end of the cache
    cache.delete(key);
    cache.set(key, src);
    return paint(c, src);
  }
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  delete c.dataset.ready;
  // every weapon of the packs is a download, so only the ones that come into view are sent for
  if (key.startsWith('gun:') && MORE[key.split(':')[1]] && !G.assets.has(key.split(':')[1])) {
    seen.observe(c);
    return;
  }
  ask(c, key, first);
}
function ask(c, key: string, first?) {
  request(key, first);
  wait.get(key).push(c);
}
const seen = new IntersectionObserver((l) => {
  for (const e of l) {
    const c = e.target as any;
    if (e.isIntersecting) {
      seen.unobserve(c);
      if (c._key && !c.dataset.ready) {
        ask(c, c._key);
      }
    }
  }
});
function blank(w = TW): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round((w * TH) / TW);
  c.className = 'pic';
  c.setAttribute('aria-hidden', 'true');
  return c;
}
/** A new canvas showing the picture of key, w pixels wide. */
export function pic(key: string, w?: number, first?) {
  const c = blank(w);
  setPic(c, key, first);
  return c;
}
/** For long lists: a picture is only asked for when it is about to scroll into view inside root. */
export function lazy(root: Element) {
  const eye = new IntersectionObserver(
    (l) => {
      for (const { target, isIntersecting: on } of l.reverse()) {
        const c = target as any;
        c._near = on;
        if (on) {
          setPic(c, c._want, 1);
        }
      }
    },
    { root, rootMargin: '140px 0px' },
  );
  return {
    pic(key: string, w?: number) {
      const c = blank(w) as any;
      c._want = key;
      eye.observe(c);
      return c as HTMLCanvasElement;
    },
    /** another picture for a canvas made by pic() */
    set(c, key: string) {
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

// ---------- rendering one ----------
// builds the model for a key and points the camera at it
function frame(kind: string, a: string, b: string): { g: THREE.Object3D; drop?: () => void } {
  if (kind == 'gun') {
    const it = showGun(a, +b, studio, 4.25);
    it.animate(1.1);
    // the piano shows its keys, everything else its left side
    it.g.rotation.set(0.3, a == 'piano' ? 0.95 + Math.PI : 0.95, 0);
    tcam.position.set(0.2, 0.05, 6.9);
    tcam.lookAt(0.2, 0.05, 0);
    return it;
  }
  if (kind == 'pow') {
    const g = G.assets.mesh(POWERS[a].mesh);
    g.rotation.set(0.15, -0.45, 0);
    tcam.position.set(0, 0, 2.6);
    tcam.lookAt(0, 0, 0);
    return { g };
  }
  if (kind == 'ex' || kind == 'made') {
    return frameBox(kind, a, b);
  }
  return frameMonke(kind, a, b);
}
// anything else: the camera steps back until its box fits
function frameBox(kind: string, a: string, b: string) {
  const it: { g: THREE.Object3D; drop?: () => void } = { g: kind == 'ex' ? exModel(a, +b) : made[a]() };
  if (kind == 'ex') {
    it.g.rotation.y = 0.45;
  } else {
    // a model of another file is ours to free, but not the geometry it shares with src/things.ts
    it.drop = () =>
      it.g.traverse((c: any) => {
        if (!c.geometry?.userData.thing) {
          c.geometry?.dispose();
        }
      });
  }
  box.setFromObject(it.g);
  const c = box.getCenter(V()),
    s = box.getSize(size),
    d = Math.max(s.y * 1.15, s.x, s.z) * 2.1;
  tcam.position.set(c.x, c.y + d * 0.14, c.z + d);
  tcam.lookAt(c);
  return it;
}
// fit:outfit:monke or char:monke
function frameMonke(kind: string, a: string, b: string) {
  const fit = kind == 'fit' ? +a : 0;
  const it = showMonke({ char: kind == 'char' ? +a : +b || 0, fit });
  it.g.rotation.y = 0.25;
  it.tick(0.016, REST);
  // a tall hat needs a step back
  const more = Math.max(0, tallOf(it.look) - 3.3);
  tcam.position.set(0, 2.2, 7.1 + more * 1.6);
  tcam.lookAt(0, 1.7 + more * 0.31, 0);
  return it;
}
// renders what is in tkey into the corner of the game canvas and copies it out
function shoot(w: number, h: number) {
  const gl = G.gl,
    cv = gl.domElement,
    old = gl.getClearColor(new THREE.Color()),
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
  return c;
}
// keeps a rendered picture and paints everybody who still waits for it
function keep(key: string, c: HTMLCanvasElement) {
  cache.set(key, c);
  // the big ones are heavy, so only the last few stay
  if (key.startsWith('big:') && bigs.push(key) > KEEP_BIG) {
    cache.delete(bigs.shift());
  }
  // enough for every screen, without keeping each skin on each gun
  if (cache.size > KEEP) {
    cache.delete(cache.keys().next().value);
  }
  for (const t of wait.get(key) || []) {
    if (t._key === key) {
      paint(t, c);
    }
  }
  wait.delete(key);
}
// renders one queued picture. False when nothing can be done right now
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
    cv = G.gl.domElement;
  if (cv.width < TW || cv.height < TH) {
    queue.unshift(key);
    return false;
  }
  const up = big ? Math.min(3, cv.width / TW, cv.height / TH) : 1;
  const it = frame(kind, a, b);
  tkey.add(it.g);
  const c = shoot(Math.floor(TW * up), Math.floor(TH * up));
  tkey.clear();
  it.drop?.();
  keep(key, c);
  return true;
}
let snapT = 0;
/** A couple of pictures per frame in menus (5 ms), one every quarter second while playing. */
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
  while (snapOne() && performance.now() - now < 5) {
    // one more while there is time in this frame
  }
}
