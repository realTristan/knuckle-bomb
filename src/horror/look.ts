// What Horror looks like, the front door: horror.ts calls init, round, reset and update here, and takes the one-off
// effects (flash, boo, slip, stare, clawed) from here. The night itself, the monster, torches and things are in look/:
//   shared.ts  colours, numbers, the shared state L and small helpers      batches.ts  many of one shape, soft lights
//   night.ts   sky, fog, moon, and putting it all back for other modes     lamps.ts    the street lamps
//   monster.ts how the monster stands and moves                            claws.ts    my own monster hands
//   marks.ts   rakes, fangs and other marks in the air                     players.ts  torches, guns, ghosts
//   things.ts  batteries, peels, flashes, boos, eyes in the dark
// Runs on every screen and changes nothing of the game: it only reads G.horror.s.
//
// Careful: what init or prepare changes in the shared scene (sun, fog, sky) has to be put back by day() when another mode
// starts, or the next match is dark.
import { L, ripples, flashes, fade, light, LAMPS, RINGS, ghosts, basic } from './look/shared.ts';
import { rr } from '../core.ts';
import { fx, makeRake, fangs, drawActs } from './look/marks.ts';
import * as THREE from 'three';
import { makeGlows, many } from './look/batches.ts';
import { sculpted, peelShape, drawThings, drawEyes } from './look/things.ts';
import { toon } from '../toon.ts';
import { torchShape, makeGhost, drawPlayers } from './look/players.ts';
import { makeBeast, monster } from './look/monster.ts';
import { paint } from '../rules.ts';
import { day, prepare, night } from './look/night.ts';
import { drawLamps } from './look/lamps.ts';
import { myClaws } from './look/claws.ts';

// New round: take away what the last one left.
export function round() {
  L.eyes = null;
  ripples.length = flashes.length = 0;
  L.boltT = rr(8, 16);
  L.did = -9;
  for (const q of fx.splice(0)) {
    q.o.visible = false;
    if (!q.jaws) {
      L.rakes[q.color].push(q.o);
    }
  }
}

// Once, from horror.ts.
export function init(g) {
  L.G = g;
  L.root = new THREE.Group();
  L.root.visible = false;
  L.G.scene.add(L.root);
  L.glows = makeGlows();
  const cone = fade(
    new THREE.CylinderGeometry(1, 0.05, 1, 18, 5, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
    (x, y, z) => (1 + z) ** 1.5,
  );
  const pool = fade(
    new THREE.RingGeometry(0, 1, 26, 5).rotateX(-Math.PI / 2),
    (x, y, z) => (1 - Math.min(1, Math.hypot(x, z))) ** 1.4,
  );
  L.cones = many(cone, light(), 40);
  L.pools = many(pool, light({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), LAMPS + 8);
  L.rings = many(
    fade(new THREE.RingGeometry(0.8, 1, 30), () => 1),
    light({ depthTest: false }),
    RINGS,
  );
  L.cones.renderOrder = 6;
  L.rings.renderOrder = 8;
  L.pools.renderOrder = 2;
  L.bats = sculpted('horror_battery', 16);
  L.peels = many(peelShape(), toon(), 24, 0.03);
  L.torches = many(torchShape(), toon(), 8, 0.02);
  L.posts = sculpted('horror_lantern', 9);
  L.beast = makeBeast();
  L.rakes = {
    red: Array.from({ length: 6 }, () => makeRake('#e0103c')),
    pink: Array.from({ length: 4 }, () => makeRake('#ff3db0')),
  };
  L.jaws = fangs();
  L.jaws.visible = false;
  L.root.add(L.jaws);
  for (let i = 0; i < 8; i++) {
    ghosts.push(makeGhost());
  }
  const disc = (r, c, x = 0, y = 0, z = 0) => [new THREE.CircleGeometry(r, 30).translate(x, y, z), c];
  L.moon = new THREE.Mesh(
    paint([
      disc(4.2, '#ffefb8'),
      disc(0.8, '#e5cf8e', -1.3, 1, 0.01),
      disc(0.5, '#e5cf8e', 1.2, -0.9, 0.01),
      disc(0.35, '#e5cf8e', 0.6, 1.9, 0.01),
      disc(0.6, '#e5cf8e', -0.6, -1.8, 0.01),
    ]).geo,
    basic({ depthWrite: false, depthTest: false }),
  );
  L.moon.renderOrder = -9;
  L.moon.frustumCulled = false;
  L.root.add(L.moon);
}
// Before every match: build the night for Horror, or put the day back.
export function reset(mode) {
  round();
  if (mode != 'horror') {
    return day();
  }
  prepare();
}
// Every frame.
export function update(_dt) {
  const raw = L.G.raw || 0;
  L.t += raw;
  // the winners stand in the light
  if (L.G.screen == 'results' || L.G.screen == 'unlocked') {
    return day();
  }
  L.dark = L.root.visible = true;
  for (const o of [L.cones, L.pools, L.bats, L.peels, L.torches, L.rings]) {
    o.count = 0;
  }
  night(raw);
  drawLamps(raw);
  monster(raw);
  myClaws();
  drawActs(raw);
  drawPlayers(raw);
  drawThings();
  drawEyes(raw);
  for (const o of [L.cones, L.pools, L.bats, L.peels, L.torches, L.rings, L.glows]) {
    o.done();
  }
}
export { L } from './look/shared.ts';
export { clawed } from './look/marks.ts';
export { flash } from './look/things.ts';
export { boo } from './look/things.ts';
export { slip } from './look/things.ts';
export { stare } from './look/things.ts';
