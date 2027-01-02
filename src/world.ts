// The front door of the map in use. Others only ever call G.world (made here) and G.world.map.
// Who calls: main.ts runs init once, reset(mode) on every new game (this is what loads or rewinds the map) and update
// every frame. The parts live in src/world/: env (sky, sea, sun), grid (blocks and their meshes), signs, damage
// (breaking), regrow (growing back, late joiners), collide (bodies and rays), mood (sky and lava), size (S and M rooms).
// State: M (the map in use) and the clock are written only here. What several parts write is in world/state.ts.
// Host and guests: every screen breaks and grows its own copy from the same messages ('brk', 'rebuild') and seeds;
// only the host decides when something grows back (the check every 0.5 s in update).
// Careful: a map is kept and rewound (restore) while id and part stay the same, so anything a map or a mode changes on M
// must be undone there or in reset. Shapes that came from asset files are shared: free() must not dispose them.

import { unseen } from './status/traits.ts';
import * as THREE from 'three';
import type { MapData } from './types/world.ts';
import { G, V, clamp, lerp } from './core.ts';
import { TIME } from './toon.ts';
import { bite, tick as tickBite, clear as noBite } from './world/bite.ts';
import * as water from './world/water.ts';
import * as props from './world/props.ts';
import * as impact from './world/impact.ts';
import { under, tick as tickSoft } from './world/soft.ts';
import { HALF, mats, U, makeMaterials, blockAt } from './world/build.ts';
import {
  cellOf,
  cellPos,
  keepFree,
  onRebuild,
  pause,
  put,
  rebuild,
  restore,
  setState,
  state,
  stepGrow,
  stepPops,
  stepRipple,
  unput,
} from './world/regrow.ts';
import { collide, fits, floorAt, ray, solid } from './world/collide.ts';
import { blast, chip, flatten, onBreak, stepFlatten } from './world/damage.ts';
import { DAY, MOODS, day, setFloor, stepMood, tint } from './world/mood.ts';
import { finish, flush } from './world/grid.ts';
import { hangHerds } from './maps/herd.ts';
import { addSigns, drawSigns, signTexture } from './world/signs.ts';
import { KEPT, SIZES, shrink } from './world/size.ts';
import { sizeFor } from './world/sizefor.ts';
import { bake, makeEnv } from './world/env.ts';
import { weld, shown } from './world/still.ts';
import { st } from './world/state.ts';

// Breaks, mends and draws the map in use, and moves bodies through it. Every block is a 1 m voxel in a flat grid, so collision,
// rays and destruction all read the same numbers and every client gets the same result from the same seed.
export const STEP = 1.02; // ledges up to this height are walked up
export const SKIN = 0.001;
export const WAIT_NUKE = 20,
  REGROW = 4,
  POP = 0.28;
export const HP = 30,
  HP_GLASS = 10;

export const col = new THREE.Color(),
  tmpM = new THREE.Matrix4(),
  tmpQ = new THREE.Quaternion();
export const tmpS = V(),
  tmpP = V(),
  _tmpE = new THREE.Euler();

export let M: MapData = null; // the map in use
export let now = 0,
  checkT = 0,
  menuA = 0.6;
