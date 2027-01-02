// Weapons that turn slowly on a menu page. All are drawn in one go on the game's own canvas, side by side, then copied to
// their canvases, like the monkes in crew.ts. The page calls turning() to get a canvas, drawGuns() every frame and
// stopGuns() when it closes.
// Careful: stopGuns must run on leaving a page, or the list keeps drawing and at 24 no new ones are taken. The renderer's
// viewport, scissor and clear colour are changed and must be put back.
import * as THREE from 'three';
import { showGun, here, pic } from './locker.ts';
const W = 220,
  H = 180,
  MOST = 24;
let G,
  stage,
  cam,
  list = [],
  t = 0,
  odd = false;
// once, from the page that shows turning weapons
export function initGuns(g) {
  G = g;
}
// when that page closes
export function stopGuns() {
  for (const o of list) {
    o.it?.g.removeFromParent();
  }
  list = [];
}
// a canvas for weapon k in skin; n offsets its turn so neighbours differ
export function turning(k, skin, n = 0) {
  // the still picture stands in until the weapon and its skin are here
  const c = pic(`gun:${k}:${skin}`, W, 1);
  if (list.length < MOST) {
    list.push({ c, k, skin, n, x: c.getContext('2d'), it: null });
  }
  return c;
}
// every frame while the page is open
export function drawGuns(dt) {
  if (!list.length || G.gl.getContext().isContextLost()) {
    return;
  }
  t += Math.min(dt, 0.1);
  odd = !odd;
  if (odd && G.fps < 50) {
    return;
  }
  const gl = G.gl,
    cv = gl.domElement,
    r = gl.getPixelRatio(),
    across = Math.floor(cv.width / W);
  if (!across || cv.height < H) {
    return;
  }
  if (!stage) {
    stage = new THREE.Scene();
    stage.add(new THREE.HemisphereLight('#e8ecff', '#7a5ad0', 1.5));
    const l = new THREE.DirectionalLight('#fff3dc', 2.9);
    l.position.set(5, 9, 8);
    stage.add(l);
    cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 60);
    cam.position.set(0, 0.05, 7.6);
    cam.lookAt(0, 0.05, 0);
  }
  // one new weapon a frame, so the page opens without a hitch
  const next = list.find((o) => !o.it && here(`gun:${o.k}:${o.skin}`));
  if (next) {
    next.it = showGun(next.k, next.skin, stage, 4.25);
  }
  // only what is in view is drawn
  const some = list.filter((o) => {
      if (!o.it) {
        return false;
      }
      const b = o.c.getBoundingClientRect();
      return b.bottom > 0 && b.top < innerHeight && b.width > 0;
    }),
    fit = across * Math.floor(cv.height / H);
  if (!some.length) {
    return;
  }
  const old = gl.getClearColor(new THREE.Color()),
    oa = gl.getClearAlpha();
  gl.setClearColor(0, 0);
  gl.setScissorTest(true);
  for (let n = 0; n < some.length; n += fit) {
    const part = some.slice(n, n + fit),
      at = (i) => [(i % across) * W, Math.floor(i / across) * H];
    part.forEach((o, i) => {
      const [x, y] = at(i),
        g = o.it.g;
      o.it.animate(t + o.n);
      g.rotation.set(0.3, 0.95 + t * 0.9 + o.n * 0.35, 0);
      g.position.y = Math.sin(t * 2 + o.n) * 0.07;
      stage.add(g);
      gl.setViewport(x / r, y / r, W / r, H / r);
      gl.setScissor(x / r, y / r, W / r, H / r);
      gl.render(stage, cam);
      stage.remove(g);
    });
    part.forEach((o, i) => {
      const [x, y] = at(i),
        c = o.c;
      o.x.clearRect(0, 0, c.width, c.height);
      o.x.drawImage(cv, x, cv.height - y - H, W, H, 0, 0, c.width, c.height);
    });
  }
  gl.setScissorTest(false);
  gl.setViewport(0, 0, G.W, G.H);
  gl.setClearColor(old, oa);
}
