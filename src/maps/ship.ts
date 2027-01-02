// Storm freighter: a container ship in a night storm, with holds under her deck, cranes, a bridge tower and water all round.
// She rolls, lightning lights her up and now and then a wave runs down the low side decks. All of it follows G.time, so
// every page sees the same, and each page moves the players it runs.
import * as THREE from 'three';
import { G, V, clamp } from '../core.ts';
import { TIME } from '../toon.ts';
import { less } from '../comfort.ts';
import {
  Plan,
  Batch,
  building,
  can,
  rise,
  pad,
  newMap,
  fix,
  spot,
  hash,
  mats,
  thing,
  INK,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { disc, level, where } from '../world/shapes.ts';
import { dress } from './dress.ts';
import { seabed, splash } from '../world/water.ts';
import { arena } from '../world/duel.ts';
import { covering } from './cover.ts';
import * as covers from './mapcovers.ts';

export const SCULPTS = ['extra', 'sea', 'train', 'ship', 'mapthings'];

const SKY = ['#0b1230', '#2c3c68', '#a9bcff', 1.6],
  HEMI = ['#a6b6e8', '#2c3358', 1.4],
  DEEP = 4.3;
const NIGHT = {
  top: '#070b22',
  low: '#1a2446',
  fog: [18, 80],
  sun: ['#8fa8ff', 0.6],
  hemi: ['#5c6ca8', '#151a30', 0.9],
  moon: [-30, 45, 25],
};
const DECK = 10,
  HOLD = 5; // the floors of the main deck and of the holds and side decks
const BOXES = [
  ['#e8574a', '#ff6f61'],
  ['#23a99b', '#35c4b4'],
  ['#ffb52e', '#ffcb1f'],
  ['#3f8fe0', '#5fa8ff'],
  ['#8c5cf0', '#a57bff'],
];
const STEEL = ['#8a93b8', '#7d86ac'];

// half her width at x
const half = (x) => {
  const c = x + 0.5;
  if (c < -30) {
    return 9;
  }
  if (c <= 20) {
    return 11;
  }
  return Math.round(11 * Math.sqrt(Math.max(0.2, 1 - ((c - 20) / 16) ** 2)));
};
const aboard = (x, z) => x >= -34 && x < 34 && z >= -half(x) && z < half(x);
const edge = (x, z) => !aboard(x + 1, z) || !aboard(x - 1, z) || !aboard(x, z + 1) || !aboard(x, z - 1);

// ---------- what follows from the clock ----------
// how far she lies over, + puts the side at +z down
const tilt = (t) => Math.sin(t * 0.27) * 0.032 + Math.sin(t * 0.81) * 0.009;
const WAVE = 24,
  SPEED = 18,
  BOW = 22;
// the wave of this moment: which side, and where its front is
function wave(T) {
  const k = Math.floor(T / WAVE),
    u = T - k * WAVE;
  if (k < 1 || u > 5.4) {
    return null;
  }
  return { u, side: hash(9, k) < 0.5 ? 1 : -1, front: BOW - Math.max(0, u - 2) * SPEED, runs: u > 2 };
}

// ------------------------------------------------------------------ the ship

function hullAndDeck(P, m, b) {
  // her bow is a curve
  const side = (x) => 11 * Math.sqrt(Math.max(0.2, 1 - (Math.max(0, x - 20.5) / 16) ** 2));
  const bow = level(
    where(
      (x) => x > 19,
      (x, _, z) => Math.abs(z) - side(x),
    ),
  );
  const walls = new Plan('hull', { shape: bow }),
    deck = new Plan('deck', { shape: bow });
  const door = (x) => (x >= -16 && x < -12) || (x >= -2 && x < 2) || (x >= 14 && x < 18);
  for (let x = -34; x < 34; x++) {
    const w = half(x);
    fix(m, x, 0, -w, 1, HOLD, w * 2);
    for (let z = -w; z < w; z++) {
      deck.set(x, DECK - 1, z, Math.abs(z + 0.5) > w - 2 ? YEL : STEEL[((x + z + 99) >> 1) & 1]);
      if (!edge(x, z)) {
        continue;
      }
      const side = !aboard(x, z + 1) || !aboard(x, z - 1);
      if (!(side && door(x))) {
        for (let y = HOLD; y < DECK - 1; y++) {
          const port = y == 7 && (x + 99) % 5 == 0;
          let colour2;
          if (port) {
            colour2 = '#ffe27a';
          } else if (y == HOLD) {
            colour2 = '#b8403a';
          } else if (y == DECK - 2) {
            colour2 = CREAM;
          } else {
            colour2 = '#3a4170';
          }
          walls.set(x, y, z, colour2, port ? { glass: 1 } : {});
        }
      }
      // a low bulwark, open where the stairs come up
      const stairs = (x >= -19 && x < -16) || (x >= 3 && x < 6);
      if (!stairs && (x + 99) % 7) {
        deck.set(x, DECK, z, '#3a4170');
      }
    }
  }
  // stairs down into the holds, through hatches
  const stairs = new Plan('stairs'),
    step = (i) => (i % 2 ? '#ffd968' : YEL);
  rise(stairs, -22, HOLD, -1, 10, 2, 'e', 2, step);
  rise(stairs, 4, HOLD, -1, 10, 2, 'w', 2, step);
  for (let i = 1; i < 10; i++) {
    for (const z of [-1, 0]) {
      deck.del(-22 + i, DECK - 1, z);
      deck.del(13 - i, DECK - 1, z);
    }
  }
  // and up from the side decks
  for (const z of [11, -13]) {
    rise(stairs, -26, HOLD, z, 10, 2, 'e', 2, step);
    rise(stairs, 4, HOLD, z, 10, 2, 'w', 2, step);
  }

  // the keel and the side decks, smooth and never broken
  for (let x = -34, n = 1; x < 34; x += n) {
    const w = half(x);
    for (n = 1; x + n < 34 && half(x + n) == w; n++) {
      // only counts how long this width goes on
    }
    b.box('#8a2f36', n, 3.9, w * 2, x + n / 2, 1.95, 0, 0);
    b.box('#23294a', n + 0.02, 1.06, w * 2 + 0.04, x + n / 2, 4.43, 0, 0);
    b.box('#565e86', n, 0.04, w * 2, x + n / 2, HOLD - 0.015, 0, 0);
    for (const s of [-1, 1]) {
      b.box(CREAM, n, 0.16, 0.1, x + n / 2, 3.9, s * (w + 0.03), 0);
    }
  }
  for (const s of [-1, 1]) {
    const z = s > 0 ? 11 : -15;
    fix(m, -30, 0, z, 48, HOLD, 4);
    b.box('#6b7399', 48, 0.5, 4, -6, HOLD - 0.25, z + 2, 0.07);
    b.box(YEL, 48, 0.05, 0.35, -6, HOLD + 0.005, s * 14.7, 0);
    for (let x = -29; x <= 17; x += 5.75) {
      b.thing('ship_post', x, 0, s * 13.4, s > 0 ? 0 : Math.PI);
      b.thing('common_bulkhead', x, HOLD - 0.45, s * 15.08, s > 0 ? 0 : Math.PI, 0.8, x % 2 ? '#ffe27a' : '#ff8a5c');
    }
  }
  // mooring posts at the outer edge of the side decks, which never break
  for (const x of [-28, -1.5, 17.5]) {
    for (const s of [-1, 1]) {
      b.thing('ship_bollard', x, HOLD, s * 14.25, s > 0 ? Math.PI : 0, 0.9);
    }
  }
  // pillars in the holds, with a lamp on each
  for (const x of [-27, -8, 2, 18]) {
    for (const z of [-6, 5]) {
      fix(m, x, HOLD, z, 1, 4, 1);
      b.thing('ship_pillar', x + 0.5, HOLD, z + 0.5);
      b.thing('common_bulkhead', x + 0.5, HOLD + 3, z + (z < 0 ? 1.12 : -0.12), z < 0 ? 0 : Math.PI, 1, '#ffe9a0');
    }
  }
  const cargo = new Plan('cargo'),
    crate = (i, j, k) => ((i + j + k) % 2 ? '#d99a52' : '#c6823c');
  for (const [x, z, h] of [
    [-31, -3, 2],
    [-18, 5, 2],
    [-12, -8, 1],
    [-5, -2, 2],
    [9, 4, 2],
    [13, -9, 1],
    [21, -3, 2],
    [-25, -8, 1],
  ]) {
    cargo.fill(x, HOLD, z, 2, h, 3, crate);
  }
  P.push(walls, deck, stairs, cargo);
}

function boxes(P, m) {
  // x, z, how many high, colour, open at the ends
  const list = [
    [-22, -8, 2, 0],
    [-22, 6, 1, 3],
    [-14, -5, 1, 1, 1],
    [-14, 5, 2, 2],
    [-5, -8, 1, 4],
    [-5, -5, 2, 3],
    [-5, 3, 1, 0],
    [7, -8, 2, 2],
    [7, -5, 1, 1],
    [7, 2, 1, 4],
    [7, 6, 2, 0],
    [15, -7, 1, 3],
    [15, 3, 1, 2, 1],
  ];
  const plans = [new Plan('aft'), new Plan('mid'), new Plan('fore')];
  for (const [x, z, h, c, open] of list) {
    let choice;
    if (x < -8) {
      choice = 0;
    } else if (x < 7) {
      choice = 1;
    } else {
      choice = 2;
    }
    const s = plans[choice];
    for (let j = 0; j < h; j++) {
      can(s, x, DECK + j * 3, z, ...(BOXES[(c + j) % BOXES.length] as [string, string]), true);
    }
    if (open) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 2; j++) {
          s.del(x + i, DECK + j, z + 1);
        }
      }
    }
  }
  // half sunk ones out in the water, on what lies under them
  const sunk = new Plan('sunk'),
    b = new Batch();
  for (const [x, z, c] of [
    [15, 28, 0],
    [-21, -31, 1],
    [-26, 26, 2],
    [10, -31, 3],
  ]) {
    fix(m, x, 0, z, 6, 3, 3);
    b.thing('train_box6', x + 3, 0.95, z + 1.5, Math.PI / 2, 1, BOXES[c][0]);
    can(sunk, x, 3, z, ...(BOXES[c] as [string, string]), true);
  }
  m.root.add(b.mesh(mats.decor));
  P.push(...plans, sunk);
}