const SKY = { top: U.top, low: U.low };
export const world = {
  // behind the curtain, so that building the map and starting the match are not one long wait
  prepare: (mode, map) => use(map, partOf(mode), sizeOf(mode, sizeFor())),
  put,
  unput,
  cellOf,
  cellPos,
  // where block id stands, for the net guard
  where: (id) => (M && id < M.n ? { x: M.X[id] + 0.5, y: M.Y[id] + 0.5, z: M.Z[id] + 0.5 } : null),
  isPut: (c) => !!M?.put?.has(c),
  collide,
  ray,
  solid,
  blast,
  chip,
  state,
  setState,
  flatten,
  keepFree,
  setFloor,
  rebuild,
  day,
  // sky, sun and the sky light, for Horror
  get env() {
    return st.env;
  },
  // Asked from the sky, deep water counts as floor: what falls down there floats
  ground: (x, z, y) => {
    const g = floorAt(x, z, y);
    return M?.deep && !(y < 90) ? Math.max(g, M.deep - 0.35) : g;
  },
  // the floor, or the surface of deep water when y is above it
  float: (x, z, y = 99) => {
    const g = floorAt(x, z, y);
    return M?.deep && y > M.deep - 1 ? Math.max(g, M.deep - 0.35) : g;
  },
  // the inflatable under these feet (src/world/soft.ts)
  soft: (p) => under(M, p),
  // what bites there, or nothing. With a time (G.time, the same on every page) traps count only while they are out. Lava from the chaos event is another thing
  hazard: (x, y, z, t) => M?.hazard?.(x, y, z, t) || '',
  ice(on) {
    st.icy = !!on;
  },
  mood(k) {
    st.mood = MOODS[k] ? k : 'day';
  },
  // draw the city's shadows again, at another size when one is given
  shadows(n) {
    const s = st.env.sun.shadow;
    if (n && n != s.mapSize.x) {
      s.mapSize.set(n, n);
      s.map?.dispose();
      s.map = null;
    }
    st.shadowDirty = true;
    st.shadowT = 9;
  },
  // is there room for a body at this place
  // something solid that nothing breaks
  hard: (x, y, z) => {
    const id = M ? blockAt(M, x, y, z) : -1;
    return id < 0 || id >= M.n ? solid(x, y, z) : !!M.builds[M.B[id]].hard;
  },
  free: (p, r = 0.62, h = 2.9) =>
    !!M && Math.abs(p.x) <= M.bx - r + 0.005 && Math.abs(p.z) <= M.bz - r + 0.005 && fits(p.x, p.y, p.z, r, h),
  // ice under this place: the chaos event, or the map's own
  slick: (p) => st.icy || !!M?.slick?.(p.x, p.y, p.z) || !!under(M, p)?.flow,
  wx: null, // the sky of the weather, see src/weather.ts
  floor: null,
  lavaY: -0.3,
  bounds: { x: HALF, z: HALF },
  spawns: [],
  crates: [],
  spots: {},
  pads: [],
  get map() {
    return M;
  },
};
let no = 0;
// out of memory with the old map. Shapes that came from the files are shared and stay
function free(m) {
  m.root.removeFromParent();
  const shared = new Set(G.assets ? [...Object.values(G.assets.geo), ...Object.values(G.assets.ink)] : []);
  m.root.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose();
    }
    if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.thing) {
      o.geometry.dispose();
    }
    if (m.own?.includes(o.material)) {
      o.material.dispose();
    }
  });
}
// just before the scene is drawn: leave out what this camera cannot see or the fog hides
const VIEW = new THREE.Frustum(),
  PV = new THREE.Matrix4(),
  EYE = new THREE.Vector3();
