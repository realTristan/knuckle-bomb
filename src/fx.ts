// The front door of effects: G.fx (built in fx/effects.ts). main.ts runs init once, reset on every new game and update
// every frame; the camera shake is finished from the player through G.fx. The locker borrows the pools (borrow/stageStep).
// Parts in src/fx/: base (sizes, colours, budget), pools, pieces (what skins shoot and burst), blood, effects (the calls
// others use), trails, nuke, camera, overlay (the 2D canvas: hit marks, numbers, scope, crosshair).
// State: the pools and timers here, numbers several parts write in fx/state.ts. Every screen for itself, nothing is sent.
// Careful: pools have fixed sizes (CAP) and reuse the oldest. Everything timed has to be emptied in reset(), and the
// invisible speck in the first frames compiles shaders before the first explosion.

import * as THREE from 'three';
import { G, V, clamp } from './core.ts';
import { HEAT, GORE, toon } from './toon.ts';
import { dye } from './skins/ammo.ts';
import { less as calm } from './comfort.ts';
import { fx } from './fx/effects.ts';
import { Bits, Flat, Soft, ringShape, splatShape, splatTexture, starGeometry } from './fx/pools.ts';
import { M, SOUND, camF, camP } from './fx/base.ts';
import { CAP, YEL } from './fx/sizes.ts';
import { A2, OUT, Pieces, shower } from './fx/pieces.ts';
import { bled, blood, dry, gore, showBlood, stained } from './fx/blood.ts';
import { finish } from './fx/camera.ts';
import { scope } from './fx/overlay.ts';
import { st } from './fx/state.ts';
export { starGeometry } from './fx/pools.ts';
export { Pieces } from './fx/pieces.ts';
export { shower } from './fx/pieces.ts';

// ---------- state
export let soft, cubes, sparks, bans, rings, splats, stars, flares, pieces, light;
export let cv, c2;
export let warm = 4,
  now = 0;
// the system asks for less motion, or the Calm switch of the settings does
export const still = () => calm.matches || G.save.data.set.calm;
export let kills = 0,
  killT = -9,
  golden = null;
export const pops = [],
  arcs = [],
  later = [];

// ---------- module
function resize() {
  const w = Math.max(1, Math.round(G.W * G.dpr)),
    h = Math.max(1, Math.round(G.H * G.dpr));
  if (cv.width != w || cv.height != h) {
    cv.width = w;
    cv.height = h;
  }
  st.dirty = true;
}
function quality() {
  if (fx.lockQ != null) {
    fx.q = fx.lockQ;
    return;
  }
  const want = clamp(((G.fps || 60) - 26) / 28, 0, 1);
  // drop fast, recover slowly
  fx.q += (want - fx.q) * Math.min(1, (G.raw || 0) * (want < fx.q ? 1.5 : 0.35));
}
const STREAK = ['', '', 'Double kill', 'Triple kill', 'Monke mayhem', 'Banana apocalypse'];

/** Called once by main.ts: pools, canvas and the listeners for hits, deaths and blood. */
export function init() {
  G.fx = fx;
  cv = document.getElementById('fx');
  c2 = cv.getContext('2d');
  soft = new Soft(CAP.soft);
  cubes = new Bits(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CAP.cubes, true);
  sparks = new Bits(new THREE.BoxGeometry(0.1, 0.1, 1), new THREE.MeshBasicMaterial(), CAP.sparks);
  const ban = G.assets?.geo?.banana;
  bans = new Bits(
    ban || new THREE.BoxGeometry(0.4, 0.4, 1.4),
    ban ? toon() : new THREE.MeshLambertMaterial({ color: YEL }),
    CAP.bans,
    true,
  );
  stars = new Bits(starGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), CAP.stars);
  // the star of a skin, white so that it takes any colour
  flares = new Bits(starGeometry('#ffffff', '#c9c9c9'), new THREE.MeshBasicMaterial({ vertexColors: true }), CAP.stars);
  pieces = new Pieces(G.scene, CAP.pieces, 16, () => G.cam);
  pieces.arrive = (o, k) => {
    const was = dye(o.n);
    shower(o.e, o.e.hit, o.to, OUT, k, 1, 1, A2.copy(o.v).negate());
    dye(was);
  };
  rings = new Flat(new THREE.RingGeometry(0.86, 1, 48), CAP.rings, 4);
  splats = new Flat(new THREE.PlaneGeometry(1, 1), CAP.splats, 1, splatTexture());
  light = new THREE.PointLight('#ffb050', 0, 26, 1.6);
  light.power0 = 0;
  G.scene.add(light);

  G.on('resize', resize);
  G.on('screen', () => {
    st.dirty = true;
  });
  G.on('hurt', (d) => {
    if (d.dmg > 0) {
      blood(d, clamp(d.dmg / 45, 0.15, 1));
    }
  });
  G.on('die', (d) => blood(d, 2));
  // zombies have some too. They come back by the dozen, so a little less sticks each time
  G.on('zhurt', (d) => gore(d, clamp(d.dmg / 45, 0.15, 1)));
  G.on('zdie', (d) => gore(d, 2));
  G.on('spawn', (d) => stained.delete(d.id));
  const before = G.scene.onBeforeRender;
  G.scene.onBeforeRender = (r, s, cam) => {
    before.call(s, r, s, cam);
    showBlood(cam);
  };
  G.scene.onAfterRender = () => {
    GORE.n.value = 0;
  };
  G.on('hurt', (d) => {
    if (d.id !== G.me) {
      return;
    }
    if (d.dmg) {
      st.hurtA = Math.min(1, st.hurtA + 0.25 + d.dmg / 90);
    }
    const from = G.players.get(d.by);
    if (!from || from === G.self()) {
      return;
    }
    const old = arcs.find((a) => a.by == d.by);
    if (old) {
      old.t = Math.min(old.t, 0.15);
      old.p.copy(from.p);
    } else if (arcs.length < 5) {
      arcs.push({ by: d.by, p: from.p.clone(), t: 0 });
    }
  });
  G.on('die', (d) => {
    if (d.id === G.me) {
      kills = 0;
      return;
    }
    if (d.by !== G.me) {
      return;
    }
    kills = now - killT < 4 ? kills + 1 : 1;
    killT = now;
    fx.hitmark('kill');
    if (kills > 1) {
      fx.streak(STREAK[Math.min(kills, 5)], 40 + Math.min(kills, 6) * 5);
      SOUND('streak', { own: true, pitch: 1 + (Math.min(kills, 6) - 2) * 0.12 });
    }
  });
  G.on('zdie', (d) => {
    if (d.by === G.me) {
      fx.hitmark('kill');
    }
  });
  G.on('golden', (d) => {
    golden = !d.id && d.p ? { p: V(d.p[0], d.p[1], d.p[2]) } : null;
  });
  resize();
}

