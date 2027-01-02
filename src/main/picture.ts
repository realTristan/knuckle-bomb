// How sharp and how detailed the picture is, on this computer only. Nothing here changes the game.
// G.quality = 'auto' | 'low' | 'high'. Auto makes the picture a little less sharp when frames come late, and steps down
// a ladder of detail (pace.ts) when that does not help. G.low says whether low detail is on. This computer remembers
// where it got to (localStorage mm.pace and mm.detail).
//
// Who calls it: main.ts only. It needs G.gl, G.scene and G.cam, which main.ts makes before the first size().
// Careful: a screen change, a hidden tab or a resize must call settle(), or the pacer judges frames that mean nothing.
import * as THREE from 'three';
import { G } from '../core.ts';
import { makePace, LEVELS } from '../pace.ts';

export const set = () => G.save.data.set;
// G.quality = 'auto' | 'low' | 'high'. Auto makes the picture a little less sharp when frames come late, and
// steps down a ladder of detail (src/pace.ts) when that does not help. G.low says whether low detail is on.
// This computer remembers where it got to.
const remember = (key: string, v?: number): number | void => {
  try {
    return v === undefined ? +localStorage.getItem(key) || 0 : localStorage.setItem(key, String(v));
  } catch {
    return 0;
  }
};
const kept = (key: string, most: number) => Math.min(most, Math.max(0, +remember(key) | 0));
const pace = makePace(kept('mm.pace', 3), kept('mm.detail', LEVELS.length - 1));
const FIXED = {
  low: { q: 0.3, lim: 90, ink: 16, low: true, far: 420, shadow: 1024 },
  high: { q: 1, lim: 34, ink: 0, low: false, far: 420, shadow: 2048 },
};
let level = -1,
  shadowSize = 0;
export const sharp = () => {
  const full = Math.min(devicePixelRatio || 1, 1.5);
  let want = full * pace.scale;
  if (set().quality == 'high') {
    want = full;
  } else if (set().quality == 'low') {
    want = Math.min(full, 1) * Math.min(0.85, pace.scale);
  }
  return Math.max(0.5, want);
};
export function detail() {
  const gl = G.gl,
    scene = G.scene;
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
    scene.traverse((o: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => {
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
export function settle(k?: number) {
  pace.rest(k);
  if (G.gl && G.dpr != sharp()) {
    resized = 1;
  }
}
export function size() {
  const gl = G.gl,
    cam = G.cam;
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

// called at the top of every frame
export function resizeIfAsked(now: number) {
  // dragging a window edge asks for a new size every frame, and each one costs new buffers
  if (resized && (resized == 1 || now - sizeT > 120)) {
    size();
  }
}
// called after every drawn frame: feed the pacer and apply what it decided
export function followPace(ms: number, t0: number) {
  const cam = G.cam;
  if (set().quality != 'high' && !document.hidden && G.ready && pace.feed(ms, performance.now() - t0)) {
    resized = 1;
    remember('mm.pace', pace.tier);
  }
  if (pace.level != level && set().quality == 'auto') {
    remember('mm.detail', pace.extra);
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
export function watchWindow() {
  addEventListener('resize', () => {
    resized ||= 2;
  });
  document.getElementById('gl').addEventListener('webglcontextrestored', () => {
    G.world?.shadows?.();
    resized = 1;
    pace.rest();
  });
  document.addEventListener('visibilitychange', () => settle());
}