function tower(P) {
  const t = building('tower', -33, -7, 8, 14, 15, '#e9edf8', '#ffe27a', {
    band: '#ff8a5c',
    floor: '#8a93b8',
    open: [
      ['e', 4, 6, 0],
      ['w', 5, 4, 0],
      ['e', 5, 4, 1],
      ['n', 2, 3, 0],
      ['s', 3, 3, 0],
      ['e', 5, 4, 2],
    ],
  });
  const L = [...t.cells.values()];
  t.cells.clear();
  for (const q of L) {
    t.set(q.x, q.y + DECK, q.z, q.c, { glass: q.glass, a: q.a, bx: q.bx, bz: q.bz });
  }
  // round (world/bend.ts), with a rim, bands and a face over it (mapcovers.ts)
  const funnel = new Plan('funnel', { shape: disc(-29.5, -0.5, 1.62) });
  funnel.fill(-31, DECK + 15, -2, 3, 4, 3, (i, j, k) => {
    if (i == 1 && k == 1) {
      return null;
    }
    if (j == 2) {
      return CREAM;
    }
    if (j == 3) {
      return '#23294a';
    }
    return '#e8433f';
  });
  P.push(t, funnel);
}

// a mast that never breaks, its arm, and a container on the hook to stand on
function crane(P, m, b, n, x, z0, z1) {
  const s = new Plan('hang' + n),
    dir = Math.sign(z1 - z0),
    len = Math.abs(z1 - z0) + 1;
  const yaw = dir > 0 ? 0 : Math.PI;
  fix(m, x, DECK, z0, 1, 15, 1);
  b.thing('ship_crane_mast', x + 0.5, DECK, z0 + 0.5);
  fix(m, x, DECK + 14, Math.min(z0, z1), 1, 1, len);
  for (const part of ['jib', 'cab']) {
    b.thing('ship_crane_' + part, x + 0.5, DECK + 14.5, z0 + 0.5, yaw);
  }
  fix(m, x, DECK + 10, z1, 1, 4, 1);
  b.thing('ship_crane_hook', x + 0.5, DECK + 10, z1 + 0.5, yaw);
  can(s, x - 3, DECK + 7, z1 - 1, ...(BOXES[n * 2] as [string, string]), true);
  P.push(s);
}