/** Every frame: moves all pools and runs the delayed calls. */
export function update(_, dt) {
  const raw = G.raw || 0;
  // no player module moved the camera last frame (menus), so finish that frame here
  if (!st.late) {
    finish(G.cam);
  }
  st.late = false;
  now += dt;
  quality();
  st.trauma = Math.max(0, st.trauma - raw * 1.9);
  st.punch *= Math.exp(-raw * 9);
  light.power0 *= Math.exp(-raw * 11);
  light.intensity = light.power0 < 1 ? 0 : light.power0;
  HEAT.value += (clamp(G.audio?.intensity || 0, 0, 1) - HEAT.value) * Math.min(1, raw * 4);
  for (let i = later.length; i--;) {
    if ((later[i].t -= dt) <= 0) {
      const q = later.splice(i, 1)[0],
        was = dye(q.d);
      q.f();
      dye(was);
    }
  }
  dry(dt);
  soft.step(dt);
  cubes.m.castShadow = fx.q > 0.5;
  for (const b of [cubes, sparks, bans, stars, flares]) {
    b.step(dt);
  }
  pieces.step(dt);
  rings.step(dt, ringShape);
  splats.step(dt, splatShape);
  // for a few frames after a reset every pool draws one invisible speck, so its shader is ready before the first bang
  if (warm > 0) {
    warm--;
  }
  const first = pieces.sets[0];
  if (warm > 0 && !first.n) {
    M.makeScale(0, 0, 0).toArray(first.m.instanceMatrix.array, 0);
    first.m.instanceMatrix.needsUpdate = true;
    first.m.count = first.i.count = 1;
    first.m.visible = first.i.visible = true;
    pieces.was = 1;
  }
  for (const b of [cubes, sparks, bans, stars, flares, rings, splats]) {
    if (!b.m.count && warm > 0) {
      M.makeScale(0, 0, 0).toArray(b.m.instanceMatrix.array, 0);
      b.m.instanceMatrix.needsUpdate = true;
      b.m.count = 1;
    }
    b.m.visible = b.m.count > 0;
  }
}

/** Every new game: empties every pool, list and timer. */
export function reset() {
  for (const b of [soft, cubes, sparks, bans, stars, flares, pieces, rings, splats]) {
    b.clear();
  }
  pops.length = arcs.length = later.length = 0;
  bled.clear();
  stained.clear();
  st.trauma =
    st.punch =
    st.hm =
    st.flashA =
    st.hurtA =
    st.speedK =
    kills =
    fx.spread =
    light.power0 =
    light.intensity =
      0;
  st.stopAt = st.shookAt = 0;
  st.glowAt = killT = -9;
  now = 0;
  st.streak = golden = null;
  st.aim = 0;
  scope(0);
  warm = 4;
  st.dirty = true;
}

// ---------- the locker borrows the pools for its own small scene. Empty on the way there and on the way back
export function borrow(scene) {
  if (!soft) {
    return;
  }
  const pools = [soft, cubes, sparks, bans, stars, flares, pieces, rings, splats];
  for (const b of pools) {
    b.clear();
  }
  later.length = 0;
  st.trauma = st.punch = light.power0 = light.intensity = 0;
  const meshes = [
    soft.group,
    light,
    ...pieces.sets.flatMap((q) => [q.m, q.i]),
    ...[cubes, sparks, bans, stars, flares, rings, splats].map((b) => b.m),
  ];
  for (const m of meshes) {
    scene.add(m);
    if (m !== light) {
      m.visible = false;
    }
  }
}
// one step of the particles alone, seen from cam
export function stageStep(dt, cam) {
  if (!soft) {
    return;
  }
  for (let i = later.length; i--;) {
    if ((later[i].t -= dt) <= 0) {
      const q = later.splice(i, 1)[0],
        was = dye(q.d);
      q.f();
      dye(was);
    }
  }
  light.power0 *= Math.exp(-dt * 11);
  light.intensity = light.power0 < 1 ? 0 : light.power0;
  camP.setFromMatrixPosition(cam.matrixWorld);
  camF.set(0, 0, -1).transformDirection(cam.matrixWorld);
  soft.step(dt);
  for (const b of [cubes, sparks, bans, stars, flares]) {
    b.step(dt);
  }
  pieces.step(dt);
  rings.step(dt, ringShape);
  splats.step(dt, splatShape);
  soft.write(false);
  for (const b of [cubes, sparks, bans, stars, flares, rings, splats]) {
    b.m.visible = b.m.count > 0;
  }
}
