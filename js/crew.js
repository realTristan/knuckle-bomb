// The dancing monkes on the cards in a lobby. Everybody is drawn in one go, side by side, then copied to the cards
import * as THREE from 'three';
import { SILLY } from './anim.js';
import { tallOf } from './core.js';
const W = 232, H = 190, EVERY = 1 / 30, BARS = 8; // a new dance every 8 beats
let G, make, stage, cam, list = [], wait = 0, beats = 0, last = 0;
const S = { play: 'rest', fx: 'dance', beat: 0, dance: '' };
export function initCrew(g, showMonke) { G = g; make = showMonke; }
export function dancer(look, seed) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H; c.className = 'pic'; c.setAttribute('aria-hidden', 'true');
  const m = make(look);
  m.g.rotation.y = .2;
  list.push({ c, m, seed, x: c.getContext('2d') });
  return c;
}
export function clearCrew() { for (const d of list) d.m.drop(); list = []; }
// the move for this beat. Neighbours do different ones
export const moveAt = (b, seed) => SILLY[(Math.floor(b / BARS) + seed) % SILLY.length];
export const clock = dt => {
  const b = G.audio?.beat ?? (beats + dt * 2.2) % 1;
  beats = Math.floor(beats) + b + (b < last - .5 ? 1 : 0); last = b;
  return beats;
};
export function drawCrew(dt) {
  if (!list.length || (wait += dt) < EVERY || G.gl.getContext().isContextLost()) return;
  const gl = G.gl, cv = gl.domElement, r = gl.getPixelRatio(), across = Math.floor(cv.width / W), t = Math.min(wait, .1);
  if (!across || cv.height < H) return;
  wait = 0;
  if (!stage) {
    stage = new THREE.Scene();
    stage.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
    const l = new THREE.DirectionalLight('#fff3dc', 2.9);
    l.position.set(5, 9, 8); stage.add(l);
    cam = new THREE.PerspectiveCamera(30, W / H, .1, 60);
  }
  const old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(), fit = across * Math.floor(cv.height / H);
  gl.setClearColor(0, 0); gl.setScissorTest(true);
  const at = i => [i % across * W, Math.floor(i / across) * H];
  S.beat = G.audio?.beat ?? beats % 1;
  // a small window takes more than one go
  for (let n = 0; n < list.length; n += fit) {
    const some = list.slice(n, n + fit);
    some.forEach((d, i) => {
      const [x, y] = at(i);
      S.dance = moveAt(beats, d.seed);
      if (d.now != S.dance) { d.now = S.dance; d.m.anim.pop?.(3); }
      d.m.tick(t, S);
      stage.add(d.m.g);
      // a tall hat needs a step back
      const more = Math.max(0, tallOf(d.m.look) - 3.3);
      cam.position.set(0, 1.9, 6.9 + more * 1.6); cam.lookAt(0, 1.55 + more * .31, 0);
      gl.setViewport(x / r, y / r, W / r, H / r); gl.setScissor(x / r, y / r, W / r, H / r);
      gl.render(stage, cam);
      stage.remove(d.m.g);
    });
    some.forEach((d, i) => { const [x, y] = at(i); d.x.clearRect(0, 0, W, H); d.x.drawImage(cv, x, cv.height - y - H, W, H, 0, 0, W, H); });
  }
  gl.setScissorTest(false); gl.setViewport(0, 0, G.W, G.H); gl.setClearColor(old, oa);
}