// ------------------------------------------------------------------ the storm

// dark water with white caps over the shallow looking sea of the other maps
function ocean(m) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: TIME },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;varying vec3 vW;void main(){vec2 p=vW.xz;
      float a=sin(p.x*.21+uT*1.3+sin(p.y*.13)*2.)+sin(p.y*.27-uT*1.1+sin(p.x*.09)*2.5);
      float cap=step(1.62,a+.18*sin(p.x*1.7+uT*3.)*sin(p.y*1.9));
      vec3 c=mix(vec3(.015,.05,.13),vec3(.04,.14,.27),smoothstep(-1.,1.7,a));c=mix(c,vec3(.6,.72,.9),cap*.8);
      c=mix(c,vec3(.1,.14,.27),smoothstep(70.,300.,length(p)));
      gl_FragColor=vec4(c,max(.72,cap));\n#include <colorspace_fragment>\n}`,
  });
  (m.own ||= []).push(mat);
  const o = new THREE.Mesh(new THREE.CircleGeometry(390, 48).rotateX(-Math.PI / 2), mat);
  o.position.y = DEEP + 0.07;
  o.renderOrder = 3;
  m.root.add(o);
  return o;
}
// rain that stays round the eyes, and lightning
function storm(m) {
  const N = 600,
    p = new Float32Array(N * 6),
    e = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const x = hash(21, i) * 40,
      y = hash(22, i) * 24,
      z = hash(23, i) * 40;
    p.set([x, y, z, x, y, z], i * 6);
    e[i * 2 + 1] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('end', new THREE.BufferAttribute(e, 1));
  const wet = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: TIME },
    vertexShader: `uniform float uT;attribute float end;void main(){vec3 box=vec3(40.,24.,40.);
      vec3 w=mod(position+vec3(-5.,-30.,2.)*uT-cameraPosition,box)-box*.5+cameraPosition+end*vec3(.14,.85,-.06);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: 'void main(){gl_FragColor=vec4(.7,.8,1.,.38);}',
  });
  const rain = new THREE.LineSegments(g, wet);
  rain.frustumCulled = false;
  m.root.add(rain);
  const white = new THREE.MeshBasicMaterial({ color: '#eef3ff', fog: false });
  (m.own ||= []).push(wet, white);
  const bolts = [0, 1, 2].map((n) => {
    const b = new Batch();
    let at = [0, 110, 0];
    for (let i = 1; i <= 8; i++) {
      const to = [(hash(31 + n, i) - 0.5) * 22, 110 - i * 14, (hash(41 + n, i) - 0.5) * 8];
      b.beam('#ffffff', 1.1 - i * 0.1, at, to, 0, 4);
      if (i % 3 == 0) {
        b.beam('#ffffff', 0.35, to, [to[0] + (i % 2 ? 14 : -14), to[1] - 18, to[2]], 0, 3);
      }
      at = to;
    }
    const o = b.mesh(white);
    o.visible = false;
    m.root.add(o);
    return o;
  });
  let was = 0,
    lit = false,
    sun = 0,
    sky = 0;
  return (T) => {
    const c = G.cam.position;
    // no rain indoors or under water
    rain.visible = !(
      m.kind == 'ship' &&
      (c.y < DEEP ||
        (aboard(Math.floor(c.x), Math.floor(c.z)) &&
          (c.y < DECK - 1 || (c.x < -25 && Math.abs(c.z) < 7 && c.y < DECK + 14))))
    );
    const k = Math.floor(T / 11),
      age = T - k * 11 - 3 - hash(5, k) * 6,
      on = (age >= 0 && age < 0.12) || (age > 0.22 && age < 0.34);
    bolts.forEach((o, i) => {
      o.visible = on && i == k % 3;
    });
    if (on) {
      const a = hash(6, k) * 6.283;
      bolts[k % 3].position.set(Math.cos(a) * 170, 0, Math.sin(a) * 170);
      bolts[k % 3].rotation.y = -a + Math.PI / 2;
    }
    // Horror has a night and thunder of its own
    if (G.horror?.on) {
      was = age;
      return;
    }
    const env = G.world.env;
    if (on) {
      // the weather may have its own light: give that back after
      if (!lit) {
        sun = env.sun.intensity;
        sky = env.hemi.intensity;
      }
      env.sun.intensity = 4.5;
      env.hemi.intensity = 3.2;
      lit = true;
      if (was < 0) {
        G.fx?.flash?.('#cfe0ff', 0.22);
      }
    } else if (lit) {
      env.sun.intensity = sun;
      env.hemi.intensity = sky;
      lit = false;
    }
    if (was < 0.7 && age >= 0.7 && age < 1.5 && G.mode != 'menu') {
      G.audio?.play?.('horror_thunder', { own: true, vol: 0.55 });
    }
    was = age;
  };
}
// far off: big swells and a lighthouse, which roll against her so that the sea seems to tip
function afar(m) {
  const b = new Batch(),
    world = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      q = 75 + hash(12, i) * 110,
      w = 10 + hash(13, i) * 16;
    b.add(
      new THREE.SphereGeometry(1, 12, 6).scale(w, 1.4 + hash(14, i) * 2.4, w * 0.35),
      i % 2 ? '#122a4a' : '#17345a',
      b.at(Math.cos(a) * q, DEEP - 0.4, Math.sin(a) * q, 0, a * 3),
      0,
    );
  }
  b.thing('ship_lighthouse', -130, DEEP - 2, -80, 1);
  world.add(b.mesh(mats.decor));
  const ray = new THREE.MeshBasicMaterial({
    color: '#fff3b0',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  (m.own ||= []).push(ray);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(7, 70, 12, 1, true).translate(0, -35, 0).rotateZ(Math.PI / 2),
    ray,
  );
  beam.position.set(-130, DEEP + 34, -80);
  world.add(beam);
  m.root.add(world);
  return (t, roll) => {
    world.rotation.x = -roll;
    beam.rotation.y = t * 0.6;
  };
}
// the ridge of water that runs down a side deck
function breaker(m) {
  const o = thing('ship_wave', '', false);
  o.visible = false;
  m.root.add(o);
  let next = 0,
    called = false,
    warned = false;
  return (w, dt) => {
    o.visible = !!w;
    if (!w) {
      called = warned = false;
      return;
    }
    const z = w.side * 13.2;
    // a horn before it comes, and a word for who stands in its way
    if (!warned && !w.runs && G.mode != 'menu' && G.phase == 'play') {
      warned = true;
      G.audio?.play?.('honk', { own: true, vol: 0.8, pitch: 0.45 });
      const me = G.players.get(G.me);
      if (me?.alive && me.p.y < HOLD + 2 && me.p.z * w.side > 11) {
        G.ui?.toast?.('Big wave!', CYAN);
      }
    }
    o.position.set(w.front, w.runs ? HOLD : DEEP - 1.2 + w.u * 0.9, w.runs ? z : w.side * (17.5 - w.u));
    const k = w.runs ? clamp((5.4 - w.u) / 1.2, 0.2, 1) : clamp(w.u * 0.6, 0.1, 1);
    o.scale.set(k, k * 0.8, k * 1.1);
    if (w.runs && !called) {
      called = true;
      G.audio?.play?.('splash', { p: V(0, HOLD, z), vol: 1, pitch: 0.5 });
    }
    if (w.runs && w.front > -30 && (next -= dt) < 0) {
      next = 0.09;
      splash(w.front, z + (Math.random() - 0.5) * 3, 0.45, HOLD + 0.2);
    }
  };
}

// her roll on the screen, if the shake is on. The camera is set anew every frame, so this never adds up
function lean() {
  const f = G.fx?.camera;
  if (!f || f.ship) {
    return;
  }
  G.fx.camera = (cam) => {
    f(cam);
    if (
      G.mapId == 'ship' &&
      G.mode != 'menu' &&
      G.world.map?.kind == 'ship' &&
      G.save.data.set.shake > 0 &&
      !less.matches
    ) {
      cam.rotation.z += tilt(G.time) * Math.sin(cam.rotation.y);
    }
  };
  G.fx.camera.ship = true;
}
// what her rolling and the waves do. Each page moves those it runs
function shove(roll, w, dt) {
  if (!(dt > 0) || G.mode == 'menu' || G.phase != 'play') {
    return;
  }
  for (const p of G.players.values()) {
    if (!G.mine(p) || !p.alive || p.move == 'ride' || p.p.y < HOLD - 0.4) {
      continue;
    }
    if (p.ground) {
      p.p.z += roll * 14 * dt;
    }
    if (w?.runs && w.front > -30 && p.p.y < HOLD + 2 && p.p.z * w.side > 11 && Math.abs(p.p.x - w.front) < 2.2) {
      // knocked off your feet, once a wave
      if (G.time - (p.waveT ?? -99) > WAVE / 2) {
        p.waveT = G.time;
        p.v.y = Math.max(p.v.y, 7);
        p.ground = false;
        splash(p.p.x, p.p.z, 1.6, p.p.y + 0.4);
        G.audio?.play?.('splash', p.id == G.me ? { own: true } : { p: p.p });
        if (p.id == G.me) {
          G.fx?.shake?.(0.45);
        }
      }
      p.p.x -= 7 * dt;
      p.p.z += w.side * 1.6 * dt;
    }
  }
  // balls, cones and bins that stand on the deck
  if (Math.abs(roll) < 0.012) {
    return;
  }
  for (const q of G.props?.list || []) {
    if (q.K.r || !q.o || q.o.p.y < HOLD - 0.2 || Math.abs(q.o.p.z) > 15) {
      continue;
    }
    q.o.v.z += roll * 55 * dt;
    q.o.awake = true;
    if (q.o.moved <= -99) {
      q.o.moved = G.time;
    }
  }
}

export function match() {
  const m = newMap('ship', 44, 44, WAIT),
    P = [],
    b = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, deep: DEEP, sea: DEEP, land: [0.1, 0.1], night: NIGHT, without: ['lava'] });
  seabed(m, { colours: ['#2c3a5c', '#243150', '#14243c'] });
  hullAndDeck(P, m, b);
  boxes(P, m);
  tower(P);
  crane(P, m, b, 0, -9, 9, 1);
  crane(P, m, b, 1, 12, -10, -2);
  m.plans = P;

  for (const [x, y, z, up] of [
    [-3, DECK, 0, 24],
    [19, DECK, 0, 22],
    [-23, DECK, -3, 28],
    [19, DECK, -9, 20],
    [2, HOLD, -13.5, 19],
    [-10, HOLD, 13.5, 19],
  ]) {
    pad(b, m, x, y, z, up);
  }

  // the bow mast, rails of light and the anchor
  fix(m, 31, DECK, -2, 1, 10, 1);
  b.thing('ship_bowmast', 31.5, DECK, -1.5);
  const scanner = thing('ship_scanner');
  scanner.position.set(32.5, DECK + 9, -1.5);
  m.root.add(scanner);
  b.thing('common_bulkhead', 31.5, DECK + 10.3, -1.5, [-Math.PI / 2, 0, 0], 1.5, '#fff3b0');
  b.thing('common_bulkhead', 31.5, DECK + 8, -4.1, Math.PI, 0.9, '#ff5a5a');
  b.thing('common_bulkhead', 31.5, DECK + 8, 1.1, 0, 0.9, '#5dff8f');
  b.beam('#6b7399', 0.06, [31.5, DECK + 9.8, -1.5], [-26, DECK + 16, 0], 0, 4);
  for (const z of [-5.5, 4.5]) {
    b.thing('common_bulkhead', -24.82, DECK + 4.3, z, Math.PI / 2, 1.05, '#ff8a5c');
    b.thing('common_bulkhead', -24.82, DECK + 9.3, z, Math.PI / 2, 1.05, '#ffe27a');
  }
  for (const s of [-1, 1]) {
    b.thing('sea_anchor_bare', 27.5, 4.1, s * 10.3, s > 0 ? 0 : Math.PI, 1.5);
    // life rings on the tower
    b.thing('extra_lifering', -29.5, DECK + 3.6, s < 0 ? -7.2 : 7.2, s < 0 ? Math.PI : 0, 1.1);
  }
  b.thing('ship_horn', -25, DECK + 13, 5.2, Math.PI / 2);
  m.root.add(b.mesh(mats.decor, true));

  ocean(m);
  const rain = storm(m),
    far = afar(m),
    surf = breaker(m);
  let smoke = 0;
  m.tick = (t, _raw) => {
    lean();
    // the menu has no clock of its own
    const T = G.mode == 'menu' ? t : G.time,
      dt = G.dt || 0,
      roll = tilt(T),
      w = wave(T);
    rain(T);
    far(t, roll);
    scanner.rotation.y = T * 1.6;
    surf(w, dt);
    shove(roll, w, dt);
    if (dt > 0 && (smoke -= dt) < 0) {
      smoke = 0.35;
      G.fx?.smoke?.({
        p: V(-29.5, DECK + 19.4, -0.5),
        v: V(-3, 2, roll * 30),
        s: 0.8,
        grow: 0.35,
        c: '#8f93ac',
        c2: '#3a3f5c',
        heat: 0,
        op: 0.5,
        life: 1.8,
        drag: 0.3,
      });
    }
  };

  m.labels.push({ t: 'BANANA QUEEN', c: YEL, x: -24.96, y: DECK + 13.5, z: 0, w: 6.4, ry: Math.PI / 2 });
  m.spawns = [
    [-11, DECK, 0],
    [0, DECK, 0],
    [2, DECK, 8],
    [22, DECK, -3],
    [22, DECK, 4],
    [29, DECK, 1],
    [-24, DECK, 8],
    [-6, HOLD, 13.5],
    [10, HOLD, -14],
    [16, HOLD, 13.5],
    [-6, HOLD, -13.5],
    [-9, HOLD, 5],
    [9, HOLD, -6],
    [-29, HOLD, 4],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-11, DECK, 3],
    [1, DECK, -9],
    [13, DECK, 1],
    [25, DECK, -2],
    [-23, DECK, 3],
    [-2, DECK, 8],
    [-6, HOLD, -13.5],
    [9.5, HOLD, 13.7],
    [-21.5, HOLD, 13.7],
    [0, HOLD, 5],
    [-27.5, DECK + 1, -10.1],
  ].map((p) => V(...p));
  m.spots = {
    banana: V(2.5, DECK, -3),
    boat: spot(0, 4, 21, Math.PI / 2),
    boat2: spot(0, 4, -21, -Math.PI / 2),
    power: [
      [-10.5, DECK + 10, 1.5],
      [10.5, DECK + 10, -1.5],
      [-19, DECK + 3, 6.5],
      [29, DECK, 3],
      [-4, HOLD, -7],
      [12.5, HOLD, 6],
      [-20, HOLD, 5],
      [-19, DECK + 6, -6.5],
      [10, DECK + 6, 7.5],
      [18, 6, 29.5],
      [-18, 6, -29.5],
      [-28, HOLD, 13.5],
    ].map((p) => V(...p)),
  };
  // rounds for the bots in boats: close by and far out
  m.lanes = [
    [
      [41, -21],
      [41, 21],
      [-41, 21],
      [-41, -21],
    ],
    [
      [41.5, -38],
      [41.5, 38],
      [-41.5, 38],
      [-41.5, -38],
    ],
  ];
  // on a small map there is no way round her: to and fro along each side
  m.shortLanes = (bx, bz) => {
    const x = Math.min(30, bx - 5),
      z = Math.min(21, bz - 4);
    return [
      [
        [-x, z],
        [x, z],
      ],
      [
        [-x, -z],
        [x, -z],
      ],
    ];
  };
  m.props = [
    { k: 'barrel', x: -6.5, z: -1.5, y: DECK },
    { k: 'barrel', x: 3.5, z: 4, y: DECK },
    { k: 'barrel', x: 23, z: -6, y: DECK },
    { k: 'barrel', x: -15, z: 9, y: DECK },
    { k: 'barrel', x: -2, z: 6, y: HOLD },
    { k: 'gas', x: 15, z: 5, y: HOLD },
    { k: 'gas', x: -24, z: -4, y: HOLD },
    { k: 'ball', x: 0, z: 2.5, y: DECK },
    { k: 'ball', x: 21, z: 1.5, y: DECK },
    { k: 'cone', x: -12, z: 2, y: DECK },
    { k: 'cone', x: 14, z: -2, y: DECK },
    { k: 'trash', x: -18, z: 2.5, y: DECK },
    { k: 'trash', x: 4, z: -2.5, y: DECK },
    { k: 'bell', x: 28, z: -3, y: DECK },
    { k: 'tire', x: 13, z: 9, y: DECK },
  ];
  dress(m, ['ring', 'hazard', 'lamp', 'banana', 'panel', 'lamp'], { max: 44, gap: 6, ceil: 6, skip: ['funnel'] });
  covers.funnel(
    covering(m),
    P.find((p) => p.name == 'funnel'),
    DECK + 15,
  );
  return m;
}

export function duel() {
  const m = arena({
    kind: 'ship1v1',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    land: [25, 30],
    skin: {
      wall: ['#e8574a', '#3f8fe0'],
      shield: ['#ff8a1e', '#8c5cf0'],
      pane: ['#f5547f', '#23a99b'],
      tower: ['#ffb52e', '#35c4b4'],
      low: ['#ffcb1f', '#5fa8ff'],
      glass: ['#ffe27a', '#8ff0ff'],
    },
    mid: ['#8a93b8', '#e9edf8', '#d9dff0'],
    tiles: ['#6b7399', '#7d86ac', '#8a93b8', INK, YEL],
    ground(m, g) {
      g.box('#8a2f36', 34, 3, 44, 0, -1.6, 0, 0.09);
      g.box('#23294a', 34.4, 0.5, 44.4, 0, -0.35, 0, 0.06);
      ocean(m).position.y = -2.6;
    },
    out(m, b, twice) {
      twice((s) => {
        for (const x of [-20, 20]) {
          const X = s * x,
            Z = s * 12,
            yaw = X > 0 ? -Math.PI / 2 : Math.PI / 2;
          b.thing('ship_crane_mast', X, -3, Z, 0, 1.25);
          for (const part of ['jib', 'cab']) {
            b.thing('ship_crane_' + part, X, 15, Z, yaw, 0.8);
          }
          b.thing('ship_crane_hook', X * 0.68, 11.9, Z, yaw, 0.7);
          b.thing('train_box6', X * 0.68, 10.57, Z, Math.PI / 2, 0.66, x < 0 ? PINK : CYAN);
        }
        for (let i = 0; i < 4; i++) {
          b.thing('train_box6', s * (-9 + i * 6), 0, s * 26, Math.PI / 2, 1, BOXES[i][0]);
        }
      });
    },
  });
  const rain = storm(m);
  // a night of its own, so no white clouds hang over it
  m.night = NIGHT;
  m.tick = (t) => rain(G.mode == 'menu' ? t : G.time);
  return m;
}