function cull(cam) {
  const fog = G.scene.fog as THREE.Fog,
    far = fog ? fog.far + 2 : cam.far;
  VIEW.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  EYE.setFromMatrixPosition(cam.matrixWorld);
  shown(M, EYE, far);
  for (const s of M?.many || []) {
    s.cull(VIEW, EYE, far);
  }
  props.cull(VIEW, EYE, far);
}
function make(id, part) {
  const def = G.maps.get(id) || G.maps.get('city'),
    m = (def[part] || def.match)();
  m.no = ++no;
  m.id = id;
  m.part = part;
  finish(m, m.plans);
  m.after?.(m);
  hangHerds(m);
  impact.index(m);
  weld(m, mats.ink);
  addSigns(m);
  m.plans = null;
  m.day = tint(m.sky || DAY);
  return m;
}
function use(id, part, size) {
  if (!M || M.id != id || M.part != part) {
    if (M) {
      free(M);
    }
    M = null;
    M = make(id, part);
    drawSigns(M);
    day();
  }
  if (M.full) {
    Object.assign(M, M.full);
  } else {
    M.full = Object.fromEntries(KEPT.map((k) => [k, M[k]]));
  }
  st.env.root.add(M.root);
  M.open = null;
  restore(M);
  G.air = M.air || 1;
  const e = M.land || [M.bx + 5, M.bz + 5],
    high = M.roof ? M.roof + 3.4 : 40,
    far = M.bx > 64 ? 64 : Math.max(50, M.bx * 1.25, M.bz * 1.25),
    c = st.env.sun.shadow.camera;
  U.land.value.set(e[0], e[1], 12, 0);
  if (c.right != far) {
    Object.assign(c, { left: -far, right: far, top: far, bottom: -far });
    c.updateProjectionMatrix();
  }
  st.env.lava.scale.set(Math.max(e[0], M.bx + 4) * 2 - 1, Math.max(e[1], M.bz + 4) * 2 - 1, 1);
  st.env.sea.position.y = M.sea || -0.78;
  st.env.clouds.visible = !M.stars && !M.night;
  water.use(M);
  if (SIZES[size]) {
    shrink(SIZES[size]);
  }
  for (const k of ['spawns', 'crates', 'spots', 'pads']) {
    world[k] = M[k];
  }
  world.bounds.x = M.bx;
  world.bounds.z = M.bz;
  st.env.fence.material.uniforms.all.value = SIZES[size] ? 1 : 0;
  st.env.fence.scale.set(M.bx * 2 + 0.3, high, M.bz * 2 + 0.3);
  st.env.fence.position.y = high / 2;
  st.env.rings.count = Math.min(16, M.pads.length);
  props.use(M);
  M.cut = false;
  aim(0, 0);
  flush(M);
  st.shadowDirty = true;
  st.shadowT = 9;
}
/** Called once by main.ts: materials, sky, G.world and the menu map. */
export function init() {
  makeMaterials();
  mats.sign.map = signTexture();
  makeEnv();
  const before = G.scene.onBeforeRender;
  G.scene.onBeforeRender = (r, s, cam) => {
    before.call(s, r, s, cam);
    cull(cam);
  };
  G.world = world;
  props.init();
  G.on('rebuild', onRebuild);
  G.on('brk', onBreak);
  G.on('hurt', bite);
  G.on('chaos', (d) => {
    if (d.k == 'lava') {
      st.warn = 6;
    }
  });
  reset(G, 'menu');
}
/** Every new game: loads or rewinds the map of this mode and size. Anything a match changed goes back here. */
export function reset(_, mode) {
  let choice2;
  if (mode == 'practice') {
    choice2 = 'yard';
  } else if (mode == 'menu') {
    choice2 = G.maps.behind();
  } else {
    choice2 = G.mapId;
  }
  use(choice2, partOf(mode), sizeOf(mode, mode == 'menu' ? 'l' : G.mapSize));
  noBite();
  impact.clear();
  st.floor = null;
  world.floor = null;
  st.icy = false;
  st.mood = 'day';
  st.warn = 0;
  st.lavaY = -0.3;
  now = 0;
  st.popSound = 0;
  checkT = 0;
  st.epoch = 0;
  const cam = G.cam;
  cam.fov = mode == 'menu' ? 46 : G.save.data.set.fov || 85;
  cam.updateProjectionMatrix();
}
// what a match of this mode is played on: the map's own part for it, and only matches and Horror come smaller
const partOf = (mode) => (mode == 'practice' || mode == 'duel' || mode == 'zombie' ? mode : 'match');
const sizeOf = (mode, size) => (mode == 'match' || mode == 'horror' ? size : 'l');
function shadowsUnder() {
  let n = 0;
  const put = (p, r) => {
    if (n >= 32 || !p) {
      return;
    }
    const y = floorAt(p.x, p.z, p.y + 0.3),
      k = clamp(1 - (p.y - y) / 26, 0.25, 1);
    if (M.stars && y <= 0) {
      return;
    }
    tmpM.compose(tmpP.set(p.x, y + 0.09 + n * 0.0012, p.z), tmpQ.identity(), tmpS.setScalar(r * k));
    st.env.blobs.setMatrixAt(n++, tmpM);
  };
  for (const p of G.players.values()) {
    if (p.alive && !unseen(p)) {
      put(p.p, 0.95 * p.scale);
    }
  }
  const L = G.vehicles?.list;
  if (L) {
    for (const v of L) {
      if (!v.dead) {
        put(v.p, 2);
      }
    }
  }
  st.env.blobs.count = n;
  if (n) {
    st.env.blobs.instanceMatrix.needsUpdate = true;
  }
}
// a map too wide for one shadow picture: the sun goes along, and what the fog hides is not drawn
function around(m, c) {
  const at = st.env.sun.target.position,
    x = Math.round(c.x / 20) * 20,
    z = Math.round(c.z / 20) * 20;
  if (at.x == x && at.z == z && m.cut) {
    return;
  }
  m.cut = true;
  aim(x, z);
  for (const q of m.builds) {
    q.mesh.visible =
      Math.hypot(Math.max(q.box.min.x - c.x, 0, c.x - q.box.max.x), Math.max(q.box.min.z - c.z, 0, c.z - q.box.max.z)) <
      (m.sight || 90) + 15;
  }
  st.shadowDirty = true;
  st.shadowT = 9;
}
function aim(x, z) {
  st.env.sun.target.position.set(x, 0, z);
  st.env.sun.position.set(x + 40, 70, z + 35);
  st.env.sun.target.updateMatrixWorld();
  st.env.sun.updateMatrixWorld();
}
/** Every frame: growing back, signs, map animation, sky. The host also decides here what grows back. */
export function update(_, dt) {
  const m = M,
    raw = G.raw || dt,
    t = TIME.value,
    cam = G.cam;
  if (!m) {
    return;
  }
  now += dt;
  if (dt > 0) {
    if (m.flat) {
      stepFlatten(m, dt);
    }
    for (const q of m.builds) {
      if (q.stop) {
        pause(m, q);
      }
      if (q.grow) {
        stepGrow(m, q, dt);
      }
    }
    if (m.pops.length) {
      stepPops(m, dt);
    }
    if ((checkT += dt) > 0.5) {
      checkT = 0;
      if (G.isHost && !m.flat) {
        for (const q of m.builds) {
          if ((q.lost > q.due || (q.burnt && !q.grow)) && !q.hard && now - q.hitAt > q.wait) {
            q.hitAt = now;
            G.send('rebuild', { b: q.i, s: (Math.random() * 1e9) | 0 });
          }
        }
      }
    }
  }
  if (m.rip?.length) {
    stepRipple(m, raw);
  }
  flush(m);
  if (m.bx > 64 && G.mode != 'menu') {
    around(m, cam.position);
  }
  if (st.shadowDirty && (st.shadowT += raw) > (G.low ? 0.6 : 0.2)) {
    bake();
  }
  stepMood(raw);
  water.tick(st.env.sky.material.uniforms, SKY, dt);
  tickSoft(m, raw);
  impact.tick();
  props.tick(dt);
  for (const s of m.signs) {
    if (s.obj) {
      const a = s.obj.scale.x,
        b = lerp(a, s.want ? 1 : 0, 1 - Math.exp(-raw * 9));
      s.obj.scale.setScalar(Math.max(b, 0.001));
      s.obj.visible = b > 0.02;
      if (!s.still) {
        s.obj.rotation.y = t * 0.5;
      }
    }
  }
  m.tick?.(t, raw, now);
  tickBite(dt);
  if (m.ball) {
    m.ball.rotation.set(Math.sin(t * 0.8) * 0.09, 0, Math.cos(t * 0.63) * 0.14);
  }
  for (let i = 0, n = Math.min(st.env.rings.count, m.pads.length); i < n; i++) {
    const p = m.pads[i],
      k = (t * 0.8 + i * 0.37) % 1,
      s = p.r > 0 ? 1.35 * (1 - k * 0.75) : 0.001;
    st.env.rings.setMatrixAt(
      i,
      tmpM.compose(tmpP.set(p.p.x, p.p.y + 0.45 + k * 2.2, p.p.z), tmpQ.identity(), tmpS.set(s, 1, s)),
    );
  }
  st.env.rings.instanceMatrix.needsUpdate = true;
  shadowsUnder();
  if (G.mode == 'menu') {
    menuA += raw * 0.045;
    const r = M.bx * 1.83;
    cam.position.set(Math.sin(menuA) * r, r / 2 + Math.sin(menuA * 1.7) * 5, Math.cos(menuA) * r);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 9, 0);
  }
  const c = cam.position;
  st.env.clouds.rotation.y = t * 0.004;
  st.env.fence.visible =
    G.mode != 'menu' &&
    (st.env.fence.material.uniforms.all.value > 0 ||
      Math.abs(c.x) > m.bx - 5.5 ||
      Math.abs(c.z) > m.bz - 5.5 ||
      c.y > (m.roof || 99) - 3);
  st.env.fence.material.uniforms.eye.value.copy(c);
}
