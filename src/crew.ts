// The dancing monkes on the cards in a lobby. Everybody is drawn in one go, side by side, then copied to the cards.
// ui.ts calls initCrew once, dancer() for each card, drawCrew() every frame and clearCrew() when the lobby closes.
// Careful: clearCrew drops the monkes; without it they are drawn forever. The renderer's viewport and scissor are put
// back at the end of drawCrew.
import * as THREE from 'three';
import { SILLY } from './anim.ts';
import { tallOf } from './core.ts';
const SHAPE = 285 / 348,
  MOST = 760,
  BARS = 8; // a new dance every 8 beats
let W = 348,
  H = 285,
  sized = 0,
  tiny = false;
let G,
  make,
  stage,
  cam,
  list = [],
  wait = 0,
  odd = false,
  beats = 0,
  last = 0;
const S = { play: 'rest', fx: 'dance', beat: 0, dance: '' },
  OLD = new THREE.Color();
// once. showMonke comes from locker.ts, passed in to avoid a circle of imports
export function initCrew(g, showMonke) {
  G = g;
  make = showMonke;
}
// a card picture of somebody with this look; seed picks which dance
export function dancer(look, seed) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.className = 'pic';
  c.setAttribute('aria-hidden', 'true');
  const m = make(look);
  m.g.rotation.y = 0.2;
  sized = 0;
  list.push({ c, m, seed, x: c.getContext('2d') });
  return c;
}
// when the lobby closes or is drawn again
export function clearCrew() {
  for (const d of list) {
    d.m.drop();
  }
  list = [];
}
// the move for this beat. Neighbours do different ones
export const moveAt = (b, seed) => SILLY[(Math.floor(b / BARS) + seed) % SILLY.length];
export const clock = (dt) => {
  const b = G.audio?.beat ?? (beats + dt * 2.2) % 1;
  beats = Math.floor(beats) + b + (b < last - 0.5 ? 1 : 0);
  last = b;
  return beats;
};
// as sharp as they are big on the page, as far as the window of the game has room for it
function measure(cv) {
  const most = Math.min(MOST, cv.width, cv.height / SHAPE),
    w = Math.round(Math.min(most, Math.max(240, list[0].c.clientWidth * Math.min(devicePixelRatio || 1, 2)))),
    h = Math.floor(w * SHAPE);
  sized = 30;
  tiny = w < 160;
  if (tiny || (w == W && list.every((d) => d.c.width == W))) {
    return;
  }
  W = w;
  H = h;
  for (const d of list) {
    d.c.width = W;
    d.c.height = H;
  }
}
// every frame while the lobby is open
export function drawCrew(dt) {
  if (!list.length || G.gl.getContext().isContextLost()) {
    return;
  }
  wait += dt;
  // every frame, or every other one for a crowd on a slow computer. Never by the clock: that would skip unevenly
  odd = !odd;
  if (odd && list.length > 3 && G.fps < 50) {
    return;
  }
  if (--sized < 0) {
    measure(G.gl.domElement);
  }
  if (tiny) {
    return;
  }
  const gl = G.gl,
    cv = gl.domElement,
    r = gl.getPixelRatio(),
    across = Math.floor(cv.width / W),
    t = Math.min(wait, 0.1);
  if (!across || cv.height < H) {
    return;
  }
  wait = 0;
  if (!stage) {
    stage = new THREE.Scene();
    stage.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
    const l = new THREE.DirectionalLight('#fff3dc', 2.9);
    l.position.set(5, 9, 8);
    stage.add(l);
    cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 60);
  }
  const old = gl.getClearColor(OLD),
    oa = gl.getClearAlpha(),
    fit = across * Math.floor(cv.height / H);
  gl.setClearColor(0, 0);
  gl.setScissorTest(true);
  const at = (i) => [(i % across) * W, Math.floor(i / across) * H];
  S.beat = G.audio?.beat ?? beats % 1;
  // a small window takes more than one go
  for (let n = 0; n < list.length; n += fit) {
    const some = list.slice(n, n + fit);
    some.forEach((d, i) => {
      const [x, y] = at(i);
      S.dance = moveAt(beats, d.seed);
      if (d.now != S.dance) {
        d.now = S.dance;
        d.m.anim.pop?.(3);
      }
      d.m.tick(t, S);
      stage.add(d.m.g);
      // a tall hat needs a step back
      const more = Math.max(0, tallOf(d.m.look) - 3.3);
      cam.position.set(0, 1.9, 6.9 + more * 1.6);
      cam.lookAt(0, 1.55 + more * 0.31, 0);
      gl.setViewport(x / r, y / r, W / r, H / r);
      gl.setScissor(x / r, y / r, W / r, H / r);
      gl.render(stage, cam);
      stage.remove(d.m.g);
    });
    some.forEach((d, i) => {
      const [x, y] = at(i);
      d.x.clearRect(0, 0, W, H);
      d.x.drawImage(cv, x, cv.height - y - H, W, H, 0, 0, W, H);
    });
  }
  gl.setScissorTest(false);
  gl.setViewport(0, 0, G.W, G.H);
  gl.setClearColor(old, oa);
}
